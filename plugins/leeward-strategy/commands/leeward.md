---
name: leeward
description: "Start here in Claude Code. Branded alias for the Leeward orchestrator that routes plain-language product management requests to the right workflow, skill, or specialist."
---

Leeward root: `${CLAUDE_PLUGIN_ROOT}`. Read Leeward docs and run its helper scripts from that absolute path; it stands in for `<installed-root>` and `<absolute-shipwright-root>` below. If it still shows a variable name, locate the root from this file's path instead.

Two-plugin edition: this plugin is Leeward Strategy, which covers discovery, strategy, go-to-market, pricing and customer intelligence. Leeward Delivery is a separate plugin that covers PRDs, technical specs, design review, sprints and stories, metrics, OKRs, stakeholder communication and adversarial review. When an instruction names a skill, command or agent that this plugin does not include, use the Leeward Delivery copy if it is installed. If it is not, tell the user that step belongs to Leeward Delivery, then carry out the step from your own knowledge of the framework and say so in the result.

# /leeward, Start Here

Before executing, read `docs/workflow-contract.md` from this Leeward installation. Resolve it relative to this file's parent installation root (or the plugin root), not the user's product directory. Its handoff, depth, evidence and authorization rules apply throughout.

Use `/leeward` as the default entrypoint after installing Leeward in Claude Code.

This command is a branded alias for `/start`. Before responding:

1. Read `commands/start.md`.
2. Read `agents/orchestrator.md`.
3. Apply the exact orchestration behavior, execution modes, and guardrails defined there.
4. Treat any inline text supplied after `/leeward` as the user's opening request.
5. Prefer `/leeward` in user-facing guidance, but keep `/start` working for backwards compatibility.
