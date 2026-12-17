---
reference_components: true
title: Agents
description: Inspect agent effector registrations and review safe remote configuration changes.
---

# Agents

Operators use the Continuous Compliance Framework (CCF) UI to inspect registered agents and their effector actions. The **Configuration** view shows what each instance runs and whether a proposed overlay will apply.

## How it works

An agent reports its host configuration and registered actions to the API. The UI's **Effector** tab shows delivery readiness; **Configuration** > **Effective** shows the merged configuration. These views answer different questions: what the agent advertises, and what configuration an instance reports.

An overlay can narrow an effector's authority, but cannot widen it, even in `apply_all`. Host settings remain the authority for the webhook listener and the actions a plugin may perform.

## Before you start

Use UI 2.16.0, API 0.23.0 and Agent 0.10.0. Configure the agent on its host using the [Agent 0.10 effector guide](/agent/0.10/effectors) and [configuration reference](/agent/0.10/configuration).

You need `agent:read` to open agents and their configuration or effector status, `agent:configure` to save overlays, and `admin:manage` to change an effector's **Base URL**. There is no additional UI feature flag. An instance in `off` or `report` mode does not apply remote changes.

## Use it

These captures use UI v2.16.0 and API v0.23.0 in a temporary environment with fictional data. Agent configuration and registration reports are synthetic examples in the Agent 0.10 format. The webhook is not set; these views do not demonstrate a completed delivery.

![Inspect the agent Effector tab, open Configuration and view effector actions in the Effective summary.](/img/ui/2.16/agent-effector-effective.gif)

### Inspect the effector

Open **Global** > **Integrations** > **Agents**, select an agent, then **Effector**.

- **Webhook** shows `not-set`, `pending-verify`, `ready` or `failing`. No deliveries go to an unset or unverified URL.
- As an administrator, enter **Base URL** and select **Save**. The API appends `/v1/webhook`. Changing the URL resets verification until the agent answers a challenge. Use an absolute HTTPS URL with no credentials, query or fragment; HTTP requires the API's explicit insecure-webhook allowance.
- **Deliveries to**, **Verified** and **Deliveries (24h)** summarize the destination and accepted webhook calls. A separate failure count identifies instances that failed to apply.
- **Instances** shows **Instance**, **Version**, **Health** and **Last heartbeat**; health is `fresh` or `stale`.
- **Registered effector actions** lists **Action**, **Plugin**, **Kind**, **Trigger kinds** and **Targets**. These come from the agent's configuration and cannot be edited in this tab. An action with no fresh registration is marked **offline**.
- **Used by** links to effects using this agent and identifies degraded actions.

### Review effective configuration

Open **Configuration**, choose an instance, then **Effective** > **Summary**. Effector plugin cards include **Actions** with **Effect**, **Publish targets**, **Include targets**, **Exclude targets**, **Rule kinds**, timing fields, configuration and parameters. Provenance indicators distinguish file values from overlay values. Use **YAML** for the effective document; **File**, **Overlay** and **History** provide the other configuration views.

Changes remain pending until you select **Review & save**. Inspect the proposed diff, validation results and each instance's application decision before saving. A saved desired revision is not proof that every instance applied it; check instance status afterward. Stale instances are not evidence that a change is safe to apply.

### Keep overlay edits within host authority

The UI offers narrowing controls for effector scope:

- Remove include patterns while keeping at least one; add exclude patterns.
- Narrow **Rule kinds** while keeping at least one explicit kind.
- Select **Stop publishing targets** to disable target publication.
- Remove actions when allowed. **Restore**, **Undo removal** and **Use file value** remove the corresponding overlay restriction rather than granting authority beyond the file.

The UI locks plugin `type`, action `effect` and the top-level `effector` settings. It does not offer controls to add actions, widen includes, remove excludes or turn target publication on beyond the file's authority. Configuration keys and action parameters also obey the instance's remote configuration mode and allowed flags. Check the preview for the actual values: an editable field is not a guarantee that every instance applies every edit.

## Troubleshooting

- **pending-verify:** check API-to-agent reachability, the configured base URL and the signing-key setup in the [API guide](/api/0.23/effectors).
- **fresh but application failed:** webhook acceptance and plugin application are separate. Inspect the effect instance's **Applied status**.
- **A field is locked or restricted:** inspect its explanation and the instance's remote mode. Change host authority on the host; an overlay cannot grant broader effector scope.
- **Another revision was saved:** review the conflict and the latest changes before saving again. Use **Discard** to abandon pending edits.

## Related

- [Effects](./effects.md)
- [Agent 0.10 effectors](/agent/0.10/effectors)
- [API 0.23 effectors](/api/0.23/effectors)
