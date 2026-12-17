# Shared component rollout audit

Presentation audit for docs issue #249, against main at b6aa06b.
The approved scope covers general pages and the Catalog, current pages and each
instance's newest released line. Product lines are now API 0.23, UI 2.16 and Agent
0.10; the planning ticket named earlier lines. Only presentation gaps on the
newest lines are repaired here. Older lines remain untouched.

## Rendering and preservation

All 23 plugins use shared copy blocks and source navigation cards. Existing
requirements sections use visible callouts; pages without a requirements section
retain their existing configuration and reference content. The renderer retains CommonMark parsing: braces, placeholders,
comments, backticks, nested headings and links remain content. Trusted remark
nodes introduce components after parsing. Policy input, subject identity fields,
configuration and policies catalogs remain visible tables. Examples stay in
reading order as separate copy blocks: they describe distinct inputs, subjects or
procedures, so readers do not need to discover required content behind tabs.
Existing code groups on other page families retain alternative representations.

Each index was read from its own recorded README tag through GitHub's contents
API and regenerated with its existing bundle versions and controls, its reference
file and its front matter. Both current and released inputs are handled separately.
ECR indexes remain at v0.1.3; their release notes still include v0.1.4. The renderer
retains the existing correction of an upstream spelling error in APT's README.
A second pinned render produced identical pages. Tests cover distinct current and
released tags, dry runs, repeatability, missing input and no partial writes.

The independently required Catalog refresh changes only GitHub Repositories from
v0.12.1 to v0.12.2. It does not refresh any index or policy table.

## Plugin coverage

Each row covers current index, newest released index and newest released release
notes. Release notes retain chronological headings, dates, entries and every PR
link; a related card points to the reference in that same version.

| Instance | Newest line | Current source | Released source |
|---|---|---|---|
| plugin-aws-ecr | 0.1 | v0.1.3 | v0.1.3 |
| plugin-apt-versions | 0.7 | v0.7.2 | v0.7.2 |
| plugin-aws-acm | 0.1 | v0.1.3 | v0.1.3 |
| plugin-aws-apigateway | 0.1 | v0.1.2 | v0.1.2 |
| plugin-aws-cloudfront | 0.1 | v0.1.2 | v0.1.2 |
| plugin-aws-ec2 | 0.4 | v0.4.3 | v0.4.3 |
| plugin-aws-eks | 0.1 | v0.1.4 | v0.1.4 |
| plugin-aws-elb | 0.1 | v0.1.3 | v0.1.3 |
| plugin-aws-rds-aurora-psql | 0.3 | v0.3.4 | v0.3.4 |
| plugin-aws-s3 | 0.1 | v0.1.3 | v0.1.3 |
| plugin-aws-secretsmanager | 0.1 | v0.1.4 | v0.1.4 |
| plugin-aws-vpc | 0.3 | v0.3.3 | v0.3.3 |
| plugin-cloud-custodian | 0.3 | v0.3.2 | v0.3.2 |
| plugin-dependabot | 0.10 | v0.10.0 | v0.10.0 |
| plugin-file-attestation | 0.2 | v0.2.3 | v0.2.3 |
| plugin-github-repositories | 0.12 | v0.12.0 | v0.12.0 |
| plugin-github-settings | 0.8 | v0.8.0 | v0.8.0 |
| plugin-gitlab-repositories | 0.1 | v0.1.3 | v0.1.3 |
| plugin-http-collector | 0.2 | v0.2.2 | v0.2.2 |
| plugin-intruder | 0.2 | v0.2.2 | v0.2.2 |
| plugin-jira | 0.2 | v0.2.5 | v0.2.5 |
| plugin-k8s | 0.2 | v0.2.4 | v0.2.4 |
| plugin-local-ssh | 0.5 | v0.5.2 | v0.5.2 |

## General pages and Catalog

The six general pages retain the preceding rollout's navigation and callouts:
`docs/index.md`, `docs/introduction/index.md`, `docs/concepts.md`,
`docs/glossary.md`, `docs/oscal/index.md` and
`docs/oscal/risks-findings-observations.md`.
The Catalog retains plugin cards and its complete policy reference data. Glossary
terms, OSCAL definitions, architecture prose and policy field descriptions stay
plain text or tables for scanning and direct linking. Tutorial pages retain their
existing steps, checkpoints, code groups and media. No tutorial or media changes
are needed for this presentation pass.

