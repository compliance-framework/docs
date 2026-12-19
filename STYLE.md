# Docs style guide

How pages on this site are written. It applies to every page, whether a person or the factory's `docs-style` and `docs-release` skills wrote it, and reviewers check pages against it.

## Audience and voice

The site has three main readers:

- **Operators** who install, configure and upgrade CCF (API, UI, agent and plugins).
- **Compliance and GRC users** who work in the UI: assessments, controls, evidence and reports.
- **Developers** who write plugins and policies, or contribute to CCF.

Say near the top of each page which of them it's for, when it isn't obvious.

Voice:

- Talk to the reader as "you", in the present tense and active voice: "The agent sends results to the API", not "Results will be sent by the agent".
- Keep sentences short, one idea each. Lead with what the reader can do or needs to know, then the detail.
- Be exact. Name the setting, endpoint, permission or screen, with its real value and default. If you aren't sure a claim holds for the version you're documenting, check it on the running system or leave it out.
- Use sentence case for headings ("Configure the agent", not "Configure The Agent").
- Use US English spelling ("organization", "authorize").
- Put commands, settings, paths and values in `code`. Give each command its own fenced code block with a language tag (`sh`, `yaml`, `json`).
- Don't write marketing copy, filler ("simply", "just", "easy") or future promises. Document what's released.

## Page skeletons

Each page type has a fixed skeleton. Keep the sections in this order and drop the ones that don't apply. Don't add new top-level sections without a reason.

### Release notes

One page per minor line (for example `api` `0.21`), with one section per release, newest first.

```md
## v0.21.1 (YYYY-MM-DD)

### Highlights
<!-- The one to three changes that matter most, e.g. a performance gain, in one or two sentences each. -->

### Added
- <change> ([#123](https://github.com/compliance-framework/<repo>/pull/123))

### Changed
### Fixed
### Breaking changes
<!-- Each one links to the upgrade guide. -->
```

Every item links to its pull request. Patch releases add a section to their minor line's page; they never start a new page.

### Configuration reference

One table per component, one row per setting, sorted by name (the row here is only an example):

| Setting | Purpose | Type | Default | Example |
|---|---|---|---|---|
| `CCF_EXAMPLE_SETTING` | What it controls, in one sentence. | `int` | `100` | `CCF_EXAMPLE_SETTING=250` |

- **Setting:** the exact environment variable or config key.
- **Purpose:** what changes when you set it. Mention the allowed values for an enum and the unit for a duration or size.
- **Type:** `string`, `int`, `bool`, `duration`, `list` and so on.
- **Default:** the real default at this version, or *required* if there isn't one.
- **Example:** a value someone would actually use.

Mark a setting added in this line with *(new in 0.21)* in its Purpose cell, and a deprecated one with *(deprecated: use `CCF_OTHER`)*.

### Feature guide

```md
# <Feature name>

<What it's for, in one or two sentences, and who uses it.>

## How it works
## Before you start
<!-- Versions, settings and the permissions (roles) the reader needs. -->
## Enable it
## Use it
<!-- Step by step. Prefer a GIF of the flow over paragraphs (see Media). -->
## Troubleshooting
## Related
```

### Shared components on reference and feature pages

The components in `docs/tutorials/components.mdx` are globally available on general,
current and released MDX pages. Keep the page type's skeleton; components do not
turn a reference or feature guide into a tutorial.

- Keep configuration tables visible, with **Setting, Purpose, Type, Default,
  Example**, sorted by setting. Keep policies catalogs and field tables too.
  Existing tables, `CopyBlock`, callouts and optional `Accordion` details suffice
  for configuration flags; no separate flag component is needed.
- Use `CopyBlock` for each command or complete configuration example. Use
  `CodeGroup` for alternative files or representations of the same example.
  If readers need every file or command, show each in reading order, outside tabs.
- Use `Steps` for ordered task stages inside **Enable it** or **Use it**, without
  changing heading anchors. Demo setup and `Checkpoint` belong to hands-on tutorials;
  reference and feature pages do not require them.
- Keep prerequisites, required settings, permissions and safety information visible
  in prose or a callout before the action. Never put them behind tabs or details.
- Use `CardGroup` in **Related** for related-page links, with descriptive titles.
  Use document-relative Markdown destinations in cards within a version, just as
  for ordinary Markdown links; root paths can switch readers to the newest line.
- Use `Accordion` for optional rationale, extended output or troubleshooting detail.
  Keep the answer needed to complete the task visible without opening it.

### Tutorials page

One hands-on walk through a topic, in `docs/tutorials/` (the **Tutorials** tab). It starts from a clean state and ends with a result the reader can inspect in the UI. Use the tutorial components (showcased in `docs/tutorials/components.mdx`) instead of raw HTML: `Steps` for the stages, `CopyBlock` for commands and files, `CodeGroup` when a step has more than one file, `Tabs` for variants of one step, the callouts for caveats, `Accordion` for details only some readers need and `Checkpoint` to close each step with what the reader should now see.

