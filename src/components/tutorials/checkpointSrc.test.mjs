import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveCheckpointSrc} from './checkpointSrc.mjs';

test('a root-relative image path is resolved against the site base URL', () => {
  assert.equal(
    resolveCheckpointSrc('/img/tutorials/first-catalog/catalog-created.png', '/docs/'),
    '/docs/img/tutorials/first-catalog/catalog-created.png',
  );
});

test('a path not starting at the root is joined to the base URL too', () => {
  assert.equal(resolveCheckpointSrc('img/x.png', '/docs/'), '/docs/img/x.png');
});

test('the root base URL leaves a root-relative path alone', () => {
  assert.equal(resolveCheckpointSrc('/img/x.png', '/'), '/img/x.png');
});

test('a path already under the base URL is not prefixed twice', () => {
  assert.equal(resolveCheckpointSrc('/docs/img/x.png', '/docs/'), '/docs/img/x.png');
});

test('the base URL on its own gets its trailing slash back', () => {
  assert.equal(resolveCheckpointSrc('/docs', '/docs/'), '/docs/');
});

test('a path that names its own place is left alone', () => {
  assert.equal(resolveCheckpointSrc('https://example.com/x.png', '/docs/'), 'https://example.com/x.png');
  assert.equal(resolveCheckpointSrc('//cdn.example.com/x.png', '/docs/'), '//cdn.example.com/x.png');
  assert.equal(resolveCheckpointSrc('data:image/png;base64,abc', '/docs/'), 'data:image/png;base64,abc');
  assert.equal(resolveCheckpointSrc('#the-bottom', '/docs/'), '#the-bottom');
});

test('no image stays no image', () => {
  assert.equal(resolveCheckpointSrc(undefined, '/docs/'), undefined);
  assert.equal(resolveCheckpointSrc('', '/docs/'), '');
});
