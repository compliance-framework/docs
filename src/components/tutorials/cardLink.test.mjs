import test from 'node:test';
import assert from 'node:assert/strict';
import {isInternalHref} from './cardLink.mjs';

test('a root-relative href names a page of this site', () => {
  assert.equal(isInternalHref('/tutorials'), true);
  assert.equal(isInternalHref('/docs/tutorials/smoke'), true);
});

test('schemes and protocol-relative URLs are external, or no link at all', () => {
  assert.equal(isInternalHref('https://github.com/compliance-framework'), false);
  assert.equal(isInternalHref('mailto:team@example.com'), false);
  assert.equal(isInternalHref(''), false);
  assert.equal(isInternalHref('HTTPS://example.com/docs'), false);
  assert.equal(isInternalHref('  //example.com/docs'), false);
  // Looks root-relative, but a browser reads the host from it: it must stay external.
  assert.equal(isInternalHref('//example.com/docs'), false);
  assert.equal(isInternalHref(undefined), false);
});

test('fragments, queries, document files and relative routes stay internal', () => {
  for (const href of ['#configuration', '?view=full', './configuration.md#settings',
    '../index.mdx', 'configuration.md', './configuration', '../architecture']) {
    assert.equal(isInternalHref(href), true, href);
  }
});

// Exercise the actual MDX/Docusaurus pipeline, rather than approximating versioned routes.
import {compile} from '@mdx-js/mdx';
import {createRequire} from 'node:module';
import {collectCardLinks, restoreCardLinks} from '../../remark/cardLinks.mjs';
const require = createRequire(import.meta.url);
const resolveLinks = require('@docusaurus/mdx-loader/lib/remark/resolveMarkdownLinks').default;
const {resolveMarkdownLinkPathname} = require('@docusaurus/utils');

async function compileCard(source, sourceFilePath, contentPath, permalink) {
  return String(await compile({value: source, path: sourceFilePath}, {
    remarkPlugins: [collectCardLinks, [resolveLinks, {
      resolveMarkdownLink: ({sourceFilePath: file, linkPathname}) =>
        resolveMarkdownLinkPathname(linkPathname, {
          sourceFilePath: file,
          sourceToPermalink: new Map([[`@site/${contentPath}/configuration.md`, permalink]]),
          contentPaths: {contentPath: `/site/${contentPath}`, contentPathLocalized: `/site/${contentPath}`},
          siteDir: '/site',
        }),
      onBrokenMarkdownLinks: 'throw',
    }], restoreCardLinks],
  }));
}

for (const [contentPath, route] of [
  ['docs', '/docs/configuration'],
  ['api', '/docs/api/next/configuration'],
  ['api_versioned_docs/version-0.21', '/docs/api/0.21/configuration'],
  ['api_versioned_docs/version-0.22', '/docs/api/configuration'],
]) {
  test(`Card uses the document permalink in ${contentPath}`, async () => {
    const output = await compileCard(
      '<Card title="Configuration" href="./configuration.md?view=full#settings">Details</Card>',
      `/site/${contentPath}/index.mdx`, contentPath, route,
    );
    assert.ok(output.includes(`${route}?view=full#settings`), output);
    assert.ok(!output.includes('./configuration.md'), output);
    // Temporary resolver nodes must never render a second link.
    assert.ok(!output.includes('_components.a'), output);
  });
}

test('Card and Markdown share resolution, including custom slugs and parent paths', async () => {
  const output = await compileCard(
    '<Card title="Settings" href="../configuration.md" />\n\n[Settings](../configuration.md)',
    '/site/api/nested/page.mdx', 'api', '/docs/api/next/custom-settings',
  );
  assert.equal(output.split('/docs/api/next/custom-settings').length - 1, 2);
});

test('an unresolved Card document fails the build like a Markdown link', async () => {
  await assert.rejects(compileCard('<Card title="Missing" href="./missing.md" />',
    '/site/api/index.mdx', 'api', '/docs/api/configuration'), /couldn't be resolved/);
});

test('external Markdown filenames and fragments pass through unchanged', async () => {
  const output = await compileCard(
    '<Card title="External" href="https://example.com/file.md" />\n\n<Card title="Anchor" href="#settings" />',
    '/site/api/index.mdx', 'api', '/docs/api/configuration',
  );
  assert.ok(output.includes('https://example.com/file.md'));
  assert.ok(output.includes('#settings'));
});
