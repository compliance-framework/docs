---
reference_components: true
title: Effectors
description: Let CCF act on evidence through effector agents. Enable the rule engine, register an agent's webhook, create rules and see what happened.
sidebar_position: 5
---

# Effectors

Effectors let the Continuous Compliance Framework (CCF) API act when evidence reaches a state you care about, instead of only reporting it. This page is for **operators** who turn the feature on and for **GRC administrators** who write the rules. This page covers the API at [v0.23.0](https://github.com/compliance-framework/api/releases/tag/v0.23.0).

## How it works

A **rule** watches a source and names the **effector actions** to run. An **effector action** is something a CCF Agent with effector plugins can do, such as post a message or change a setting in another system. When a subject of the source matches a rule, the API creates an **effect**: one per rule action and target. It signs the effect and sends it by webhook to the agent, which runs the plugin. The agent reports back whether it applied the effect.

```mermaid
flowchart LR
  EV["Evidence arrives"] --> RU["Rule matches"]
  RU --> EF["Effect"]
  EF -->|"signed webhook"| AG["Effector agent"]
  AG -->|"status report"| EF
  EV2["Evidence satisfied again"] --> CL["Effect clears"]
  CL -->|"signed webhook"| AG
```

At v0.23.0 you can write **state rules** over the `evidence` source. A state rule asks "is this true right now?" for each evidence stream, and its effects turn on while the condition holds and off when it stops. Other sources and event rules aren't available. `GET /api/rules/sources` lists what a release supports.

- [Rules, targets and effects](./effectors-rules.md) covers the rule fields, targets, the effect lifecycle and the permissions.
- [Operate effectors](./effectors-operations.md) covers delivery, signing keys, sizing, retention and troubleshooting.

## Before you start

- Run the API with a migrated PostgreSQL database and the background worker on (`CCF_WORKER_ENABLED=true`, the default). The rule engine runs on the worker.
- Have a CCF Agent with effector plugins and a base URL the API can reach over `https`. Setting up the agent's `effector` configuration and plugins is covered by the agent's documentation, not here.
- Sign in as an admin to set an agent's webhook URL. Creating rules also needs the `rule` permissions and read access to evidence. See [Permissions](./effectors-rules.md#permissions).

## Enable it

1. Create an Ed25519 signing key. The API signs every delivery with it, and agents verify the signatures with its public key.

   ```sh
   openssl genpkey -algorithm ed25519 -out /etc/ccf/effector-signing.pem
   ```

2. Point the API at the key and restart it.

   ```sh
   export CCF_EFFECTOR_SIGNING_KEY=/etc/ccf/effector-signing.pem
   ```

   Without this setting effectors are off: the API records no domain events and runs no rules, and rule writes answer `503`. Use `CCF_EFFECTOR_SIGNING_KEY_NEXT` to rotate the key, as described in [Operate effectors](./effectors-operations.md#rotate-the-signing-key). Every other `CCF_EFFECTOR_*` setting is optional; see the [configuration reference](./configuration.md).

3. Set the agent's webhook URL. The API delivers to `{base-url}/v1/webhook`. The URL must use `https` unless you set `CCF_EFFECTOR_ALLOW_INSECURE_WEBHOOKS=true`, which is meant for local development.

   ```sh
   curl -X PUT "$CCF_API/api/admin/agents/$AGENT_ID/effector" \
     -H "Authorization: Bearer $TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"base-url": "https://agent.example.com"}'
   ```

   The API normalizes the URL, resets the agent's webhook status to `pending-verify` and sends it an `effector.verify` delivery. When the agent answers, the status becomes `ready`. `GET /api/admin/agents/{id}/effector` shows the status (`not-set`, `pending-verify`, `ready` or `failing`), the agent's registered instances and effector actions, the rule actions that use them and the last 24 hours of deliveries.

4. Check that the agent registered its effector actions.

   ```sh
   curl "$CCF_API/api/effector-actions?agent=$AGENT_ID" \
     -H "Authorization: Bearer $TOKEN"
   ```

   Each action lists the rule kinds it supports, the target schemes a rule can pick and the parameters a rule can set. An action is `fresh` while an instance that registered it has sent a heartbeat or report within `CCF_AGENT_INSTANCE_STALE_AFTER`.

## Use it

Create a rule that tells an effector action to run when evidence fails. This example notifies a channel when any evidence stream labeled `team=payments` has been failing for 30 minutes.

```sh
curl -X POST "$CCF_API/api/rules" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Notify payments when evidence fails",
    "description": "Post to the payments channel after 30 minutes of failing evidence.",
    "trigger": {
      "source": "evidence",
      "when": "subject.labels[\"team\"] == \"payments\" && subject.status == \"not-satisfied\"",
      "for": "30m"
    },
    "actions": [
      {
        "effector": { "agent": "platform-notify", "action": "notify-platform" },
        "target": { "identity": "slack-channel:#payments" },
        "repeat": "24h",
        "max-repeats": 3
      }
    ]
  }'
```

The agent name, effector action and target scheme come from your agent's registration. Run the same body against `POST /api/rules/preview` first: it evaluates the rule against current evidence without saving it and returns the matching subjects, the targets each action resolves to, expression costs and evaluation errors.

A new enabled rule is evaluated against every current subject in the background. To stop a rule and clear its effects, call `PUT /api/rules/{id}/enabled` with `{"enabled": false}`.

## Troubleshooting

| Symptom | Check |
|---|---|
| Rule writes answer `503` | The rule engine isn't running on that server. Set `CCF_EFFECTOR_SIGNING_KEY` and keep `CCF_WORKER_ENABLED=true`. Reads and previews still work. |
| The API doesn't start and names a `CCF_EFFECTOR_*` setting | A worker count isn't a whole number above `0`, or `CCF_EFFECTOR_UPDATE_DEBOUNCE` isn't a duration with a unit such as `500ms`. |
| Saving a rule answers `422` | The response lists field errors: an expression that doesn't compile or costs more than `CCF_EFFECTOR_CEL_COST_LIMIT`, a name another rule has, or a target or parameter the effector action doesn't accept. |
| Saving a rule answers `403` | You need `read` on evidence as well as the `rule` permissions. |
| A rule action is `degraded` | No fresh agent instance registers the action, or its parameters no longer match the registered schema. |

For delivery problems, see [Operate effectors](./effectors-operations.md#troubleshooting).

## Related

<CardGroup cols={2}>
  <Card title="Rules, targets and effects" icon="📐" href="./effectors-rules.md" />
  <Card title="Operate effectors" icon="🛠️" href="./effectors-operations.md" />
  <Card title="Configuration reference" icon="⚙️" href="./configuration.md" />
  <Card title="Authentication and permissions" icon="🔐" href="./authentication-and-permissions.md" />
</CardGroup>
