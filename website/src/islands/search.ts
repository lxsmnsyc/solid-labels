// The docs search. The shell script loads this module the first time search
// opens, so no page pays for minisearch or the index before then. The dialog
// is a native modal one: the browser traps focus, closes it on Esc and returns
// focus to the control that opened it.
import type MiniSearch from 'minisearch';
import { getIconMarkup } from '../lib/icons';
import type { IconName } from '../lib/icons';

interface Result {
  id: string;
  href: string;
  page: string;
  heading: string;
  text: string;
}

interface Item {
  id: string;
  href: string;
  title: string;
  path: string;
  section: boolean;
}

const MAX_RESULTS = 12;
const SNIPPET_LENGTH = 110;
const REGEXP_SPECIALS = /[.*+?^${}()|[\]\\]/g;
// `$signal` must match a search for "signal", so `$` splits words.
const NON_WORD = /[^\p{L}\p{N}_]+/u;

let loading: Promise<{ index: MiniSearch<Result>; pages: Result[] }> | undefined;

// The index and the search library load the first time search opens.
async function loadIndex(): Promise<{ index: MiniSearch<Result>; pages: Result[] }> {
  loading ??= Promise.all([import('minisearch'), import('virtual:search-index')]).then(
    ([{ default: MiniSearchClass }, { default: entries }]) => {
      const index = new MiniSearchClass<Result>({
        idField: 'id',
        fields: ['heading', 'page', 'text'],
        storeFields: ['href', 'page', 'heading', 'text'],
        tokenize: (text) => text.split(NON_WORD),
        searchOptions: {
          boost: { heading: 4, page: 2 },
          prefix: true,
          fuzzy: 0.2,
          tokenize: (text) => text.split(NON_WORD),
        },
      });
      index.addAll(entries);
      const pages: Result[] = [];
      for (const entry of entries) {
        if (!isSection(entry)) {
          pages.push(entry);
        }
      }
      return { index, pages };
    },
  );
  return loading;
}

function isSection(result: { id: string }): boolean {
  return result.id.includes('#');
}

