import type { JSX } from '@solidjs/web';
import { ICONS } from '../lib/icons';
import type { IconName } from '../lib/icons';

/** `swap` marks the icon as one of the icons a control swaps between. */
export function Icon(props: {
  name: IconName;
  class?: string;
  swap?: 'off' | 'on' | 'fail';
}): JSX.Element {
  return (
    <svg
      class={props.class === undefined ? 'icon' : `icon ${props.class}`}
      viewBox="0 0 24 24"
      aria-hidden="true"
      data-off={props.swap === 'off' ? '' : undefined}
      data-on={props.swap === 'on' ? '' : undefined}
      data-fail={props.swap === 'fail' ? '' : undefined}
      innerHTML={ICONS[props.name]}
    />
  );
}
