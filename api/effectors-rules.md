---
reference_components: true
title: Rules, targets and effects
description: The fields of an effector rule, how targets and expressions work, the effect lifecycle and delivery transitions, limits, permissions and routes.
sidebar_position: 6
---

# Rules, targets and effects

This page is for **GRC administrators** of the Continuous Compliance Framework (CCF) who write rules and **developers** who call the rule routes. It covers the API at [v0.23.0](https://github.com/compliance-framework/api/releases/tag/v0.23.0). To turn effectors on first, see [Effectors](./effectors.md).

## How it works

A rule has a unique name, one trigger and at least one action. Each action names an effector action on one agent and a target. For every matching subject and target, the API keeps one **effect**. The effect lists every subject behind it, and it clears only when none of them match any more.

### Triggers

The only source at v0.23.0 is `evidence`, and the only kind of rule is a **state rule**. The subject is an evidence stream: all evidence that shares a stream UUID, as of its latest evidence.

| Field | Purpose |
|---|---|
| `source` | The source to watch. `evidence` is the only value. |
| `when` | A [CEL](https://cel.dev) expression that returns `bool` over `subject` and `now`. The effect is on while it holds. |
| `for` | Optional. How long `when` must hold for one subject before that subject counts. Each subject is timed on its own. |

The `on` and `if` fields, which belong to event rules, aren't available at this release. `GET /api/rules/sources` returns the live catalogue: every field of the subject with its type and description.

The evidence `subject` has these fields. In expressions the names use `snake_case`, in JSON documents `kebab-case`.

| Field | Type | Meaning |
|---|---|---|
| `id` | `string` | The stream UUID. |
| `title` | `string` | The title of the latest evidence. |
| `status` | `string` | The OSCAL objective status of the latest evidence, such as `satisfied` or `not-satisfied`. It is `expired` once the latest evidence has expired. |
| `reported_status` | `string` | The status the latest evidence reported, even after it expired. |
| `labels` | `map(string, string)` | The labels of the latest evidence. |
| `start`, `end` | `timestamp` | When collection of the latest evidence started and ended. `end` changes with every collection run. |
| `expires` | `timestamp` | When the latest evidence expires. Optional: check `has(subject.expires)` first. |
| `subjects` | `list` | The subjects the evidence is about, each with `id`, `type`, `title`, `props` and `links`. |
| `components` | `list` | The components the evidence is about, each with `id`, `title` and its identity `labels`. |

Expressions can use the CEL standard library and its `strings`, `lists` and `math` extensions. The API checks an expression when you save the rule: it must compile against the source's types and return the right type, and its estimated cost must stay under `CCF_EFFECTOR_CEL_COST_LIMIT`. The same limit applies while the rule runs. Map lookups that nothing guards with `key in map` or `has(map.key)` produce a warning, not an error.

### Actions

| Field | Purpose |
|---|---|
| `effector.agent` | The agent that runs the action: its ID, or a name that exactly one active agent has. Required. |
| `effector.action` | The effector action to run. The agent must have registered it. Required. |
| `target` | Exactly one of `identity` or `expr`. See [Targets](#targets). |
| `delay` | Optional. How long a subject must have counted, after `for`, before it counts for this action. Use it to escalate: notify now, block after seven days. |
| `repeat` | Optional. While the effect stays active, deliver it again at this interval. |
| `max-repeats` | Optional, with `repeat`. Stop repeating after this many repeats. `0` or unset means no limit. |
| `params` | Optional. Values for the parameters the effector action declares and its operator doesn't lock. Checked against the registered schema; a bad value is a `422` with `params.<path>` field errors. |

`for`, `delay` and `repeat` take Go durations plus a leading day count, such as `30m`, `7d` or `1d12h`. The most is `3650d`; a negative value is an error. A rule's actions are resources with stable IDs that the API assigns. The last action of a rule can't be removed: disable or delete the rule instead.

### Targets

A target is an identity of the form `scheme:value`, for example `slack-channel:#platform`. A fixed `identity` names one target. An `expr` is a CEL expression that returns a `string` or a `list(string)` for each matching subject:

```text
"github-repo:github.com/" + subject.labels["organization"] + "/" + subject.labels["repository"]
```

The API checks every target against the scheme's value format and the effector action's `targets` patterns, both registered by the agent. It checks a fixed identity, or an expression that doesn't use `subject` or `now`, when you save the rule. Other expressions are checked on each evaluation, and an identity that fails is skipped with a warning. The agent checks each delivery again and refuses a target it doesn't allow. An identity can be at most 1024 bytes, and an expression that resolves to more than 1000 distinct identities for one subject produces no target for it.

One rule action and target make one effect. If three failing streams resolve to the same repository, they share one effect, which clears when the last of them passes.

## Effect lifecycle

An effect is `inactive`, `pending`, `active` or `finished`. `pending` means a subject matches but hasn't completed `for` and `delay`; the API never delivers it. The API delivers an effect when its **generation** changes, never because it is merely active:

| Transition | When it is delivered |
|---|---|
| `activated` | The first subject enters, after `for` and `delay`. |
| `updated` | A subject enters or leaves while the effect is active, or a subject leaves a finished effect while others still match. Updates are coalesced: the first goes out `CCF_EFFECTOR_UPDATE_DEBOUNCE` after it, as the latest generation. |
| `repeated` | The `repeat` interval has passed and the agent reported the last delivery `applied` or `waiting`. |
| `finished` | The last repeat (`max-repeats`) is reached, or the effect gave up retrying. The effect stays `finished` while the same subjects match. A new subject entering makes it active again with its repeat count back at `0`. |
| `redelivered` | An admin redelivered the effect, or a repeat was due but the last delivery didn't take. Retries back off, and don't count toward `max-repeats`. |
| `cleared` | No subject matches any more. |
| `disabled` | The rule was disabled. |
| `removed` | The rule action was deleted, or its agent or effector action changed. |

A delivery that is an `effect.clear` carries `cleared`, `disabled` or `removed`; every other transition is an `effect.apply`. An `updated` delivery lists the subjects that entered and left since the generation the agent last acted on, so nothing is lost when generations are skipped. The agent applies at most one generation of an effect at a time and ignores one it already applied.

The agent reports each generation as `in-progress`, `waiting`, `applied`, `failed` or `dismissed`; the effect shows `unknown` when deliveries gave up. A `dismissed` report stops repeats and retries until the condition clears and fires again. After `max(max-repeats, 3)` failed retries in a row, the effect gives up and is delivered as `finished`.

### Changing a rule

| Change | What happens to effects |
|---|---|
| Name or description | Nothing. |
| Trigger (`when`, `for`) | The rule is re-evaluated and effects are diffed by action and target. Unchanged effects keep their state and generation. Subjects still inside `for` are dropped and re-added if they still match, keeping the time they started matching. The `for` window continues from that time. |
| An action's target, `delay`, `repeat` or `max-repeats` | That action is re-evaluated. Raising the repeats resumes finished effects that have repeats left. |
| An action's `params` | Active and finished effects are delivered again as `redelivered`. |
| An action's agent or effector action | Its effects are cleared on the old agent (`removed`) and evaluated from scratch on the new one. |
| Disabling the rule | Every effect is cleared (`disabled`) and the rule isn't evaluated. Enabling it evaluates it from scratch. |
| Deleting a rule or an action | The effects are cleared (`removed`). |

Deleting an agent also deletes the rules that use it. Without `?confirm=delete-rules`, `DELETE /api/admin/agents/{id}` answers `409` and lists those rules.

### When an expression fails

An expression can fail at run time even though it compiled: a missing label, a division by zero. A failing `when` counts as no match, and a failing target expression produces no target for that subject. One rule's failure never stops another's. The API keeps recent errors, with the subject, expression and time, on the rule: `GET /api/rules/{id}` returns them, and `POST /api/rules/preview` shows them for current subjects.

## Permissions

Rules have their own authorization resource, `rule`, with the actions `read`, `create`, `update` and `delete`. They aren't scoped to an SSP.

| Route | Needs |
|---|---|
| `GET` rules, effects, deliveries and `GET /api/rules/sources`, `POST /api/rules/preview`, `GET /api/effector-actions` | `rule:read` |
| `POST /api/rules` | `rule:create` |
| `PUT /api/rules/{id}`, `PUT /api/rules/{id}/enabled`, every rule action write and `POST /api/effects/{id}/redeliver` | `rule:update` |
| `DELETE /api/rules/{id}` | `rule:delete` |
| `PUT /api/admin/agents/{id}/effector` | The admin permission for managing agents |
| `GET /api/admin/agents/{id}/effector` | `agent:read` |

Saving a rule also needs a type-level `read` on the source's authorization resource, `evidence` for the `evidence` source, checked against the user who makes each change. Rules have no owner and run as the system, so this check keeps a rule from matching more than its last editor could read.

With the default `builtin` driver, every signed-in user can read and manage rules. With the `cedar` driver, only `admin` manages rules and every other human role only reads them. See [Authentication and permissions](./authentication-and-permissions.md).

## Routes

| Route | Purpose |
|---|---|
| `GET /api/rules`, `POST /api/rules` | List rules (filter by `source` and `enabled`) or create one with its actions. |
| `GET`, `PUT`, `DELETE /api/rules/{id}` | Read, change or delete a rule. `PUT` changes the rule's own fields and its trigger, not its actions or source. |
| `POST /api/rules/{id}/actions` | Add an action. |
| `GET`, `PUT`, `DELETE /api/rules/{id}/actions/{actionId}` | Read, change or remove one action. |
| `PUT /api/rules/{id}/enabled` | Enable or disable a rule with `{"enabled": true}`. The field is required. |
| `POST /api/rules/preview` | Evaluate a rule without saving it. It evaluates at most 10000 subjects and lists the first 100 matches, errors and targets per action. |
| `GET /api/rules/sources` | The trigger catalogue. |
| `GET /api/rules/{id}/effects` | A rule's effects, filterable by `state`. |
| `GET /api/effects/{id}` | One effect, with its first 100 subjects and the document as it would be delivered now. |
| `GET /api/effects/{id}/subjects`, `/changes`, `/history`, `/deliveries` | The effect's subjects, changes, generations and delivery attempts. The first three take `page` and `limit`. |
| `POST /api/effects/{id}/redeliver` | Send an effect again. |
| `GET /api/effector-actions` | The effector actions agents registered, filterable by `agent`, `kind`, `effect` and `target-scheme`. |

The **API reference** in the sidebar lists every field of these routes.

## Related

<CardGroup cols={2}>
  <Card title="Effectors" icon="🎯" href="./effectors.md" />
  <Card title="Operate effectors" icon="🛠️" href="./effectors-operations.md" />
</CardGroup>
