---
title: Upgrade to 0.10
description: Prepare an Agent 0.9 deployment for Agent 0.10 and opt in to effector plugins.
sidebar_position: 5
---

# Upgrade to 0.10

This guide is for operators upgrading the Continuous Compliance Framework (CCF) Agent from `v0.9.7` to `v0.10.0`.

## Before you upgrade

Save your configuration file and preserve the agent's [state directory and instance identity](./index.md#where-the-agent-keeps-its-files). For effectors, deploy [API 0.23](/api/0.23/upgrade-to-0.23) first: Agent `v0.10.0` pins API `v0.23.0` in its Go module. If you build the agent or plugins from source, its `go.mod` requires Go `1.27.0` and selects toolchain `go1.27.5`; the API dependency moves OPA to `v1.23.0`.

Existing collector entries default to `collector`. They keep their scheduled or one-shot behavior; a collector-only configuration does not start an effector listener. Effector plugins are opt-in and require daemon mode, API credentials and a local listener configuration. See [Effector plugins](./effectors.md) before adding one.

If you tested the `v0.10.0-rc1` SDK, replace it with `v0.10.0`: the first release candidate could not be packaged as a Go module because of its internal filename. The final release includes the fix.

## After you upgrade

Validate your saved configuration with the new binary:

<CopyBlock language="sh" code="concom validate --config config.yaml --skip-plugins" />

For configurations with effectors, install the selected plugin binaries and set all referenced environment variables, then run full validation:

<CopyBlock language="sh" code="concom validate --config config.yaml" />

Start the agent and confirm that it keeps the same instance ID, collectors still send evidence, and configuration reports show the expected revision. For effectors, check listener readiness at `/readyz`, registration and URL verification in the API, and the status of a test effect against a fictional target. Check that target exclusions and parameter locks match your intended boundary. Leave `publish_targets` disabled: target publishing, provider webhook routes, observations, context and multiple replicas are not supported in 0.10.

Review [remote overlay safety](./effectors.md#remote-overlay-safety) before enabling `apply_safe` or `apply_all`. The top-level `effector` block and any expansion of effector authority remain forbidden remotely.
