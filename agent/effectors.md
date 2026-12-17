---
title: Effector plugins
description: Configure, validate and operate Agent 0.10 effector plugins within local target boundaries.
sidebar_position: 4
---

# Effector plugins

Operators use the Continuous Compliance Framework (CCF) Agent to run effector plugins alongside collectors. An effector plugin acts on effects delivered by the API instead of evaluating policies on a schedule.

## How it works

The agent starts one long-lived process per enabled effector plugin. It calls `Describe`, `Configure` and `ValidateAction`, checks the manifest against your actions, registers those actions with the API, and fetches the instance's effects. It verifies signed deliveries and their recipient before queuing work. An action's effect, rule kind and target must be allowed before the plugin receives it.

The agent calls `Apply` for an active effect and `Clear` when it clears, using the action's `on_clear` behavior. Calls are serialized per effect; the newest generation wins. `max_concurrency` limits parallel calls across effects. Failed state-effect calls retry with backoff. `Reconcile` receives all effects the plugin holds, at startup and on its interval. A crashed plugin restarts and replays its effects, so plugin operations must be idempotent.

Effects are held in memory and recovered from the API at agent startup. Plugin results can return `refs` and `links`; the agent keeps these in memory and reports them to the API. A restart before the API accepts a report can lose that unreported state. Preserve the instance ID and [state directory](./index.md#where-the-agent-keeps-its-files) across restarts. Run one instance for an effector configuration; multiple replicas are not supported in 0.10.

Only `on_stale: keep` is implemented: failed API contact past `stale_after` leaves effects in place, and deliveries can still arrive. Provider webhook routes, target publishing (`publish_targets`, `targets_refresh`), observations and context are not implemented in this release. `Observe` and `GetContext` return `Unimplemented`.

## Before you start

- Use Agent `v0.10.0` with API `0.23`. See [API 0.23 effectors](/api/0.23/effectors) and [operations](/api/0.23/effectors-operations) for API setup and permissions.
- Set `daemon: true`, `api.url` and both service account credentials. An enabled effector plugin requires `api.auth`; a disabled one does not require daemon mode or a listener.
- Choose a plugin binary implementing the [v0.10.0 effector contract](https://github.com/compliance-framework/agent/blob/v0.10.0/effector/plugin.go). Supply its provider credentials and permissions according to that plugin's release documentation.
- Arrange API access to the listener's public URL and agent access to the API, plugin registry and provider. `effector.public_url` must match the base URL configured for the agent in the API. Use listener TLS or terminate TLS at a proxy.
- Declare plugins, actions and target boundaries in the local file. Remote overlays cannot introduce or widen them.

## Enable it

This example declares a local binary you install as `./effector-notify`. It must declare the `notify` effect, `slack-channel` scheme, `state` rule kind and `resolve` behavior. The example does not assume that a particular registry image or provider configuration exists. Add the plugin's required `config` before running it.

<CopyBlock language="yaml" code={`daemon: true
api:
  url: https://ccf-api.example.test
effector:
  listen: 127.0.0.1:8443
  public_url: https://agent.example.test
  stale_after: 15m
  defaults:
    on_stale: keep
    reconcile_interval: 10m
plugins:
  notify:
    type: effector
    source: ./effector-notify
    apply_timeout: 60s
    reconcile_timeout: 10m
    max_concurrency: 4
    actions:
      notify-platform:
        description: Notify the fictional platform team
        effect: notify
        targets:
          include: ["slack-channel:#platform-*"]
          exclude: ["slack-channel:#platform-exec"]
        rule_kinds: [state]
        on_clear: resolve`} />

The listener in this example expects a TLS proxy on the same host. If the agent terminates TLS itself, set `effector.tls.cert` and `effector.tls.key` to certificate and key files. Listener address or TLS path changes require an agent restart. Renewing a valid certificate at the same paths reloads it for new connections; an invalid replacement keeps the previous certificate.

Effector plugins require at least one action and cannot set `schedule`, `policies`, `policy_data` or `policy_behavior`. Collectors cannot set effector-only fields. Action names are unique across the whole agent and match `^[a-z0-9][a-z0-9-]{0,62}$`.

Targets are an allowlist: at least one include must match and no exclude may match. Patterns are `scheme:glob`, with an exact, lowercase scheme. `*` matches characters except `/`, `**` crosses `/`, `?` matches one character except `/`, and a backslash escapes the next character. Matching is case-sensitive. The plugin must declare the scheme, and the target value must match its manifest's value pattern.

`rule_kinds` narrows the plugin's supported kinds (`state`, `event`); omitting it uses all supported kinds. `on_clear` is `revert`, `resolve` or `none`, defaulting to the plugin capability's default. Plugin `config` carries connection settings; action `config` carries per-action settings. `${env:NAME}` placeholders resolve in plugin config and at any depth in action config. An unset reference in an enabled effector plugin is an error. `CCF_API_AUTH_*` references are forbidden.

If the plugin declares a parameter schema, `params.defaults` overrides schema defaults and `params.locked` prevents rules from setting dotted parameter paths (or `*` for all parameters). The agent checks defaults and locks against that schema. Rule parameters override unlocked operator defaults. See the [API v0.23.0 parameter contract](https://github.com/compliance-framework/api/blob/v0.23.0/docs/effectors/action-parameters.md).

All settings and defaults are in the [configuration reference](./configuration.md). Reconcile intervals must be at least `1m`; call timeouts and other configured effector durations must be positive Go durations such as `30s` or `5m`.

## Use it

Put the service account credentials in `CCF_API_AUTH_CLIENT_ID` and `CCF_API_AUTH_CLIENT_SECRET`, as in the [agent setup](./index.md#run-the-agent). First validate the file without starting plugins:

<CopyBlock language="sh" code="concom validate --config agent.yaml --skip-plugins" />

Then validate the installed plugin and its actions:

<CopyBlock language="sh" code="concom validate --config agent.yaml" />

Full validation fetches and starts each enabled effector plugin, runs `Describe`, `Configure` and `ValidateAction`, then stops it. It checks manifest capabilities and parameter schemas. It never contacts the API and exits nonzero on error. `Configure` can contact the provider, so validate with the intended plugin credentials. `--daemon` validates as if daemon mode were enabled when the file does not set it.

Start the validated configuration:

<CopyBlock language="sh" code="concom agent --config agent.yaml" />

The listener exposes `POST /v1/webhook`, `GET /healthz`, `GET /readyz` and `GET /metrics`. Use readiness to check registration, verification, configured plugins and the initial effects fetch. Metrics use the `ccf_effector_*` prefix. On shutdown readiness fails and deliveries receive `503` while in-flight work drains.

### Remote overlay safety

`remote_config.mode` stays local. Without API credentials it is always `off`.

| Mode | Behavior |
|---|---|
| `off` | No configuration report or overlay fetch. |
| `report` (default with credentials) | Reports configuration; never fetches an overlay. |
| `apply_safe` | Applies a revision only if every change is safe. |
| `apply_all` | Also permits unsafe changes; still rejects forbidden changes. |

The agent classifies overlay changes against the local file. Forbidden changes reject the whole revision, including in `apply_all`:

| Effector change | Classification |
|---|---|
| Set top-level `effector`, `api`, `daemon` or `remote_config` | Forbidden: locked local settings. |
| Add an effector plugin, change plugin type, or re-enable a locally disabled effector | Forbidden. |
| Add an action or include pattern, remove an exclude, change `effect`, widen `rule_kinds` or enable `publish_targets` | Forbidden. Pattern membership is compared literally, not by glob containment. |
| Remove or disable a plugin, remove an action or include, add an exclude, narrow rule kinds or add parameter locks | Safe. |
| Change a description, refresh/reconcile interval, timeout or concurrency | Safe, subject to validation. |
| Change `on_clear` or `on_stale`, change parameter defaults or remove parameter locks | Unsafe; requires `apply_all`. |
| Change action config | Safe only for keys matching `remote_config.overridable_action_config_flags` entries, formatted as `<plugin>:<action>:<key>` globs. Otherwise unsafe. |
| Add an environment reference | Unsafe; an API credential reference is forbidden. |

`overridable_config_flags` governs plugin config separately; even `*` there does not grant action-config access. Source changes still follow source trust checks. `trusted_sources` and `allow_local_sources` cannot authorize adding an effector or widening its actions.

A source or plugin-config change drains and restarts the affected plugin. Action-only changes revalidate actions and register again. Unchanged plugins and the listener keep running. Removing the last enabled effector registers no actions before stopping the runtime; stopping the process alone does not deregister it.

## Troubleshooting

- **Validation fails:** check daemon mode, API credentials, unique action names, manifest capabilities, target patterns and durations. `--skip-plugins` checks the file only; run full validation to check the binary.
- **`env-missing`:** set every referenced variable before starting or validating an enabled effector plugin. An unset collector variable remains a warning, but an enabled effector cannot use that literal as a credential.
- **Deliveries receive `503`:** check readiness, registration, delivery keys and plugin startup or restart errors. A `421` wrong-recipient response means the public URL reaches an agent other than the signed recipient.
- **An overlay is rejected:** inspect its reported reason and the safety table above. Change local authority in the file; changing remote mode to `apply_all` cannot permit forbidden changes.
- **The agent is stale:** restore API connectivity. `keep` does not undo provider changes. Other stale behaviors are rejected in 0.10.

## Related

<CardGroup cols={2}>
  <Card title="Configuration reference" href="./configuration.md" />
  <Card title="Upgrade to 0.10" href="./upgrade-to-0.10.md" />
  <Card title="Collector plugin contract" href="./plugins.md" />
</CardGroup>

- [API 0.23 effector rules](/api/0.23/effectors-rules)
- [API v0.23.0 effector interface](https://github.com/compliance-framework/api/blob/v0.23.0/docs/effectors/effector-interface.md)
