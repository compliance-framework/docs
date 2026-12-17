---
title: Release notes
sidebar_position: 90
---

# Release notes for the 2.16 line

## v2.16.0 (2026-12-15)

### Highlights

- Create effects, preview their targets and inspect instance history and delivery status in the UI ([#448](https://github.com/compliance-framework/ui/pull/448)).
- Publish saved-filter compliance badges for READMEs and status pages ([#440](https://github.com/compliance-framework/ui/pull/440)).
- Inspect effector actions in the agent's effective configuration and make overlay-safe edits ([#456](https://github.com/compliance-framework/ui/pull/456)).

### Added

- Add Effects navigation, trigger/action editors, validation and preview, instance details, and agent Effector status ([#448](https://github.com/compliance-framework/ui/pull/448)). See [Effects](./features/effects.md) and [Agents](./features/agents.md).
- Add public badge settings, previews and embed copying to saved evidence filters ([#440](https://github.com/compliance-framework/ui/pull/440)). See [Saved-filter badges](./features/filter-badges.md).
- Show effector actions on the Effective summary with edits constrained by host authority ([#456](https://github.com/compliance-framework/ui/pull/456)).

### Changed

- Replace the default Vue favicon with the CCF logo ([#450](https://github.com/compliance-framework/ui/pull/450)).

### Fixed

- Preserve a filter's SSP binding when linking it to a component ([#441](https://github.com/compliance-framework/ui/pull/441)).
- Improve effector form validation, naming and CEL editor usability ([#451](https://github.com/compliance-framework/ui/pull/451)).
- Make sidebar folder headers behave like links ([#452](https://github.com/compliance-framework/ui/pull/452)).
- Fix empty states, sidebar highlighting and preference saves ([#453](https://github.com/compliance-framework/ui/pull/453)).
- Patch OS packages in the nginx image, including ALPINE-CVE-2026-107493, ALPINE-CVE-2026-107494, ALPINE-CVE-2026-11979 and ALPINE-CVE-2026-121482 ([#443](https://github.com/compliance-framework/ui/pull/443)).

For companion versions and post-upgrade checks, see [Upgrade to 2.16](./upgrade-to-2.16.md).
