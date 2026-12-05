import type { JSX } from '@solidjs/web';
import { version } from '../../../packages/core/package.json';
import { DOCS_HOME, REPO_URL } from '../site';
import type { Route } from '../site';
import { DocsNav } from './DocsNav';
import { Icon } from './Icon';

/** The mark of the favicon: a rounded square with a dollar sign. */
function LogoMark(): JSX.Element {
  return (
    <svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" />
      <text x="16" y="22.5" text-anchor="middle">
        $
      </text>
    </svg>
  );
}

function Header(props: { route: Route }): JSX.Element {
  return (
    <header class="site-header">
      <div class="site-header-inner">
        <button
          type="button"
          class="icon-button menu-button needs-js"
          data-menu
          aria-label="Open navigation"
          title="Open navigation"
          aria-expanded="false"
          aria-controls="drawer"
        >
          <Icon name="menu" />
        </button>
        <a class="wordmark" href="/">
          <LogoMark />
          solid-labels
          <span class="wordmark-version">v{version}</span>
        </a>
        <div class="site-header-slot">
          <button
            type="button"
            class="search-trigger needs-js"
            data-search
            aria-label="Search the docs"
            title="Search the docs"
            aria-keyshortcuts="Control+K Meta+K /"
          >
            <Icon name="search" />
            <span>Search the docs</span>
            <kbd data-search-key>Ctrl K</kbd>
          </button>
        </div>
        <nav class="site-nav pills" aria-label="Main">
          <a
            class="pill"
            href={DOCS_HOME}
            aria-current={props.route.path.startsWith('/docs/') ? 'page' : undefined}
          >
            Docs
          </a>
          <a
            class="pill"
            href="/repl"
            aria-current={props.route.path === '/repl' ? 'page' : undefined}
          >
            REPL
          </a>
          <a
            class="pill icon-pill"
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="solid-labels on GitHub"
            title="solid-labels on GitHub"
          >
            <Icon name="github" />
          </a>
          <button
            type="button"
            class="pill icon-pill theme-toggle needs-js"
            data-theme-toggle
            aria-label="Switch theme"
            title="Switch theme"
          >
            <Icon name="sun" class="icon-sun" />
            <Icon name="moon" class="icon-moon" />
          </button>
        </nav>
      </div>
    </header>
  );
}

// The site links and the docs pages on small screens, in a tile that slides
// from the left. The script opens it as a modal dialog.
function Drawer(props: { route: Route }): JSX.Element {
  return (
    <dialog class="layer" data-layer="drawer" id="drawer" aria-label="Navigation">
      <div class="drawer">
        <div class="drawer-head">
          <a class="wordmark" href="/">
            <LogoMark />
            solid-labels
          </a>
          <button
            type="button"
            class="icon-button"
            data-drawer-close
            aria-label="Close navigation"
            title="Close navigation"
          >
            <Icon name="x" />
          </button>
        </div>
        <nav class="drawer-links" aria-label="Site">
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
            <Icon name="github" /> GitHub
          </a>
        </nav>
        <nav aria-label="Docs">
          <DocsNav current={props.route} />
        </nav>
      </div>
    </dialog>
  );
}

export function Layout(props: { route: Route; children: JSX.Element }): JSX.Element {
  return (
    <>
      <a class="skip" href="#main">
        Skip to content
      </a>
      <Header route={props.route} />
      <Drawer route={props.route} />
      <main id="main">{props.children}</main>
      <footer class="site-footer">
        <span>MIT license · lxsmnsyc</span>
        <nav aria-label="Footer">
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <a
            href="https://www.npmjs.com/package/solid-labels"
            target="_blank"
            rel="noopener noreferrer"
          >
            npm
          </a>
          <a href={`${REPO_URL}/releases`} target="_blank" rel="noopener noreferrer">
            Changelog
          </a>
        </nav>
      </footer>
    </>
  );
}
