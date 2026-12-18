// node --test scripts/sync-catalog.test.mjs (or `yarn test`)
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import yaml from 'js-yaml';
import {loadManifest} from './instances.mjs';
import {
  absolutizeLinks,
  appendInstances,
  catalogData,
  catalogText,
  classifySection,
  diffCatalog,
  isPluginRepo,
  isEffectorRepo,
  newEffectorInstance,
  renderEffectorPage,
  isPolicyRepo,
  latestFinalRelease,
  newPluginInstance,
  policiesTable,
  policyFiles,
  regoControls,
  removeReplacedSections,
  renderPluginPage,
  sortControls,
  splitReadme,
  summarize,
} from './catalog.mjs';
import {checkCatalog, collect, githubSource, renderPinned, run} from './sync-catalog.mjs';
import {PLUGIN_REF_DIR, PluginRefError, loadPluginRef, parsePluginRef, pluginRefValidator} from './plugin-ref.mjs';

test('instances accept effectors with unlimited versions and restrict policies to plugins', () => {
  const root = new URL('..', import.meta.url).pathname;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'effector-instances-'));
  try {
    fs.mkdirSync(path.join(dir, 'scripts'));
    fs.copyFileSync(path.join(root, 'scripts/instances.schema.json'), path.join(dir, 'scripts/instances.schema.json'));
    const manifest = structuredClone(loadManifest(root));
    const inst = {id: 'effector-example', kind: 'effector', repo: 'o/effector-example', path: 'effectors/example', route: 'catalog/example', label: 'Example'};
    manifest.instances.push(inst);
    const write = () => fs.writeFileSync(path.join(dir, 'instances.yaml'), yaml.dump(manifest));
    write();
    assert.equal(loadManifest(dir).instances.at(-1).kind, 'effector');
    assert.equal(loadManifest(dir).build?.onlyIncludeVersions?.effector, undefined);
    for (const kind of ['effector', 'product']) {
      inst.kind = kind;
      inst.policies = [];
      write();
      assert.throws(() => loadManifest(dir), /policies is only allowed on plugin instances/);
    }
    inst.kind = 'plugin';
    inst.policies = ['o/example-policies'];
    write();
    assert.deepEqual(loadManifest(dir).instances.at(-1).policies, ['o/example-policies']);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('latestFinalRelease takes the highest plain semver tag of a non-draft, non-pre-release', () => {
  const cases = [
    {
      name: 'semver order, not list order',
      releases: [{tag_name: 'v0.9.0'}, {tag_name: 'v0.10.0'}, {tag_name: 'v0.10.1'}, {tag_name: 'v0.2.5'}],
      want: {tag: 'v0.10.1', line: '0.10'},
    },
    {
      name: 'skips drafts, pre-releases and suffixed tags',
      releases: [
        {tag_name: 'v2.0.0', draft: true},
        {tag_name: 'v1.5.0', prerelease: true},
        {tag_name: 'v1.4.0-rc.1'},
        {tag_name: 'latest'},
        {tag_name: '1.3.2'},
      ],
      want: {tag: '1.3.2', line: '1.3'},
    },
    {name: 'none final', releases: [{tag_name: 'v0.1.0-rc.1'}], want: null},
    {name: 'no releases', releases: [], want: null},
  ];
  for (const c of cases) assert.deepEqual(latestFinalRelease(c.releases), c.want, c.name);
});

test('plugin and policy repositories are told apart by name only', () => {
  assert.equal(isPluginRepo('plugin-aws-ecr'), true);
  assert.equal(isPluginRepo('plugin-aws-ecr-image-policies'), false);
  assert.equal(isPluginRepo('agent'), false);
  assert.equal(isPolicyRepo('plugin-aws-ecr-image-policies'), true);
  assert.equal(isPolicyRepo('policy-template'), false);
});

test('newPluginInstance names the instance after the repository and maps no policies', () => {
  assert.deepEqual(newPluginInstance('compliance-framework', 'plugin-aws-rds-aurora-psql'), {
    id: 'plugin-aws-rds-aurora-psql',
    kind: 'plugin',
    repo: 'compliance-framework/plugin-aws-rds-aurora-psql',
    path: 'plugins/aws-rds-aurora-psql',
    route: 'catalog/aws-rds-aurora-psql',
    label: 'AWS RDS Aurora PostgreSQL',
  });
  assert.equal(newPluginInstance('o', 'plugin-github-repositories').label, 'GitHub Repositories');
  assert.equal(newPluginInstance('o', 'plugin-local-ssh').label, 'Local SSH');
});

test('appendInstances adds entries before build: and keeps the comments', () => {
  const manifest = `# A comment.
version: 1
instances:
  - id: api
    kind: product
    repo: o/api
    path: api
    route: api
    label: API
build:
  onlyIncludeVersions: { product: 6, plugin: 3 }
`;
  const out = appendInstances(manifest, [
    {...newPluginInstance('o', 'plugin-jira'), policies: ['o/plugin-jira-custom-policies']},
  ]);
  assert.match(out, /^# A comment\./);
  assert.match(out, /label: API\n {2}- id: plugin-jira\n {4}kind: plugin\n[\s\S]*\n {4}policies:\n {6}- o\/plugin-jira-custom-policies\nbuild:/);
  const parsed = yaml.load(out);
  assert.equal(parsed.instances.length, 2);
  assert.deepEqual(parsed.build, {onlyIncludeVersions: {product: 6, plugin: 3}});
  assert.equal(appendInstances(manifest, []), manifest);
  assert.equal(yaml.load(appendInstances('version: 1\ninstances:\n  - id: a\n    label: A', [{id: 'b', label: 'B: x'}])).instances[1].label, 'B: x');
});

test('regoControls reads custom.controls from every METADATA block', () => {
  const rego = `# METADATA
# title: First
# custom:
#   controls:
#     - ctrl-cc6-1-001
#     - CC7.1
#   schedule: "0 * * * *"
package a

# METADATA
# title: broken: [yaml
package b

# METADATA
# custom:
#   controls: [CC8.1]
rule := true
`;
  assert.deepEqual(regoControls(rego), ['ctrl-cc6-1-001', 'CC7.1', 'CC8.1']);
  assert.deepEqual(regoControls('package a\n'), []);
  assert.deepEqual(sortControls(['CC6.10', 'CC6.2', 'CC6.2', 'AC-3']), ['AC-3', 'CC6.2', 'CC6.10']);
  assert.deepEqual(policyFiles(['policies/a.rego', 'policies/a_test.rego', 'README.md', 'b.rego']), ['b.rego', 'policies/a.rego']);
});

test('policiesTable has the STYLE.md columns and says when a bundle lists no controls', () => {
  assert.equal(
    policiesTable([
      {repo: 'o/plugin-x-policies', version: 'v1.2.0', controls: ['AC-3', 'CM-6']},
      {repo: 'o/plugin-x-more-policies', version: 'v0.1.0', controls: []},
    ]),
    [
      '| Bundle | Latest version | Controls covered | Compatible plugin lines |',
      '|---|---|---|---|',
      '| [`plugin-x-policies`](https://github.com/o/plugin-x-policies) | `v1.2.0` | AC-3, CM-6 | latest |',
      '| [`plugin-x-more-policies`](https://github.com/o/plugin-x-more-policies) | `v0.1.0` | *none listed* | latest |',
    ].join('\n'),
  );
});

test('splitReadme ignores headings inside fenced code', () => {
  const parts = splitReadme(['# Title', 'Intro.', '## One', '```sh', '# not a heading', '## nor this', '```', 'after', '## Two', 'x'].join('\n'));
  assert.equal(parts.title, 'Title');
  assert.deepEqual(parts.intro, ['Intro.']);
  assert.deepEqual(
    parts.sections.map((s) => [s.heading, s.lines]),
    [
      ['One', ['```sh', '# not a heading', '## nor this', '```', 'after']],
      ['Two', ['x']],
    ],
  );
});

test('classifySection maps README sections onto the plugin page skeleton', () => {
  const cases = {
    'Required IAM actions': 'requirements',
    Prerequisites: 'requirements',
    Authentication: 'requirements',
    Configuration: 'configuration',
    'Example Agent Config (Inline YAML)': 'configuration',
    'Data collected': 'evidence',
    'What it checks': 'evidence',
    'Subjects and evidence model': 'evidence',
    'Policy data (overrides `data.json` defaults)': 'policies',
    'Rego Input Schema': 'policies',
    'Standardized Per-Resource OPA Input': 'policies',
    'Default policy bundle mapping': 'policies',
    'Local development': 'drop',
    Building: 'drop',
    Releases: 'drop',
    'Integration testing': 'drop',
    'Related repositories': 'related',
    'How it fits in CCF': 'how',
  };
  for (const [heading, want] of Object.entries(cases)) assert.equal(classifySection(heading), want, heading);
});

test('absolutizeLinks points relative links at the tag and leaves code and absolute links alone', () => {
  const out = absolutizeLinks(
    [
      'See [examples](examples/README.md#top), [docs](./docs/) and [plugin](../plugin-other).',
      '![diagram](img/flow.png "Flow") and [site](https://example.com) and [anchor](#config).',
      'Code: `[x](y.md)` stays.',
      '[ref]: docs/ref.md',
      '```md',
      '[inside](fence.md)',
      '```',
    ],
    'o/plugin-x',
    'v1.0.0',
  );
  assert.deepEqual(out, [
    'See [examples](https://github.com/o/plugin-x/blob/v1.0.0/examples/README.md#top), [docs](https://github.com/o/plugin-x/blob/v1.0.0/docs/) and [plugin](https://github.com/o/plugin-other).',
    '![diagram](https://raw.githubusercontent.com/o/plugin-x/v1.0.0/img/flow.png "Flow") and [site](https://example.com) and [anchor](#config).',
    'Code: `[x](y.md)` stays.',
    '[ref]: https://github.com/o/plugin-x/blob/v1.0.0/docs/ref.md',
    '```md',
    '[inside](fence.md)',
    '```',
  ]);
});

const README = `# plugin-x

[![CI](https://example.com/badge.svg)](https://example.com)

Collects evidence about \`X\` resources.

## Configuration

| Key | Description |
|---|---|
| \`regions\` | Regions, e.g. \`{"a": 1}\` and <value> |

### Advanced

More.

## Required IAM actions

Read-only.

## Local development

\`\`\`sh
# Build it
make build
\`\`\`

## How it fits in CCF

The agent runs it. See [design](docs/design.md).
`;

test('renderPluginPage follows the plugin page skeleton', () => {
  const page = renderPluginPage({
    instance: {id: 'plugin-x', repo: 'o/plugin-x', label: 'X'},
    tag: 'v1.2.3',
    readme: README,
    description: null,
    bundles: [{repo: 'o/plugin-x-policies', version: 'v0.1.0', controls: ['CC6.1']}],
  });
  const [, frontMatter, body] = page.split(/^---$/m);
  assert.deepEqual(yaml.load(frontMatter), {
    title: 'X',
    description: 'Collects evidence about X resources.',
    sidebar_position: 1,
    plugin_components: true,
    mdx: {format: 'md'},
  });
  // STYLE.md's order, with "How it works" first; the development section is dropped.
  assert.deepEqual(
    body.match(/^#{1,4} .*$/gm),
    ['# X', '## How it works', '### How it fits in CCF', '## Requirements', '### Required IAM actions', '## Configuration', '### Advanced', '## Policies'],
  );
  assert.doesNotMatch(body, /\[!\[CI\]/);
  assert.doesNotMatch(body, /make build/);
  assert.match(body, /\(https:\/\/github\.com\/o\/plugin-x\/blob\/v1\.2\.3\/docs\/design\.md\)/);
  assert.match(body, /It documents \[v1\.2\.3\]\(https:\/\/github\.com\/o\/plugin-x\/releases\/tag\/v1\.2\.3\)/);
  assert.match(body, /\| \[`plugin-x-policies`\]\(https:\/\/github\.com\/o\/plugin-x-policies\) \| `v0\.1\.0` \| CC6\.1 \| latest \|/);
  assert.match(body, /<!-- Generated by scripts\/sync-catalog\.mjs from o\/plugin-x v1\.2\.3\./);
});

test('renderPluginPage without a README or bundles keeps the intro and the policies section', () => {
  const page = renderPluginPage({
    instance: {id: 'plugin-y', repo: 'o/plugin-y', label: 'Y'},
    tag: 'v0.1.0',
    readme: null,
    description: 'Y compliance plugin',
    bundles: [],
  });
  assert.match(page, /^description: Y compliance plugin$/m);
  assert.match(page, /# Y\n\nY compliance plugin\n/);
  assert.match(page, /which has no README\./);
  assert.match(page, /## Policies\n\nNo policy bundles are mapped to this plugin yet\.\n$/);
});

test('summarize prefers the GitHub description and strips Markdown from the README intro', () => {
  assert.equal(summarize({readme: README, description: '  From GitHub  '}), 'From GitHub');
  assert.equal(summarize({readme: README, description: null}), 'Collects evidence about X resources.');
  assert.equal(summarize({readme: '# T\n\n- a list\n', description: ''}), '');
  assert.equal(summarize({readme: null, description: null}), '');
});

test('catalogData sorts the plugins by label', () => {
  const data = catalogData([
    {instance: {id: 'b', label: 'Beta', repo: 'o/b', route: 'catalog/b'}, tag: 'v1.0.0', line: '1.0', readme: null, description: null, bundles: []},
    {instance: {id: 'a', label: 'Alpha', repo: 'o/a', route: 'catalog/a'}, tag: 'v0.1.0', line: '0.1', readme: null, description: 'A', bundles: [{repo: 'o/a-policies', version: 'v0.2.0', controls: ['X']}]},
  ]);
  assert.deepEqual(
    data.plugins.map((p) => [p.id, p.version, p.description, p.policies]),
    [
      ['a', 'v0.1.0', 'A', [{repo: 'o/a-policies', version: 'v0.2.0'}]],
      ['b', 'v1.0.0', '', []],
    ],
  );
});

// A fake GitHub for collect(): repos, releases and files by "repo@ref:path".
function fakeGitHub({repos, releases, files}) {
  return {
    async repos() {
      return repos;
    },
    async releases(repo) {
      return (releases[repo] ?? []).map((tag_name) => ({tag_name}));
    },
    async description() {
      return null;
    },
    async file(repo, ref, file) {
      return files[`${repo}@${ref}:${file}`] ?? null;
    },
    async tree(repo, ref) {
      const prefix = `${repo}@${ref}:`;
      return Object.keys(files).filter((k) => k.startsWith(prefix)).map((k) => k.slice(prefix.length));
    },
  };
}

test('collect adds released plugins, maps bundles only through instances.yaml and reports the rest', async () => {
  const gh = fakeGitHub({
    repos: [
      {name: 'plugin-a', archived: false, description: 'A plugin'},
      {name: 'plugin-a-policies', archived: false},
      {name: 'plugin-a-extra-policies', archived: false},
      {name: 'plugin-b', archived: false},
      {name: 'plugin-b-policies', archived: false},
      {name: 'plugin-old', archived: true},
      {name: 'plugin-template', archived: false},
      {name: 'api', archived: false},
    ],
    releases: {
      'o/plugin-a': ['v1.0.0', 'v1.1.0-rc.1'],
      'o/plugin-a-policies': ['v0.3.0'],
      'o/plugin-a-extra-policies': ['v0.1.0'],
      'o/plugin-b': ['v0.2.1'],
      'o/plugin-b-policies': ['v0.5.0'],
      'o/plugin-old': ['v9.0.0'],
      'o/api': ['v0.21.0'],
    },
    files: {
      'o/plugin-a@v1.0.0:README.md': '# A\n\nIntro.\n',
      'o/plugin-a-policies@v0.3.0:policies/p.rego': '# METADATA\n# custom:\n#   controls: [CC6.1]\npackage p\n',
      'o/plugin-a-policies@v0.3.0:policies/p_test.rego': '# METADATA\n# custom:\n#   controls: [TEST]\npackage p\n',
    },
  });
  const manifest = {
    version: 1,
    instances: [
      {id: 'api', kind: 'product', repo: 'o/api', path: 'api', route: 'api', label: 'API'},
      {id: 'plugin-a', kind: 'plugin', repo: 'o/plugin-a', path: 'plugins/a', route: 'catalog/a', label: 'A', policies: ['o/plugin-a-policies', 'o/plugin-a-gone-policies']},
    ],
  };
  const result = await collect(gh, {org: 'o', manifest});

  assert.deepEqual(result.added.map((i) => i.id), ['plugin-b']);
  assert.equal(result.added[0].policies, undefined, 'a new instance never gets a mapping from names');
  assert.deepEqual(
    result.plugins.map((p) => [p.instance.id, p.tag, p.line, p.bundles]),
    [
      ['plugin-a', 'v1.0.0', '1.0', [{repo: 'o/plugin-a-policies', version: 'v0.3.0', controls: ['CC6.1']}]],
      ['plugin-b', 'v0.2.1', '0.2', []],
    ],
  );
  assert.equal(result.plugins[0].description, 'A plugin');
  assert.equal(result.plugins[1].readme, null);
  assert.deepEqual(result.unmapped, ['o/plugin-a-extra-policies', 'o/plugin-b-policies']);
  assert.ok(result.warnings.some((w) => w.includes('o/plugin-a-gone-policies has no final release')));
  assert.ok(result.warnings.some((w) => w.includes('plugin-b') && w.includes('no README.md')));
});

test('githubSource reads through gh api and treats a 404 as a missing file', async () => {
  const calls = [];
  const source = githubSource(async (args) => {
    calls.push(args);
    if (args.some((a) => a.includes('contents/missing.md'))) {
      throw Object.assign(new Error('failed'), {stderr: 'gh: Not Found (HTTP 404)'});
    }
    if (args.some((a) => a.includes('/releases'))) return '{"tag_name":"v1.0.0","draft":false,"prerelease":false}\n';
    return 'text';
  });
  assert.deepEqual(await source.releases('o/r'), [{tag_name: 'v1.0.0', draft: false, prerelease: false}]);
  assert.equal(await source.file('o/r', 'v1.0.0', 'missing.md'), null);
  assert.equal(await source.file('o/r', 'v1.0.0', 'README.md'), 'text');
  assert.deepEqual(calls[2], ['-H', 'Accept: application/vnd.github.raw', 'repos/o/r/contents/README.md?ref=v1.0.0']);
  await assert.rejects(
    githubSource(async () => {
      throw Object.assign(new Error('boom'), {stderr: 'HTTP 500'});
    }).file('o/r', 'v1', 'x'),
    /boom/,
  );
});

const REF = `
version: 1
policyInput:
  description: The document a policy receives.
  fields:
    - {name: certificate.arn, type: string, description: The certificate | ARN.}
  example: {certificate: {arn: 'arn:aws:acm:eu-west-1:111122223333:certificate/example'}}
subjectTemplates:
  - name: aws-acm-certificate
    description: One certificate.
    identityKeys:
      - {name: arn, description: The ARN.}
    example: {type: aws-acm-certificate, identity: {arn: 'arn:aws:acm:eu-west-1:111122223333:certificate/example'}}
`;
const refValidator = pluginRefValidator(new URL('..', import.meta.url).pathname);

test('renderPluginPage adds Policy input and Subject templates after Evidence collected, only with a reference', () => {
  const base = {
    instance: {id: 'plugin-x', repo: 'o/plugin-x', label: 'X'},
    tag: 'v1.2.3',
    readme: README,
    description: null,
    bundles: [],
  };
  const withRef = renderPluginPage({...base, ref: parsePluginRef(REF, 'x.yaml', refValidator)});
  const headings = withRef.match(/^#{2,3} .*$/gm);
  assert.deepEqual(headings.slice(-4), ['## Policy input', '## Subject templates', '### aws-acm-certificate', '## Policies']);
  assert.match(withRef, /\| `certificate\.arn` \| string \| The certificate \\\| ARN\. \|/);
  assert.match(withRef, /```json\n\{\n {2}"certificate"/);
  assert.match(withRef, /\| Identity key \| Description \|/);
  const without = renderPluginPage(base);
  assert.doesNotMatch(without, /Policy input|Subject templates/);
  assert.equal(renderPluginPage({...base, ref: null}), without);
});

test('collect gives each plugin the reference loadRef returns', async () => {
  const gh = {
    repos: async () => [{name: 'plugin-x', archived: false, description: 'X'}],
    releases: async () => [{tag_name: 'v1.0.0'}],
    description: async () => 'X',
    file: async () => '# X\n',
    tree: async () => [],
  };
  const manifest = {version: 1, instances: [{id: 'plugin-x', kind: 'plugin', repo: 'o/plugin-x', path: 'plugins/x', route: 'catalog/x', label: 'X'}]};
  const seen = [];
  const {plugins} = await collect(gh, {org: 'o', manifest, loadRef: (id) => (seen.push(id), {version: 1})});
  assert.deepEqual(seen, ['plugin-x']);
  assert.deepEqual(plugins[0].ref, {version: 1});
  assert.equal((await collect(gh, {org: 'o', manifest})).plugins[0].ref, null);
});

test('the reference schema fails on a missing example or an unnamed field', () => {
  const doc = () => yaml.load(REF);
  const check = (mutate) => {
    const d = doc();
    mutate(d);
    return () => parsePluginRef(yaml.dump(d), 'x.yaml', refValidator);
  };
  assert.doesNotThrow(check(() => {}));
  assert.throws(check((d) => delete d.policyInput.example), PluginRefError);
  assert.throws(check((d) => delete d.subjectTemplates[0].example), PluginRefError);
  assert.throws(check((d) => delete d.policyInput.fields[0].name), PluginRefError);
  assert.throws(check((d) => (d.policyInput.fields[0].name = ' ')), PluginRefError);
  assert.throws(check((d) => (d.subjectTemplates[0].identityKeys = [])), PluginRefError);
  assert.throws(check((d) => { delete d.policyInput; delete d.subjectTemplates; }), PluginRefError);
});

test('removeReplacedSections drops whole sections, or only the text of one and lifts its subsections', () => {
  const lines = ['## A', 'a', '### A1', 'a1', '## Input', 'input', '```', '## not a heading', '```', '### Fields', 'fields', '### Data', 'data', '#### Deep', 'deep', '## B', 'b'];
  const out = removeReplacedSections(lines, [{heading: 'fields'}, {heading: 'Input', keepSubsections: true}]);
  assert.deepEqual(out, ['## A', 'a', '### A1', 'a1', '## Data', 'data', '### Deep', 'deep', '## B', 'b']);
  assert.deepEqual(removeReplacedSections(lines, [{heading: 'A'}]).slice(0, 2), ['## Input', 'input']);
  assert.equal(removeReplacedSections(lines, undefined), lines);
});

// A new plugin can't ship without its policy input and subject templates: every plugin instance has a
// reference file that matches the schema and has both parts, and its page shows both sections.
test('every plugin instance has a reference file with a policy input and subject templates', () => {
  const siteDir = new URL('..', import.meta.url).pathname;
  const manifest = yaml.load(fs.readFileSync(path.join(siteDir, 'instances.yaml'), 'utf8'));
  const plugins = manifest.instances.filter((i) => i.kind === 'plugin');
  assert.ok(plugins.length > 0);
  const missing = plugins.filter((i) => !fs.existsSync(path.join(siteDir, PLUGIN_REF_DIR, `${i.id}.yaml`))).map((i) => i.id);
  assert.deepEqual(missing, [], `no reference file in ${PLUGIN_REF_DIR}/ for: ${missing.join(', ')}`);
  for (const i of plugins) {
    const ref = loadPluginRef(siteDir, i.id, refValidator);
    assert.ok(ref.policyInput, `${i.id}: no policyInput`);
    assert.ok(ref.subjectTemplates, `${i.id}: no subjectTemplates`);
    const page = fs.readFileSync(path.join(siteDir, i.path, 'index.md'), 'utf8');
    assert.match(page, /^## Policy input$/m, `${i.id}: page has no Policy input section`);
    assert.match(page, /^## Subject templates$/m, `${i.id}: page has no Subject templates section`);
  }
});

test('collect with pages: false reads only what catalog.json holds, for the instances.yaml lists', async () => {
  const reads = [];
  const base = fakeGitHub({
    repos: [
      {name: 'plugin-a', archived: false, description: 'A plugin'},
      {name: 'plugin-a-policies', archived: false},
      {name: 'plugin-b', archived: false},
      {name: 'plugin-c', archived: false},
    ],
    releases: {'o/plugin-a': ['v1.0.0'], 'o/plugin-a-policies': ['v0.3.0'], 'o/plugin-b': ['v0.2.1'], 'o/plugin-c': ['v0.1.0']},
    files: {
      'o/plugin-a@v1.0.0:README.md': '# A\n\nFrom the README.\n',
      'o/plugin-c@v0.1.0:README.md': '# C\n\nC from its README.\n',
      'o/plugin-a-policies@v0.3.0:p.rego': '# METADATA\n# custom:\n#   controls: [CC6.1]\npackage p\n',
    },
  });
  const gh = {
    ...base,
    file: async (repo, ref, file) => (reads.push(`file ${repo}`), base.file(repo, ref, file)),
    tree: async (repo, ref) => (reads.push(`tree ${repo}`), base.tree(repo, ref)),
  };
  const manifest = {
    version: 1,
    instances: [
      {id: 'plugin-a', kind: 'plugin', repo: 'o/plugin-a', path: 'plugins/a', route: 'catalog/a', label: 'A', policies: ['o/plugin-a-policies']},
      {id: 'plugin-c', kind: 'plugin', repo: 'o/plugin-c', path: 'plugins/c', route: 'catalog/c', label: 'C'},
    ],
  };
  const loadRef = () => assert.fail('no reference file is read');
  const only = await collect(gh, {org: 'o', manifest, loadRef, pages: false});

  assert.deepEqual(reads, ['file o/plugin-c'], 'no bundle tree or Rego file, and a README only without a description');
  assert.deepEqual(only.added.map((i) => i.id), ['plugin-b'], 'still reported');
  assert.deepEqual(only.plugins.map((p) => [p.instance.id, p.tag, p.bundles, p.ref]), [
    ['plugin-a', 'v1.0.0', [{repo: 'o/plugin-a-policies', version: 'v0.3.0', controls: []}], null],
    ['plugin-c', 'v0.1.0', [], null],
  ]);
  assert.deepEqual(only.unreadable, []);

  // The catalog it makes is the one the full sync writes for the same instances.
  const full = await collect(base, {org: 'o', manifest: {...manifest, instances: [...manifest.instances, newPluginInstance('o', 'plugin-b')]}});
  assert.equal(catalogText(only.plugins), catalogText(full.plugins.filter((p) => p.instance.id !== 'plugin-b')));
  assert.equal(JSON.parse(catalogText(only.plugins)).plugins[1].description, 'C from its README.');
});

test('collect names the repositories whose releases it can\'t read', async () => {
  const gh = {
    ...fakeGitHub({repos: [{name: 'plugin-a', archived: false, description: 'A'}], releases: {}, files: {}}),
    releases: async () => {
      throw Object.assign(new Error('failed'), {stderr: 'HTTP 403: API rate limit exceeded'});
    },
  };
  const manifest = {version: 1, instances: [{id: 'plugin-a', kind: 'plugin', repo: 'o/plugin-a', path: 'plugins/a', route: 'catalog/a', label: 'A'}]};
  const result = await collect(gh, {org: 'o', manifest, pages: false});
  assert.deepEqual(result.unreadable, ['o/plugin-a']);
  assert.deepEqual(result.plugins, []);
  assert.ok(result.warnings.some((w) => w.includes('rate limit')));
});

test('diffCatalog names each changed field and policy bundle, and the plugins only one side has', () => {
  const entry = (id, version, policies = [], extra = {}) => ({id, label: id, repo: `o/${id}`, route: `catalog/${id}`, version, line: '0.1', description: '', policies, ...extra});
  const before = {
    plugins: [
      entry('a', 'v0.1.0', [{repo: 'o/a-policies', version: 'v0.1.0'}, {repo: 'o/a-old-policies', version: 'v0.1.0'}]),
      entry('gone', 'v0.1.0'),
      entry('same', 'v0.1.0'),
    ],
  };
  const after = {
    plugins: [
      entry('a', 'v0.1.1', [{repo: 'o/a-policies', version: 'v0.2.0'}, {repo: 'o/a-new-policies', version: 'v0.1.0'}], {description: 'A'}),
      entry('new', 'v1.0.0'),
      entry('same', 'v0.1.0'),
    ],
  };
  assert.deepEqual(diffCatalog(before, after), [
    '~ a: version "v0.1.0" -> "v0.1.1"',
    '~ a: description "" -> "A"',
    '~ a: policy bundle o/a-policies "v0.1.0" -> "v0.2.0"',
    '+ a: policy bundle o/a-new-policies v0.1.0',
    '- a: policy bundle o/a-old-policies v0.1.0',
    '+ new: v1.0.0',
    '- gone: v0.1.0',
  ]);
  assert.deepEqual(diffCatalog(after, after), []);
});

test('checkCatalog passes only the exact file the script writes', () => {
  const plugins = [{instance: {id: 'a', label: 'A', repo: 'o/a', route: 'catalog/a'}, tag: 'v1.0.1', line: '1.0', readme: null, description: 'A', bundles: []}];
  const text = catalogText(plugins);
  assert.deepEqual(checkCatalog(text, plugins), []);
  const stale = text.replace('v1.0.1', 'v1.0.0');
  assert.deepEqual(checkCatalog(stale, plugins), ['~ a: version "v1.0.0" -> "v1.0.1"']);
  assert.match(checkCatalog(JSON.stringify(JSON.parse(text)), plugins)[0], /same entries, but in a different order or layout/);
  assert.match(checkCatalog('{', plugins)[0], /isn't valid JSON/);
  assert.match(checkCatalog(null, plugins)[0], /doesn't exist/);
});

// run(): the command line's contract (what it writes and its exit codes) on a temp site dir.
const SITE_MANIFEST = `version: 1
instances:
  - id: plugin-a
    kind: plugin
    repo: o/plugin-a
    path: plugins/a
    route: catalog/a
    label: A
    policies:
      - o/plugin-a-policies
`;

function tempSite(catalog) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-catalog-'));
  fs.mkdirSync(path.join(dir, 'scripts'));
  fs.copyFileSync(new URL('./instances.schema.json', import.meta.url), path.join(dir, 'scripts', 'instances.schema.json'));
  fs.writeFileSync(path.join(dir, 'instances.yaml'), SITE_MANIFEST);
  if (catalog !== undefined) {
    fs.mkdirSync(path.join(dir, 'src', 'data'), {recursive: true});
    fs.writeFileSync(path.join(dir, 'src', 'data', 'catalog.json'), catalog);
  }
  return dir;
}

// Every file under dir with its text, to show what a run wrote.
function snapshot(dir) {
  return Object.fromEntries(
    fs.readdirSync(dir, {recursive: true})
      .map(String)
      .filter((f) => fs.statSync(path.join(dir, f)).isFile())
      .sort()
      .map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]),
  );
}

const SITE_GITHUB = {
  repos: [
    {name: 'plugin-a', archived: false, description: 'A plugin'},
    {name: 'plugin-a-policies', archived: false},
  ],
  releases: {'o/plugin-a': ['v1.0.1'], 'o/plugin-a-policies': ['v0.3.0']},
  files: {},
};

// The catalog.json the fake GitHub above makes.
const SITE_CATALOG = catalogText([
  {
    instance: {id: 'plugin-a', label: 'A', repo: 'o/plugin-a', route: 'catalog/a'},
    tag: 'v1.0.1',
    line: '1.0',
    readme: null,
    description: 'A plugin',
    bundles: [{repo: 'o/plugin-a-policies', version: 'v0.3.0'}],
  },
]);

async function runIn(dir, args, gh = fakeGitHub(SITE_GITHUB)) {
  const out = [];
  const err = [];
  const code = await run({args: ['--org', 'o', ...args], dir, gh, log: (s) => out.push(String(s)), error: (s) => err.push(String(s))});
  return {code, out: out.join('\n'), err: err.join('\n')};
}

test('run --check exits 0 when catalog.json is up to date, 1 with the diff when stale, and writes nothing', async () => {
  const fresh = tempSite(SITE_CATALOG);
  const before = snapshot(fresh);
  const ok = await runIn(fresh, ['--check']);
  assert.equal(ok.code, 0);
  assert.match(ok.out, /is up to date/);
  assert.deepEqual(snapshot(fresh), before);

  const stale = tempSite(SITE_CATALOG.replace('v1.0.1', 'v1.0.0').replace('v0.3.0', 'v0.2.0'));
  const staleBefore = snapshot(stale);
  const bad = await runIn(stale, ['--check']);
  assert.equal(bad.code, 1);
  assert.match(bad.err, /~ plugin-a: version "v1\.0\.0" -> "v1\.0\.1"/);
  assert.match(bad.err, /~ plugin-a: policy bundle o\/plugin-a-policies "v0\.2\.0" -> "v0\.3\.0"/);
  assert.match(bad.err, /--catalog-only/);
  assert.deepEqual(snapshot(stale), staleBefore, '--check never writes');
});

test('run --check exits 2 on an error, so a failed run is never read as "out of date"', async () => {
  const dir = tempSite(SITE_CATALOG);
  const down = {
    ...fakeGitHub(SITE_GITHUB),
    repos: async () => {
      throw Object.assign(new Error('failed'), {stderr: 'gh: Bad credentials (HTTP 401)'});
    },
  };
  assert.equal((await runIn(dir, ['--check'], down)).code, 2);
  assert.equal((await runIn(dir, ['--catalog-only'], down)).code, 1, 'other modes keep exit 1 for errors');
  assert.equal((await runIn(dir, ['--check', '--no-such-flag'])).code, 2, 'a bad flag is an error too');
});

test('run --check and --catalog-only fail and leave catalog.json as it is when releases can\'t be read', async () => {
  const unreadable = {
    ...fakeGitHub(SITE_GITHUB),
    releases: async (repo) => {
      if (repo === 'o/plugin-a-policies') throw Object.assign(new Error('failed'), {stderr: 'HTTP 403: API rate limit exceeded'});
      return [{tag_name: 'v1.0.1'}];
    },
  };
  const stale = SITE_CATALOG.replace('v1.0.1', 'v1.0.0');
  for (const [args, code] of [[['--check'], 2], [['--catalog-only'], 1]]) {
    const dir = tempSite(stale);
    const before = snapshot(dir);
    const res = await runIn(dir, args, unreadable);
    assert.equal(res.code, code, args.join(' '));
    assert.match(res.err, /can't read the releases of o\/plugin-a-policies; src\/data\/catalog\.json is left as it is/);
    assert.deepEqual(snapshot(dir), before, `${args.join(' ')} wrote nothing`);
  }
});

test('run --catalog-only writes only catalog.json, and nothing with --dry-run', async () => {
  const dry = tempSite(SITE_CATALOG.replace('v1.0.1', 'v1.0.0'));
  const dryBefore = snapshot(dry);
  assert.equal((await runIn(dry, ['--catalog-only', '--dry-run'])).code, 0);
  assert.deepEqual(snapshot(dry), dryBefore);

  const dir = tempSite(SITE_CATALOG.replace('v1.0.1', 'v1.0.0'));
  const before = snapshot(dir);
  assert.equal((await runIn(dir, ['--catalog-only'])).code, 0);
  assert.deepEqual(snapshot(dir), {...before, [path.join('src', 'data', 'catalog.json')]: SITE_CATALOG});
  assert.equal((await runIn(dir, ['--check'])).code, 0, 'what --catalog-only writes passes --check');
});


test('plugin component transform compiles safe Markdown and introduces real components', async () => {
  const {compile, run: evaluate} = await import('@mdx-js/mdx');
  const runtime = await import('react/jsx-runtime');
  const {default: gfm} = await import('remark-gfm');
  const React = await import('react');
  const {renderToStaticMarkup} = await import('react-dom/server');
  const {default: components} = await import('../src/remark/pluginComponents.mjs');
  const markdown = [
    '# Plugin', '', 'Literal {arbitrary} <placeholder> and `inline {code}`.', '',
    '<!-- arbitrary comment -->', '', '<Danger>{process.env.SECRET}</Danger>', '', '## Requirements', '', '### Credentials', '',
    'Keep **required** access visible.', '', '## Configuration', '',
    '~~~~json', '{"template": "<value>", "ticks": "```"}', '~~~~', '',
    '## Policies', '', '| Field | Meaning |', '|---|---|', '| `x` | {literal} |', '',
    'This page is for **operators**. [README at v1.2.3](https://github.com/o/plugin-x/blob/v1.2.3/README.md)',
    '[v1.2.3](https://github.com/o/plugin-x/releases/tag/v1.2.3)',
  ].join('\n');
  const compilePage = async (enabled) => compile({value: markdown,
    data: {frontMatter: {plugin_components: enabled}}},
    {format: 'md', outputFormat: 'function-body', remarkPlugins: [gfm, components]});
  const compiled = await compilePage(true);
  const {default: Page} = await evaluate(String(compiled), {...runtime, baseUrl: import.meta.url});
  const html = renderToStaticMarkup(React.createElement(Page, {components: {
    CopyBlock: ({code}) => React.createElement('pre', {'data-copy': true}, code),
    Note: ({children}) => React.createElement('aside', {}, children),
    CardGroup: ({children}) => React.createElement('nav', {}, children),
    Card: ({title, href}) => React.createElement('a', {href}, title),
  }}));
  assert.match(html, /Literal \{arbitrary\} &lt;placeholder&gt;/);
  assert.match(html, /&lt;!-- arbitrary comment --&gt;/);
  assert.match(html, /&lt;Danger&gt;\{process.env.SECRET\}&lt;\/Danger&gt;/);
  assert.match(html, /<aside><p>Keep <strong>required<\/strong> access visible/);
  assert.match(html, /<pre data-copy="true">/);
  assert.match(html, /&quot;template&quot;: &quot;&lt;value&gt;&quot;/);
  assert.match(html, /<table>/);
  assert.match(html, /<h3>Credentials<\/h3>/);
  assert.match(html, /<nav><a href="https:\/\/github.com/);
  assert.doesNotMatch(html, /&lt;CopyBlock|&lt;Note/);
  assert.doesNotMatch(String(await compilePage(false)), /_jsx\(CopyBlock/);
});

test('pinned rendering preserves distinct inputs, metadata and older files, and is repeatable', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pinned-catalog-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  fs.mkdirSync(path.join(dir, 'scripts'), {recursive: true});
  fs.copyFileSync(new URL('./plugin-ref.schema.json', import.meta.url), path.join(dir, 'scripts/plugin-ref.schema.json'));
  const instance = {id: 'plugin-x', kind: 'plugin', repo: 'o/plugin-x', path: 'plugins/x', label: 'X', policies: ['o/plugin-x-policies']};
  const current = 'plugins/x/index.md';
  const released = 'plugin-x_versioned_docs/version-1.2/index.md';
  const older = 'plugin-x_versioned_docs/version-1.1/index.md';
  const originals = {};
  for (const [file, tag] of [[current, 'v1.2.3'], [released, 'v1.2.2'], [older, 'v1.1.0']]) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), {recursive: true});
    const page = renderPluginPage({instance, tag, readme: '# X\n\nPinned intro.\n', description: 'Frozen description',
      bundles: [{repo: 'o/plugin-x-policies', version: 'v0.1.0', controls: ['CC6.1']}]})
      .replace('plugin_components: true\n', '');
    fs.writeFileSync(path.join(dir, file), page);
    originals[file] = page;
  }
  fs.writeFileSync(path.join(dir, 'plugin-x_versions.json'), '["1.2", "1.1"]');
  const reads = [];
  const gh = {file: async (repo, tag, file) => {
    reads.push([repo, tag, file]);
    return '# X\n\nPinned intro.\n';
  }};
  const opts = {dir, gh, manifest: {instances: [instance]}, log: () => {}};
  await renderPinned({...opts, dryRun: true});
  assert.equal(fs.readFileSync(path.join(dir, current), 'utf8'), originals[current]);
  await renderPinned(opts);
  const once = [current, released].map(file => fs.readFileSync(path.join(dir, file), 'utf8'));
  assert.ok(once.every(page => page.includes('plugin_components: true')));
  assert.equal(once[0].replace('plugin_components: true\n', ''), originals[current]);
  assert.equal(once[1].replace('plugin_components: true\n', ''), originals[released]);
  await renderPinned(opts);
  assert.deepEqual([current, released].map(file => fs.readFileSync(path.join(dir, file), 'utf8')), once);
  assert.equal(fs.readFileSync(path.join(dir, older), 'utf8'), originals[older]);
  assert.deepEqual(reads.map(([,tag]) => tag), Array(3).fill(['v1.2.3', 'v1.2.2']).flat());
  await assert.rejects(renderPinned({...opts, gh: {file: async (_, tag) => tag === 'v1.2.3' ? '# X\n\nChanged first read.\n' : null}}), /pinned README unavailable/);
  assert.deepEqual([current, released].map(file => fs.readFileSync(path.join(dir, file), 'utf8')), once);
});


test('reference presentation preserves rich lists and existing MDX, and promotes simple related links', async () => {
  const {compile} = await import('@mdx-js/mdx');
  const {default: components} = await import('../src/remark/pluginComponents.mjs');
  const value = '# Guide\n\n<Warning>Keep this warning.</Warning>\n\n## Before you start\n\nRequired access.\n\n## Related\n\n- [Configuration](/docs/api/0.23/configuration)\n\nParagraph.\n\n- [API](/api): extended explanation\n';
  const output = String(await compile({value, data: {frontMatter: {reference_components: true}}}, {remarkPlugins: [components]}));
  assert.match(output, /_jsx\(Warning/);
  assert.match(output, /_jsx\(Note/);
  assert.match(output, /_jsx\(CardGroup/);
  assert.match(output, /href: "\/docs\/api\/0.23\/configuration"/);
  assert.match(output, /extended explanation/);
  assert.match(output, /_jsxs?\(_components.ul/);
});

test('effector instances use a separate namespace from other committed instances', () => {
  assert.equal(isEffectorRepo('effector-webhook'), true);
  assert.equal(isEffectorRepo('plugin-webhook'), false);
  const inst = newEffectorInstance('compliance-framework', 'effector-github-settings');
  assert.deepEqual(inst, {
    id: 'effector-github-settings', kind: 'effector', repo: 'compliance-framework/effector-github-settings',
    path: 'effectors/github-settings', route: 'catalog/effectors/github-settings', label: 'GitHub Settings',
  });
  const existing = loadManifest(new URL('..', import.meta.url).pathname).instances;
  const registered = existing.find((i) => i.repo === inst.repo);
  if (registered) assert.deepEqual(registered, {...inst, navbar: false});
  const others = existing.filter((i) => i.repo !== inst.repo);
  for (const key of ['id', 'path', 'route']) assert.ok(others.every((i) => i[key] !== inst[key]), key);
  assert.equal(inst.policies, undefined);
});

const EFFECTOR_README = `# Notify

Notify a target. See [details](docs/details.md).

> [!WARNING]
> Check the target before applying.

## Manifest

Effect: notify.

## Configuration

| Key | Required | Meaning |
| --- | --- | --- |
| token | yes | A secret |

Bot scopes:

A posting scope is required.

### Rule parameters

| Path | Type | Default | Meaning |
| --- | --- | --- | --- |
| title | string | hello | Message title |

### Agent config example

\`\`\`yaml
plugins:
  notify:
    type: effector
    title: "{{.Rule}} <value>"
\`\`\`

## Behaviour

Reconcile the message.

## Payload (schema v1)

[Schema](payload.json)

## Remote configuration

Keep secrets local.

## Build

make build

It builds against agent v0.10.0 and API v0.23.0.

## Policies

Collector content to omit.
`;

test('effector rendering follows the skeleton and preserves tagged Markdown and provenance', () => {
  const instance = newEffectorInstance('o', 'effector-notify');
  const page = renderEffectorPage({instance, tag: 'v0.1.0', readme: EFFECTOR_README, description: null});
  assert.deepEqual([...page.matchAll(/^## (.+)$/gm)].map((m) => m[1]),
    ['Requirements', 'Agent configuration', 'Actions and targets', 'Rule parameters', 'Behavior']);
  assert.match(page, /format: md/);
  assert.doesNotMatch(page, /It builds against/);
  assert.match(page, /Generated by scripts\/sync-catalog.mjs from o\/effector-notify v0\.1\.0/);
  assert.match(page, /https:\/\/github.com\/o\/effector-notify\/blob\/v0.1.0\/docs\/details.md/);
  assert.match(page, /https:\/\/github.com\/o\/effector-notify\/blob\/v0.1.0\/payload.json/);
  assert.match(page, /title: "{{.Rule}} <value>"/);
  assert.match(page, /\| Setting \| Purpose \| Type \| Default \| Example \|/);
  assert.ok(page.indexOf('posting scope') < page.indexOf('## Agent configuration'));
  assert.ok(page.indexOf('Check the target') < page.indexOf('## Agent configuration'));
  assert.ok(page.indexOf('### Remote configuration') < page.indexOf('## Actions and targets'));
  assert.doesNotMatch(page, /Policy input|Subject templates|## Policies|Evidence collected|make build|Collector content to omit/);
  assert.match(renderEffectorPage({instance, tag: 'v0.1.0', readme: null, description: 'Notify.'}), /which has no README/);
});

test('effector rendering omits stale build versions from the GitHub Settings v0.1.0 README', () => {
  // Verbatim Build paragraph from the tagged README. Its go.mod pins final
  // agent v0.10.0 and API v0.23.0, so this is not release requirements data.
  // https://github.com/compliance-framework/effector-github-settings/blob/v0.1.0/README.md
  const readme = `# effector-github-settings

## Build

It builds against agent \`v0.10.0-rc1\` and API \`v0.23.0-rc1\`, the first releases with the
effector runtime and \`pkg/effector/params\`. For local work across repositories, add
temporary \`replace\` directives to sibling checkouts, and don't commit them.

## Requirements

Credentials stay visible.
`;
  const instance = newEffectorInstance('compliance-framework', 'effector-github-settings');
  const page = renderEffectorPage({instance, tag: 'v0.1.0', readme, description: null});
  assert.doesNotMatch(page, /It builds against|v0\.10\.0-rc1|v0\.23\.0-rc1|For local work|replace/);
  assert.match(page, /## Requirements\n\nCredentials stay visible\./);
  assert.match(page, /README at v0\.1\.0/);
});

function effectorGitHub() {
  return fakeGitHub({
    repos: ['effector-github-settings', 'effector-slack-notify', 'effector-webhook', 'effector-future', 'plugin-github-settings']
      .map((name) => ({name, archived: false, description: name}))
      .concat([{name: 'effector-archived', archived: true}, {name: 'effector-private', private: true}]),
    releases: Object.fromEntries(['effector-github-settings', 'effector-slack-notify', 'effector-webhook', 'effector-archived', 'effector-private', 'plugin-github-settings']
      .map((name) => [`o/${name}`, ['v0.1.0']])),
    files: {'o/effector-github-settings@v0.1.0:README.md': EFFECTOR_README},
  });
}

test('collect discovers released effectors generically without loading collector references', async () => {
  const seen = [];
  const manifest = {version: 1, instances: [newPluginInstance('o', 'plugin-github-settings')]};
  const result = await collect(effectorGitHub(), {org: 'o', manifest, loadRef: (id) => { seen.push(id); return null; }});
  assert.deepEqual(result.added.map((i) => i.id), ['effector-github-settings', 'effector-slack-notify', 'effector-webhook']);
  assert.equal(result.effectors.length, 3);
  assert.ok(result.effectors.every((p) => p.tag === 'v0.1.0' && p.line === '0.1' && p.ref === null && p.bundles.length === 0));
  assert.deepEqual(seen, ['plugin-github-settings']);
  const only = await collect(effectorGitHub(), {org: 'o', manifest, pages: false});
  assert.equal(only.effectors.length, 0);
  const listed = await collect(effectorGitHub(), {org: 'o', manifest: {...manifest, instances: [...manifest.instances, result.added[0]]}, pages: false});
  assert.equal(listed.effectors.length, 1);
  const data = catalogData(result.plugins, listed.effectors);
  assert.deepEqual(data.plugins, catalogData(result.plugins).plugins);
  assert.equal(data.effectors[0].id, 'effector-github-settings');
  assert.equal(data.effectors[0].policies, undefined);
  assert.deepEqual(diffCatalog(catalogData(result.plugins), data), ['+ effector-github-settings: v0.1.0']);
  const next = structuredClone(data);
  next.effectors[0].version = 'v0.1.1';
  assert.deepEqual(diffCatalog(data, next), ['~ effector-github-settings: version "v0.1.0" -> "v0.1.1"']);
  assert.deepEqual(diffCatalog(data, catalogData(result.plugins)), ['- effector-github-settings: v0.1.0']);
  assert.deepEqual(checkCatalog(catalogText(result.plugins, listed.effectors), result.plugins, listed.effectors), []);
});

test('full sync writes effector instances and current and released pages; catalog-only and check include them', async () => {
  const dir = tempSite();
  try {
    fs.copyFileSync(new URL('./plugin-ref.schema.json', import.meta.url), path.join(dir, 'scripts/plugin-ref.schema.json'));
    fs.writeFileSync(path.join(dir, 'instances.yaml'), 'version: 1\ninstances:\n  - id: api\n    kind: product\n    repo: o/api\n    path: api\n    route: api\n    label: API\n');
    // Existing version lines avoid invoking the real version-cut CLI in this fixture.
    for (const id of ['effector-github-settings', 'effector-slack-notify', 'effector-webhook', 'plugin-github-settings']) {
      fs.writeFileSync(path.join(dir, `${id}_versions.json`), '["0.1"]');
      fs.mkdirSync(path.join(dir, `${id}_versioned_docs/version-0.1`), {recursive: true});
    }
    const dry = await runIn(dir, ['--dry-run'], effectorGitHub());
    assert.equal(dry.code, 0, dry.err);
    for (const name of ['github-settings', 'slack-notify', 'webhook']) assert.match(dry.out, new RegExp(`effector-${name} v0.1.0`));
    assert.equal(loadManifest(dir).instances.length, 1);
    const full = await runIn(dir, [], effectorGitHub());
    assert.equal(full.code, 0, full.err);
    const inst = loadManifest(dir).instances.find((i) => i.id === 'effector-github-settings');
    const page = fs.readFileSync(path.join(dir, inst.path, 'index.md'), 'utf8');
    assert.equal(page, fs.readFileSync(path.join(dir, `${inst.id}_versioned_docs/version-0.1/index.md`), 'utf8'));
    assert.match(page, /## Actions and targets/);
    const before = snapshot(dir);
    const check = await runIn(dir, ['--check'], effectorGitHub());
    assert.equal(check.code, 0, check.err);
    assert.deepEqual(snapshot(dir), before);
    const file = path.join(dir, 'src/data/catalog.json');
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('v0.1.0', 'v0.0.9'));
    const stale = await runIn(dir, ['--check'], effectorGitHub());
    assert.equal(stale.code, 1);
    assert.match(stale.err, /~ effector-github-settings: version/);
    assert.equal((await runIn(dir, ['--catalog-only'], effectorGitHub())).code, 0);
    assert.deepEqual(snapshot(dir), before);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('full sync cuts a new effector minor line through Docusaurus', async () => {
  const dir = tempSite();
  try {
    const instance = newEffectorInstance('o', 'effector-webhook');
    fs.writeFileSync(path.join(dir, 'instances.yaml'), yaml.dump({version: 1, instances: [instance]}));
    fs.copyFileSync(new URL('./plugin-ref.schema.json', import.meta.url), path.join(dir, 'scripts/plugin-ref.schema.json'));
    fs.writeFileSync(path.join(dir, 'scripts/gen-sidebars.mjs'), '// No sidebar is needed for this single-page fixture.\n');
    const root = new URL('..', import.meta.url).pathname;
    fs.symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules'), 'dir');
    fs.writeFileSync(path.join(dir, 'docusaurus.config.cjs'), `module.exports = {
      title: 'Test', url: 'https://docs.example.test', baseUrl: '/',
      plugins: [[${JSON.stringify(path.join(root, 'node_modules/@docusaurus/plugin-content-docs'))}, {
        id: 'effector-webhook', path: 'effectors/webhook', routeBasePath: 'catalog/effectors/webhook', sidebarPath: false,
      }]],
    };`);
    const gh = fakeGitHub({repos: [{name: 'effector-webhook', description: 'Send a webhook.'}],
      releases: {'o/effector-webhook': ['v0.1.0']}, files: {'o/effector-webhook@v0.1.0:README.md': '# Webhook\n\nSend a webhook.\n'}});
    const result = await runIn(dir, [], gh);
    assert.equal(result.code, 0, result.err);
    assert.match(result.out, /cut: effector-webhook 0.1/);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'effector-webhook_versions.json'), 'utf8')), ['0.1']);
    const released = fs.readFileSync(path.join(dir, 'effector-webhook_versioned_docs/version-0.1/index.md'), 'utf8');
    assert.match(released, /Generated by scripts\/sync-catalog.mjs from o\/effector-webhook v0.1.0/);
    assert.match(released, /format: md/);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});
