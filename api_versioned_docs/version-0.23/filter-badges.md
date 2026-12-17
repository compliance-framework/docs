---
reference_components: true
title: Evidence filter badges
description: Publish a saved evidence filter as an SVG badge that shows its aggregate compliance state, and control who can publish.
sidebar_position: 8
---

# Evidence filter badges

In the Continuous Compliance Framework (CCF), a badge shows the aggregate compliance state of a saved evidence filter as an SVG image you can embed in a README or a web page. This page is for **admins** who publish badges and **operators** who expose them. It covers the API at [v0.23.0](https://github.com/compliance-framework/api/releases/tag/v0.23.0).

## How it works

Publishing is a setting on a saved filter, not an open endpoint: only filters an admin explicitly publishes have a public badge. The API reads the filter's current evidence, groups the latest evidence by state and renders one of four states:

| State | Shown when | Color |
|---|---|---|
| `passing` | There is evidence and all of it is `satisfied`. | Green |
| `failing` | Any evidence is `not-satisfied`. | Red |
| `unknown` | The evidence is in any other state, and none is `not-satisfied`. | Gray |
| `no evidence` | The filter matches no evidence. | Gray |

The badge discloses only its label and that state. It never shows counts, evidence, labels, filter definitions or links. It is a live rollup of recorded evidence, not an attestation, and the public route doesn't change how the evidence is aggregated.

## Before you start

- A saved evidence filter. Create one with `POST /api/filters`.
- Permission to publish: `filter:publish` as well as the usual filter permission. With the default `builtin` authorization driver, publishing needs the same admin check as other administration. With the `cedar` driver, only the `admin` role has it; contributors, auditors, viewers and agents don't. With an AuthZEN policy decision point, your policy must grant `publish` on `filter` explicitly. See [Authentication and permissions](./authentication-and-permissions.md).
- A way for readers to reach the API. The public route needs no token, but it only renders where the API is reachable, for example over HTTPS from the internet for a badge on github.com.

## Enable it

Add a `badge` object to the filter when you create it with `POST /api/filters`, or change it with `PUT /api/filters/{id}`.

```json
{
  "badge": {
    "enabled": true,
    "label": "compliance",
    "slug": "payments-service"
  }
}
```

| Field | Meaning |
|---|---|
| `enabled` | Publishes the badge. Defaults to `false`. It requires a `slug`. |
| `label` | The text on the left of the badge. `1` to `64` characters after trimming, with no control characters. Defaults to `compliance`. |
| `slug` | The public identifier: lowercase letters and digits separated by single hyphens, at most `63` characters. It is unique across all filters. |

Rules for writing the setting:

- A filter request without `badge` keeps the current settings on `PUT` and creates an unpublished filter on `POST`.
- A `badge` object replaces all badge settings, and fields you leave out take their defaults. An empty object resets the badge. To disable a badge and keep its slug, send `"enabled": false` with the `slug`; leaving the slug out releases it.
- A slug is public and isn't a secret, so don't put confidential names in it.
- Imports, clones and automatically created filters start unpublished. `api dashboards import` never changes the badge of a filter it overwrites.

Changing any badge setting needs `filter:publish`. While a filter's badge is published, changing its filter expression, SSP or scope-following through the filter routes needs `filter:publish` too, because that changes what the badge discloses. Editing an SSP's scope doesn't, and a scope-following badge reflects the change. The API answers `400` for an invalid setting, `403` without the permission and `409` when another filter holds the slug.

## Use it

Preview the badge with your token before you publish it. The preview renders whether or not the filter is published, and it needs `filter:read` and the same evidence read access as `GET /api/evidence/compliance-by-filter/{id}`.

```sh
curl -H "Authorization: Bearer $TOKEN" "$CCF_API/api/filters/$FILTER_ID/badge.svg"
```

Embed the public badge, which needs no token, in Markdown:

```md
![Compliance](https://api.example.com/api/public/badges/payments-service.svg)
```

Never embed the preview URL or a token. The public route ignores query parameters, so a cache-buster such as `?v=2` works.

## Behavior to plan for

- **Freshness.** The API caches the aggregate state per filter for up to 30 seconds, so new evidence can take that long to show. Revoking a badge and changing its label apply at once.
- **Revocation.** Disabling a badge, clearing or changing its slug, or deleting the filter makes the old URL answer `404` straight away. There are no redirects. A freed slug can be claimed by another filter, and an old embed then shows that filter's state. Copies already downloaded or cached by an image proxy, such as GitHub's, can't be recalled.
- **Unknown slugs.** An unknown, invalid or unpublished slug returns the same generic `404`.
- **Not behind the agent flag.** The public route is available whether or not you disabled public agent endpoints.
- **Rate limiting.** The API has no HTTP rate limiting. Rate-limit `/api/public/badges/` at your ingress before you expose it. You can expose only that path without exposing the rest of the API.

## Troubleshooting

| Symptom | Check |
|---|---|
| Saving the filter answers `403` | You need `filter:publish` as well as filter update. Under `builtin`, you must be an admin. |
| Saving answers `409` | Another filter holds the slug. Pick a different one. |
| Saving answers `400` | The slug isn't lowercase words separated by single hyphens, the label is empty, too long or has control characters, or `enabled` is `true` without a slug. |
| The public URL answers `404` | The slug isn't enabled, or the URL doesn't end in `.svg`. |
| The badge doesn't update | Allow up to 30 seconds, and check that GitHub's image proxy isn't serving an older copy. |

## Related

<CardGroup cols={2}>
  <Card title="Authentication and permissions" icon="🔐" href="./authentication-and-permissions.md" />
  <Card title="API overview" icon="📘" href="./index.md" />
</CardGroup>
