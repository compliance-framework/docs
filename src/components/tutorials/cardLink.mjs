// Shared classification for Cards. Document filenames are resolved at build time by
// src/remark/cardLinks.mjs; route-relative paths and fragments stay internal too.

/** @param {string | undefined} href */
export function isInternalHref(href) {
  return Boolean(href) && !/^(?:[a-z][\w+.-]*:|\/\/)/i.test(href.trim());
}
