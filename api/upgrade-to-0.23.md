---
title: Upgrade to 0.23
description: What changes when you upgrade the API to 0.23, from new tables and filter columns, new settings and what to check afterwards.
sidebar_position: 91
---

# Upgrade to 0.23

This page is for **operators** upgrading the Continuous Compliance Framework (CCF) API to 0.23. It covers [v0.23.0](https://github.com/compliance-framework/api/releases/tag/v0.23.0). The release has no breaking changes and renames or removes no settings.

## Before you upgrade

- Back up the PostgreSQL database. The upgrade adds tables and columns.
- Read the [release notes](./release-notes.md) for what's new.

## Migrations

`api run` upgrades the schema at startup, the same as `api migrate up`, so you don't need a separate step. The upgrade:

- creates the tables for rules, rule actions, effects, effect history and deliveries, effector registrations and domain events, and their indexes;
- adds the badge settings to saved filters. Every existing filter stays unpublished, with the label `compliance` and no slug.

Nothing is rewritten in existing evidence or documents. `api migrate down` also drops the effector tables.

## New settings

Every new setting is optional.

- **Effectors** stay off until you set `CCF_EFFECTOR_SIGNING_KEY`. Until then the API records no domain events and runs no rules. See [Effectors](./effectors/index.md) to turn them on.
- **The database pool** now reads `CCF_DB_MAX_OPEN_CONNS` and `CCF_DB_MAX_IDLE_CONNS`. Their defaults, `50` and `25`, are the sizes the API used before.

The [configuration reference](./configuration.md) lists them, marked new in 0.23.

## After you upgrade

1. Check that the API starts and the log shows no migration error.
2. Request `GET /api/filters` with a token. Each filter has a `badge` object with `"enabled": false`.
3. If you turned effectors on, request `GET /api/rules/sources`. It lists the `evidence` source. Then follow [Effectors](./effectors/index.md#enable-it) to set an agent's webhook URL.
4. Grant `filter:publish` and the `rule` permissions to whoever needs them if you use the `cedar` driver or an AuthZEN policy decision point. See [Authentication and permissions](./authentication-and-permissions.md).
