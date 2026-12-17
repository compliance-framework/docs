import {test} from 'node:test';
import assert from 'node:assert/strict';
import {releasedAliases} from './routes.mjs';

const instance = {id: 'api', kind: 'product', route: 'api', lines: ['0.22', '0.21']};
const content = {api: {loadedVersions: [
  {versionName: 'current', docs: [{permalink: '/mock-docs/api/next/'}]},
  {versionName: '0.22', docs: [{permalink: '/mock-docs/api/'}, {permalink: '/mock-docs/api/configuration'}]},
  {versionName: '0.21', docs: [{permalink: '/mock-docs/api/0.21/'}]},
]}};

test('exposes only the newest released product docs, including nested pages, under either base URL', () => {
  assert.deepEqual(releasedAliases([instance], content, '/mock-docs/'), [
    {path: '/mock-docs/api/0.22/', to: '/mock-docs/api/'},
    {path: '/mock-docs/api/0.22/configuration', to: '/mock-docs/api/configuration'},
  ]);
  assert.deepEqual(releasedAliases([{...instance, kind: 'plugin'}], content, '/mock-docs/'), []);
  assert.deepEqual(releasedAliases([{...instance, lines: []}], content, '/mock-docs/'), []);
});

test('after a minor cut, the old numbered URL belongs to the frozen docs, without an alias', () => {
  const next = {...instance, lines: ['0.23', '0.22', '0.21']};
  const nextContent = {api: {loadedVersions: [
    {versionName: '0.23', docs: [{permalink: '/docs/api/configuration'}]},
    {versionName: '0.22', docs: [{permalink: '/docs/api/0.22/configuration'}]},
  ]}};
  assert.deepEqual(releasedAliases([next], nextContent, '/docs/'), [
    {path: '/docs/api/0.23/configuration', to: '/docs/api/configuration'},
  ]);
});
