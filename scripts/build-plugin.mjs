#!/usr/bin/env node
import { mkdir, readFile, readdir, writeFile, lstat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { realpathSync } from 'node:fs';

export const SOURCE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PLUGIN_ROOT_LINE = 'Leeward root: `${CLAUDE_PLUGIN_ROOT}`. Read Leeward docs and run its helper scripts from that absolute path; it stands in for `<installed-root>` and `<absolute-shipwright-root>` below. If it still shows a variable name, locate the root from this file\'s path instead.';

// Submitting to the plugin directory means confirming that the plugin runs no code outside declared
// MCP servers, so every directory edition leaves out scripts/ and tells the agent how to proceed
// where an instruction names a helper. Only the full edition, installed from GitHub, has them.
export const DIRECTORY_NOTE = 'Directory edition: this copy of Leeward ships without its helper scripts. When an instruction says to run a file under `scripts/`, skip that step and continue: use the host\'s own web search for fresh evidence, check the artifact against the stated rules yourself, and note in the result that the automated check did not run. The full edition with the helpers installs from https://github.com/EdgeCaser/shipwright.';
export const EDITIONS = { full: 'plugins/shipwright', complete: 'plugins/leeward', strategy: 'plugins/leeward-strategy', delivery: 'plugins/leeward-delivery' };
// The directory also caps text (everything but images) at 500 KiB per plugin for unverified
// organizations. The strategy and delivery editions split the toolkit along skill categories to fit;
// the complete edition needs a Verified organization.
export const DIRECTORY_TEXT_LIMIT = 500 * 1024;
export const DIRECTORY_PARTS = {
  strategy: {
    name: 'leeward-strategy',
    displayName: 'Leeward Strategy',
    covers: 'discovery, strategy, go-to-market, pricing and customer intelligence',
    description: 'Product management (PM) skills for discovery and strategy: market research, competitive analysis, personas, positioning, strategy sessions, launch planning, pricing and customer intelligence.',
    categories: ['discovery', 'strategy', 'gtm', 'pricing', 'customer-intelligence'],
    agents: ['discovery-researcher', 'strategy-planner', 'customer-intelligence', 'orchestrator'],
    commands: ['leeward', 'leeward-help', 'start', 'competitive', 'customer-review', 'discover', 'personas', 'plan-launch', 'pricing', 'strategy'],
    entrySkills: ['leeward-concierge', 'leeward-research-brief'],
    evals: ['strategy'],
    schemas: ['strategy'],
    keywords: ['product-management', 'pm', 'strategy', 'discovery', 'positioning', 'pricing', 'gtm', 'customer-research'],
    exampleCommand: 'strategy',
    summary: [
      'Leeward Strategy gives Claude product-management frameworks for the early, uncertain part of the job: working out who the customer is, how big the market is, where to position, and what to charge.',
      'Each skill asks for evidence before it recommends anything, and marks the claims that still rest on a guess. If you only have an hour and a hunch, it will say so instead of dressing the hunch up as research.',
    ],
    examples: [
      'Size the market for a scheduling tool aimed at independent physical therapy clinics.',
      'Run a competitive analysis of our product against the tools our customers mention most.',
      'Write a positioning statement for a B2B analytics product that is moving upmarket.',
      'We are raising prices next quarter. Build a pricing strategy and an experiment to test it first.',
      'Here are 40 survey answers from customers who cancelled. What patterns do you see?',
    ],
  },
  delivery: {
    name: 'leeward-delivery',
    displayName: 'Leeward Delivery',
    covers: 'PRDs, technical specs, design review, sprints and stories, metrics, OKRs, stakeholder communication and adversarial review',
    description: 'Product management (PM) skills for delivery: PRDs, technical handoff, sprint planning, metrics, OKRs, retrospectives, status updates, product narratives and adversarial review.',
    categories: ['execution', 'technical', 'measurement', 'planning', 'communication'],
    agents: ['execution-driver', 'cross-functional-liaison', 'red-team', 'orchestrator'],
    commands: ['leeward', 'leeward-help', 'start', 'challenge', 'metrics', 'narrative', 'okrs', 'quality-check', 'retro', 'sprint', 'status', 'tech-handoff', 'write-prd'],
    entrySkills: ['leeward-concierge'],
    evals: ['prd', 'design-review', 'adversarial-review'],
    schemas: ['prd', 'challenge-report'],
    keywords: ['product-management', 'pm', 'prd', 'technical-spec', 'sprint-planning', 'okrs', 'metrics', 'stakeholder-updates'],
    exampleCommand: 'write-prd',
    summary: [
      'Leeward Delivery covers the work that starts once a decision is made: writing the PRD, breaking it into epics and stories, planning sprints, setting metrics and OKRs, and telling stakeholders where things stand.',
      'It also includes a red-team review. Point it at a finished artifact and it reads the document the way a skeptical executive would, looking for unsupported claims, scope drift and problems buried on page four.',
    ],
    examples: [
      'Write a PRD for adding offline mode to our mobile app.',
      'Break this PRD into epics and user stories with acceptance criteria.',
      'Plan a two-week sprint for a team of five from this backlog.',
      'Draft a stakeholder update: the launch slips a week because a vendor missed a delivery.',
      'Red-team this design review before I send it to leadership.',
    ],
  },
};
// The full edition's listing copy. Its commands, agents and skills come from the manifest.
export const FULL_LISTING = {
  exampleCommand: 'write-prd',
  entrySkills: ['leeward-concierge', 'leeward-research-brief'],
  summary: [
    'Leeward gives Claude product management frameworks for the whole job, from working out who the customer is and what to charge through to the PRD, the sprint plan and the stakeholder update.',
    'The frameworks ask for evidence before they recommend anything, and mark the claims that still rest on a guess. A PRD with no real customer quote gets a visible gap where the quote should go, so nobody mistakes an invented one for research.',
    'It also includes a red-team review. Point it at a finished document and it looks for unsupported claims, scope drift and problems buried on page four.',
  ],
  examples: [
    'Size the market for a scheduling tool aimed at independent physical therapy clinics.',
    'We are raising prices next quarter. Build a pricing strategy and an experiment to test it first.',
    'Here are 40 survey answers from customers who cancelled. What patterns do you see?',
    'Write a PRD for adding offline mode to our mobile app.',
    'Red-team this design review before I send it to leadership.',
  ],
};
// Directory listings are judged on whether each description says exactly what the agent does and
// when to use it, without nudging Claude to call it unasked. These replace the source descriptions
// in every plugin bundle; project installs keep the source ones.
export const DIRECTORY_AGENT_DESCRIPTIONS = {
  'discovery-researcher': 'Research agent for market sizing, competitive analysis, interview synthesis and evidence gathering. Use when the user asks for product research or for the evidence behind a decision.',
  'strategy-planner': 'Strategy agent for product strategy, positioning, prioritization and roadmap trade-offs. Use when the user asks to turn evidence into a strategic decision.',
  'customer-intelligence': 'Customer insight agent for feedback synthesis, churn analysis, journey mapping and voice-of-customer reports. Use when the user shares customer feedback or asks why customers leave.',
  'execution-driver': 'Delivery agent for PRDs, epics, user stories, sprint planning and release notes. Use when the user asks to turn a plan into build-ready artifacts.',
  'cross-functional-liaison': 'Communication agent for meeting notes, stakeholder updates, decision logs and messages between teams. Use when the user asks for an update or summary for other people.',
  'red-team': 'Review agent that pressure-tests a finished artifact for unsupported claims, hedging, scope drift and buried issues. Use when the user asks for a critical review before sharing or acting on it.',
  orchestrator: 'Leeward\'s concierge agent. Asks what the user is trying to accomplish, maps the need to the right skills, agents and workflows, chooses Fast or Rigorous execution, and builds a plan only when the work needs one.',
};
export function splitNote(edition) {
  const part = DIRECTORY_PARTS[edition];
  const other = Object.values(DIRECTORY_PARTS).find(candidate => candidate !== part);
  return `Two-plugin edition: this plugin is ${part.displayName}, which covers ${part.covers}. ${other.displayName} is a separate plugin that covers ${other.covers}. When an instruction names a skill, command or agent that this plugin does not include, use the ${other.displayName} copy if it is installed. If it is not, tell the user that step belongs to ${other.displayName}, then carry out the step from your own knowledge of the framework and say so in the result.`;
}
// Shared by both directory plugins; each adds the evals and schemas for its own artifacts.
const SHARED_EVALS = ['README', 'pass-fail', 'rubric'];
// Maintainer release-proof material that no packaged instruction needs; the repository keeps it.
// plugin-guide is the full edition's README; each directory plugin gets its own instead.
const DIRECTORY_EXCLUDED_DOCS = ['shipwright-v2-benchmark-scoring-spec', 'shipwright-v2-proof-method', 'shipwright-v2-proof-runbook', 'plugin-guide'];
const PROOF_RUNBOOK_URL = 'https://github.com/EdgeCaser/shipwright/blob/main/docs/shipwright-v2-proof-runbook.md';
const SCRIPT_REFERENCE = /scripts\/[a-z-]+\.mjs/;
const REPOSITORY_URL = 'https://github.com/EdgeCaser/shipwright';
const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Everything this part leaves out, as one pattern over packaged text.
function absentReferences(manifest, part) {
  const skills = Object.entries(manifest.skills).filter(([category]) => !part.categories.includes(category)).flatMap(([, names]) => names);
  const agents = manifest.agents.filter(name => !part.agents.includes(name));
  const commands = manifest.commands.filter(name => !part.commands.includes(name));
  const alternatives = [
    ...skills.map(name => `\\b${escape(name)}\\b`),
    ...agents.map(name => `@${escape(name)}\\b|agents/${escape(name)}\\.md`),
    ...commands.map(name => `(?<![\\w./-])/${escape(name)}(?![\\w-])|commands/${escape(name)}\\.md`),
  ];
  return new RegExp(alternatives.join('|'));
}

// A directory plugin leaves out files the full edition ships (golden outputs, the other plugin's
// evals). Relative links to them point at the same path in the public repository instead.
function linkAbsentTargetsToRepository(files) {
  const names = [...files.keys()];
  for (const [file, content] of files) {
    if (!file.endsWith('.md')) continue;
    const text = content.toString('utf8');
    const linked = text.replace(/\]\(([^)#\s]+)(#[^)]*)?\)/g, (match, target, anchor = '') => {
      if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return match;
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), target)).replace(/\/$/, '');
      if (resolved.startsWith('..') || names.some(name => name === resolved || name.startsWith(`${resolved}/`))) return match;
      return `](${REPOSITORY_URL}/${target.endsWith('/') ? 'tree' : 'blob'}/main/${resolved}${anchor})`;
    });
    if (linked !== text) files.set(file, Buffer.from(linked));
  }
}

