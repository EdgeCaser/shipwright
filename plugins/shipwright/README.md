# Leeward Product Management Toolkit

Leeward gives Claude product management frameworks for the whole job, from working out who the customer is and what to charge through to the PRD, the sprint plan and the stakeholder update.

The frameworks ask for evidence before they recommend anything, and mark the claims that still rest on a guess. A PRD with no real customer quote gets a visible gap where the quote should go, so nobody mistakes an invented one for research.

It also includes a red-team review. Point it at a finished document and it looks for unsupported claims, scope drift and problems buried on page four.

## Try it

Ask in plain language, for example:

- "Size the market for a scheduling tool aimed at independent physical therapy clinics."
- "We are raising prices next quarter. Build a pricing strategy and an experiment to test it first."
- "Here are 40 survey answers from customers who cancelled. What patterns do you see?"
- "Write a PRD for adding offline mode to our mobile app."
- "Red-team this design review before I send it to leadership."

In Claude Code you can also run a workflow by name, such as `/leeward:write-prd`. If you are not sure where to start, `/leeward:start` asks what you are working on and picks the workflow for you.

## What's inside

48 skills, 20 commands, 7 agents and 16 helper scripts.

### Commands

- `/leeward:leeward`: Start here in Claude Code. Branded alias for the Leeward orchestrator that routes plain-language product management requests to the right workflow, skill, or specialist.
- `/leeward:leeward-help`: Show the Leeward start menu for Claude Code: common paths, direct workflows, specialist agents, and when to use each.
- `/leeward:start`: Launch the Leeward orchestrator. Asks what product management work you need help with, chooses Fast or Rigorous execution, and only builds a plan when the work actually needs one.
- `/leeward:challenge`: Run a red-team review against a Leeward artifact and return a Challenge Report with verdict, findings, and resolution conditions.
- `/leeward:competitive`: Run competitive analysis in two phases: evidence first, then battlecards and positioning synthesis.
- `/leeward:quality-check`: Score recent Leeward artifacts against core rubric dimensions to detect quality drift over time.
- `/leeward:status`: Produce a stakeholder status update: concise progress report with blockers, decisions needed, and next actions.
- `/leeward:customer-review`: Run a comprehensive customer intelligence review: feedback triage, journey mapping, churn analysis, and executive briefing.
- `/leeward:discover`: Run a full discovery cycle: brainstorm opportunities, identify assumptions, prioritize, and design experiments.
- `/leeward:metrics`: Design a metrics framework: North Star, input metrics, guardrails, and a dashboard spec.
- `/leeward:narrative`: Write a product narrative: Amazon-style 6-pager or executive one-pager for a decision or proposal.
- `/leeward:okrs`: Draft, review, and stress-test OKRs for a team or product area.
- `/leeward:personas`: Build user personas from research data, interviews, or existing knowledge.
- `/leeward:plan-launch`: Build a complete go-to-market launch plan: beachhead segment, ICP, messaging, competitive battlecard, and launch timeline.
- `/leeward:pricing`: Build a complete pricing strategy in two phases: evidence first, then value metric, model, packaging, and validation decisions.
- `/leeward:retro`: Facilitate a structured retrospective and produce an action plan.
- `/leeward:sprint`: Prepare a complete sprint plan: goal, capacity, story selection, dependency check, and sprint agreement.
- `/leeward:strategy`: Facilitate a product strategy session: vision, strategic context, bets, boundaries, and success criteria.
- `/leeward:tech-handoff`: Complete handoff from strategy to engineering: PRD, technical spec, design review, epic breakdown, and user stories.
- `/leeward:write-prd`: Generate a complete PRD using Amazon's Working Backwards method: press release, FAQ, then detailed requirements.

### Agents

