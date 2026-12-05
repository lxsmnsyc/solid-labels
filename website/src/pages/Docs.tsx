import type { JSX } from '@solidjs/web';
import { DocsNav } from '../components/DocsNav';
import { Icon } from '../components/Icon';
import { renderDocument } from '../content/render';
import { REPO_URL, docRoutes } from '../site';
import type { Route } from '../site';

function findNeighbor(route: Route, step: number): Route | undefined {
  for (let i = 0; i < docRoutes.length; i++) {
    if (docRoutes[i].path === route.path) {
      return docRoutes[i + step];
    }
  }
  return undefined;
}

export default function Docs(props: { route: Route }): JSX.Element {
  const doc = renderDocument(props.route.doc ?? '');
  const previous = findNeighbor(props.route, -1);
  const next = findNeighbor(props.route, 1);
  const editHref = `${REPO_URL}/edit/main/website/content/${props.route.doc ?? ''}.md`;

  // The table of contents needs at least two sections to be worth it.
  let sections = 0;
  for (const heading of doc.headings) {
    if (heading.depth === 2) {
      sections += 1;
    }
  }

  return (
    <div class="docs">
      <nav class="docs-sidebar" aria-label="Docs">
        <DocsNav current={props.route} />
      </nav>
      <article class="docs-main">
        <div class="doc-head-meta">
          <p class="crumb">Docs</p>
          <a class="edit-link" href={editHref} target="_blank" rel="noopener noreferrer">
            <Icon name="github" />
            Edit this page
          </a>
        </div>
        <div class="prose" innerHTML={doc.html} />
        <nav class="pager" aria-label="Pages">
          <Show when={previous}>
            {(target) => (
              <a href={target().path} rel="prev">
                <span class="pager-dir">Previous</span>
                {target().nav}
              </a>
            )}
          </Show>
          <Show when={next}>
            {(target) => (
              <a href={target().path} rel="next">
                <span class="pager-dir">Next</span>
                {target().nav}
              </a>
            )}
          </Show>
        </nav>
      </article>
      <Show when={sections >= 2}>
        <nav class="docs-toc" aria-label="On this page">
          <p class="toc-label">On this page</p>
          <ul class="toc-list">
            <solid:for each={doc.headings}>
              {(heading: { depth: number; id: string; text: string }) => (
                <li class={heading.depth === 3 ? 'toc-sub' : undefined}>
                  <a href={`#${heading.id}`}>{heading.text}</a>
                </li>
              )}
            </solid:for>
          </ul>
        </nav>
      </Show>
    </div>
  );
}
