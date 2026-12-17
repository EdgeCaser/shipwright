# Leeward Strategy

Leeward Strategy gives Claude product-management frameworks for the early, uncertain part of the job: working out who the customer is, how big the market is, where to position, and what to charge.

Each skill asks for evidence before it recommends anything, and marks the claims that still rest on a guess. If you only have an hour and a hunch, it will say so instead of dressing the hunch up as research.

Leeward Strategy is one half of Leeward, an open-source product-management toolkit. Leeward Delivery is the other half and covers PRDs, technical specs, design review, sprints and stories, metrics, OKRs, stakeholder communication and adversarial review. Each works on its own, and they hand work to each other when both are installed.

## Try it

Ask in plain language, for example:

- "Size the market for a scheduling tool aimed at independent physical therapy clinics."
- "Run a competitive analysis of our product against the tools our customers mention most."
- "Write a positioning statement for a B2B analytics product that is moving upmarket."
- "We are raising prices next quarter. Build a pricing strategy and an experiment to test it first."
- "Here are 40 survey answers from customers who cancelled. What patterns do you see?"

In Claude Code you can also run a workflow by name, such as `/leeward-strategy:strategy`. If you are not sure where to start, `/leeward-strategy:start` asks what you are working on and picks the workflow for you.

## What's inside

27 skills, 10 commands and 4 agents.

### Commands

- `/leeward-strategy:leeward`: Start here in Claude Code. Branded alias for the Leeward orchestrator that routes plain-language product management requests to the right workflow, skill, or specialist.
- `/leeward-strategy:leeward-help`: Show the Leeward start menu for Claude Code: common paths, direct workflows, specialist agents, and when to use each.
- `/leeward-strategy:start`: Launch the Leeward orchestrator. Asks what product management work you need help with, chooses Fast or Rigorous execution, and only builds a plan when the work actually needs one.
- `/leeward-strategy:competitive`: Run competitive analysis in two phases: evidence first, then battlecards and positioning synthesis.
- `/leeward-strategy:customer-review`: Run a comprehensive customer intelligence review: feedback triage, journey mapping, churn analysis, and executive briefing.
- `/leeward-strategy:discover`: Run a full discovery cycle: brainstorm opportunities, identify assumptions, prioritize, and design experiments.
- `/leeward-strategy:personas`: Build user personas from research data, interviews, or existing knowledge.
- `/leeward-strategy:plan-launch`: Build a complete go-to-market launch plan: beachhead segment, ICP, messaging, competitive battlecard, and launch timeline.
- `/leeward-strategy:pricing`: Build a complete pricing strategy in two phases: evidence first, then value metric, model, packaging, and validation decisions.
- `/leeward-strategy:strategy`: Facilitate a product strategy session: vision, strategic context, bets, boundaries, and success criteria.

### Agents

- `discovery-researcher`: Research agent for market sizing, competitive analysis, interview synthesis and evidence gathering. Use when the user asks for product research or for the evidence behind a decision.
- `strategy-planner`: Strategy agent for product strategy, positioning, prioritization and roadmap trade-offs. Use when the user asks to turn evidence into a strategic decision.
- `customer-intelligence`: Customer insight agent for feedback synthesis, churn analysis, journey mapping and voice-of-customer reports. Use when the user shares customer feedback or asks why customers leave.
- `orchestrator`: Leeward's concierge agent. Asks what the user is trying to accomplish, maps the need to the right skills, agents and workflows, chooses Fast or Rigorous execution, and builds a plan only when the work needs one.

### Skills

- Discovery: `competitive-landscape`, `discovery-interview-prep`, `jobs-to-be-done`, `market-sizing`, `opportunity-solution-tree`, `user-research-synthesis`, `workflow-questionnaire`
- Strategy: `build-vs-buy-analysis`, `business-model-canvas`, `lean-canvas`, `pestel-analysis`, `positioning-statement`, `prioritization-advisor`, `product-strategy-session`, `roadmap-planning`, `swot-analysis`
- Go-to-market: `competitive-battlecard`, `go-to-market-strategy`, `growth-loops`
- Customer intelligence: `churn-analysis`, `customer-advisory-board`, `customer-journey-mapping`, `feedback-triage`
- Pricing: `monetization-experiments`, `pricing-strategy`
- Getting started: `leeward-concierge`, `leeward-research-brief`

Claude loads a skill when your request matches it, so you rarely need to name one.

## Data and network

Leeward Strategy is written entirely as Markdown instructions. It contains no code and makes no network requests of its own, and it sends nothing to its maintainers. The `discovery-researcher` and `customer-intelligence` agents can use Claude's own web search and page fetching when you ask for research, so the evidence is current.

Agents return their work in the conversation. They save a file to your project only when you ask for a saved copy.

The privacy policy is at https://github.com/EdgeCaser/shipwright/blob/main/PRIVACY.md.

## Troubleshooting

If the commands don't appear after installing, reload Claude Code, then type `/leeward-strategy:` to see the list. Commands are namespaced, so `/start` on its own may belong to another plugin.

Some instructions mention a skill or command that ships with Leeward Delivery. With both plugins installed, Claude uses it. Otherwise Claude does that step from its own knowledge of the framework and tells you it did.

A few instructions mention helper scripts under `scripts/`. This edition leaves them out, so Claude skips those steps and notes it in the result. The full edition with the scripts installs from https://github.com/EdgeCaser/shipwright.

## Support

Report problems or ask questions at https://github.com/EdgeCaser/shipwright/issues. Leeward is MIT licensed, and the source is at https://github.com/EdgeCaser/shipwright.