- `cross-functional-liaison`: Communication agent for meeting notes, stakeholder updates, decision logs and messages between teams. Use when the user asks for an update or summary for other people.
- `customer-intelligence`: Customer insight agent for feedback synthesis, churn analysis, journey mapping and voice-of-customer reports. Use when the user shares customer feedback or asks why customers leave.
- `discovery-researcher`: Research agent for market sizing, competitive analysis, interview synthesis and evidence gathering. Use when the user asks for product research or for the evidence behind a decision.
- `execution-driver`: Delivery agent for PRDs, epics, user stories, sprint planning and release notes. Use when the user asks to turn a plan into build-ready artifacts.
- `orchestrator`: Leeward's concierge agent. Asks what the user is trying to accomplish, maps the need to the right skills, agents and workflows, chooses Fast or Rigorous execution, and builds a plan only when the work needs one.
- `red-team`: Review agent that pressure-tests a finished artifact for unsupported claims, hedging, scope drift and buried issues. Use when the user asks for a critical review before sharing or acting on it.
- `strategy-planner`: Strategy agent for product strategy, positioning, prioritization and roadmap trade-offs. Use when the user asks to turn evidence into a strategic decision.

### Skills

- Discovery: `competitive-landscape`, `discovery-interview-prep`, `jobs-to-be-done`, `market-sizing`, `opportunity-solution-tree`, `user-research-synthesis`, `workflow-questionnaire`
- Strategy: `build-vs-buy-analysis`, `business-model-canvas`, `lean-canvas`, `pestel-analysis`, `positioning-statement`, `prioritization-advisor`, `product-strategy-session`, `roadmap-planning`, `swot-analysis`
- Execution: `epic-breakdown`, `prd-development`, `pre-mortem`, `release-notes`, `sprint-planning`, `user-story-writing`
- Go-to-market: `competitive-battlecard`, `go-to-market-strategy`, `growth-loops`
- Measurement: `ab-test-analysis`, `artifact-quality-audit`, `metrics-dashboard`, `retrospective-facilitator`, `stakeholder-communication`
- Customer intelligence: `churn-analysis`, `customer-advisory-board`, `customer-journey-mapping`, `feedback-triage`
- Technical: `adversarial-review`, `api-product-design`, `design-review`, `technical-spec`
- Planning: `decision-log`, `okr-authoring`, `stakeholder-mapping`
- Pricing: `monetization-experiments`, `pricing-strategy`
- Communication: `executive-briefing`, `meeting-notes`, `product-narrative`
- Getting started: `leeward-concierge`, `leeward-research-brief`

Claude loads a skill when your request matches it, so you rarely need to name one.

### Helper scripts

The scripts check finished documents against Leeward's rules, compare pricing data and capture public web pages as evidence. They need Node.js 22 or newer and use only its built-in modules, so nothing else is installed. Without Node.js, Claude skips those steps and the rest of Leeward works as usual.

## Data and network

Leeward sends nothing to its maintainers, collects no telemetry and reads no API keys. One script, the research collector, uses the network. It downloads the public pages it is given and, for a crates.io package page, that package's public record. It saves what it finds under `.shipwright/` in your project. The other scripts work offline.

The research agents can also use Claude's own web search and page fetching when you ask for research. Finished work comes back in the conversation, and is saved to a file when you ask for one.

The privacy policy is at https://github.com/EdgeCaser/shipwright/blob/main/PRIVACY.md.

## Troubleshooting

If the commands don't appear after installing, reload Claude Code, then type `/leeward:` to see the list. Commands are namespaced, so `/start` on its own may belong to another plugin.

If you also have Leeward Strategy or Leeward Delivery installed, remove them. This plugin contains everything in both, and keeping them gives you two copies of each command.

For the helper scripts and project installs, see the [plugin guide](docs/plugin-guide.md).

## Support

Report problems or ask questions at https://github.com/EdgeCaser/shipwright/issues. Leeward is MIT licensed, and the source is at https://github.com/EdgeCaser/shipwright, under its original name, Shipwright.
