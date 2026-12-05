import type { JSX } from '@solidjs/web';
import { navRoutes } from '../site';
import type { Route } from '../site';

interface Group {
  title: string;
  routes: Route[];
}

function getGroups(): Group[] {
  const docs: Route[] = [];
  const tools: Route[] = [];
  for (const route of navRoutes) {
    if (route.doc === undefined) {
      tools.push(route);
    } else {
      docs.push(route);
    }
  }
  return [
    { title: 'Docs', routes: docs },
    { title: 'Tools', routes: tools },
  ];
}

const groups = getGroups();

/** The docs pages in groups, as links with the current one marked. */
export function DocsNav(props: { current: Route }): JSX.Element {
  return (
    <>
      <solid:for each={groups}>
        {(group: Group) => (
          <div class="sidebar-group">
            <p class="sidebar-label">{group.title}</p>
            <ul class="sidebar-list">
              <solid:for each={group.routes}>
                {(item: Route) => (
                  <li>
                    <a
                      href={item.path}
                      aria-current={item.path === props.current.path ? 'page' : undefined}
                    >
                      {item.nav}
                    </a>
                  </li>
                )}
              </solid:for>
            </ul>
          </div>
        )}
      </solid:for>
    </>
  );
}
