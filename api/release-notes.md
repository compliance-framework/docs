---
title: Release notes
sidebar_position: 90
---

# Release notes for the 0.23 line

## v0.23.0 (2026-12-15)

### Highlights

- **Effectors.** Rules watch evidence and tell effector agents to act when it changes: notify someone, block a change or remediate. See [Effectors](./effectors/index.md).
- **Evidence filter badges.** An admin can publish a saved evidence filter as an SVG badge for a README. See [Evidence filter badges](./filter-badges.md).

### Added

- Add effectors: rules, rule actions and effects, signed webhook deliveries to effector agents, and the `/api/rules`, `/api/effects`, `/api/effector-actions` and effector routes under `/api/admin/agents` and `/api/agent`. They need the new `CCF_EFFECTOR_SIGNING_KEY` setting ([#643](https://github.com/compliance-framework/api/pull/643))
- Add the `rule` authorization resource, with the `read`, `create`, `update` and `delete` actions ([#643](https://github.com/compliance-framework/api/pull/643))
- Add saved evidence filter badges: the `badge` object on filters, the `filter:publish` permission, a badge preview route and an anonymous public badge route ([#586](https://github.com/compliance-framework/api/pull/586))
- Page an effect's changes and history in the routes the UI uses: `GET /api/effects/{id}/history` and `GET /api/effects/{id}/changes` take `page` and `limit` ([#651](https://github.com/compliance-framework/api/pull/651))
- Page an effect's subjects with `GET /api/effects/{id}/subjects`, and list only the first 100 on the effect itself ([#650](https://github.com/compliance-framework/api/pull/650))
- Add the `CCF_EFFECTOR_*` settings that size the rule engine's queues and the update debounce, and `CCF_DB_MAX_OPEN_CONNS` and `CCF_DB_MAX_IDLE_CONNS` for the database pool ([#647](https://github.com/compliance-framework/api/pull/647))

### Changed

- Coalesce an effect's `updated` deliveries: the first goes out `CCF_EFFECTOR_UPDATE_DEBOUNCE` (2 seconds by default) after it, as the latest generation, and carries the subjects that entered or left in between ([#649](https://github.com/compliance-framework/api/pull/649))
- Settle an effect without reloading all its subjects ([#648](https://github.com/compliance-framework/api/pull/648))
- Update `github.com/open-policy-agent/opa` to v1.23.0 ([#569](https://github.com/compliance-framework/api/pull/569))

### Fixed

- Reject a rule whose template fields don't parse, whose name another rule already has, or whose constant target is invalid, and count repeats correctly ([#646](https://github.com/compliance-framework/api/pull/646))
- Report a duplicate rule name together with the other field errors of a rule ([#653](https://github.com/compliance-framework/api/pull/653))
- Build `pkg/effector` on 32-bit targets ([#644](https://github.com/compliance-framework/api/pull/644))
- Update `github.com/gohugoio/hugo` to v0.170.0 for a security fix ([#634](https://github.com/compliance-framework/api/pull/634))
- Update the Go modules with security fixes ([#660](https://github.com/compliance-framework/api/pull/660))
- Update the non-major Go dependencies ([#636](https://github.com/compliance-framework/api/pull/636), [#661](https://github.com/compliance-framework/api/pull/661))
- Update the `aws-sdk-go-v2` modules ([#635](https://github.com/compliance-framework/api/pull/635), [#641](https://github.com/compliance-framework/api/pull/641), [#662](https://github.com/compliance-framework/api/pull/662))

### Breaking changes

None. The new tables and columns are created when the API starts, and effectors stay off until you set `CCF_EFFECTOR_SIGNING_KEY`. See [Upgrade to 0.23](./upgrade-to-0.23.md).
