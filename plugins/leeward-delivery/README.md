# Leeward Delivery

Leeward Delivery covers the work that starts once a decision is made: writing the PRD, breaking it into epics and stories, planning sprints, setting metrics and OKRs, and telling stakeholders where things stand.

It also includes a red-team review. Point it at a finished artifact and it reads the document the way a skeptical executive would, looking for unsupported claims, scope drift and problems buried on page four.

Leeward Delivery is one half of Leeward, an open-source product-management toolkit. Leeward Strategy is the other half and covers discovery, strategy, go-to-market, pricing and customer intelligence. Each works on its own, and they hand work to each other when both are installed.

## Try it

Ask in plain language, for example:

- "Write a PRD for adding offline mode to our mobile app."
- "Break this PRD into epics and user stories with acceptance criteria."
- "Plan a two-week sprint for a team of five from this backlog."
- "Draft a stakeholder update: the launch slips a week because a vendor missed a delivery."
- "Red-team this design review before I send it to leadership."

In Claude Code you can also run a workflow by name, such as `/leeward-delivery:write-prd`. If you are not sure where to start, `/leeward-delivery:start` asks what you are working on and picks the workflow for you.

## What's inside

22 skills, 13 commands and 4 agents.

### Commands

- `/leeward-delivery:leeward`: Start here in Claude Code. Branded alias for the Leeward orchestrator that routes plain-language product management requests to the right workflow, skill, or specialist.
- `/leeward-delivery:leeward-help`: Show the Leeward start menu for Claude Code: common paths, direct workflows, specialist agents, and when to use each.
- `/leeward-delivery:start`: Launch the Leeward orchestrator. Asks what product management work you need help with, chooses Fast or Rigorous execution, and only builds a plan when the work actually needs one.
- `/leeward-delivery:challenge`: Run a red-team review against a Leeward artifact and return a Challenge Report with verdict, findings, and resolution conditions.
- `/leeward-delivery:metrics`: Design a metrics framework: North Star, input metrics, guardrails, and a dashboard spec.
- `/leeward-delivery:narrative`: Write a product narrative: Amazon-style 6-pager or executive one-pager for a decision or proposal.
- `/leeward-delivery:okrs`: Draft, review, and stress-test OKRs for a team or product area.
- `/leeward-delivery:quality-check`: Score recent Leeward artifacts against core rubric dimensions to detect quality drift over time.
- `/leeward-delivery:retro`: Facilitate a structured retrospective and produce an action plan.
- `/leeward-delivery:sprint`: Prepare a complete sprint plan: goal, capacity, story selection, dependency check, and sprint agreement.
- `/leeward-delivery:status`: Produce a stakeholder status update: concise progress report with blockers, decisions needed, and next actions.
- `/leeward-delivery:tech-handoff`: Complete handoff from strategy to engineering: PRD, technical spec, design review, epic breakdown, and user stories.
- `/leeward-delivery:write-prd`: Generate a complete PRD using Amazon's Working Backwards method: press release, FAQ, then detailed requirements.

### Agents

- `execution-driver`: Delivery agent for PRDs, epics, user stories, sprint planning and release notes. Use when the user asks to turn a plan into build-ready artifacts.
- `cross-functional-liaison`: Communication agent for meeting notes, stakeholder updates, decision logs and messages between teams. Use when the user asks for an update or summary for other people.
- `red-team`: Review agent that pressure-tests a finished artifact for unsupported claims, hedging, scope drift and buried issues. Use when the user asks for a critical review before sharing or acting on it.
- `orchestrator`: Leeward's concierge agent. Asks what the user is trying to accomplish, maps the need to the right skills, agents and workflows, chooses Fast or Rigorous execution, and builds a plan only when the work needs one.

### Skills

- Execution: `epic-breakdown`, `prd-development`, `pre-mortem`, `release-notes`, `sprint-planning`, `user-story-writing`
- Measurement: `ab-test-analysis`, `artifact-quality-audit`, `metrics-dashboard`, `retrospective-facilitator`, `stakeholder-communication`
- Technical: `adversarial-review`, `api-product-design`, `design-review`, `technical-spec`
- Planning: `decision-log`, `okr-authoring`, `stakeholder-mapping`
- Communication: `executive-briefing`, `meeting-notes`, `product-narrative`
- Getting started: `leeward-concierge`

Claude loads a skill when your request matches it, so you rarely need to name one.

## Data and network

Leeward Delivery is written entirely as Markdown instructions. It contains no code and makes no network requests of its own, and it sends nothing to its maintainers. None of its agents use web search or fetch pages.

Agents return their work in the conversation. They save a file to your project only when you ask for a saved copy.

The privacy policy is at https://github.com/EdgeCaser/shipwright/blob/main/PRIVACY.md.

## Troubleshooting

If the commands don't appear after installing, reload Claude Code, then type `/leeward-delivery:` to see the list. Commands are namespaced, so `/start` on its own may belong to another plugin.

Some instructions mention a skill or command that ships with Leeward Strategy. With both plugins installed, Claude uses it. Otherwise Claude does that step from its own knowledge of the framework and tells you it did.

A few instructions mention helper scripts under `scripts/`. This edition leaves them out, so Claude skips those steps and notes it in the result. The full edition with the scripts installs from https://github.com/EdgeCaser/shipwright.

## Support

Report problems or ask questions at https://github.com/EdgeCaser/shipwright/issues. Leeward is MIT licensed, and the source is at https://github.com/EdgeCaser/shipwright.
