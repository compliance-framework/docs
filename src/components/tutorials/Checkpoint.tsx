// The end of a step, when the reader looks up from the keyboard: "your system should now look
// like this". One component so every tutorial's checkpoints read and look the same instead of
// each page improvising with a <Tip> and an image: a clear heading, what the reader should now
// see as its children, and a screenshot or GIF of the expected state, with an optional
// dark-mode version switched the way Docusaurus's own ThemedImage does. The image paths go
// through checkpointSrc.mjs, which resolves them against the site's base URL.
// src/theme/MDXComponents/index.tsx registers it, so tutorial pages use <Checkpoint> without an
// import. The box and its heading are styled in src/css/custom.css, distinct from the callouts.
import React, {type ReactNode} from 'react';
import clsx from 'clsx';
import ThemedImage from '@theme/ThemedImage';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {resolveCheckpointSrc} from './checkpointSrc.mjs';

export type CheckpointProps = {
  /** The heading; "Checkpoint" unless a page wants its own, such as the screen being checked. */
  title?: string;
  /** The screenshot or GIF of the expected state, e.g. `/img/tutorials/first-catalog/catalog-created.png`. */
  src: string;
  /** What the image shows: required, like every image's alt text. */
  alt: string;
  /** A dark-mode version of the image, shown when the reader is on the dark theme. */
  srcDark?: string;
  /** What the reader should now see: text, lists, UI labels in bold. */
  children?: ReactNode;
  /** Classes added to the checkpoint. */
  className?: string;
};

const strokeWidth = 2;

export function Checkpoint({title = 'Checkpoint', src, alt, srcDark, children, className}: CheckpointProps): ReactNode {
  const {siteConfig} = useDocusaurusContext();
  const baseUrl = siteConfig.baseUrl;
  const lightSrc = resolveCheckpointSrc(src, baseUrl) || src;
  // Without a dark version (absent or left empty) the light image serves both themes, as
  // ThemedImage itself expects.
  const darkSrc = resolveCheckpointSrc(srcDark, baseUrl) || lightSrc;
  return (
    <div
      className={clsx(
        'ccf-checkpoint',
        'my-4 rounded-[var(--ifm-global-radius)] border px-4 py-3',
        className,
      )}
    >
      <div className="ccf-checkpoint-heading flex items-center gap-2 font-semibold">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5 shrink-0"
        >
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <path d="m9 11 3 3L22 4" />
        </svg>
        <span>{title}</span>
      </div>
      {children ? <div className="ccf-checkpoint-body min-w-0">{children}</div> : null}
      <ThemedImage
        className="ccf-checkpoint-image mt-3 max-w-full"
        alt={alt}
        sources={{light: lightSrc, dark: darkSrc}}
      />
    </div>
  );
}

export default Checkpoint;