- **One tutorial per topic, covering everything in it.** Not a single action ("create evidence"), but everything a reader does with that topic in the UI: for evidence, creating it, re-submitting it, its expiry, finding it again, and so on.
- **10–15 minutes to complete.** Each tutorial says at the top, under its title, how long it takes. Only if a topic takes longer is it split into more tutorials for the same area.
- **The first step is always the shared partial** `docs/tutorials/_start-demo-environment.mdx`: "Create a new demo environment on a clean slate at https://demo.continuouscompliance.io." Import it and render it as the content of your first step. Keep it to that sentence and the link: no walkthrough of the demo portal and no screenshots of it.
- **Each step after the first ends with a checkpoint:** a `<Checkpoint>` with what the reader should now see, and a screenshot of it taken from the real UI.
- **Tutorial images go in `static/img/tutorials/<tutorial>/`:** one directory per tutorial, following the Media rules below.

```mdx
import StartDemoEnvironment from './_start-demo-environment.mdx';

# <Tutorial title: what the reader can do at the end>

*Takes 10–15 minutes.* <What the tutorial ends with, in one or two sentences, and who it's for.>

## Before you start
<!-- The CCF version, the access the reader needs (roles, or a running system), and any earlier tutorial to do first. -->
## <First step title>
<!-- Always the shared first step: import the partial above and render it as the content of the first <Step>. -->
<StartDemoEnvironment />
## <Step titles, in order>
<!-- One `##` per stage: what the reader does, then a <Checkpoint> closing the stage with what they should now see: a sentence and a screenshot of the expected state, taken from the real UI and kept in `static/img/tutorials/<tutorial>/`. Name UI labels in bold. Give each command its own CopyBlock. -->
## Check your work
<!-- How the reader sees the result in the UI, and what it means. -->
## Next steps
<!-- CardGroup links to the tutorials that build on this one. -->
```

### Upgrade guide

For minor and major releases. One page per target line, for example "Upgrade to 0.21".

```md
# Upgrade to <line>

## Before you upgrade
<!-- Supported starting versions, backups, required versions of the other components. -->
## Breaking changes
<!-- For each one: what changed, who's affected, and what to do. -->
## Renamed and removed settings
<!-- Table: old setting | new setting | notes. -->
## Migrations
<!-- Database or data migrations, whether they run on their own, and how long they take. -->
## After you upgrade
<!-- How to check it worked. -->
```

### Plugin page

The landing page of a plugin's own versioned instance:

```md
# <Plugin name>

<What it collects evidence about, in one or two sentences.>

## Requirements
<!-- Credentials, permissions on the target system, network access. -->
## Configuration
<!-- A configuration reference table (see above), then a complete example. -->
## Evidence collected
<!-- What it gathers and how often. -->
## Policy input
<!-- The document a policy receives: a table of its fields (name, type, meaning), then one example input. -->
## Subject templates
<!-- One `###` per subject template the plugin registers: what it describes, a table of its identity keys, and one example built from sample data. -->
## Policies
<!-- The policies catalog (below). -->
```

`scripts/sync-catalog.mjs` generates this page from the plugin's README at its release. `## Policy input` and `## Subject templates` come from the plugin's reference file, `scripts/plugin-ref/<instance id>.yaml`, not from the README; a plugin without one has neither section. README sections that fit none of these go under a `## How it works` section before **Requirements**, and its links under a `## Related` section at the end, as in the feature guide.

### Effector page

The landing page of an effector's own versioned instance, for operators configuring
its actions and rule authors choosing targets and parameters:

```md
# <Effector name>

<What it does to a target when a rule matches, in one or two sentences.>

## Requirements
<!-- Compatible agent and API versions, credentials, target-system permissions and network access. Keep safety warnings visible before configuration. -->
## Agent configuration
<!-- Configuration reference tables (see above) for plugin config and operator-only action config, sorted by setting, then a complete agent configuration example. Include remote configuration restrictions here. -->
## Actions and targets
<!-- Supported effects and rule kinds, default clear behavior, target schemes and value formats, target resolution and allowed target patterns. Include fixed and expression-based target examples where supported. -->
## Rule parameters
<!-- A configuration reference table for rule-settable parameters, then an example. Explain operator defaults and locks, validation, conditional fields and template syntax where supported. -->
## Behavior
<!-- What happens on each supported transition, clearing and reconciliation; results, links and stored refs; retries, deduplication and failure handling. Put payload and signature details in subsections where applicable. -->
## Related
<!-- Links to the source and release, and the released API and agent guides for setup, rules and operations. -->
```

Keep these sections in order and drop empty ones. Use the configuration reference
columns **Setting, Purpose, Type, Default, Example** for both operator settings and
rule parameters. Keep credentials and operator-only action config separate from
parameters a rule author can set. The collector sections **Evidence collected**,
**Policy input**, **Subject templates** and **Policies** do not apply.

