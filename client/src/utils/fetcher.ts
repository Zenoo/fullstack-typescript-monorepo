export type ErrorType = {
  message: string;
  status?: number;
};

type Params = Record<string, string | number | boolean | null | undefined>;

let csrfToken: string | undefined;
let csrfRequest: Promise<string> | undefined;

function getCsrfToken() {
  if (csrfToken) {
    return Promise.resolve(csrfToken);
  }

  csrfRequest ??= fetch('/api/csrf', { headers: { Accept: 'application/json' } })
    .then(async response => {
      if (!response.ok) {
        throw new Error('Could not initialize request protection');
      }

      const { csrfToken: token } = await response.json();

      if (typeof token !== 'string' || !token) {
        throw new Error('Could not initialize request protection');
      }

      csrfToken = token;

      return token;
    })
    .finally(() => {
      csrfRequest = undefined;
    });

  return csrfRequest;
}

export default async function Fetch<ReturnType>(
  path: string,
  data: object = {},
  method = 'GET',
  additionalURLParams: Params = {},
): Promise<ReturnType> {
  const url = new URL(path, window.location.origin);

  if (url.origin !== window.location.origin) {
    throw new Error('API requests must use the current origin');
  }

  const query = method === 'GET' ? {
    ...data,
    ...additionalURLParams,
  } : additionalURLParams;

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  }

  const headers = new Headers({
    Accept: 'application/json, text/csv',
    'Accept-Language': document.documentElement.lang || 'en',
  });

  const user = localStorage.getItem('user');
  const token = localStorage.getItem('token');

  if (user && token) {
    const bytes = new TextEncoder().encode(`${user}:${token}`);

    headers.set('Authorization', `Basic ${btoa(String.fromCharCode(...bytes))}`);
  }

  let body: BodyInit | undefined;
  const needsCsrf = !['GET', 'HEAD', 'OPTIONS'].includes(method);

  if (needsCsrf) {
    if (data instanceof FormData || data instanceof Blob) {
      body = data;
    } else {
      headers.set('Content-Type', 'application/json');
      body = JSON.stringify(data);
    }
  }

  // Retry only when the server confirms CSRF rejected the request before the handler ran.
  for (let attempt = 0; ; attempt++) {
    const sentToken = needsCsrf ? await getCsrfToken() : undefined;

    if (sentToken) {
      headers.set('X-CSRF-Token', sentToken);
    }

    const response = await fetch(url, {
      headers,
      method,
      body,
    });

    const type = response.headers.get('content-type') ?? '';

    if (response.ok && type.includes('text/csv')) {
      return await response.blob() as ReturnType;
    }

    if (response.status === 204) {
      return undefined as ReturnType;
    }

    const result = type.includes('application/json') ? await response.json() : await response.text();

    if (response.ok) {
      return result as ReturnType;
    }

    if (sentToken && attempt === 0 && response.status === 403 && result?.code === 'INVALID_CSRF_TOKEN') {
      if (csrfToken === sentToken) {
        csrfToken = undefined;
      }

      continue;
    }

    const fallback = response.statusText || 'Request failed';
    const message = typeof result?.message === 'string' ? result.message : fallback;

    throw {
      message,
      status: response.status,
    } satisfies ErrorType;
  }
}
