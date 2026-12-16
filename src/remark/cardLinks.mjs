// Let Docusaurus resolve Card document destinations with the same source/version map and
// broken-link checks as Markdown. The first plugin lends temporary link nodes to the default
// resolver; the second copies their resolved URLs back and removes them before rendering.
import {isInternalHref} from '../components/tutorials/cardLink.mjs';

const pending = Symbol('cardLinks');

export function collectCardLinks() {
  return (tree) => {
    const links = [];
    function walk(node) {
      if (node.name === 'Card') {
        const attribute = node.attributes?.find((attr) => attr.name === 'href');
        const href = attribute?.value;
        if (typeof href === 'string' && isInternalHref(href)
          && /\.mdx?(?:[?#]|$)/i.test(href)) {
          const link = {type: 'link', url: href, children: [], position: node.position};
          links.push({attribute, link});
        }
      }
      node.children?.forEach(walk);
    }
    walk(tree);
    tree[pending] = links;
    tree.children.push(...links.map(({link}) => link));
  };
}

export function restoreCardLinks() {
  return (tree) => {
    const links = tree[pending] ?? [];
    for (const {attribute, link} of links) {
      attribute.value = link.url;
    }
    const temporary = new Set(links.map(({link}) => link));
    tree.children = tree.children.filter((node) => !temporary.has(node));
    delete tree[pending];
  };
}
