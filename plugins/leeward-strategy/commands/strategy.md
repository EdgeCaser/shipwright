---
name: strategy
description: "Facilitate a product strategy session: vision, strategic context, bets, boundaries, and success criteria."
---

Leeward root: `${CLAUDE_PLUGIN_ROOT}`. Read Leeward docs and run its helper scripts from that absolute path; it stands in for `<installed-root>` and `<absolute-shipwright-root>` below. If it still shows a variable name, locate the root from this file's path instead.

Two-plugin edition: this plugin is Leeward Strategy, which covers discovery, strategy, go-to-market, pricing and customer intelligence. Leeward Delivery is a separate plugin that covers PRDs, technical specs, design review, sprints and stories, metrics, OKRs, stakeholder communication and adversarial review. When an instruction names a skill, command or agent that this plugin does not include, use the Leeward Delivery copy if it is installed. If it is not, tell the user that step belongs to Leeward Delivery, then carry out the step from your own knowledge of the framework and say so in the result.

# /strategy, Product Strategy Workflow

Before executing, read `docs/workflow-contract.md` from this Leeward installation. Resolve it relative to this file's parent installation root (or the plugin root), not the user's product directory. Its handoff, depth, evidence and authorization rules apply throughout.

Run this command to develop or refresh a product strategy through a structured workshop format.

## Workflow Steps

### Step 1: Establish Strategic Context
Read and apply `skills/product-strategy-session/SKILL.md`.

Gather context:
- Check CLAUDE.md for existing product context
- Ask the PM about: product stage, current metrics, biggest win, biggest challenge
- Review any discovery-researcher outputs for market and customer context

### Step 2: Articulate the Vision
Draft or refine the product vision:
- Who is it for?
- What's the aspirational future state?
- How is it differentiated?

Validate: Is it inspirational, directional, customer-centric, and durable (3-5 years)?

### Step 3: Define Strategic Bets
For each bet (2-4 maximum):
- Thesis: "We believe [X] will [Y] because [Z]"
- What would have to be true (key assumptions)
- Investment level (Major / Moderate / Exploratory)
- Success metric
- Kill criteria

### Step 4: Set Boundaries
Define what the team is NOT doing:
- Conscious "no" decisions with rationale
- Deferred items with revisit triggers

### Step 5: Run a Pre-Mortem
Read and apply `skills/pre-mortem/SKILL.md`.

Imagine the strategy failed:
- What went wrong? (customer, execution, market, technical failure modes)
- Prioritize risks by likelihood × impact
- Define mitigations for top 3 risks

### Step 6: Define Success Criteria
For each bet:
- Leading indicator (check at 4 weeks)
- Lagging indicator (check at quarter-end)
- Review cadence (weekly, monthly, quarterly)

## Output

Produce a **Product Strategy Document** containing:
1. Product Vision
2. Strategic Context (current state, market, customer)
3. Strategic Bets (2-4, with theses and kill criteria)
4. Strategic Boundaries (what we're NOT doing)
5. Pre-Mortem Summary (top risks and mitigations)
6. Success Criteria & Review Cadence