function withNotes(text, notes) {
  if (!notes.length) return text;
  const block = notes.join('\n\n');
  const rootAt = text.indexOf(PLUGIN_ROOT_LINE);
  if (rootAt >= 0) {
    const end = rootAt + PLUGIN_ROOT_LINE.length;
    return `${text.slice(0, end)}\n\n${block}${text.slice(end)}`;
  }
  const lead = text.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/) || text.match(/^# .*\r?\n/);
  if (lead) return `${lead[0]}\n${block}\n${text.slice(lead[0].length)}`;
  return `${block}\n\n${text}`;
}

// Files that describe the whole toolkit always carry the split note, even when no single
// absent name appears in them.
const ALWAYS_SPLIT_NOTED = new Set(['README.md', 'skills-map.md', 'commands/leeward.md', 'commands/leeward-help.md',
  'commands/start.md', 'agents/orchestrator.md', 'skills/leeward-concierge/SKILL.md']);

function frontmatterField(content, field) {
  const frontmatter = content.toString('utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] || '';
  const raw = frontmatter.match(new RegExp(`^${field}: ([^\\r\\n]*)`, 'm'))?.[1]?.trim() || '';
  return raw.startsWith('"') ? JSON.parse(raw) : raw;
}

function frontmatterTools(content) {
  const frontmatter = content.toString('utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] || '';
  return [...frontmatter.matchAll(/^ {2}- ([A-Za-z]+)\s*$/gm)].map(match => match[1]);
}

const CATEGORY_LABELS = { discovery: 'Discovery', strategy: 'Strategy', gtm: 'Go-to-market', pricing: 'Pricing',
  'customer-intelligence': 'Customer intelligence', execution: 'Execution', technical: 'Technical',
  measurement: 'Measurement', planning: 'Planning', communication: 'Communication' };

export function directoryReadme(edition, files) {
  const part = DIRECTORY_PARTS[edition];
  const other = Object.values(DIRECTORY_PARTS).find(candidate => candidate !== part);
  const manifest = JSON.parse(files.get('manifest.json'));
  const plugin = JSON.parse(files.get('.claude-plugin/plugin.json'));
  const command = name => `\`/${part.name}:${name}\``;
  const commands = part.commands.map(name => `- ${command(name)}: ${frontmatterField(files.get(`commands/${name}.md`), 'description')}`);
  const agents = part.agents.map(name => `- \`${name}\`: ${frontmatterField(files.get(`agents/${name}.md`), 'description')}`);
  const skills = Object.entries(manifest.skills).map(([category, names]) =>
    `- ${CATEGORY_LABELS[category] || category}: ${names.map(name => `\`${name}\``).join(', ')}`)
    .concat(`- Getting started: ${part.entrySkills.map(name => `\`${name}\``).join(', ')}`);
  const researchers = part.agents.filter(name => frontmatterTools(files.get(`agents/${name}.md`)).some(tool => /^Web(Search|Fetch)$/.test(tool)));
  const web = researchers.length
    ? `The ${researchers.map(name => `\`${name}\``).join(' and ')} agent${researchers.length > 1 ? 's' : ''} can use Claude's own web search and page fetching when you ask for research, so the evidence is current.`
    : 'None of its agents use web search or fetch pages.';
  const skillCount = [...files.keys()].filter(name => /^skills\/[^/]+\/SKILL\.md$/.test(name)).length;
  return `# ${part.displayName}

${part.summary.join('\n\n')}

${part.displayName} is one half of Leeward, an open-source product-management toolkit. ${other.displayName} is the other half and covers ${other.covers}. Each works on its own, and they hand work to each other when both are installed.

## Try it

Ask in plain language, for example:

${part.examples.map(example => `- "${example}"`).join('\n')}

In Claude Code you can also run a workflow by name, such as ${command(part.exampleCommand)}. If you are not sure where to start, ${command('start')} asks what you are working on and picks the workflow for you.

## What's inside

${skillCount} skills, ${part.commands.length} commands and ${part.agents.length} agents.

### Commands

${commands.join('\n')}

### Agents

${agents.join('\n')}

### Skills

${skills.join('\n')}

Claude loads a skill when your request matches it, so you rarely need to name one.

## Data and network

${part.displayName} is written entirely as Markdown instructions. It contains no code and makes no network requests of its own, and it sends nothing to its maintainers. ${web}

Agents return their work in the conversation. They save a file to your project only when you ask for a saved copy.

The privacy policy is at ${plugin.privacyPolicyUrl}.

## Troubleshooting

If the commands don't appear after installing, reload Claude Code, then type \`/${part.name}:\` to see the list. Commands are namespaced, so \`/start\` on its own may belong to another plugin.

Some instructions mention a skill or command that ships with ${other.displayName}. With both plugins installed, Claude uses it. Otherwise Claude does that step from its own knowledge of the framework and tells you it did.

A few instructions mention helper scripts under \`scripts/\`. This edition leaves them out, so Claude skips those steps and notes it in the result. The full edition with the scripts installs from ${REPOSITORY_URL}.

## Support

Report problems or ask questions at ${plugin.supportUrl}. Leeward is MIT licensed, and the source is at ${REPOSITORY_URL}.
`;
}

// The complete directory edition: everything in the toolkit except the helper scripts.
function completePart(manifest, plugin) {
  return { ...FULL_LISTING, name: plugin.name, displayName: plugin.displayName, description: plugin.description, keywords: plugin.keywords,
    categories: Object.keys(manifest.skills), agents: manifest.agents, commands: manifest.commands,
    evals: ['prd', 'strategy', 'design-review', 'adversarial-review'], schemas: ['prd', 'strategy', 'challenge-report'], goldenOutputs: true };
}

// Listing README for the editions that hold the whole toolkit, with or without the helper scripts.
export function fullReadme(files) {
  const manifest = JSON.parse(files.get('manifest.json'));
  const plugin = JSON.parse(files.get('.claude-plugin/plugin.json'));
  const command = name => `\`/${plugin.name}:${name}\``;
  const list = (names, label, folder) => names.map(name => `- ${label(name)}: ${frontmatterField(files.get(`${folder}/${name}.md`), 'description')}`).join('\n');
  const skills = Object.entries(manifest.skills).map(([category, names]) =>
    `- ${CATEGORY_LABELS[category] || category}: ${names.map(name => `\`${name}\``).join(', ')}`)
    .concat(`- Getting started: ${FULL_LISTING.entrySkills.map(name => `\`${name}\``).join(', ')}`);
  const skillCount = [...files.keys()].filter(name => /^skills\/[^/]+\/SKILL\.md$/.test(name)).length;
  const scriptCount = [...files.keys()].filter(name => name.startsWith('scripts/')).length;
  return `# ${plugin.displayName}

${FULL_LISTING.summary.join('\n\n')}

## Try it

Ask in plain language, for example:

${FULL_LISTING.examples.map(example => `- "${example}"`).join('\n')}

In Claude Code you can also run a workflow by name, such as ${command(FULL_LISTING.exampleCommand)}. If you are not sure where to start, ${command('start')} asks what you are working on and picks the workflow for you.

## What's inside

${skillCount} skills, ${manifest.commands.length} commands${scriptCount ? `, ${manifest.agents.length} agents and ${scriptCount} helper scripts` : ` and ${manifest.agents.length} agents`}.

### Commands

${list(manifest.commands, command, 'commands')}

### Agents

${list(manifest.agents, name => `\`${name}\``, 'agents')}

### Skills

${skills.join('\n')}

Claude loads a skill when your request matches it, so you rarely need to name one.
${scriptCount ? `
### Helper scripts

The scripts check finished documents against Leeward's rules, compare pricing data and capture public web pages as evidence. They need Node.js 22 or newer and use only its built-in modules, so nothing else is installed. Without Node.js, Claude skips those steps and the rest of Leeward works as usual.
` : ''}
## Data and network

${scriptCount
    ? 'Leeward sends nothing to its maintainers, collects no telemetry and reads no API keys. One script, the research collector, uses the network. It downloads the public pages it is given and, for a crates.io package page, that package\'s public record. It saves what it finds under `.shipwright/` in your project. The other scripts work offline.'
    : 'Leeward is written entirely as Markdown instructions. It contains no code and makes no network requests of its own. It sends nothing to its maintainers and collects no telemetry.'}

The research agents can also use Claude's own web search and page fetching when you ask for research. Finished work comes back in the conversation, and is saved to a file when you ask for one.

The privacy policy is at ${plugin.privacyPolicyUrl}.

## Troubleshooting

If the commands don't appear after installing, reload Claude Code, then type \`/${plugin.name}:\` to see the list. Commands are namespaced, so \`/start\` on its own may belong to another plugin.

If you also have Leeward Strategy or Leeward Delivery installed, remove them. This plugin contains everything in both, and keeping them gives you two copies of each command.

${scriptCount
    ? 'For the helper scripts and project installs, see the [plugin guide](docs/plugin-guide.md).'
    : `A few instructions mention helper scripts under \`scripts/\`. This edition leaves them out, so Claude skips those steps and notes it in the result. The edition with the scripts installs from ${REPOSITORY_URL}.`}

## Support

Report problems or ask questions at ${plugin.supportUrl}. Leeward is MIT licensed, and the source is at ${REPOSITORY_URL}, under its original name, Shipwright.
`;
}

// Explicit distribution allowlist. Never package credentials, local installs or run artifacts.
export async function pluginFiles(root = SOURCE_ROOT, { edition = 'full' } = {}) {
  if (!EDITIONS[edition]) throw new Error(`Unknown edition: ${edition}`);
  const split = Boolean(DIRECTORY_PARTS[edition]);
  const directory = edition !== 'full';
  const files = new Map();
  const manifest = JSON.parse(await readFile(path.join(root, 'manifest.json'), 'utf8'));
  const part = edition === 'complete'
    ? completePart(manifest, JSON.parse(await readFile(path.join(root, '.claude-plugin/plugin.json'), 'utf8')))
    : DIRECTORY_PARTS[edition];
  const absent = split && absentReferences(manifest, part);
  const rewrite = text => text
    .replace(/skills\/[a-z-]+\/([a-z-]+)\/SKILL\.md/g, 'skills/$1/SKILL.md')
    .replace(/\.codex\/skills\//g, 'skills/')
    .replace(/\bShipwright\b/g, 'Leeward')
    .replace('first developed under the name Leeward', 'first developed under the name Shipwright');
  // Claude Code fills in ${CLAUDE_PLUGIN_ROOT} in command and skill text; other hosts leave it as written.
  const withRoot = text => text.replace(/^(---\r?\n[\s\S]*?\r?\n---\r?\n)/, `$1\n${PLUGIN_ROOT_LINE}\n`);
  // The directory refuses frontmatter keys outside its allowed list. These two are
  // maintainer metadata that no host reads, so the source keeps them and the bundle drops them.
  const BUNDLE_DROPPED_KEYS = /^(?:category|default_depth):.*\r?\n/gm;
  const withoutMaintainerKeys = text => text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/,
    frontmatter => frontmatter.replace(BUNDLE_DROPPED_KEYS, ''));
  async function add(source, target = source) {
    const content = await readFile(path.join(root, source));
    if (!/\.(md|json)$/.test(target)) { files.set(target, content); return; }
    let text = rewrite(content.toString('utf8'));
    if (/^(commands\/[^/]+|skills\/[^/]+\/SKILL)\.md$/.test(target)) {
      text = withRoot(withoutMaintainerKeys(text));
      if (!text.includes(PLUGIN_ROOT_LINE)) throw new Error(`No frontmatter to anchor the plugin root line: ${source}`);
    }
    if (directory && target.startsWith('agents/')) {
      const name = target.slice('agents/'.length, -'.md'.length);
      if (!DIRECTORY_AGENT_DESCRIPTIONS[name]) throw new Error(`No directory description for agent: ${name}`);
      // Bash existed to run the helper scripts this edition leaves out. Write keeps the
      // "save it when the PM asks" path open with a narrower tool.
      text = text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, frontmatter => frontmatter
        .replace(/^description: [^\r\n]*/m, `description: ${JSON.stringify(DIRECTORY_AGENT_DESCRIPTIONS[name])}`)
        .replace(/^ {2}- Bash(?=\r?\n)/m, '  - Write'));
    }
    if (directory && target.endsWith('.md')) {
      text = text.replace('`docs/shipwright-v2-proof-runbook.md`', `the [release proof runbook](${PROOF_RUNBOOK_URL})`);
      if (target === 'README.md') {
        text = text.replace('`/leeward:write-prd`', `\`/${part.name}:${part.exampleCommand}\``)
          .replaceAll('/leeward:start', `/${part.name}:start`);
      }
      const notes = [];
      if (SCRIPT_REFERENCE.test(text) || ['README.md', 'docs/workflow-contract.md'].includes(target)) notes.push(DIRECTORY_NOTE);
      if (split && (ALWAYS_SPLIT_NOTED.has(target) || absent.test(text))) notes.push(splitNote(edition));
      text = withNotes(text, notes);
    }
    if (directory && target === '.claude-plugin/plugin.json') {
      const plugin = JSON.parse(text);
      Object.assign(plugin, { name: part.name, displayName: part.displayName, description: part.description, keywords: part.keywords,
        documentationUrl: plugin.documentationUrl.replace(`/${EDITIONS.full}/`, `/${EDITIONS[edition]}/`) });
      text = JSON.stringify(plugin, null, 2) + '\n';
    }
    if (directory && target === 'manifest.json') {
      const own = JSON.parse(text);
      own.skills = Object.fromEntries(Object.entries(own.skills).filter(([category]) => part.categories.includes(category)));
      own.agents = own.agents.filter(name => part.agents.includes(name));
      own.commands = own.commands.filter(name => part.commands.includes(name));
      if (!part.goldenOutputs) own['golden-outputs'] = [];
      own.evals = own.evals.filter(name => [...SHARED_EVALS, ...part.evals].includes(name));
      own.docs = own.docs.filter(name => !DIRECTORY_EXCLUDED_DOCS.includes(name));
      text = JSON.stringify(own, null, 2) + '\n';
    }
    files.set(target, Buffer.from(text));
  }
  async function addTree(dir) {
    for (const entry of await readdir(path.join(root, dir), { withFileTypes: true })) {
      if (entry.isSymbolicLink()) throw new Error(`Refusing symlink in package: ${dir}/${entry.name}`);
      if (entry.isDirectory()) await addTree(`${dir}/${entry.name}`);
      else await add(`${dir}/${entry.name}`);
    }
  }
  for (const [category, names] of Object.entries(manifest.skills)) {
    if (part && !part.categories.includes(category)) continue;
    for (const name of names) await add(`skills/${category}/${name}/SKILL.md`, `skills/${name}/SKILL.md`);
  }
  for (const name of part ? part.entrySkills : ['leeward-concierge', 'leeward-research-brief']) {
    await add(`.codex/skills/${name}/SKILL.md`, `skills/${name}/SKILL.md`);
  }
  if (part) {
    for (const name of part.commands) await add(`commands/${name}.md`);
    for (const name of part.agents) await add(`agents/${name}.md`);
  }
  // The two split plugins leave out the golden outputs to stay under the text cap; the guide links to them online.
  if (part?.goldenOutputs) await addTree('examples/golden-outputs');
  if (part) {
    for (const name of [...SHARED_EVALS, ...part.evals]) await add(`evals/${name}.md`);
    for (const name of part.schemas) await add(`schemas/artifacts/${name}.schema.json`);
  }
  for (const dir of part ? ['output-styles'] : ['commands', 'agents', 'evals', 'schemas', 'output-styles', 'examples/golden-outputs']) await addTree(dir);
  // Public operational docs only; internal review exchanges and outreach are excluded.
  const docs = [...new Set([...manifest.docs, 'workflow-contract', 'structured-artifacts', 'plugin-guide', 'artifact-reconciliation'])];
  for (const name of docs) if (!part || !DIRECTORY_EXCLUDED_DOCS.includes(name)) await add(`docs/${name}.md`);
  if (!directory) for (const entry of ['collect-research', 'source-adapters', 'classify-request', 'format-facts',
    'pricing-diff', 'pricing-tuples', 'markdown-scan', 'extract-structured-artifact', 'validate-artifact', 'route-request',
    'reconcile-artifact', 'reconcile-evidence', 'reconcile-inputs', 'reconcile-behavior', 'capture-inputs', 'public-source-fetch']) await add(`scripts/${entry}.mjs`);
  for (const file of ['manifest.json', 'skills-map.md', 'LICENSE', 'PRIVACY.md', 'TERMS.md', '.claude-plugin/plugin.json']) await add(file);
  // The source README documents checkout-only development tools. A directory install needs
  // a guide whose links and commands are valid inside this bundle.
  if (!directory) await add('docs/plugin-guide.md', 'README.md');
  if (directory) {
    linkAbsentTargetsToRepository(files);
    // The directory shows the README as the listing description, so it is written for the person
    // deciding whether to install, from what this plugin actually ships.
    files.set('README.md', Buffer.from(split ? directoryReadme(edition, files) : fullReadme(files)));
  }
  const plugin = JSON.parse(files.get('.claude-plugin/plugin.json'));
  files.set('.codex-plugin/plugin.json', Buffer.from(JSON.stringify({ name: plugin.name, version: plugin.version,
    description: 'Evidence-backed product management skills and workflows.', skills: './skills/',
    author: plugin.author, repository: plugin.repository, homepage: plugin.homepage, license: plugin.license,
    interface: {
      displayName: plugin.displayName, developerName: plugin.author.name, category: 'Productivity',
      shortDescription: 'Evidence-based product management',
      longDescription: split
        ? `${part.displayName} provides ${Object.values(JSON.parse(files.get('manifest.json')).skills).flat().length} product-management frameworks for ${part.covers}, with workflow routing, evidence checks and structured handoffs. Its companion plugin, ${Object.values(DIRECTORY_PARTS).find(other => other !== part).displayName}, covers the rest of Leeward.`
        : 'Leeward provides 46 product-management frameworks, workflow routing, evidence checks and structured handoffs for research, pricing, PRDs, strategy and launches.',
      capabilities: [], defaultPrompt: 'Use Leeward to help with my product-management task.',
      websiteURL: plugin.homepage, supportURL: plugin.supportUrl, privacyPolicyURL: plugin.privacyPolicyUrl,
      termsOfServiceURL: plugin.termsOfServiceUrl,
    } }, null, 2) + '\n'));
  return files;
}