Use the README at the effector's release as the input, with this mapping. This is
the page contract for catalog generation; it does not add effector support to
`scripts/sync-catalog.mjs` by itself.

| README section or content | Effector page destination |
|---|---|
| Title and introduction | Title and opening description; move version requirements and safety warnings to **Requirements**. |
| Configuration; Agent configuration; Agent config example; Example agent config | **Agent configuration**: settings tables before the complete example. Move bot scopes, token permissions and other prerequisites to **Requirements**. |
| Remote configuration | **Agent configuration**, after the example, with restrictions visible. |
| Manifest | **Actions and targets**, including capabilities, supported rule kinds and target schemes. Move target examples out of agent config examples into this section when they describe rule expressions. |
| Rule parameters, including subsections nested under Configuration | **Rule parameters**, including templates, defaults, locks and rule examples. |
| Behaviour; Delivery and results | **Behavior**, including transition tables, reconciliation, result statuses, links and refs. |
| Payload (schema v1); Headers and signature | Subsections of **Behavior**, preserving payload examples, signing and receiver deduplication requirements. |
| Links in the introduction or elsewhere | **Related** when they are general references; keep links needed to explain a setting or behavior beside that explanation. |
| Build; Release; Development | Omit contributor build, test and publishing procedures. Keep operator requirements in **Requirements** and released artifact references in **Agent configuration** or **Related**. |

This skeleton draws on `effector-slack-notify`, `effector-github-settings` and
`effector-webhook` at `v0.1.0`, alongside the API instance's effector guides (current sources:
`api/effectors/index.md`, `api/effectors/rules.md` and
`api/effectors/operations.md`). Link to the released shared guides for API setup,
rule lifecycle and delivery operations rather than copying them into each effector
page. Check compatibility at the documented
releases: a plugin capability does not mean every API release supports it.

### Policies catalog

A table on each plugin page, one row per policy bundle that works with the plugin (the values here are only an example):

| Bundle | Latest version | Controls covered | Compatible plugin lines |
|---|---|---|---|
| [`plugin-aws-ecr-image-policies`](https://github.com/compliance-framework/plugin-aws-ecr-image-policies) | `v1.2.0` | AC-3, CM-6 | `1.4`, `1.5` |

- **Bundle:** the policy repository, linked.
- **Latest version:** the newest release of the bundle.
- **Controls covered:** control IDs, comma separated.
- **Compatible plugin lines:** the plugin's minor lines, from the bundle's metadata where it has it, otherwise "latest".

A bundle release updates its row in every compatible minor line. It never cuts a plugin version.

## Media

- **Prefer a GIF over prose for UI flows.** If a reader would follow steps on screen, show them.
- **Limits:** at most 4 MB, at most 20 seconds, 1280 px wide.
- **Data:** record against the seeded showcase data only (`make demo-up-showcase` in `local-dev`). Never real customer data, real credentials or real hostnames.
- **Location:** `static/img/<instance>/<line>/`, for example `static/img/ui/2.12/create-assessment.gif`. Images for the general (unversioned) pages go in `static/img/`.
- **Names:** lowercase, hyphenated, saying what it shows (`create-assessment.gif`, not `recording1.gif`).
- **Alt text:** every image has alt text that says what it shows.
- **Diagrams:** give a light and a dark version with `ThemedImage`, as the architecture pages do, or use a Mermaid diagram.

## Links

- **Within a version, link with a relative path to the Markdown file:** `[Configuration](./configuration.md)`. The build checks these and fails on a broken one.
- **Never link a versioned page to `current`** (the unreleased "next" docs). Between instances, link to a released version line.
- **Don't link to `.archive/`.** It's outside the build.
- **External links** use `https` and the page's current address, not one that redirects. Link to a specific page, not a site's home page.
- **Link text** says where it goes: "see the [agent configuration](./configuration.md)", not "click [here](./configuration.md)".

## Terminology

- Use the terms in the [glossary](docs/glossary.md) with the meaning it gives them. If a term is missing or its meaning is disputed, update the glossary in the same pull request.
- Name the product "Continuous Compliance Framework" the first time on a page and "CCF" after that.
- Name components the way the glossary does: CCF Agent, CCF Plugins, CCF Policies, the API, the UI.
- Use control and framework IDs exactly as published (NIST SP 800-53 `AC-3`, OSCAL model names such as "Assessment Results").
- Write UI labels exactly as the UI shows them, in **bold**: "Select **New assessment**".

## i18n

- English is the source language. Every page is written in English first; translations follow it.
- A translated page has the same sections as its source. When the source changes, update or flag the translation in the same pull request.
- Write so a page translates well: short sentences, no idioms or jokes, no text inside images when a caption will do.
- Keep UI strings, settings, commands and code untranslated.
