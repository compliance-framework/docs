---
reference_components: true
title: Saved-filter badges
description: Publish, embed and revoke a saved evidence filter's public compliance badge.
---

# Saved-filter badges

Compliance users and operators can publish a saved evidence filter's aggregate compliance state as a public SVG badge in the Continuous Compliance Framework (CCF). Embed it in a README or status page without publishing individual evidence.

## How it works

The API renders the saved filter's label and one state: `passing`, `failing`, `no evidence` or `unknown`. The badge does not reveal evidence, counts or the filter expression. Publication is opt-in, and anyone with the public URL can read a published badge without signing in. Slugs are public names, not secrets.

## Before you start

Use UI 2.16.0 with API 0.23.0 and a saved evidence filter. No badge-specific UI setting or worker is required.

You need `filter:read` to open filters, `filter:create` or `filter:update` to save them, and `filter:publish` to change badge settings. Reading the authenticated state preview also needs `evidence:read`. Changing what a published filter selects requires `filter:publish` too. See [API 0.23 permissions](/api/0.23/authentication-and-permissions).

## Use it

These captures use UI v2.16.0 and API v0.23.0 in a temporary environment with fictional data. Agent configuration and registration reports are synthetic examples in the Agent 0.10 format.

![View a published fictional filter badge and its embed, then clear publication to review the revocation notice before saving.](/img/ui/2.16/filter-badge-embed-revoke.gif)

### Publish and embed

1. Open **Global** > **Integrations** > **Evidence Filters**, then create or edit a filter.
2. Under **Public badge**, select **Publish the badge at a public URL**.
3. Enter **Label** and **URL slug**. The label defaults to `compliance` and accepts 1–64 characters without control characters. The slug accepts up to 63 lowercase ASCII letters and digits separated by single hyphens. It must be unique, including across unpublished filters with reserved slugs.
4. Save the filter. The preview uses the saved filter's current state; editing the label does not change which evidence it selects.
5. Under **Published**, select **Copy URL** or **Copy Markdown** and paste it into your status page or README. The URL uses the configured API address and `/api/public/badges/<slug>.svg`.

When you have unsaved changes, the embed still describes the saved badge. Review publication and slug-change notices before saving.

### Revoke or rename

Clear **Publish the badge at a public URL** and save to stop the URL working. The saved slug stays reserved; publishing it again restores the same URL.

Changing or clearing **URL slug** releases the old slug when you save. The old URL stops working without a redirect, existing embeds break, and another filter can claim that slug. Image proxies, including GitHub's, may keep displaying an older image after a change or revocation.

## Troubleshooting

- **Badge controls are disabled:** check `filter:publish`. Ordinary filter editing permission does not grant publication rights.
- **The preview is unknown or cannot load:** save the filter, check `evidence:read`, then use **Retry**. An unsaved label can preview with the saved state.
- **The slug is rejected:** check its format and whether another filter reserves it, even if that filter's badge is disabled.
- **An embed is stale:** verify the saved public URL directly and allow the embedding site's image cache to refresh.

## Related

- [Evidence filters](./evidence.md#evidence-filters)
- [API 0.23 saved-filter badges](/api/0.23/filter-badges)