function makeSnippet(text: string, query: string): string {
  const words = query.trim().split(NON_WORD);
  const term = (words.find((word) => word !== '') ?? '').toLowerCase();
  const at = term === '' ? -1 : text.toLowerCase().indexOf(term);
  const start = Math.max(0, at - 30);
  const end = start + SNIPPET_LENGTH;
  return (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
}

/** Wraps the words of the query in `<mark>`. */
function appendMarked(parent: HTMLElement, text: string, query: string): void {
  const words: string[] = [];
  for (const word of query.trim().split(NON_WORD)) {
    if (word !== '') {
      words.push(word.replace(REGEXP_SPECIALS, '\\$&'));
    }
  }
  if (words.length === 0) {
    parent.append(text);
    return;
  }
  // With one capture group, the odd parts are the matches.
  const parts = text.split(new RegExp(`(${words.join('|')})`, 'i'));
  for (const [at, part] of parts.entries()) {
    if (at % 2 === 1) {
      const mark = document.createElement('mark');
      mark.textContent = part;
      parent.append(mark);
    } else {
      parent.append(part);
    }
  }
}

function createIcon(name: IconName): Element {
  const holder = document.createElement('span');
  holder.innerHTML = getIconMarkup(name);
  return holder.firstElementChild ?? holder;
}

function createFoot(): HTMLElement {
  const foot = document.createElement('div');
  foot.className = 'search-foot';
  foot.setAttribute('aria-hidden', 'true');
  foot.innerHTML =
    `<span>${getIconMarkup('arrow-up-down')} Navigate</span>` +
    `<span>${getIconMarkup('corner-down-left')} Open</span>` +
    `<span><span class="kbd">Esc</span> Close</span>`;
  return foot;
}

interface Search {
  dialog: HTMLDialogElement;
  open: (opener: HTMLElement | null) => void;
}

let search: Search | undefined;

function createSearch(): Search {
  const dialog = document.createElement('dialog');
  dialog.className = 'layer';
  dialog.dataset.layer = 'search';
  dialog.setAttribute('aria-label', 'Search the docs');

  const panel = document.createElement('div');
  panel.className = 'search-dialog';

  // The input row: icon, a combobox input and a close button.
  const inputRow = document.createElement('div');
  inputRow.className = 'search-input';
  const input = document.createElement('input');
  input.type = 'text';
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-expanded', 'true');
  input.setAttribute('aria-controls', 'search-results');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-label', 'Search the docs');
  input.placeholder = 'Search the docs';
  input.autocomplete = 'off';
  input.autocapitalize = 'off';
  input.spellcheck = false;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'icon-button';
  close.dataset.size = 'sm';
  close.setAttribute('aria-label', 'Close search');
  close.title = 'Close search';
  close.append(createIcon('x'));
  inputRow.append(createIcon('search'), input, close);

  // The results: one accent thumb glides to the selected row.
  const list = document.createElement('ul');
  list.className = 'search-results';
  list.id = 'search-results';
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', 'Results');

  panel.append(inputRow, list, createFoot());
  dialog.append(panel);
  document.body.append(dialog);

  let items: Item[] = [];
  let active = 0;
  let query = '';
  let data: { index: MiniSearch<Result>; pages: Result[] } | undefined;

  function placeThumb(): void {
    let thumb = list.querySelector<HTMLElement>(':scope > .seg-thumb');
    if (thumb === null) {
      thumb = document.createElement('li');
      thumb.className = 'seg-thumb';
      thumb.setAttribute('role', 'presentation');
      thumb.setAttribute('aria-hidden', 'true');
      list.prepend(thumb);
    }
    const option = document.getElementById(`search-option-${active}`);
    if (option === null) {
      thumb.style.opacity = '0';
      input.removeAttribute('aria-activedescendant');
      return;
    }
    thumb.style.opacity = '';
    input.setAttribute('aria-activedescendant', option.id);
    list.style.setProperty('--seg-x', `${option.offsetLeft}px`);
    list.style.setProperty('--seg-y', `${option.offsetTop}px`);
    list.style.setProperty('--seg-w', `${option.offsetWidth}px`);
    list.style.setProperty('--seg-h', `${option.offsetHeight}px`);
    option.scrollIntoView({ block: 'nearest' });
    // The transition starts after the first frame, so the thumb does not slide in from the corner.
    requestAnimationFrame(() => {
      list.setAttribute('data-ready', '');
    });
  }

  function setActive(next: number): void {
    active = next;
    for (const [at, option] of list.querySelectorAll('[role="option"]').entries()) {
      option.setAttribute('aria-selected', String(at === active));
    }
    placeThumb();
  }

  function go(item: Item | undefined): void {
    if (item !== undefined) {
      window.location.assign(item.href);
    }
  }

  function getItems(): Item[] {
    const trimmed = query.trim();
    const found: Item[] = [];
    if (data === undefined) {
      return found;
    }
    // No query: the docs pages, in order.
    if (trimmed === '') {
      for (const page of data.pages) {
        found.push({
          id: page.id,
          href: page.href,
          title: page.heading,
          path: makeSnippet(page.text, ''),
          section: false,
        });
      }
      return found;
    }
    // MiniSearch types the stored fields as any. They match Result.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    const results = (data.index.search(trimmed) as unknown as Result[]).slice(0, MAX_RESULTS);
    for (const result of results) {
      const snippet = makeSnippet(result.text, trimmed);
      found.push({
        id: result.id,
        href: result.href,
        title: result.heading,
        path: isSection(result) ? `${result.page} · ${snippet}` : snippet,
        section: isSection(result),
      });
    }
    return found;
  }

  function bindRow(row: HTMLElement, at: number, item: Item): void {
    row.addEventListener('pointermove', () => {
      if (active !== at) {
        setActive(at);
      }
    });
    row.addEventListener('click', () => {
      go(item);
    });
  }

  function render(): void {
    items = getItems();
    list.replaceChildren();
    const trimmed = query.trim();

    // A group title says what the rows are before any search.
    if (trimmed === '' && items.length > 0) {
      const group = document.createElement('li');
      group.className = 'search-group';
      group.setAttribute('role', 'presentation');
      group.textContent = 'Pages';
      list.append(group);
    }

    for (const [at, item] of items.entries()) {
      const row = document.createElement('li');
      row.className = 'search-result';
      row.id = `search-option-${at}`;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', String(at === active));

      const body = document.createElement('span');
      body.className = 'search-result-body';
      const title = document.createElement('span');
      title.className = 'search-result-title';
      appendMarked(title, item.title, query);
      const path = document.createElement('span');
      path.className = 'search-result-path';
      appendMarked(path, item.path, query);
      body.append(title, path);

      const enter = document.createElement('span');
      enter.className = 'kbd';
      enter.setAttribute('aria-hidden', 'true');
      enter.append(createIcon('corner-down-left'));

      row.append(createIcon(item.section ? 'hash' : 'file-text'), body, enter);
      bindRow(row, at, item);
      list.append(row);
    }

    if (trimmed !== '' && items.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'search-empty';
      empty.setAttribute('role', 'presentation');
      empty.textContent = data === undefined ? 'Loading the index' : `No results for “${trimmed}”`;
      list.append(empty);
    }
    placeThumb();
  }

  function move(step: number): void {
    if (items.length > 0) {
      setActive((active + step + items.length) % items.length);
    }
  }

  input.addEventListener('input', () => {
    query = input.value;
    active = 0;
    render();
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      move(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      move(-1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      go(items[active]);
    }
  });
  close.addEventListener('click', () => {
    dialog.close();
  });
  // A click on the scrim, outside the panel, closes the dialog.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
  dialog.addEventListener('close', () => {
    query = '';
    input.value = '';
    active = 0;
  });

  function open(opener: HTMLElement | null): void {
    if (dialog.open) {
      dialog.close();
      return;
    }
    // The opener gets focus back on close, even when a key opened the dialog.
    opener?.focus();
    active = 0;
    dialog.showModal();
    render();
    loadIndex().then((loaded) => {
      data = loaded;
      render();
    }, reportError);
  }

  return { dialog, open };
}

/** Opens the search dialog, or closes it when it is open. */
export function openSearch(opener: HTMLElement | null): void {
  search ??= createSearch();
  search.open(opener);
}
