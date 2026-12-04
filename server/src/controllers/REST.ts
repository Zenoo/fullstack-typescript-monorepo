import type { Database } from '../database.js';
import {
  ExpectedError,
  PrismaInclude,
} from '@fullstack-typescript-monorepo/core';
import { RecordAction, RequestStatus } from '@fullstack-typescript-monorepo/prisma';
import { Request, Response } from 'express';
import { requestTranslations } from '../i18n.js';
import { requireAdmin } from '../utils/auth.js';
import sendError from '../utils/sendError.js';
import TableUtils, {
  type Columns,
  CrudDelegate,
  TableRequestBody,
} from '../utils/TableUtils.js';

type Model = 'user' | 'record' | 'request';

/**
 * Insert a new object in the database
 * @param model
 */
const insert =
  (model: Model) =>
    (prisma: Database) =>
      async (req: Request<never, unknown, unknown>, res: Response) => {
        try {
          await requireAdmin(prisma, req);

          const { body } = req;
          const prismaModel = prisma[model] as unknown as CrudDelegate;

          const object = await prismaModel.create({
            data: body,
          });

          res.json(object);
        } catch (error) {
          sendError(res, error);
        }
      };

/**
 * Get an object from the database
 * @param model
 */
const get =
  (model: Model) =>
    (prisma: Database) =>
      async (
        req: Request<{id: string}, unknown, {include?: PrismaInclude}>,
        res: Response,
      ) => {
        try {
          await requireAdmin(prisma, req);

          const { id } = req.params;
          const { include } = req.body;

          if (!+id) {
            throw new ExpectedError(requestTranslations(req)('noIDProvided'));
          }

          const prismaModel = prisma[model] as unknown as CrudDelegate;

          const object = await prismaModel.findUniqueOrThrow({
            where: { id: +id },
            include,
          });

          res.json(object);
        } catch (error) {
          sendError(res, error);
        }
      };

/**
 * List objects from the database
 * @param model
 */
const list =
  (model: Model) =>
    (prisma: Database) =>
      async (
        req: Request<never, unknown, {include?: PrismaInclude; where?: object}>,
        res: Response,
      ) => {
        try {
          await requireAdmin(prisma, req);

          const { include, where } = req.body;

          const prismaModel = prisma[model] as unknown as CrudDelegate;

          const objects = await prismaModel.findMany({
            where,
            include,
          });

          res.json(objects);
        } catch (error) {
          sendError(res, error);
        }
      };

function csvCell(value: unknown) {
  let text = '';

  if (typeof value === 'string') {
    text = /^[\s]*[=+@-]|^[\t\r\n]/.test(value) ? "'" + value : value;
  } else if (value !== null && value !== undefined) {
    text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  }

  return '"' + text.replaceAll('"', '""') + '"';
}

/** Get all objects from the database as a CSV. */
const getAllAsCsv =
  (model: Model) =>
    (prisma: Database) =>
      async (req: Request, res: Response) => {
        try {
          await requireAdmin(prisma, req);

          const prismaModel = prisma[model] as unknown as CrudDelegate;

          const objects = (await prismaModel.findMany()) as Record<
        string,
        unknown
      >[];

          if (!objects.length) {
            throw new ExpectedError(requestTranslations(req)('nothingToExport'));
          }

          // Create CSV file
          const headers = Object.keys(objects[0]);
          const rows = objects.map(object => headers.map(header => csvCell(object[header])).join(';'));
          const csv = [headers.join(';'), ...rows].join('\r\n');

          // Send CSV file
          res.header('Content-Type', 'text/csv').send(csv);
        } catch (error) {
          sendError(res, error);
        }
      };

/**
 * Get objects for a paginated table
 * @param model
 */
const table =
  (model: Model) =>
    (prisma: Database) =>
      async (req: Request<never, unknown, TableRequestBody>, res: Response) => {
        try {
          await requireAdmin(prisma, req);

          const prismaModel = prisma[model] as unknown as CrudDelegate;

          const columns: Columns = model === 'record'
            ? {
              id: 'number',
              date: 'date',
              action: Object.values(RecordAction),
              object: 'text',
              newValue: 'text',
              authorId: 'number',
            }
            : {
              id: 'number',
              date: 'date',
              status: Object.values(RequestStatus),
            };

          const data = await TableUtils.getData(
            req,
            prismaModel,
            undefined,
            req.body.include,
            columns,
          );

          res.json(data);
        } catch (error) {
          sendError(res, error);
        }
      };

/**
 * Update an object in the database
 * @param model
 */
const update =
  (model: Model) =>
    (prisma: Database) =>
      async (
        req: Request<{id: string}, unknown, {data: object; include: PrismaInclude}>,
        res: Response,
      ) => {
        try {
          await requireAdmin(prisma, req);

          const { id } = req.params;
          const { data, include } = req.body;
          const prismaModel = prisma[model] as unknown as CrudDelegate;

          const updatedObject = await prismaModel.update({
            where: { id: +id },
            data,
            include,
          });

          res.json(updatedObject);
        } catch (error) {
          sendError(res, error);
        }
      };

const deleteObject =
  (model: Model) =>
    (prisma: Database) =>
      async (req: Request, res: Response) => {
        try {
          await requireAdmin(prisma, req);

          const { id } = req.params;
          const prismaModel = prisma[model] as unknown as CrudDelegate;

          await prismaModel.delete({
            where: { id: +id },
          });

          res.send({ success: true });
        } catch (error) {
          sendError(res, error);
        }
      };

const REST = (model: Model) => ({
  insert: insert(model),
  get: get(model),
  list: list(model),
  getAllAsCsv: getAllAsCsv(model),
  table: table(model),
  update: update(model),
  delete: deleteObject(model),
});

export default REST;
