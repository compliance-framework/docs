---
title: Upgrade to 2.16
sidebar_position: 85
---

# Upgrade to 2.16

This page is for operators upgrading the Continuous Compliance Framework (CCF) UI from 2.15 to 2.16.

## Before you upgrade

Deploy API 0.23.0 before enabling the new Effects and saved-filter badge flows. Use Agent 0.10.0 for effector action registration and delivery. Follow the [API 0.23 upgrade guide](/api/0.23/upgrade-to-0.23) and [Agent 0.10 upgrade guide](/agent/0.10/upgrade-to-0.10) first.

Keep your current UI image tag and `config.json` for rollback. Deploy the `ghcr.io/compliance-framework/ui:2.16.0` image using your existing runtime configuration.

The verified `src/defaultconfig.json`, `src/stores/config.ts` and `env.d.ts` at v2.16.0 define the same five runtime settings and five build-time variables as v2.15.3, with unchanged defaults. No setting is new in 2.16. The [configuration reference](./configuration.md) retains the release-specific provenance. The UI release introduces no database migration of its own; the companion API upgrade handles its schema.

## After you upgrade

- Reload the UI and verify sign-in, your active system and existing evidence filters.
- With the appropriate permissions, open **Integrations** > **Effects**, create a disabled draft and run **Preview**. Confirm that registered actions and target restrictions match the agent's configuration.
- Inspect **Agents** > **Effector** and **Configuration** > **Effective** for readiness, reported actions and revision status. Check an overlay preview before saving.
- Publish a fictional test filter's badge, check **Copy Markdown**, then unpublish it and verify the public URL stops working. Account for image proxy caching.
- Check a filter linked to a component still uses its intended SSP binding.

See [release notes](./release-notes.md) for the feature and fix PRs.
