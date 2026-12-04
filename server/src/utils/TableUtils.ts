import type { Database } from '../database.js';
import {
  HttpError, type PrismaInclude, type TableState,
} from '@fullstack-typescript-monorepo/core';
import type { Request } from 'express';

export interface CrudDelegate {
  create: (prop: {data: unknown}) => Promise<unknown>;
  findUniqueOrThrow: (prop?: object) => Promise<unknown>;
  findMany: (prop?: object) => Promise<unknown[]>;
  count: (prop: object) => Promise<number>;
  update: (prop: object) => Promise<unknown>;
  delete: (prop: object) => Promise<unknown>;
}

export interface TableRequestBody {
  state: TableState;
  include?: PrismaInclude;
}

type ColumnKind = 'text' | 'name' | 'number' | 'date' | readonly string[];
export type Columns = Record<string, ColumnKind>;
type TableFilter = TableState['filters'][number];
type Where = Record<string, unknown>;
type PrismaModel = CrudDelegate | Database['user'];

const invalidQuery = () => new HttpError(400, 'Invalid table query');

const textOperators = {
  contains: 'contains',
  doesNotContain: 'contains',
  equals: 'equals',
  doesNotEqual: 'equals',
  startsWith: 'startsWith',
  endsWith: 'endsWith',
} as const;

const numberOperators = {
  '=': 'equals',
  '!=': 'not',
  '>': 'gt',
  '>=': 'gte',
  '<': 'lt',
  '<=': 'lte',
} as const;

const dateOperators = {
  is: 'equals',
  not: 'not',
  after: 'gt',
  onOrAfter: 'gte',
  before: 'lt',
  onOrBefore: 'lte',
} as const;

function textWhere(field: string, operator: string, value: unknown): Where {
  if (operator === 'isEmpty') {
    return { [field]: '' };
  }

  if (operator === 'isNotEmpty') {
    return { [field]: { not: '' } };
  }

  if (operator === 'isAnyOf') {
    if (!Array.isArray(value) || value.length > 50 || !value.every(item => typeof item === 'string' && item.length <= 255)) {
      throw invalidQuery();
    }

    return {
      [field]: {
        in: value,
        mode: 'insensitive',
      },
    };
  }

  if (!Object.hasOwn(textOperators, operator) || typeof value !== 'string' || value.length > 255) {
    throw invalidQuery();
  }

  const operation = textOperators[operator as keyof typeof textOperators];
  const literal = operation === 'equals' ? value : value.replace(/[\\%_]/g, character => '\\' + character);

  const where = {
    [field]: {
      [operation]: literal,
      mode: 'insensitive',
    },
  };

  if (operator === 'doesNotContain' || operator === 'doesNotEqual') {
    return { NOT: where };
  }

  return where;
}

function filterWhere({
  field, operator, value,
}: TableFilter, columns: Columns): Where {
  if (!Object.hasOwn(columns, field)) {
    throw invalidQuery();
  }

  const kind = columns[field];

  if (kind === 'text') {
    return textWhere(field, operator, value);
  }

  if (kind === 'name') {
    if (operator === 'isEmpty' || operator === 'isNotEmpty') {
      return { person: { AND: ['firstName', 'lastName'].map(name => textWhere(name, operator, value)) } };
    }

    const negative = operator === 'doesNotContain' || operator === 'doesNotEqual';
    const match = negative ? operator.replace('doesNot', '').toLowerCase() : operator;
    const tokens = typeof value === 'string' ? value.trim().split(/\s+/, 20) : [value];

    const clauses = tokens.map(token => ({
      OR: ['firstName', 'lastName'].map(name => textWhere(name, match, token)),
    }));

    return { person: negative ? { NOT: { AND: clauses } } : { AND: clauses } };
  }

  if (kind === 'number' && Object.hasOwn(numberOperators, operator)) {
    const number = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;

    if (Number.isSafeInteger(number) && number >= -2147483648 && number <= 2147483647) {
      return { [field]: { [numberOperators[operator as keyof typeof numberOperators]]: number } };
    }
  }

  if (kind === 'date' && Object.hasOwn(dateOperators, operator) && typeof value === 'string') {
    const date = new Date(value);

    if (Number.isFinite(date.getTime())) {
      return { [field]: { [dateOperators[operator as keyof typeof dateOperators]]: date } };
    }
  }

  if (Array.isArray(kind)) {
    if (operator === 'isAnyOf' && Array.isArray(value) && value.length <= 50 && value.every(item => kind.includes(item))) {
      return { [field]: { in: value } };
    }

    if ((operator === 'is' || operator === 'not') && kind.includes(value)) {
      return { [field]: { [operator === 'is' ? 'equals' : 'not']: value } };
    }
  }

  throw invalidQuery();
}

export function buildTableQuery(state: TableState, columns: Columns, scope?: Where) {
  if (!state || typeof state !== 'object') {
    throw invalidQuery();
  }

  const {
    page, rowsPerPage, sortOrder, filters, filtersOperator,
  } = state;

  const skip = page * rowsPerPage;

  if (!Number.isInteger(page) || page < 0 || !Number.isInteger(rowsPerPage) || rowsPerPage < 1
    || rowsPerPage > 100 || skip > 2147483647 || !Array.isArray(filters) || filters.length > 20
    || (filtersOperator !== 'or' && filtersOperator !== 'and')) {
    throw invalidQuery();
  }

  const predicates = filters.map(filter => {
    if (!filter || typeof filter.field !== 'string' || typeof filter.operator !== 'string') {
      throw invalidQuery();
    }

    return filterWhere(filter, columns);
  });

  const conditions = scope ? [scope] : [];

  if (predicates.length) {
    conditions.push({ [filtersOperator === 'or' ? 'OR' : 'AND']: predicates });
  }

  const orderBy: Where[] = [];

  if (sortOrder) {
    const { name, direction } = sortOrder;

    if (!Object.hasOwn(columns, name) || (direction !== 'asc' && direction !== 'desc')) {
      throw invalidQuery();
    }

    if (columns[name] === 'name') {
      orderBy.push({ person: { firstName: direction } }, { person: { lastName: direction } });
    } else {
      orderBy.push({ [name]: direction });
    }
  }

  if (sortOrder?.name !== 'id') {
    orderBy.push({ id: 'asc' });
  }

  return {
    where: { AND: conditions },
    orderBy,
    skip,
    take: rowsPerPage,
  };
}

async function getData(
  req: Request<never, unknown, TableRequestBody>,
  prismaModel: PrismaModel,
  where: Where | undefined,
  include: object | undefined,
  columns: Columns,
) {
  const query = buildTableQuery(req.body.state, columns, where);

  const [data, count] = await Promise.all([
    prismaModel.findMany({
      ...query,
      include,
    }),
    prismaModel.count({ where: query.where }),
  ]);

  return {
    data,
    count,
  };
}

export default { getData };
