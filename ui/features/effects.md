---
reference_components: true
title: Effects
description: Create effects, preview their targets, and inspect delivery and application status.
---

# Effects

Operators use **Effects** in the Continuous Compliance Framework (CCF) UI to turn a condition over evidence into actions on targets. You can preview an effect before saving it and inspect each resulting instance.

## How it works

The UI calls an effect a trigger plus its actions; the API stores it as a rule. UI 2.16 creates state rules over the `evidence` source. A **When** expression evaluates each subject. Each action resolves a fixed target or a target expression, and the API creates an instance per action and target.

The CCF Agent registers the actions its plugins support. The API sends signed deliveries to that agent; delivery acceptance and successful application are separate results. See [API 0.23 effectors](/api/0.23/effectors) and [Agent 0.10 effectors](/agent/0.10/effectors) for setup and lifecycle behavior.

## Before you start

Use UI 2.16.0 with API 0.23.0 and Agent 0.10.0. The API needs `CCF_EFFECTOR_SIGNING_KEY` and `CCF_WORKER_ENABLED=true` on replicas serving rule writes. The agent must register an effector action and have a verified webhook before it can receive deliveries. Follow the [agent Effector view](./agents.md#inspect-the-effector).

Your permissions control the available actions:

| Task | Permission |
|---|---|
| Open Effects and inspect instances | `rule:read` |
| Create an effect | `rule:create` |
| Edit, enable, disable or redeliver | `rule:update` |
| Delete an effect | `rule:delete` |
| Read the evidence source used by the rule | `evidence:read` |

There is no UI feature flag for Effects. Permissions come from the API; see [API 0.23 authentication and permissions](/api/0.23/authentication-and-permissions).

## Use it

These captures use UI v2.16.0 and API v0.23.0 in a temporary environment with fictional data. Agent configuration and registration reports are synthetic examples in the Agent 0.10 format.

![Create a disabled effect, configure its registered action and fixed target, then preview the draft.](/img/ui/2.16/create-effect-preview.gif)

### Create an effect

1. Open **Global** > **Integrations** > **Effects**, then **New effect**.
2. In **Trigger**, enter **Name**, an optional **Description**, and choose **Source**. Set **When** to a CEL expression that returns a Boolean, for example `subject.status == "not-satisfied"`. Use Ctrl+Space in the editor for completion.
3. Optionally set **For** to how long the condition must hold, such as `30m`. Empty means immediately. Duration fields accept a number with `s`, `m`, `h` or `d`.
4. Select **Add action**. Choose an **Effector action** from a registered agent. Check its kind, trigger kinds, online status and allowed target patterns.
5. Under **Target**, choose **Fixed identity** or **Expression**. For a fixed identity, choose the supported scheme and enter its value. An expression must return a `scheme:value` string or a list of strings. Targets still have to pass the selected action's scheme and include/exclude restrictions.
6. Optionally set **Delay**, **Repeat** and **Max repeats**, then fill in the parameters offered by that action. **Delay** waits after the trigger matches; **Repeat** delivers again while active. Select **Add**.
7. Select **Preview**. Review **Matching now**, **Matching subjects**, each action's target checks, and **Expression errors**. Preview evaluates the draft without saving or delivering it. A truncated result checks only the displayed number of evaluated subjects.
8. Resolve field errors and rejected targets, then select **Create effect**. A new effect needs at least one action. Clear **Enabled** before creation if you want to save it disabled.

### Edit or disable an effect

Open an effect, select **Edit**, and change its trigger or actions. **Source** cannot change after creation. Select **Save effect** for trigger changes.

**Action edits on an existing effect save individually.** Adding, editing or removing an action takes effect separately from **Save effect**; **Cancel** does not undo those saved changes. Unchanged actions keep their instances. The editor keeps the last action.

Use the enable checkbox in the Effects list to disable or re-enable an effect. Disabling clears its instances; re-enabling evaluates it from scratch. Read the confirmation before disabling or deleting it.

### Inspect an instance

Open an effect to see **Trigger**, **Actions**, **Effect instances** and **Recent expression errors**. Filter instances by state, then open one to inspect:

- **State**, **Last transition**, **Generation (last reported)**, **Repeats** and **Held by the agent**.
- **Applied status**, including the agent's message and any links or references.
- **Subjects**, including when they matched and entered the instance.
- **History (24h)** and **Deliveries (24h)**, including generations, transitions and webhook responses.

A successful webhook response does not prove the plugin applied the action. Compare the current generation with the reported generation and **Applied status**. **Redeliver** queues a new generation with the same content and needs `rule:update`.

## Troubleshooting

- **Effects is missing:** check `rule:read`. Source reads also need `evidence:read`.
- **No effector actions are available:** check that the agent registered its configured actions; see [Agents](./agents.md).
- **A target is rejected:** compare its scheme and value format with the action's hints, then its include/exclude patterns. Preview shows rejected identities separately from registration status.
- **The form cannot save:** complete required fields and at least one action. API validation errors appear beside their fields. Check **Recent expression errors** for evaluation failures after saving.
- **Delivery or application failed:** inspect the instance's separate delivery and applied results and the agent's **Effector** tab. A `503` on rule writes can mean the API's effector engine is disabled; verify its signing key and worker configuration.

## Related

- [Agent configuration and effector status](./agents.md)
- [API 0.23 effectors](/api/0.23/effectors)
- [Agent 0.10 effectors](/agent/0.10/effectors)
- [Hands-on effector tutorials](/tutorials/effectors)
