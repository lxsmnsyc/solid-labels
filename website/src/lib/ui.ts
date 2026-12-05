// Behaviors every page shares: the sliding thumb of a pill group, the result of a copy and the
// theme. They follow the Banig guidelines (Banig.group, Banig.copy and ThemeToggle).

const SELECTED =
  ':scope > :is([aria-selected="true"], [aria-checked="true"], [aria-pressed="true"], [aria-current="page"])';

/** Moves the thumb of a pill group to the selected pill, adding the thumb first. */
export function placeThumb(group: HTMLElement): void {
  let thumb = group.querySelector<HTMLElement>(':scope > .seg-thumb');
  if (thumb === null) {
    thumb = document.createElement('span');
    thumb.className = 'seg-thumb';
    thumb.setAttribute('aria-hidden', 'true');
    group.prepend(thumb);
  }

  // A group that is not on screen has no size to measure.
  const selected = group.querySelector<HTMLElement>(SELECTED);
  if (selected === null || selected.offsetWidth === 0) {
    thumb.style.opacity = '0';
    return;
  }

  // Only the position animates. The size snaps.
  thumb.style.opacity = '';
  group.style.setProperty('--seg-x', `${selected.offsetLeft}px`);
  group.style.setProperty('--seg-y', `${selected.offsetTop}px`);
  group.style.setProperty('--seg-w', `${selected.offsetWidth}px`);
  group.style.setProperty('--seg-h', `${selected.offsetHeight}px`);

  // The transition starts after the first frame, so nothing slides on first paint.
  if (!group.hasAttribute('data-ready')) {
    requestAnimationFrame(() => {
      group.setAttribute('data-ready', '');
    });
  }
}

/** Places the thumb of every `data-thumb` pill group. */
export function placeThumbs(): void {
  for (const group of document.querySelectorAll<HTMLElement>('.pills[data-thumb]')) {
    placeThumb(group);
  }
}

/** Keeps every thumb in place when the fonts load or the window resizes. */
export function watchThumbs(): void {
  window.addEventListener('resize', placeThumbs);
  document.fonts.ready.then(placeThumbs, () => undefined);
}

let announcer: HTMLElement | undefined;

/** Says a result to screen readers through one polite live region. */
export function announce(message: string): void {
  if (announcer === undefined) {
    announcer = document.createElement('span');
    announcer.className = 'visually-hidden';
    announcer.setAttribute('aria-live', 'polite');
    document.body.append(announcer);
  }
  const region = announcer;
  region.textContent = '';
  requestAnimationFrame(() => {
    region.textContent = message;
  });
}

/** Shakes a control once to flag an error. Skipped under reduced motion. */
export function shake(element: HTMLElement): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  element.animate(
    [
      { transform: 'translateX(0)' },
      { transform: 'translateX(-4px)' },
      { transform: 'translateX(4px)' },
      { transform: 'translateX(-2px)' },
      { transform: 'translateX(0)' },
    ],
    { duration: 240, easing: 'ease-out' },
  );
}

const RESET_AFTER = 1500;
const timers = new WeakMap<Element, ReturnType<typeof setTimeout>>();

/**
 * Shows the result of a copy: a check on the accent (or a cross on red after a failure) for 1.5
 * seconds, and a label that says so. A second click restarts the timer.
 */
export function showCopyResult(button: HTMLElement, ok: boolean): void {
  button.dataset.label ??= button.getAttribute('aria-label') ?? 'Copy';
  const label = button.dataset.label;
  const message = ok ? 'Copied' : 'Copy failed';
  button.dataset.state = ok ? 'done' : 'failed';
  button.setAttribute('aria-label', message);
  announce(message);
  if (!ok) {
    shake(button);
  }
  clearTimeout(timers.get(button));
  timers.set(
    button,
    setTimeout(() => {
      button.dataset.state = '';
      button.setAttribute('aria-label', label);
    }, RESET_AFTER),
  );
}

/** Copies text and shows the result on the button that asked. */
export function copyText(button: HTMLElement, text: string): void {
  // The clipboard is missing outside secure contexts.
  // oxlint-disable-next-line typescript/no-unnecessary-condition
  if (!navigator.clipboard) {
    showCopyResult(button, false);
    return;
  }
  navigator.clipboard.writeText(text).then(
    () => {
      showCopyResult(button, true);
    },
    () => {
      showCopyResult(button, false);
    },
  );
}

export type Theme = 'light' | 'dark';

/** The theme in effect: the reader's pick, or else the system's. */
export function getTheme(): Theme {
  const pick = document.documentElement.dataset.theme;
  if (pick === 'light' || pick === 'dark') {
    return pick;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Saves the reader's pick and applies it. */
export function setTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem('theme', theme);
  } catch {
    // Storage can be blocked. The theme then lasts for this visit.
  }
}
