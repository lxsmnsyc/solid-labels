// Server only. Turns the Markdown files in `website/content` into HTML while the
// site is prerendered. A fence tagged `ctf` is compiled with the real compiler,
// so the output beside each example cannot drift from what solid-labels emits.
import { compile } from 'solid-labels/compiler';
import { Marked } from 'marked';
import type { Tokens } from 'marked';
import {
  ACCESSOR_CTF,
  ARROW_CTF,
  AUTO_ALIAS,
  COMPONENTS,
  NAMESPACE_COMPONENTS,
} from '../../../packages/core/compiler/registry';
import { escapeHtml, highlight } from '../lib/highlight';
import { getCopyMarkup, getIconMarkup } from '../lib/icons';
import { ADD_COMMANDS, PACKAGE_MANAGERS, parseNpmInstall } from '../lib/package-manager';
import { createSlugger, plainHeading } from '../lib/slug';

const sources: Record<string, string | undefined> = import.meta.glob<string>('../../content/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

export interface Heading {
  depth: number;
  id: string;
  text: string;
}

export interface Document {
  title: string;
  html: string;
  headings: Heading[];
}

/** A code well with the language in its top band and a copy button. */
export function renderCode(code: string, extraClass = '', plain = false, lang = ''): string {
  const trimmed = code.replace(/\n$/, '');
  const body = plain ? escapeHtml(trimmed) : highlight(trimmed);
  const label = lang === '' ? '' : `<span class="code-lang">${escapeHtml(lang)}</span>`;
  return (
    `<div class="code-block ${extraClass}">${label}<pre tabindex="0"><code>${body}</code></pre>` +
    `<button type="button" class="code-copy" data-copy aria-label="Copy">${getCopyMarkup()}</button></div>`
  );
}

/**
 * An install command with a package manager picker above it. One command per
 * manager is rendered, and the stylesheet shows the chosen one. Prerendered
 * buttons mark npm. The boot script and the client fix that before paint.
 */
export function renderInstall(args: string): string {
  let picker = '<div class="pills" data-thumb role="group" aria-label="Package manager">';
  let commands = '';
  for (const manager of PACKAGE_MANAGERS) {
    const command = escapeHtml(`${ADD_COMMANDS[manager]} ${args}`);
    picker +=
      `<button type="button" class="pill" data-pm-option="${manager}" ` +
      `aria-pressed="${manager === 'npm'}">${manager}</button>`;
    // Each word is one unbreakable span, so a narrow tile wraps the command at
    // its spaces and never inside a package name.
    let words = '';
    for (const word of command.split(' ')) {
      words += `${words === '' ? '' : ' '}<span class="install-word">${word}</span>`;
    }
    commands +=
      `<div class="install-line" data-pm-command="${manager}"><code>` +
      `<span class="install-prompt" aria-hidden="true">$ </span>${words}</code>` +
      `<button type="button" class="code-copy" data-copy data-copy-text="${command}" ` +
      `aria-label="Copy">${getCopyMarkup()}</button></div>`;
  }
  return `<div class="install">${picker}</div>${commands}</div>`;
}

function compileSnippet(source: string, file: string, dev: boolean): string {
  const output = compile(file, source, { dev });
  if (output === null) {
    throw new Error(`The ctf example compiles to nothing:\n${source}`);
  }
  return output.code;
}

/** The production output for a source, so a page can show what the compiler emits. */
export function compileExample(source: string): string {
  return compileSnippet(source, 'example.tsx', false);
}

// Compile-time functions with their own transform, not listed in the registry.
const CORE_CTF = [
  '$signal',
  '$memo',
  '$',
  '$effect',
  '$destructure',
  '$component',
  '$getter',
  '$setter',
  '$property',
  '$refSignal',
  '$refMemo',
  '$derefSignal',
  '$derefMemo',
  '$get',
  '$set',
];

const CTF_FENCE = /^```ctf [a-z]+\n([\s\S]*?)^```/gm;

/** The source of every compiled example in a Markdown file. */
function readExamples(markdown: string): string {
  let examples = '';
  for (const match of markdown.matchAll(CTF_FENCE)) {
    examples += `${match[1]}\n`;
  }
  return examples;
}

let coverageChecked = false;

/**
 * Fails the build when the compiler knows a compile-time function, component
 * or `solid:` element that has no compiled example. A mention in prose does
 * not count, only a `ctf` fence does.
 */
function assertCoverage(): void {
  if (coverageChecked) {
    return;
  }
  coverageChecked = true;

  const reference = readExamples(sources['../../content/ctf.md'] ?? '');
  const namespace = readExamples(sources['../../content/namespace.md'] ?? '');
  const missing: string[] = [];

  const names = [
    ...CORE_CTF,
    ...Object.keys(AUTO_ALIAS),
    ...Object.keys(ARROW_CTF),
    ...Object.keys(ACCESSOR_CTF),
  ];
  for (const name of names) {
    // A name counts when it is a whole identifier, so `$` does not match `$signal`.
    const pattern = new RegExp(`(?<![\\w$])${name.replace(/\$/g, '\\$')}(?![\\w$])`);
    if (!pattern.test(reference)) {
      missing.push(name);
    }
  }
  // A component counts as a JSX tag or as a call or reference in code.
  for (const name of Object.keys(COMPONENTS)) {
    if (!new RegExp(`<${name}[\\s/>]`).test(reference)) {
      missing.push(name);
    }
  }
  for (const name of Object.keys(NAMESPACE_COMPONENTS)) {
    if (!namespace.includes(`<solid:${name}`)) {
      missing.push(`solid:${name}`);
    }
  }

  if (missing.length > 0) {
    throw new Error(`The docs have no compiled example for: ${missing.join(', ')}`);
  }
}

let pairCount = 0;

/**
 * The source of a pair, editable in place. A transparent textarea lies over
 * the highlighted code, and `src/islands/live.ts` recompiles the output beside
 * it as you type. Without scripts the textarea is hidden.
 */
function renderLiveSource(source: string): string {
  const trimmed = source.replace(/\n$/, '');
  return (
    `<div class="code-block live"><pre><code>${highlight(trimmed)}\n</code></pre>` +
    `<textarea data-live-input spellcheck="false" autocapitalize="off" autocomplete="off" ` +
    `aria-label="Example source, editable">${escapeHtml(trimmed)}</textarea>` +
    `<button type="button" class="code-copy" data-copy aria-label="Copy">${getCopyMarkup()}</button></div>`
  );
}

/**
 * A source and its compiled output side by side. When the dev build differs,
 * a radio switch picks the build. The switch works without scripts, and the
 * source is editable when scripts run.
 */
export function renderPair(source: string, lang: string): string {
  pairCount += 1;
  const file = lang === 'jsx' ? 'example.jsx' : 'example.tsx';
  const prod = compileSnippet(source, file, false);
  const dev = compileSnippet(source, file, true);
  const differs = prod !== dev;
  const name = `build-${pairCount}`;

  let head = '<span class="pane-label">Solid gets</span>';
  if (differs) {
    head +=
      `<span class="builds" role="radiogroup" aria-label="Build">` +
      `<input type="radio" name="${name}" id="${name}-prod" value="prod" checked>` +
      `<label for="${name}-prod">prod</label>` +
      `<input type="radio" name="${name}" id="${name}-dev" value="dev">` +
      `<label for="${name}-dev">dev</label></span>`;
  }
  let out = renderCode(prod, 'out-prod');
  if (differs) {
    out += renderCode(dev, 'out-dev');
  }
  out += `<p class="live-problem" role="alert" hidden>${getIconMarkup('circle-alert')}<span></span></p>`;

  // Both panes have a head row of the same height, so the code blocks line up.
  return (
    `<figure class="pair" data-live="${file}">` +
    `<div class="pane pane-src" role="group" aria-label="Source">` +
    `<div class="pane-head"><span class="pane-label">You write</span>` +
    `<span class="live-hint">${getIconMarkup('pencil')}Editable</span>` +
    `<button type="button" class="pane-action" data-live-reset hidden>${getIconMarkup('rotate-ccw')}Reset</button>` +
    `</div>${renderLiveSource(source)}</div>` +
    `<div class="pane pane-out" role="group" aria-label="Compiled output">` +
    `<div class="pane-head">${head}</div>${out}</div>` +
    `</figure>`
  );
}

function createMarked(headings: Heading[]): Marked {
  const slug = createSlugger();
  return new Marked({
    gfm: true,
    renderer: {
      heading(token: Tokens.Heading): string {
        const text = plainHeading(token.text);
        const id = slug(text);
        if (token.depth === 2 || token.depth === 3) {
          headings.push({ depth: token.depth, id, text });
        }
        const inner = this.parser.parseInline(token.tokens);
        const anchor =
          token.depth === 1
            ? ''
            : `<a class="heading-anchor" href="#${id}" aria-label="Link to this section">#</a>`;
        return `<h${token.depth} id="${id}">${anchor}${inner}</h${token.depth}>\n`;
      },
      code(token: Tokens.Code): string {
        const [kind, lang = 'tsx'] = (token.lang ?? '').split(/\s+/);
        if (kind === 'ctf') {
          return renderPair(token.text, lang);
        }
        if (kind === 'sh' || kind === 'bash') {
          const args = parseNpmInstall(token.text);
          if (args !== undefined) {
            return renderInstall(args);
          }
          return renderCode(token.text, 'shell', true, 'sh');
        }
        return renderCode(token.text, '', false, kind);
      },
      blockquote(token: Tokens.Blockquote): string {
        const inner = this.parser.parse(token.tokens);
        return `<div class="callout" role="note">${getIconMarkup('info', 'icon-lg')}<div>${inner}</div></div>\n`;
      },
      codespan(token: Tokens.Codespan): string {
        return `<code>${highlight(token.text)}</code>`;
      },
      link(token: Tokens.Link): string {
        const inner = this.parser.parseInline(token.tokens);
        const external = /^https?:/.test(token.href);
        const attrs = external ? ' rel="noreferrer"' : '';
        return `<a href="${escapeHtml(token.href)}"${attrs}>${inner}</a>`;
      },
    },
  });
}

const rendered = new Map<string, Document>();

/** Renders `website/content/<name>.md`. The result is cached for the build. */
export function renderDocument(name: string): Document {
  const cached = rendered.get(name);
  if (cached !== undefined) {
    return cached;
  }

  const source = sources[`../../content/${name}.md`];
  if (source === undefined) {
    throw new Error(`Missing content file: ${name}.md`);
  }

  assertCoverage();

  const headings: Heading[] = [];
  const marked = createMarked(headings);
  // A table scrolls on its own on a narrow screen.
  const html = marked
    .parse(source, { async: false })
    .replaceAll('<table>', '<div class="table-scroll"><table class="table">')
    .replaceAll('</table>', '</table></div>');

  // The first `# Heading` is the page title and is not part of the table of contents.
  const titleMatch = /^#\s+(.+)$/m.exec(source);
  const document = { title: titleMatch?.[1].replace(/`/g, '') ?? name, html, headings };
  rendered.set(name, document);
  return document;
}
