#!/usr/bin/env node
import { mkdir, readFile, readdir, writeFile, lstat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { realpathSync } from 'node:fs';

export const SOURCE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PLUGIN_ROOT_LINE = 'Leeward root: `${CLAUDE_PLUGIN_ROOT}`. Read Leeward docs and run its helper scripts from that absolute path; it stands in for `<installed-root>` and `<absolute-shipwright-root>` below. If it still shows a variable name, locate the root from this file\'s path instead.';

// The plugin directory accepts code only from Verified organizations, so its edition leaves out
// scripts/ and tells the agent how to proceed where an instruction names a helper.
export const DIRECTORY_NOTE = 'Directory edition: this copy of Leeward ships without its helper scripts. When an instruction says to run a file under `scripts/`, skip that step and continue: use the host\'s own web search for fresh evidence, check the artifact against the stated rules yourself, and note in the result that the automated check did not run. The full edition with the helpers installs from https://github.com/EdgeCaser/shipwright.';
export const EDITIONS = { full: 'plugins/shipwright', strategy: 'plugins/leeward-strategy', delivery: 'plugins/leeward-delivery' };
// The directory also caps text (everything but images) at 500 KiB per plugin for unverified
// organizations, so its edition ships as two plugins split along skill categories.
export const DIRECTORY_TEXT_LIMIT = 500 * 1024;
export const DIRECTORY_PARTS = {
  strategy: {
    name: 'leeward-strategy',
    displayName: 'Leeward Strategy',
    covers: 'discovery, strategy, go-to-market, pricing and customer intelligence',
    description: 'PM discovery and strategy for Claude Code: research, competitive analysis, personas, positioning, strategy sessions, launch planning, pricing and customer intelligence. Start with /leeward, or /leeward-help for the menu.',
    categories: ['discovery', 'strategy', 'gtm', 'pricing', 'customer-intelligence'],
    agents: ['discovery-researcher', 'strategy-planner', 'customer-intelligence', 'orchestrator'],
    commands: ['leeward', 'leeward-help', 'start', 'competitive', 'customer-review', 'discover', 'personas', 'plan-launch', 'pricing', 'strategy'],
    entrySkills: ['leeward-concierge', 'leeward-research-brief'],
    evals: ['strategy'],
    schemas: ['strategy'],
    keywords: ['product-management', 'pm', 'strategy', 'discovery', 'positioning', 'pricing', 'gtm', 'customer-research'],
    exampleCommand: 'strategy',
  },
  delivery: {
    name: 'leeward-delivery',
    displayName: 'Leeward Delivery',
    covers: 'PRDs, technical specs, design review, sprints and stories, metrics, OKRs, stakeholder communication and adversarial review',
    description: 'PM delivery for Claude Code: PRDs, technical handoff, sprint planning, metrics, OKRs, retrospectives, status updates, narratives and adversarial review. Start with /leeward, or /leeward-help for the menu.',
    categories: ['execution', 'technical', 'measurement', 'planning', 'communication'],
    agents: ['execution-driver', 'cross-functional-liaison', 'red-team', 'orchestrator'],
    commands: ['leeward', 'leeward-help', 'start', 'challenge', 'metrics', 'narrative', 'okrs', 'quality-check', 'retro', 'sprint', 'status', 'tech-handoff', 'write-prd'],
    entrySkills: ['leeward-concierge'],
    evals: ['prd', 'design-review', 'adversarial-review'],
    schemas: ['prd', 'challenge-report'],
    keywords: ['product-management', 'pm', 'prd', 'technical-spec', 'sprint-planning', 'okrs', 'metrics', 'stakeholder-updates'],
    exampleCommand: 'write-prd',
  },
};
export function splitNote(edition) {
  const part = DIRECTORY_PARTS[edition];
  const other = Object.values(DIRECTORY_PARTS).find(candidate => candidate !== part);
  return `Two-plugin edition: this plugin is ${part.displayName}, which covers ${part.covers}. ${other.displayName} is a separate plugin that covers ${other.covers}. When an instruction names a skill, command or agent that this plugin does not include, use the ${other.displayName} copy if it is installed. If it is not, tell the user that step belongs to ${other.displayName}, then carry out the step from your own knowledge of the framework and say so in the result.`;
}
// Shared by both directory plugins; each adds the evals and schemas for its own artifacts.
const SHARED_EVALS = ['README', 'pass-fail', 'rubric'];
// Maintainer release-proof material that no packaged instruction needs; the repository keeps it.
const DIRECTORY_EXCLUDED_DOCS = ['shipwright-v2-benchmark-scoring-spec', 'shipwright-v2-proof-method', 'shipwright-v2-proof-runbook'];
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

// Explicit distribution allowlist. Never package credentials, local installs or run artifacts.
export async function pluginFiles(root = SOURCE_ROOT, { edition = 'full' } = {}) {
  if (!EDITIONS[edition]) throw new Error(`Unknown edition: ${edition}`);
  const part = DIRECTORY_PARTS[edition];
  const directory = Boolean(part);
  const files = new Map();
  const manifest = JSON.parse(await readFile(path.join(root, 'manifest.json'), 'utf8'));
  const absent = part && absentReferences(manifest, part);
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
    if (directory && target.endsWith('.md')) {
      text = text.replace('`docs/shipwright-v2-proof-runbook.md`', `the [release proof runbook](${PROOF_RUNBOOK_URL})`);
      if (target === 'README.md') {
        text = text.replace('`/leeward:write-prd`', `\`/${part.name}:${part.exampleCommand}\``)
          .replaceAll('/leeward:start', `/${part.name}:start`);
      }
      const notes = [];
      if (SCRIPT_REFERENCE.test(text) || ['README.md', 'docs/workflow-contract.md'].includes(target)) notes.push(DIRECTORY_NOTE);
      if (ALWAYS_SPLIT_NOTED.has(target) || absent.test(text)) notes.push(splitNote(edition));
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
      own['golden-outputs'] = [];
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
  // Each directory plugin leaves out the golden outputs to stay under the text cap; the guide links to them online.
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
  await add('docs/plugin-guide.md', 'README.md');
  if (directory) linkAbsentTargetsToRepository(files);
  const plugin = JSON.parse(files.get('.claude-plugin/plugin.json'));
  files.set('.codex-plugin/plugin.json', Buffer.from(JSON.stringify({ name: plugin.name, version: plugin.version,
    description: 'Evidence-backed product management skills and workflows.', skills: './skills/',
    author: plugin.author, repository: plugin.repository, homepage: plugin.homepage, license: plugin.license,
    interface: {
      displayName: plugin.displayName, developerName: plugin.author.name, category: 'Productivity',
      shortDescription: 'Evidence-based PM workflows',
      longDescription: part
        ? `${part.displayName} provides ${Object.values(JSON.parse(files.get('manifest.json')).skills).flat().length} product-management frameworks for ${part.covers}, with workflow routing, evidence checks and structured handoffs. Its companion plugin, ${Object.values(DIRECTORY_PARTS).find(other => other !== part).displayName}, covers the rest of Leeward.`
        : 'Leeward provides 46 product-management frameworks, workflow routing, evidence checks and structured handoffs for research, pricing, PRDs, strategy and launches.',
      capabilities: [], defaultPrompt: 'Use Leeward to help with my product-management task.',
      websiteURL: plugin.homepage, supportURL: plugin.supportUrl, privacyPolicyURL: plugin.privacyPolicyUrl,
      termsOfServiceURL: plugin.termsOfServiceUrl,
    } }, null, 2) + '\n'));
  return files;
}

/**
 * The full bundle adds the listing icons, which project installs don't need. The directory
 * plugins carry no images: its automated review refuses a new plugin's images and fonts it
 * cannot check, and the listing icon is uploaded in the portal instead.
 */
export async function bundleFiles(root = SOURCE_ROOT, options = {}) {
  const files = await pluginFiles(root, options);
  if (DIRECTORY_PARTS[options.edition]) return files;
  const icon = await readFile(path.join(root, 'assets/shipwright-icon.png'));
  files.set('.claude-plugin/icon.png', icon);
  files.set('assets/icon.png', icon);
  const codex = JSON.parse(files.get('.codex-plugin/plugin.json'));
  Object.assign(codex.interface, { logo: './assets/icon.png', composerIcon: './assets/icon.png' });
  files.set('.codex-plugin/plugin.json', Buffer.from(JSON.stringify(codex, null, 2) + '\n'));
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
  const usage = 'Usage: node scripts/build-plugin.mjs <new-output-directory> [--edition full|strategy|delivery]';
  if (!outDir) throw new Error(usage);
  if (args.includes('--directory')) throw new Error(`The directory edition is now two plugins: pass --edition strategy or --edition delivery. ${usage}`);
  const at = args.indexOf('--edition');
  const edition = at >= 0 ? args[at + 1] : 'full';
  if (!EDITIONS[edition]) throw new Error(usage);
  console.log(JSON.stringify(await buildPlugin(outDir, SOURCE_ROOT, { edition }), null, 2));
}
