---
sidebar_label: Overview
description: What the CCF tutorials cover and how they are organized.
---

# Tutorials overview

The Continuous Compliance Framework (CCF) tutorials are hands-on walks through the tasks you do in CCF: collecting evidence, describing your systems and the controls they meet, managing risks and running workflows. They are written for compliance and GRC users working in the UI, and for operators setting CCF up and extending it.

Each tutorial starts from a clean state and ends with a result you can inspect in the UI. Work through them in order the first time; after that, jump straight to the one that matches your task.

## Tutorial groups

Tutorials are grouped by the area of CCF they cover:

- **Evidence and Catalog:** collect your first evidence and build the catalogs, profiles and filters that turn evidence into compliance answers. Start with [Work with evidence in the UI](./evidence.mdx), which creates evidence by hand, reads its page, finds it again and re-submits it, then [Search and save evidence filters](./evidence-filters.mdx), which searches evidence by its labels and saves the search as a filter. See [Concepts](../concepts.md#catalog) for how these pieces fit together.
- **System:** register a system, select the profiles it attests to, record its control implementation and link evidence to it. Start with [Systems](./systems.mdx), which takes a clean slate to a system that attests to a profile, with a control implemented by one of its components and evidence linked to that control.
- **Risk:** create risks, plan and track mitigations, manage the risk lifecycle and read the risk dashboard. Start with [Take a risk from open to closed](./risks.mdx), which registers a risk, investigates it, reviews its score, mitigates and closes it, and reads the dashboard.
- **[Workflows](./workflows.mdx):** create and share workflow definitions, execute instances and drive them to a done or failed state.
- **[Plugins](./plugins.mdx):** add a plugin to your CCF Agent from the UI, configure it, save the change, see the evidence it captures and roll the change back.
- **[Effectors](./effectors.mdx):** make evidence fail, create an effect that has your agent's webhook effector post to your environment's inbox, watch it clear and narrow what the effector may do. Do it after Plugins.

If you are new to CCF, start with the [Introduction](../introduction/index.md) and the [glossary](../glossary.md), which define the terms these tutorials use.