## Product page coverage

Every current and newest released product page was inspected. The inventory below
records shared components present in the source or enabled by the remark opt-in.
Reference tables and prose inside these pages remain visible. Release histories
and upgrade checklists without commands or related-link groups remain plain: their
chronology and ordered checks are already suitable reference presentation.

| Page | Presentation |
|---|---|
| `api/architecture/agents.md` | CardGroup |
| `api/architecture/external.md` | CardGroup |
| `api/architecture/index.md` | CardGroup |
| `api/architecture/plugins.md` | CardGroup |
| `api/architecture/policies.md` | CardGroup |
| `api/authentication-and-permissions.md` | Warning, Steps, CopyBlock, CardGroup |
| `api/cli-reference.md` | CopyBlock, Warning, CardGroup |
| `api/configuration.md` | CopyBlock |
| `api/effectors-operations.md` | CardGroup |
| `api/effectors-rules.md` | CardGroup, remark snippets, prerequisites and related links |
| `api/effectors.md` | CardGroup, remark snippets, prerequisites and related links |
| `api/filter-badges.md` | CardGroup, remark snippets, prerequisites and related links |
| `api/index.md` | CopyBlock, CardGroup |
| `api/notifications.md` | CopyBlock, Info, Warning, CardGroup |
| `api/release-notes.md` | Plain reference history or upgrade checks |
| `api/single-sign-on.md` | Warning, Steps, CopyBlock, CardGroup |
| `api/upgrade-to-0.23.md` | Plain reference history or upgrade checks |
| `api_versioned_docs/version-0.23/architecture/agents.md` | CardGroup |
| `api_versioned_docs/version-0.23/architecture/external.md` | CardGroup |
| `api_versioned_docs/version-0.23/architecture/index.md` | CardGroup |
| `api_versioned_docs/version-0.23/architecture/plugins.md` | CardGroup |
| `api_versioned_docs/version-0.23/architecture/policies.md` | CardGroup |
| `api_versioned_docs/version-0.23/authentication-and-permissions.md` | remark snippets, prerequisites and related links |
| `api_versioned_docs/version-0.23/cli-reference.md` | remark snippets, prerequisites and related links |
| `api_versioned_docs/version-0.23/configuration.md` | CopyBlock |
| `api_versioned_docs/version-0.23/effectors-operations.md` | CardGroup |
| `api_versioned_docs/version-0.23/effectors-rules.md` | CardGroup, remark snippets, prerequisites and related links |
| `api_versioned_docs/version-0.23/effectors.md` | CardGroup, remark snippets, prerequisites and related links |
| `api_versioned_docs/version-0.23/filter-badges.md` | CardGroup, remark snippets, prerequisites and related links |
| `api_versioned_docs/version-0.23/index.md` | remark snippets, prerequisites and related links |
| `api_versioned_docs/version-0.23/notifications.md` | remark snippets, prerequisites and related links |
| `api_versioned_docs/version-0.23/release-notes.md` | Plain reference history or upgrade checks |
| `api_versioned_docs/version-0.23/single-sign-on.md` | remark snippets, prerequisites and related links |
| `api_versioned_docs/version-0.23/upgrade-to-0.23.md` | Plain reference history or upgrade checks |
| `ui/configuration.md` | CopyBlock |
| `ui/features/administration.md` | Info, Steps, CardGroup |
| `ui/features/agents.md` | remark snippets, prerequisites and related links |
| `ui/features/control-definitions.md` | Info, Steps, CardGroup |
| `ui/features/controls.md` | Info, Steps, CardGroup |
| `ui/features/effects.md` | remark snippets, prerequisites and related links |
| `ui/features/evidence.md` | Info, Steps, CopyBlock, CardGroup |
| `ui/features/filter-badges.md` | remark snippets, prerequisites and related links |
| `ui/features/risks.md` | Info, Steps, CardGroup |
| `ui/features/systems.md` | Info, Steps, CardGroup |
| `ui/features/workflows.md` | Info, Steps, CardGroup |
| `ui/index.md` | Steps, CopyBlock, CardGroup, remark snippets, prerequisites and related links |
| `ui/navigation.md` | CardGroup |
| `ui/release-notes.md` | Plain reference history or upgrade checks |
| `ui/upgrade-to-2.16.md` | Plain reference history or upgrade checks |
| `ui_versioned_docs/version-2.16/configuration.md` | CopyBlock |
| `ui_versioned_docs/version-2.16/features/administration.md` | remark snippets, prerequisites and related links |
| `ui_versioned_docs/version-2.16/features/agents.md` | remark snippets, prerequisites and related links |
| `ui_versioned_docs/version-2.16/features/control-definitions.md` | remark snippets, prerequisites and related links |
| `ui_versioned_docs/version-2.16/features/controls.md` | remark snippets, prerequisites and related links |
| `ui_versioned_docs/version-2.16/features/effects.md` | remark snippets, prerequisites and related links |
| `ui_versioned_docs/version-2.16/features/evidence.md` | remark snippets, prerequisites and related links |
| `ui_versioned_docs/version-2.16/features/filter-badges.md` | remark snippets, prerequisites and related links |
| `ui_versioned_docs/version-2.16/features/risks.md` | remark snippets, prerequisites and related links |
| `ui_versioned_docs/version-2.16/features/systems.md` | remark snippets, prerequisites and related links |
| `ui_versioned_docs/version-2.16/features/workflows.md` | remark snippets, prerequisites and related links |
| `ui_versioned_docs/version-2.16/index.md` | remark snippets, prerequisites and related links |
| `ui_versioned_docs/version-2.16/navigation.md` | remark snippets, prerequisites and related links |
| `ui_versioned_docs/version-2.16/release-notes.md` | Plain reference history or upgrade checks |
| `ui_versioned_docs/version-2.16/upgrade-to-2.16.md` | Plain reference history or upgrade checks |
| `agent/configuration.md` | CopyBlock |
| `agent/effectors.md` | CopyBlock, CardGroup |
| `agent/index.md` | Info, CopyBlock, Steps, CardGroup |
| `agent/plugins.md` | Warning, CardGroup |
| `agent/release-notes.md` | Plain reference history or upgrade checks |
| `agent/upgrade-to-0.10.md` | CopyBlock |
| `agent_versioned_docs/version-0.10/configuration.md` | CopyBlock |
| `agent_versioned_docs/version-0.10/effectors.md` | CopyBlock, CardGroup |
| `agent_versioned_docs/version-0.10/index.md` | CopyBlock |
| `agent_versioned_docs/version-0.10/plugins.md` | remark snippets, prerequisites and related links |
| `agent_versioned_docs/version-0.10/release-notes.md` | Plain reference history or upgrade checks |
| `agent_versioned_docs/version-0.10/upgrade-to-0.10.md` | CopyBlock |

## Validation

- Installed dependencies with the frozen Yarn lockfile; manifests and lockfile unchanged.
- Tests cover Markdown safety and compiled component output, including retained tables,
  existing MDX, literal placeholders and comments, rich lists and nested headings.
- Production and development previews: ECR and Kubernetes indexes, ECR release notes,
  GitHub Repositories, API CLI reference, UI Effects and the shared component examples.
- Light and dark themes, 1280px and 390px widths: no document overflow or literal
  component tags. Copy buttons work from the keyboard and copy the exact snippet;
  code-group arrow and Home keys switch tabs. Version-relative cards resolve under
  the /docs/ base URL. Tables and source navigation remain visible.
- Content comparison confirms page bodies, front matter, tables, examples, provenance,
  headings and release links are identical apart from component opt-ins and appended
  related navigation. No older snapshot, OpenAPI spec, version list or sidebar changed.
  In particular GitHub Repositories 0.10, GitHub Settings 0.6 and Dependabot 0.8 are untouched.
- Required checks: yarn test, yarn build, yarn spellcheck and sync-catalog --check.

