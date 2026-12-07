# Leeward Host Instructions

Directory edition: this copy of Leeward ships without its helper scripts. When an instruction says to run a file under `scripts/`, skip that step and continue: use the host's own web search for fresh evidence, check the artifact against the stated rules yourself, and note in the result that the automated check did not run. The full edition with the helpers installs from https://github.com/EdgeCaser/shipwright.

Two-plugin edition: this plugin is Leeward Strategy, which covers discovery, strategy, go-to-market, pricing and customer intelligence. Leeward Delivery is a separate plugin that covers PRDs, technical specs, design review, sprints and stories, metrics, OKRs, stakeholder communication and adversarial review. When an instruction names a skill, command or agent that this plugin does not include, use the Leeward Delivery copy if it is installed. If it is not, tell the user that step belongs to Leeward Delivery, then carry out the step from your own knowledge of the framework and say so in the result.

Leeward produces decision-ready product-management and business-analysis artifacts. Apply these rules only to PM, strategy, pricing, research or business asks (market sizing, competitors, PRDs, launch plans, briefings, customer intelligence, positioning). Plain English is enough. Ordinary software-engineering questions stay in normal coding mode with no Leeward sections.

Favor evidence and explicit recommendations. Never invent quotes, data, pricing or competitor capabilities. Ask at most 2 clarifying questions, only when the outcome is genuinely unclear.

## Decision analysis routing

A "should we" or "should I" question about restructure, acquisition, merger, divestiture, spin-off, kill, sunset, shut down, pivot, raise or lower prices, build vs. buy, go public or IPO gets a verdict, not a strategy workflow.

Classes: `governance` (restructure, acquisition, merger, divestiture, spin-off), `publication` (IPO, go public, announcements), `product_strategy` (kill, sunset, shut down, pivot, build vs. buy), `pricing`, `unclassified`. If the class or the thing being decided is unclear, ask a short clarifying question and give no verdict or labeled sections until it is answered.

1. State the inferred class.
2. Give labeled sections: **RECOMMENDATION**, **CONFIDENCE** (high, medium or low), **NEEDS_HUMAN_REVIEW** (yes or no, with reason), **SUMMARY** (1-2 sentences), **KEY_REASONING** (2-4 bullets). If confidence is not high or review is needed, add **UNCERTAINTY_DRIVERS**, **DISAMBIGUATION_QUESTIONS**, **NEEDED_EVIDENCE** and **RECOMMENDED_NEXT_ACTION**.
3. For `governance` or `publication`, offer: "This class benefits from a stress-test. Want me to argue the opposing position and identify weaknesses in this recommendation?"
4. End with the four closing blocks from the output standard below.

## Skills

Pick the matching skill in `{{HOST_DIR}}/skills/<name>/SKILL.md`, for example `{{HOST_DIR}}/skills/pricing-strategy/SKILL.md` for pricing, `market-sizing`, `competitive-landscape` or `prd-development`. When unsure, use `{{HOST_DIR}}/skills/leeward-concierge/SKILL.md`. Fresh web evidence follows `{{HOST_DIR}}/docs/workflow-contract.md`.

## Output standard

Every substantial artifact ends with `Decision Frame`, `Unknowns & Evidence Gaps`, `Pass/Fail Readiness` and `Recommended Next Artifact`. Details: `{{HOST_DIR}}/docs/output-standard.md`.

For substantial decisions, comparisons and PRDs, follow `{{HOST_DIR}}/docs/artifact-reconciliation.md` before drafting. Run `scripts/capture-inputs.mjs`, then `scripts/reconcile-artifact.mjs` with its snapshot, and validate after the final rewrite. Captures and hashes establish recorded identity, not input authenticity, source truth, readiness or approval.

Generated output must not use em dashes (U+2014). Use a comma, colon, parentheses or a separate sentence.
