// Runs in the browser before hydration. Pages are static HTML, so the work
// here is small: a few behaviors that attach to markup the server rendered.
import { onPackageManagerClick, syncPackageManagerButtons } from './lib/package-manager';
import { copyText, getTheme, placeThumb, placeThumbs, setTheme, watchThumbs } from './lib/ui';

function setupTheme(): void {
  const button = document.querySelector<HTMLElement>('[data-theme-toggle]');
  if (button === null) {
    return;
  }

  // The button names the theme it switches to.
  function updateLabel(): void {
    const label = getTheme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    button?.setAttribute('aria-label', label);
    button?.setAttribute('title', label);
  }
  updateLabel();
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', updateLabel);

  button.addEventListener('click', () => {
    setTheme(getTheme() === 'dark' ? 'light' : 'dark');
    updateLabel();
  });
}

// One listener handles every copy button, including the ones in Markdown.
function setupCopy(): void {
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }
    const button = event.target.closest<HTMLButtonElement>('[data-copy]');
    if (button === null) {
      return;
    }
    // A button can name its text, such as an install command without the prompt.
    // An editable source copies what the reader typed.
    const block = button.closest('.code-block');
    const text =
      button.dataset.copyText ??
      block?.querySelector('textarea')?.value ??
      block?.querySelector('pre')?.textContent;
    if (text !== undefined && text !== '') {
      copyText(button, text);
    }
  });
}

// Marks the entry of the table of contents for the section being read.
function setupContents(): void {
  const byId = new Map<string, HTMLAnchorElement>();
  for (const link of document.querySelectorAll<HTMLAnchorElement>('.docs-toc a')) {
    byId.set(link.hash.slice(1), link);
  }
  if (byId.size === 0) {
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          continue;
        }
        for (const link of byId.values()) {
          link.removeAttribute('aria-current');
        }
        byId.get(entry.target.id)?.setAttribute('aria-current', 'true');
      }
    },
    { rootMargin: '-80px 0px -65% 0px' },
  );
  for (const id of byId.keys()) {
    const heading = document.getElementById(id);
    if (heading !== null) {
      observer.observe(heading);
    }
  }
}

// Search opens from the header button, Cmd or Ctrl and K, and the slash key.
// The dialog, minisearch and the index load the first time it opens.
function setupSearch(): void {
  let loading: Promise<{ openSearch: (opener: HTMLElement | null) => void }> | undefined;

  function open(opener: HTMLElement | null): void {
    loading ??= import('./islands/search');
    loading.then((module) => {
      module.openSearch(opener);
    }, reportError);
  }

  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  for (const key of document.querySelectorAll('[data-search-key]')) {
    key.textContent = mac ? '⌘K' : 'Ctrl K';
  }
  for (const trigger of document.querySelectorAll<HTMLElement>('[data-search]')) {
    trigger.addEventListener('click', () => {
      open(trigger);
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented) {
      return;
    }
    const target = event.target;
    const typing =
      target instanceof HTMLElement &&
      (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      open(null);
    } else if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      open(null);
    }
  });
}

// The docs sidebar in a drawer on small screens. It is a modal dialog, so the
// browser traps focus, closes it on Esc and returns focus to the menu button.
function setupDrawer(): void {
  const drawer = document.querySelector<HTMLDialogElement>('#drawer');
  const menu = document.querySelector<HTMLElement>('[data-menu]');
  if (drawer === null || menu === null) {
    return;
  }

  menu.addEventListener('click', () => {
    drawer.showModal();
    menu.setAttribute('aria-expanded', 'true');
  });
  drawer.addEventListener('close', () => {
    menu.setAttribute('aria-expanded', 'false');
  });
  drawer.addEventListener('click', (event) => {
    // A click on the scrim, outside the tile, or on a close button.
    const closing =
      event.target === drawer ||
      (event.target instanceof Element && event.target.closest('[data-drawer-close]') !== null);
    if (closing) {
      drawer.close();
    }
  });
  // The drawer has no use once the sidebar is back in the page.
  window.matchMedia('(min-width: 48rem)').addEventListener('change', (event) => {
    if (event.matches && drawer.open) {
      drawer.close();
    }
  });
}

// The examples in the home page hero: one tab per example.
function setupDemoTabs(): void {
  const group = document.querySelector<HTMLElement>('[data-demo-tabs]');
  if (group === null) {
    return;
  }
  const tablist = group;
  const tabs = [...group.querySelectorAll<HTMLButtonElement>('[role="tab"]')];

  function pick(selected: HTMLButtonElement): void {
    for (const tab of tabs) {
      const on = tab === selected;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(tab.getAttribute('aria-controls') ?? '');
      if (panel !== null) {
        panel.hidden = !on;
      }
    }
    placeThumb(tablist);
  }

  group.addEventListener('click', (event) => {
    const tab = event.target instanceof Element ? event.target.closest('[role="tab"]') : null;
    if (tab instanceof HTMLButtonElement) {
      pick(tab);
    }
  });
  group.addEventListener('keydown', (event) => {
    let at = -1;
    for (const [index, tab] of tabs.entries()) {
      if (tab === document.activeElement) {
        at = index;
      }
    }
    if (at < 0) {
      return;
    }
    const steps: Record<string, number | undefined> = { ArrowRight: 1, ArrowLeft: -1 };
    let next: HTMLButtonElement | undefined;
    if (event.key === 'Home') {
      next = tabs[0];
    } else if (event.key === 'End') {
      next = tabs.at(-1);
    } else if (steps[event.key] !== undefined) {
      next = tabs[(at + (steps[event.key] ?? 0) + tabs.length) % tabs.length];
    }
    if (next !== undefined) {
      event.preventDefault();
      pick(next);
      next.focus();
    }
  });
}

function start(): void {
  syncPackageManagerButtons();
  document.addEventListener('click', (event) => {
    onPackageManagerClick(event);
    // The pick changes which group member is selected, so the thumbs follow.
    placeThumbs();
  });
  setupTheme();
  setupCopy();
  setupContents();
  setupSearch();
  setupDrawer();
  setupDemoTabs();
  placeThumbs();
  watchThumbs();

  // Editable examples load their script and compiler on the first focus.
  if (document.querySelector('[data-live]') !== null) {
    // The textarea carries the source now, so screen readers skip the highlighted copy.
    for (const pre of document.querySelectorAll('.code-block.live pre')) {
      pre.setAttribute('aria-hidden', 'true');
    }
    let live: Promise<unknown> | undefined;
    document.addEventListener('focusin', (event) => {
      if (
        event.target instanceof HTMLTextAreaElement &&
        event.target.matches('[data-live-input]')
      ) {
        live ??= import('./islands/live').catch(reportError);
      }
    });
  }

  // The REPL loads its compilers only on its own page.
  if (document.querySelector('[data-island="repl"]') !== null) {
    import('./islands/repl').catch(reportError);
  }
}

// The entry script is async, so the page may still be parsing.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start);
} else {
  start();
}
