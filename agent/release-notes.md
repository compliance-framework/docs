---
title: Agent 0.10 release notes
description: Changes in the Agent 0.10 release line.
sidebar_position: 6
---

# Agent 0.10 release notes

Changes for operators and developers using the Continuous Compliance Framework (CCF) Agent 0.10 line. For earlier releases, select their owning version line.

## v0.10.0 (2026-12-15)

### Highlights

- Run [effector plugins](./effectors.md) alongside collectors, with declared actions, local target boundaries and signed API deliveries. ([#187](https://github.com/compliance-framework/agent/pull/187))

### Added

- Long-lived effector processes, action parameters and locks, reconciliation, status reporting, listener health checks and metrics. ([#187](https://github.com/compliance-framework/agent/pull/187))
- `validate --config` checks files and effector plugin capabilities; `--skip-plugins` checks the file without fetching or starting plugins. ([#187](https://github.com/compliance-framework/agent/pull/187))
- Overlay safety checks forbid widening effector authority, including in `apply_all` mode. ([#187](https://github.com/compliance-framework/agent/pull/187))

### Changed

- Build against API `v0.23.0` and OPA `v1.23.0`. See the [upgrade requirements](./upgrade-to-0.10.md). ([#196](https://github.com/compliance-framework/agent/pull/196))
- Update non-major dependencies and security fixes. ([#193](https://github.com/compliance-framework/agent/pull/193), [#194](https://github.com/compliance-framework/agent/pull/194))

### Fixed

- Rename the internal `nul.go` file so Go can package the agent as a module; the `v0.10.0-rc1` module could not be downloaded. ([#189](https://github.com/compliance-framework/agent/pull/189))
- Patch Debian base-image packages. ([#192](https://github.com/compliance-framework/agent/pull/192))
