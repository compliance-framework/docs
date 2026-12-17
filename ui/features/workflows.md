---
title: Workflows
description: Define recurring compliance activities in the UI, run them for a system and complete the tasks they assign you.
sidebar_position: 5
---

# Workflows

Workflows are recurring compliance activities with steps that people complete, such as a quarterly access review. A step can ask for evidence: a file, a written attestation or a link. This page is for **compliance and GRC users** who set up workflows and complete their tasks.

## How it works

- A **workflow definition** is the template: its steps, the role responsible for each step, the evidence each step requires, and a suggested cadence.
- A **workflow instance** runs a definition for one system security plan (SSP), on its own cadence, with users assigned to the definition's roles.
- Each run of an instance is an **execution**. Its steps become tasks for the users who hold the step's role, and show up under **My Tasks**.

## Before you start

<Info title="Prerequisites">

- The recordings use UI `v2.15.2` and API `v0.22.5` in a temporary environment with fictional data.
- To see definitions and instances, you need `workflow-definition:read` and `workflow-instance:read`.
- To create an instance, an active system. See [Systems](./systems.md).
- For scheduled runs, the API's workflow scheduler must be on: see `CCF_WORKFLOW_CONFIG` in the [API configuration reference](/api/0.23/configuration).

</Info>

## Create a workflow definition

<Steps>
<Step title="Create a definition">

Select **Global** > **Integrations** > **Workflow Definitions**, then **New Definition**.

</Step>
<Step title="Set the definition details">

On its **Overview** tab, set the **Name**, **Version**, **Suggested Cadence**, **Grace Period (Days)** and the **Required Evidence Types**.

</Step>
<Step title="Add steps">

On the **Steps** tab, select **Add Step** for each step. Give it a **Responsible Role**, its **Evidence Requirements**, and the steps it depends on: a step stays blocked until its **Dependencies** are complete.

</Step>
<Step title="Link controls">

On the **Controls** tab, select **Link Control** to link the controls the workflow is for, so users find it when they implement those controls.

![Select New Definition, fill in the name, description and cadence, select Create Definition, then add a step on the Steps tab.](/img/ui/2.15/create-workflow-definition.gif)

</Step>
</Steps>

## Run a workflow for a system

<Steps>
<Step title="Create an instance">

Select **This System** > **Workflow Instances**, then **New Instance**.

</Step>
<Step title="Set the schedule">

Choose the **Workflow Definition**, give the instance a name, and choose its **Execution Cadence**, or write a six-field **Cron Expression** (second, minute, hour, day, month, weekday). Set its **Grace Period (Days)**.

</Step>
<Step title="Save the instance">

Select **Create Instance**.

</Step>
<Step title="Assign roles">

Open the instance and, on **Role Assignments**, assign a user to each role its steps use.

![Select New Instance, choose a definition, name the instance and select Create Instance, then select Assign Role and pick a user for each role.](/img/ui/2.15/create-workflow-instance.gif)

</Step>
</Steps>

The instance runs on its cadence. **Execute Now**, or **Execute** in the list, starts a run at once. **Deactivate** stops the scheduled runs, and **Activate** resumes them. The **Executions** tab lists its runs. An execution's page shows each step's state and due date, and lets you **Cancel Execution** or **Retry Execution**.

![Open an instance, select Execute Now and Start Execution, then read the execution's steps and their states.](/img/ui/2.15/run-workflow-instance.gif)

## Complete your tasks

<Steps>
<Step title="Open your tasks">

Open **My Tasks** from the profile menu. It lists the steps assigned to you, with their due dates. Narrow them by **Status** and due date.

</Step>
<Step title="Start a step">

Open a task and select **Start Step**.

</Step>
<Step title="Add evidence">

Add the evidence the step requires with **Add Evidence**. Evidence is submitted when you complete the step.

</Step>
<Step title="Complete the step">

Select **Complete Step**, with optional **Completion Notes**.

![Open My Tasks from the profile menu, open a task, select Start Step, add the required evidence, then select Complete Step.](/img/ui/2.15/complete-workflow-task.gif)

</Step>
</Steps>

If you can't complete a step, select **Mark Failed** and give a reason; this can block the steps that depend on it. To hand a task to someone else, select **Reassign Task**.

## Related

<CardGroup>
  <Card title="Systems" href="./systems.md" />
  <Card title="Evidence" href="./evidence.md" />
  <Card title="UI overview" href="../index.md" />
</CardGroup>
