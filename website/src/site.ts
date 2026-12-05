import routes from './routes.json';

export interface Route {
  path: string;
  title: string;
  description: string;
  nav?: string;
  doc?: string;
}

export const routeList: Route[] = routes;

/** The routes that appear in the docs sidebar, in order. */
export const navRoutes: Route[] = [];
for (const route of routeList) {
  if (route.nav !== undefined) {
    navRoutes.push(route);
  }
}

/** The docs pages, which have a Markdown file. */
export const docRoutes: Route[] = [];
for (const route of routeList) {
  if (route.doc !== undefined) {
    docRoutes.push(route);
  }
}

export const DOCS_HOME = '/docs/getting-started';

export const REPO_URL = 'https://github.com/lxsmnsyc/solid-labels';

// Link previews and canonical links need absolute URLs. `SITE_URL` overrides
// the production address, for a preview or another host.
const DEFAULT_ORIGIN = 'https://solid-labels.pages.dev';

export function getOrigin(): string {
  const fromEnv = typeof process === 'undefined' ? undefined : process.env.SITE_URL;
  if (fromEnv === undefined || fromEnv === '') {
    return DEFAULT_ORIGIN;
  }
  return fromEnv.startsWith('http') ? fromEnv : `https://${fromEnv}`;
}

export function findRoute(pathname: string): Route | undefined {
  const clean = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  for (const route of routeList) {
    if (route.path === clean) {
      return route;
    }
  }
  return undefined;
}

export const NOT_FOUND: Route = {
  path: '/404',
  title: 'Not found',
  description: 'This page does not exist.',
};
