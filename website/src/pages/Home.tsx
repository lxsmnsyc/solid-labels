import type { JSX } from '@solidjs/web';
import site from '../../package.json';
import { Icon } from '../components/Icon';
import { compileExample, renderInstall, renderPair } from '../content/render';
import { COMPARE_HAND, COMPARE_LABELS, DEFAULT_EXAMPLE, DEMOS } from '../lib/examples';
import type { Demo } from '../lib/examples';
import { highlight } from '../lib/highlight';
import { getCopyMarkup } from '../lib/icons';
import { encodeState } from '../lib/share';
import { DOCS_HOME } from '../site';

const INSTALL_ARGS = '-D solid-labels unplugin-solid-labels';
const SOLID_VERSION = site.dependencies['solid-js'];

/** Counts what a reader has to type: characters other than whitespace, and lines with code. */
function measure(source: string): { chars: number; lines: number } {
  let lines = 0;
  for (const line of source.split('\n')) {
    if (line.trim() !== '') {
      lines += 1;
    }
  }
  return { chars: source.replace(/\s/g, '').length, lines };
}

function formatCount(value: number): string {
  return value.toLocaleString('en-US');
}

/** A code well with a copy button. */
function CodeBlock(props: { code: string }): JSX.Element {
  return (
    <div class="code-block">
      <pre tabindex="0">
        <code innerHTML={highlight(props.code)} />
      </pre>
      <button
        type="button"
        class="code-copy"
        data-copy
        aria-label="Copy"
        innerHTML={getCopyMarkup()}
      />
    </div>
  );
}

/** A short snippet in a well, already highlighted, with no copy button. */
function Snippet(props: { html: string }): JSX.Element {
  return (
    <div class="code-block">
      <pre tabindex="0">
        <code innerHTML={props.html} />
      </pre>
    </div>
  );
}

function Install(): JSX.Element {
  // `display: contents` on the wrapper, so the install box is a child of the copy column.
  return <div class="install-slot" innerHTML={renderInstall(INSTALL_ARGS)} />;
}

function SectionHead(props: { title: string; lead?: string }): JSX.Element {
  return (
    <div class="section-head">
      <h2 class="row-title">{props.title}</h2>
      <Show when={props.lead}>{(lead) => <p class="row-lead">{lead()}</p>}</Show>
    </div>
  );
}

interface Feature {
  title: string;
  text: string;
  html: string;
}

const FAQ: { question: string; answer: string }[] = [
  {
    question: 'Does solid-labels add code to my bundle?',
    answer:
      'No. The package has no runtime. The compiler runs inside your bundler, and the output imports only from <code>solid-js</code> and <code>@solidjs/web</code>.',
  },
  {
    question: 'Which Solid version does it support?',
    answer: `Solid 2.0 (tested with <code>solid-js@${SOLID_VERSION}</code>). For Solid 1.x, install <code>solid-labels@0.17</code>.`,
  },
  {
    question: 'Which bundlers work?',
    answer:
      'Vite, Rollup and Bun through <code>unplugin-solid-labels</code>. Anything else can call <code>compile()</code> from <code>solid-labels/compiler</code>.',
  },
  {
    question: 'Does TypeScript understand $signal?',
    answer:
      'Yes. One <code>/// &lt;reference types="solid-labels" /&gt;</code> line declares every compile-time function globally, with full types.',
  },
  {
    question: 'Can I debug the code I wrote?',
    answer:
      'The compiler edits only the spans it rewrites, so the rest of your file keeps its formatting. Source maps cover every character.',
  },
  {
    question: 'Do I have to convert a whole project?',
    answer:
      'No. Files without compile-time functions pass through unchanged, so you can start with one component.',
  },
  {
    question: 'What does it cost?',
    answer: 'Nothing. solid-labels is MIT licensed.',
  },
];

// The rows of the comparison table. `win` marks the column that does better.
const ROWS: { label: string; labels: string; hand: string; win: 'labels' | 'hand' | 'none' }[] = [
  {
    label: 'Read a signal',
    labels: '<code>count</code>',
    hand: '<code>count()</code>',
    win: 'labels',
  },
  {
    label: 'Write a signal',
    labels: '<code>count += 1</code>',
    hand: '<code>setCount((c) => c + 1)</code>',
    win: 'labels',
  },
  {
    label: 'Effect dependencies',
    labels: 'Found by the compiler',
    hand: 'Listed in a separate function',
    win: 'labels',
  },
  { label: 'Imports', labels: 'Added by the compiler', hand: 'Written by you', win: 'labels' },
  {
    label: 'Reactive reads',
    labels: 'Look like plain reads',
    hand: 'Visible as calls',
    win: 'hand',
  },
  {
    label: 'Build step',
    labels: 'Needs a bundler plugin',
    hand: "Works with Solid's plugin alone",
    win: 'hand',
  },
];

