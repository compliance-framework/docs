// The image path a Checkpoint shows, resolved against the site's base URL the way Docusaurus's
// own useBaseUrl does, so a page writes `/img/tutorials/...` and the image still loads when the
// site is served from a project path like `/docs/`. Plain ESM with JSDoc types, like
// snippetText.mjs, so `yarn test` can cover the resolving without a browser.

/**
 * Resolve one of a Checkpoint's image paths against the site's base URL.
 *
 * A path that already names its own place is left alone: an anchor, a URL with a protocol
 * (`https://…`, `data:…`) or a protocol-relative one (`//host/…`). A path under the base URL
 * is not prefixed a second time. Everything else, root-relative or not, is joined to the base
 * URL.
 *
 * @param {string | undefined} src The image path, or nothing when the checkpoint has no image.
 * @param {string} baseUrl The site's base URL, with a trailing slash, such as `/docs/`.
 * @returns {string | undefined} The path as the browser should request it.
 */
export function resolveCheckpointSrc(src, baseUrl) {
  if (!src || src.startsWith('#') || /^(?:\w*:|\/\/)/.test(src)) {
    return src;
  }
  const base = baseUrl ?? '/';
  if (src === base.replace(/\/$/, '')) {
    return base;
  }
  return src.startsWith(base) ? src : base + src.replace(/^\//, '');
}
