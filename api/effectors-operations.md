---
title: Operate effectors
description: How the API delivers effects, signs them and rotates the key, how to size the rule engine, what it keeps and how to troubleshoot deliveries.
sidebar_position: 7
---

# Operate effectors

This page is for **operators** who run the Continuous Compliance Framework (CCF) API with effectors on. It covers the API at [v0.23.0](https://github.com/compliance-framework/api/releases/tag/v0.23.0). To turn effectors on, see [Effectors](./effectors.md).

## How it works

Evidence writes record domain events, and the rule engine evaluates the rules for each changed subject on the background worker. Every replica that runs the worker evaluates and delivers. An effect that changes is signed and sent to its agent's webhook, `{base-url}/v1/webhook`. The agent answers, applies the effect through its plugin and reports the result to the API.

The rule engine runs only where effectors are on (`CCF_EFFECTOR_SIGNING_KEY`) and `CCF_WORKER_ENABLED` is `true`. On a replica where it doesn't run, rule and rule action writes answer `503`. Reads and previews still work.

## Delivery

Each delivery is signed with Ed25519 as a [Standard Webhooks](https://www.standardwebhooks.com/) `v1a` signature, over `{webhook-id}.{webhook-timestamp}.{body}`. The headers are `webhook-id`, `webhook-timestamp`, `webhook-signature` and `ccf-effector-protocol`. The body names its recipient agent. Each request has a timeout of `CCF_EFFECTOR_DELIVERY_TIMEOUT`.

The API sends only an effect's latest generation, and delivers at least once: an agent can receive the same generation twice and drops the repeat. How the API reacts to the agent's answer:

| Agent answer | What the API does |
|---|---|
| `2xx` | The delivery is done. The result arrives later as a status report. |
| `409` | The agent already has a higher generation. Done. |
| `429`, `5xx`, a timeout or a transport error | Retries with backoff for up to 24 hours. Then it records the generation as undelivered, and the agent's webhook status becomes `failing`. |
| `401` or `421` | Records the generation as undelivered, with the agent's answer, and doesn't retry. The webhook status becomes `failing`: every delivery to that agent fails the same way. |
| `400`, `413`, `422`, `431`, a redirect or any other `4xx` except `403`, `410` and `429` | Records the generation as undelivered, with the agent's answer, and doesn't retry. |
| `403` | The agent refused the target. The API records an error on the rule action and doesn't retry. |
| `410` | The agent doesn't have the effector action. The rule action becomes `degraded` and the agent holds the delivery until a configuration change registers the action again. |

The webhook status returns to `ready` on the agent's next successful delivery. An agent whose webhook isn't verified (`not-set` or `pending-verify`) holds its deliveries for the same 24 hours. An agent fetches the effects it holds when it starts; there's no other resync.

A generation recorded as undelivered shows on the effect as `delivery-failed`. After you fix the cause, call `POST /api/effects/{id}/redeliver`. It sends the undelivered generation again, in any state, without a new generation. For an active or finished effect that was delivered, it creates a new generation with the transition `redelivered`. Any other effect answers `409`.

## Rotate the signing key

The API has one signing key for every agent. Agents receive the public keys, identified by `kid`, when they register and in heartbeat responses.

1. Create a new key and set `CCF_EFFECTOR_SIGNING_KEY_NEXT` to its path. Restart the API. It keeps signing with the current key and publishes the next key's public half as `next`.
2. Wait until every agent has sent a heartbeat, so each has learned the next key.
3. Set `CCF_EFFECTOR_SIGNING_KEY` to the new key's path and remove `CCF_EFFECTOR_SIGNING_KEY_NEXT`. Restart the API. It signs with the new key and verifies each agent's webhook again.

The API publishes only the current and next public keys. An agent that missed step 2 can't verify deliveries signed with the new key until it learns it.

## Size the rule engine

The rule engine runs on River queues in every replica that runs the worker. Each queue's workers are per replica:

| Queue | Runs | Workers | Setting |
|---|---|---|---|
| `rules` | Evaluations of changed subjects and expiries | `20` | `CCF_EFFECTOR_RULES_WORKERS` |
| `rules-backfill` | Backfills of new or changed rules, and component re-evaluations, which walk every evidence stream | `2` | `CCF_EFFECTOR_BACKFILL_WORKERS` |
| `effects` | Deliveries, ticks and verifications | `10` | `CCF_EFFECTOR_DELIVERY_WORKERS` |

Each evaluation, backfill and sweep holds one connection of the API's database pool while it runs, and HTTP requests share that pool. The pool opens at most `CCF_DB_MAX_OPEN_CONNS` connections (default `50`) and keeps `CCF_DB_MAX_IDLE_CONNS` idle (default `25`, or the open count when that is lower). Keep `CCF_EFFECTOR_RULES_WORKERS` plus `CCF_EFFECTOR_BACKFILL_WORKERS` plus one well below `CCF_DB_MAX_OPEN_CONNS`. Raising the workers usually means raising the pool too, within what PostgreSQL's `max_connections` allows across every replica.

`CCF_EFFECTOR_UPDATE_DEBOUNCE` coalesces the `updated` deliveries of one effect. A burst of subjects entering or leaving in a few seconds sends one delivery, not one per subject. Set it to `0` to deliver every update at once.

## What the API keeps

| Data | Kept |
|---|---|
| Rules, rule actions and each effect's current state | As long as the rule action and the effect exist. |
| Effect history, delivery attempts | 24 hours, then pruned by a periodic job. |
| Effects whose clear the agent applied | 24 hours after they last changed. They are created again if they match again. |
| Effector registrations | As long as the agent instance retention (`CCF_AGENT_INSTANCE_RETENTION`) since the instance was last seen. |

The effect views show the last 24 hours. They are for debugging, not a long-term audit log.

## Troubleshooting

| Symptom | Check |
|---|---|
| An effect shows `delivery-failed` | Read the agent's answer in the effect's `delivery-failed` block. Fix the cause (signature, wrong agent URL, malformed body), then call `POST /api/effects/{id}/redeliver`. |
| The agent's webhook status is `failing` | The agent rejected a delivery with `401` or `421`, or retries ran out. Check the URL with `GET /api/admin/agents/{id}/effector` and that the agent trusts the API's current public key. |
| The status stays `pending-verify` | The agent didn't answer `effector.verify`. Check that the URL is reachable from the API over `https` and that the agent is running. |
| A rule action is `degraded` | No fresh instance of the agent registers the action. Check the agent's configuration and that it has sent a heartbeat within `CCF_AGENT_INSTANCE_STALE_AFTER`. |
| An effect never turns active | The rule's `for` and `delay` haven't elapsed, or the target failed its checks. Preview the rule and read the rule's errors. |
| An effect is `active` but `applied` shows `failed` | The delivery arrived and the plugin couldn't apply it. The agent's message is on the effect. |
| The API logs a warning that workers could take the whole pool | Lower the worker counts or raise `CCF_DB_MAX_OPEN_CONNS`. |

## Related

<CardGroup cols={2}>
  <Card title="Effectors" icon="🎯" href="./effectors.md" />
  <Card title="Rules, targets and effects" icon="📐" href="./effectors-rules.md" />
  <Card title="Configuration reference" icon="⚙️" href="./configuration.md" />
  <Card title="Wire interface at v0.23.0" icon="🔗" href="https://github.com/compliance-framework/api/blob/v0.23.0/docs/effectors/wire-interface.md" />
</CardGroup>