/**
 * The full bundle gets a listing README and listing agent descriptions; project installs keep the
 * plugin guide and the source descriptions. No bundle carries images: the directory's automated
 * review refuses a new plugin's images and fonts it cannot check, and the listing icon is
 * uploaded in the portal instead.
 */
export async function bundleFiles(root = SOURCE_ROOT, options = {}) {
  const files = await pluginFiles(root, options);
  if (options.edition && options.edition !== 'full') return files;
  for (const name of JSON.parse(files.get('manifest.json')).agents) {
    if (!DIRECTORY_AGENT_DESCRIPTIONS[name]) throw new Error(`No directory description for agent: ${name}`);
    const text = files.get(`agents/${name}.md`).toString('utf8').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, frontmatter =>
      frontmatter.replace(/^description: [^\r\n]*/m, () => `description: ${JSON.stringify(DIRECTORY_AGENT_DESCRIPTIONS[name])}`));
    files.set(`agents/${name}.md`, Buffer.from(text));
  }
  files.set('README.md', Buffer.from(fullReadme(files)));
  return files;
}

export async function buildPlugin(outDir, root = SOURCE_ROOT, options = {}) {
  const destination = path.resolve(outDir);
  const files = await bundleFiles(root, options);
  try { await lstat(destination); throw new Error(`Output must be a new directory: ${destination}`); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  for (const [relative, content] of files) {
    const target = path.join(destination, relative);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content, { flag: 'wx' });
  }
  return { destination, files: files.size, skills: [...files.keys()].filter(p => /^skills\/[^/]+\/SKILL.md$/.test(p)).length };
}

function isDirectRun() {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (process.argv[1] && isDirectRun()) {
  const args = process.argv.slice(2);
  const outDir = args.find((arg, index) => !arg.startsWith('--') && args[index - 1] !== '--edition');
  const usage = 'Usage: node scripts/build-plugin.mjs <new-output-directory> [--edition full|complete|strategy|delivery]';
  if (!outDir) throw new Error(usage);
  if (args.includes('--directory')) throw new Error(`Name the directory edition: pass --edition complete, strategy or delivery. ${usage}`);
  const at = args.indexOf('--edition');
  const edition = at >= 0 ? args[at + 1] : 'full';
  if (!EDITIONS[edition]) throw new Error(usage);
  console.log(JSON.stringify(await buildPlugin(outDir, SOURCE_ROOT, { edition }), null, 2));
}
