import type { JSX } from '@solidjs/web';
import { Icon } from '../components/Icon';
import { DOCS_HOME } from '../site';

export default function NotFound(): JSX.Element {
  return (
    <section class="not-found">
      <p class="not-found-code">404</p>
      <h1>Page not found</h1>
      <p>The address may be mistyped, or the page moved. Start from the docs or search them.</p>
      <div class="not-found-actions">
        <a class="button" data-variant="primary" href={DOCS_HOME}>
          Open the docs
          <Icon name="arrow-right" class="icon-arrow" />
        </a>
        <button type="button" class="button needs-js" data-search>
          <Icon name="search" />
          Search the docs
        </button>
      </div>
    </section>
  );
}