export default function Home(): JSX.Element {
  const demos = DEMOS;
  const labels = measure(COMPARE_LABELS);
  const hand = measure(COMPARE_HAND);
  const saved = Math.round((1 - labels.chars / hand.chars) * 100);
  const replHref = `/repl#${encodeState({ code: DEFAULT_EXAMPLE, dev: false })}`;

  // Each card shows the code behind its claim. The last one is real compiler output.
  const features: Feature[] = [
    {
      title: 'Reads drop the parentheses',
      text: 'Writes use =, += and ++. The compiler adds the setter.',
      html: highlight('let count = $signal(0);\ncount += 1;\nconsole.log(count);'),
    },
    {
      title: 'Effects list their own inputs',
      text: 'The compiler finds every signal the callback reads.',
      html: highlight(
        `let query = $signal('');\n\n$effect(() => {\n  console.log(\`Searching \${query}\`);\n});`,
      ),
    },
    {
      title: 'Destructure props, stay reactive',
      text: 'Defaults become live reads of props.',
      html: highlight(
        "const Greeting = $component(({ name, excited = false }) => (\n  <p>Hello, {name}{excited ? '!' : '.'}</p>\n));",
      ),
    },
    {
      title: 'Ships plain Solid',
      text: 'No runtime. The output imports only from solid-js.',
      html: highlight(compileExample('let count = $signal(0);\nconst double = $memo(count * 2);')),
    },
  ];

  return (
    <div class="page">
      <section class="hero">
        <div class="hero-copy">
          <h1 class="hero-title">
            Write signals as <em>variables</em>
          </h1>
          <p class="hero-tagline">
            solid-labels is a compiler for Solid 2.0. Read and assign <code>$signal</code> like any
            variable, and your bundler gets the accessor and setter calls.
          </p>
          <div class="hero-actions">
            <a class="button" data-variant="primary" href={DOCS_HOME}>
              Get started
              <Icon name="arrow-right" class="icon-arrow" />
            </a>
            <a class="button" href={replHref}>
              Open the REPL
            </a>
          </div>
          <Install />
        </div>

        <div class="demo">
          <div
            class="pills demo-tabs needs-js"
            data-thumb
            data-demo-tabs
            role="tablist"
            aria-label="Example"
          >
            <solid:for each={demos}>
              {(demo: Demo, index: () => number) => (
                <button
                  type="button"
                  class="pill"
                  role="tab"
                  id={`demo-tab-${demo.id}`}
                  aria-controls={`demo-panel-${demo.id}`}
                  aria-selected={index() === 0 ? 'true' : 'false'}
                  tabindex={index() === 0 ? 0 : -1}
                >
                  {demo.label}
                </button>
              )}
            </solid:for>
          </div>
          <solid:for each={demos}>
            {(demo: Demo, index: () => number) => (
              <div
                class="demo-panel"
                id={`demo-panel-${demo.id}`}
                role="tabpanel"
                aria-labelledby={`demo-tab-${demo.id}`}
                hidden={index() !== 0}
                innerHTML={renderPair(demo.source, 'tsx')}
              />
            )}
          </solid:for>
        </div>
      </section>

      <SectionHead
        title={`${saved}% less to type`}
        lead="The same counter and effect, counted in characters without whitespace."
      />
      <div class="compare">
        <div class="pane" data-side="before">
          <div class="pane-head">
            <span class="pane-label">By hand</span>
            <span class="chip">
              {hand.lines} lines, {formatCount(hand.chars)} characters
            </span>
          </div>
          <CodeBlock code={COMPARE_HAND} />
        </div>
        <div class="pane" data-side="after">
          <div class="pane-head">
            <span class="pane-label">With solid-labels</span>
            <span class="chip">
              {labels.lines} lines, {formatCount(labels.chars)} characters
            </span>
          </div>
          <CodeBlock code={COMPARE_LABELS} />
        </div>
      </div>
      <p class="note">
        Hand-written code uses <code>solid-js@{SOLID_VERSION}</code>.
      </p>

      <SectionHead title="What the compiler writes for you" lead="Four jobs you stop doing." />
      <ul class="features">
        <solid:for each={features}>
          {(feature: Feature) => (
            <li class="tile feature">
              <h3 class="feature-title">{feature.title}</h3>
              <p class="feature-text">{feature.text}</p>
              <Snippet html={feature.html} />
            </li>
          )}
        </solid:for>
      </ul>

      <SectionHead
        title="Against writing it by hand"
        lead="Solid 2.0 either way. Your source differs."
      />
      <div class="tile">
        <div class="table-scroll">
          <table class="table">
            <thead>
              <tr>
                <th scope="col">
                  <span class="visually-hidden">Task</span>
                </th>
                <th scope="col">solid-labels</th>
                <th scope="col">Solid by hand</th>
              </tr>
            </thead>
            <tbody>
              <solid:for each={ROWS}>
                {(row: (typeof ROWS)[number]) => (
                  <tr>
                    <th scope="row">{row.label}</th>
                    <td data-best={row.win === 'labels' ? '' : undefined} innerHTML={row.labels} />
                    <td data-best={row.win === 'hand' ? '' : undefined} innerHTML={row.hand} />
                  </tr>
                )}
              </solid:for>
            </tbody>
          </table>
        </div>
      </div>

      <SectionHead title="Questions" />
      <div class="tile">
        <div class="faq">
          <solid:for each={FAQ}>
            {(item: (typeof FAQ)[number]) => (
              <details class="faq-item">
                <summary>
                  <Icon name="chevron-right" />
                  {item.question}
                </summary>
                <p innerHTML={item.answer} />
              </details>
            )}
          </solid:for>
        </div>
      </div>

      <section class="cta">
        <div class="cta-copy">
          <h2 class="cta-title">
            Write your first <em>$signal</em>
          </h2>
          <div class="hero-actions">
            <a class="button" data-variant="primary" href={DOCS_HOME}>
              Get started
              <Icon name="arrow-right" class="icon-arrow" />
            </a>
            <a class="button" href="/docs/ctf">
              Read the reference
            </a>
          </div>
        </div>
        <Install />
      </section>
    </div>
  );
}
