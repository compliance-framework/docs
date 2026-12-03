---
title: Release notes
sidebar_position: 90
---

# Release notes for the 0.9 line

## v0.9.7 (2026-12-02)

### Fixed

- Build against the API v0.22.6 and `gooci` v0.0.12 ([#179](https://github.com/compliance-framework/agent/pull/179)), after an intermediate bump to the API v0.22.5 ([#155](https://github.com/compliance-framework/agent/pull/155))
- Patch OS packages in the CI image's `debian:bookworm-slim` base, DEBIAN-CVE-2025-6020 and DEBIAN-CVE-2026-85091 ([#163](https://github.com/compliance-framework/agent/pull/163), [#164](https://github.com/compliance-framework/agent/pull/164))
- Update `github.com/klauspost/compress` to v1.20.2, a security fix ([#152](https://github.com/compliance-framework/agent/pull/152))
- Update `gopkg.in/yaml.v2` to v3 ([#145](https://github.com/compliance-framework/agent/pull/145))
- Update the Go modules with security fixes ([#157](https://github.com/compliance-framework/agent/pull/157))
- Update the non-major Go dependencies ([#148](https://github.com/compliance-framework/agent/pull/148), [#156](https://github.com/compliance-framework/agent/pull/156))

### Breaking changes

None.

## v0.9.6 (2026-11-02)

### Fixed

- Build against the API v0.22.2 and `gooci` v0.0.11 ([#146](https://github.com/compliance-framework/agent/pull/146))

### Breaking changes

None.

## v0.9.5 (2026-10-29)

### Changed

- Build the agent binary with `CGO_ENABLED=0` and move the image's final stage from `gcr.io/distroless/base-debian12` to `gcr.io/distroless/static-debian12`; the Cloud Custodian image is patched to clear its HIGH and CRITICAL findings ([#144](https://github.com/compliance-framework/agent/pull/144))
- Pin the Cloud Custodian image's `cloudcustodian/c7n` base to a tag as well as a digest, so Renovate can update it ([#139](https://github.com/compliance-framework/agent/pull/139))

### Fixed

- Build with the Go 1.26.10 toolchain so Renovate can ship Go security fixes ([#141](https://github.com/compliance-framework/agent/pull/141))
- Build against the API v0.22.1 and the Go 1.26.10 toolchain ([#142](https://github.com/compliance-framework/agent/pull/142))

### Breaking changes

None.

## v0.9.4 (2026-10-28)

### Fixed

- Build against the API v0.22.0 ([#137](https://github.com/compliance-framework/agent/pull/137))
- Update `github.com/defenseunicorns/go-oscal` to v0.7.2 ([#136](https://github.com/compliance-framework/agent/pull/136))
- Update the non-major Go dependencies ([#134](https://github.com/compliance-framework/agent/pull/134))

### Breaking changes

None.

## v0.9.3 (2026-10-14)

### Fixed

- Build against `gooci` v0.0.10 ([#131](https://github.com/compliance-framework/agent/pull/131))

### Breaking changes

None.

## v0.9.2 (2026-10-14)

### Fixed

- Build against the API v0.21.1 and `gooci` v0.0.9 ([#130](https://github.com/compliance-framework/agent/pull/130))
- Update `github.com/moby/go-archive` to v0.3.0, a security fix ([#119](https://github.com/compliance-framework/agent/pull/119))
- Update `golang.org/x/crypto` to v0.56.0, a security fix ([#120](https://github.com/compliance-framework/agent/pull/120))
- Update `golang.org/x/net` to v0.60.0, a security fix ([#121](https://github.com/compliance-framework/agent/pull/121))
- Update `google.golang.org/grpc` to v1.83.1, then v1.83.2, security fixes ([#123](https://github.com/compliance-framework/agent/pull/123), [#129](https://github.com/compliance-framework/agent/pull/129))

### Breaking changes

None.

## v0.9.1 (2026-10-12)

### Fixed

- Build against `gooci` v0.0.8 ([#117](https://github.com/compliance-framework/agent/pull/117))

### Breaking changes

None.

## v0.9.0 (2026-10-06)

### Highlights

- The agent can pull a configuration overlay that an administrator saves in the API, with `remote_config.mode` set to `apply_safe` or `apply_all`, and cache it between runs.
- An instance keeps a stable ID and a state directory, so repeated one-shot runs report as one agent.

### Added

- Fill in `_policy_source` and `_policy_digest` on evidence from a plugin built against an older agent library, when its `_policy_path` label names one of the policy paths the plugin was given ([#102](https://github.com/compliance-framework/agent/pull/102))
- Keep a stable instance ID and a per-instance state directory, set with `CCF_INSTANCE_ID` and `--instance-id`, and `CCF_STATE_DIR` and `--state-dir` ([#104](https://github.com/compliance-framework/agent/pull/104))
- Reload a changed configuration file by preparing the new configuration first and only then cancelling the running plugins ([#105](https://github.com/compliance-framework/agent/pull/105), [#106](https://github.com/compliance-framework/agent/pull/106))
- Read the agent library version a plugin binary was built with, from its Go build info, without starting the plugin ([#107](https://github.com/compliance-framework/agent/pull/107))
- Report the agent's configuration to the API, with `remote_config.mode` set to `report`, `apply_safe` or `apply_all` ([#108](https://github.com/compliance-framework/agent/pull/108))
- Keep the last fetched and applied remote configuration overlay, with its ETag and the revisions it rejected, in the state directory, so a rejection is still reported after a restart ([#109](https://github.com/compliance-framework/agent/pull/109))
- Pull and apply a remote configuration overlay, with `remote_config.mode` set to `apply_safe` or `apply_all` ([#110](https://github.com/compliance-framework/agent/pull/110))
- Read an environment variable in a plugin's settings with a `${env:NAME}` placeholder ([#111](https://github.com/compliance-framework/agent/pull/111))
- Turn a plugin off without removing it from the configuration file, with its `enabled` flag, which defaults to true ([#103](https://github.com/compliance-framework/agent/pull/103))

### Changed

- Decode the configuration file into the API's `pkg/agentconfig` types and validate it with the shared rules, so agent and API classify a policy source the same way ([#103](https://github.com/compliance-framework/agent/pull/103))

### Fixed

- Send a local policy bundle that is already an archive, such as `opa build`'s `bundle.tar.gz`, to the API as it is, instead of wrapping it in another tar ([#100](https://github.com/compliance-framework/agent/pull/100))

### Breaking changes

None.
