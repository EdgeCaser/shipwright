import assert from 'node:assert/strict';
import test from 'node:test';
import { cp, mkdir, mkdtemp, readdir, readFile, rm, symlink, unlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { buildPlugin, bundleFiles, DIRECTORY_AGENT_DESCRIPTIONS, DIRECTORY_NOTE, DIRECTORY_PARTS, DIRECTORY_TEXT_LIMIT, EDITIONS, FULL_LISTING, pluginFiles, PLUGIN_ROOT_LINE, SOURCE_ROOT, splitNote } from '../scripts/build-plugin.mjs';

const execFileAsync = promisify(execFile);

const packagedMarkdown = files => [...files]
  .filter(([file]) => file.endsWith('.md'))
  .map(([file, content]) => [file, content.toString('utf8')]);
const localLinks = markdown => [...markdown.matchAll(/\]\(([^)]+)\)/g)]
  .map(match => match[1].split('#', 1)[0])
  .filter(target => target && !/^[a-z][a-z0-9+.-]*:/i.test(target));

test('package README is self-contained plugin guidance rather than source-checkout instructions', async () => {
  const files = await pluginFiles();
  const readme = files.get('README.md')?.toString('utf8') || '';
  assert.match(readme, /^# Leeward Plugin Guide/m);
  assert.doesNotMatch(readme, /node scripts\/build-plugin\.mjs/);
  assert.doesNotMatch(readme, /node scripts\/install\.mjs/);
  assert.ok(files.has('docs/plugin-guide.md'));
});

test('the marketplace installs the full edition', async () => {
  const marketplace = JSON.parse(await readFile(path.join(SOURCE_ROOT, '.claude-plugin', 'marketplace.json'), 'utf8'));
  assert.deepEqual(marketplace.plugins.map(plugin => plugin.source), [`./${EDITIONS.full}`]);
});

for (const edition of Object.keys(EDITIONS)) test(`the committed ${edition} edition matches a fresh build`, async () => {
  const bundle = path.join(SOURCE_ROOT, ...EDITIONS[edition].split('/'));
  const committed = new Map();
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else committed.set(path.relative(bundle, full).split(path.sep).join('/'), await readFile(full));
    }
  }
  await walk(bundle);
  const files = await bundleFiles(SOURCE_ROOT, { edition });
  assert.deepEqual([...committed.keys()].sort(), [...files.keys()].sort(), `Rebuild ${EDITIONS[edition]} with scripts/build-plugin.mjs`);
  for (const [name, content] of files) {
    if (name.endsWith('.png')) { assert.ok(committed.get(name).equals(content), `Stale bundle file: ${name}`); continue; }
    assert.equal(committed.get(name).toString('utf8').replace(/\r\n/g, '\n'), content.toString('utf8').replace(/\r\n/g, '\n'), `Stale bundle file: ${name}`);
  }
});

test('packaged commands and skills name the plugin root right after frontmatter, and nothing else does', async () => {
  const files = await pluginFiles();
  const entries = [...files.keys()].filter(name => /^(commands\/[^/]+|skills\/[^/]+\/SKILL)\.md$/.test(name));
  assert.ok(entries.length >= 60);
  for (const name of entries) {
    const text = files.get(name).toString('utf8');
    assert.match(text, /^---\r?\n[\s\S]*?\r?\n---\r?\n\nLeeward root: `\$\{CLAUDE_PLUGIN_ROOT\}`\./, name);
    assert.equal(text.split(PLUGIN_ROOT_LINE).length, 2, name);
  }
  for (const [name, content] of files) {
    if (!entries.includes(name)) assert.equal(content.toString('utf8').includes('${CLAUDE_PLUGIN_ROOT}'), false, name);
  }
});

test('packaged skills drop maintainer frontmatter keys the directory refuses, and source skills keep them', async () => {
  const files = await pluginFiles();
  const skills = [...files.keys()].filter(name => /^skills\/[^/]+\/SKILL\.md$/.test(name));
  assert.ok(skills.length >= 46);
  for (const name of skills) {
    const frontmatter = files.get(name).toString('utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)[1];
    assert.doesNotMatch(frontmatter, /^(?:category|default_depth):/m, name);
    assert.match(frontmatter, /^name: /m, name);
    assert.match(frontmatter, /^description: /m, name);
  }
  const source = await readFile(path.join(SOURCE_ROOT, 'skills', 'discovery', 'market-sizing', 'SKILL.md'), 'utf8');
  assert.match(source, /^default_depth: standard/m);
});

test('every packaged relative Node helper reference resolves inside the package', async () => {
  const files = await pluginFiles();
  for (const [file, markdown] of packagedMarkdown(files)) {
    for (const match of markdown.matchAll(/node\s+(?:\.\/)?scripts\/([^\s`"']+)/g)) {
      const helper = match[1].replace(/[),.;]+$/, '');
      assert.ok(files.has(`scripts/${helper}`), `${file} references missing scripts/${helper}`);
    }
  }
});

for (const edition of Object.keys(EDITIONS)) test(`every relative Markdown link in the ${edition} edition resolves to a packaged file or directory`, async () => {
  const files = await pluginFiles(SOURCE_ROOT, { edition });
  const names = new Set(files.keys());
  for (const [file, markdown] of packagedMarkdown(files)) {
    for (const target of localLinks(markdown)) {
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), target)).replace(/\/$/, '');
      const exists = names.has(resolved) || [...names].some(name => name.startsWith(`${resolved}/`));
      assert.ok(exists, `${file} links to missing ${target}`);
    }
  }
});

test('packaged guidance resolves helpers from the installed root and accurately limits automated review', async () => {
  const files = await pluginFiles();
  const agent = files.get('agents/orchestrator.md')?.toString('utf8') || '';
  const review = files.get('skills/adversarial-review/SKILL.md')?.toString('utf8') || '';
  assert.match(agent, /node "<absolute-shipwright-root>\/scripts\/collect-research\.mjs"/);
  assert.match(review, /node "<absolute-shipwright-root>\/scripts\/validate-artifact\.mjs"/);
  assert.match(agent, /A second automated model review is not included in this distribution/);
  assert.doesNotMatch(agent, /install.*provider|add.*provider/i);
});

test('the Node installer preflights conflicts and applies a disposable update without Bash', async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'shipwright-portable-update-'));
  const source = path.join(root, 'source');
  const project = path.join(root, 'project');
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const entry of ['skills', 'commands', 'agents', 'evals', 'schemas', 'output-styles', 'docs', 'scripts', 'examples', '.claude-plugin', '.codex']) {
    await cp(path.join(SOURCE_ROOT, entry), path.join(source, entry), { recursive: true });
  }
  for (const entry of ['manifest.json', 'skills-map.md', 'LICENSE', 'PRIVACY.md', 'TERMS.md']) {
    await cp(path.join(SOURCE_ROOT, entry), path.join(source, entry));
  }
  await mkdir(project);
  await writeFile(path.join(project, 'AGENTS.md'), 'Project-owned instructions');
  const installer = path.join(source, 'scripts', 'install.mjs');
  await execFileAsync(process.execPath, [installer, project, '--apply']);

  const guide = path.join(source, 'docs', 'plugin-guide.md');
  await writeFile(guide, `${await readFile(guide, 'utf8')}\nDisposable update marker one.\n`);
  await execFileAsync(process.execPath, [installer, project, '--apply']);
  assert.match(await readFile(path.join(project, '.claude', 'README.md'), 'utf8'), /Disposable update marker one/);
  assert.ok((await readFile(path.join(project, 'AGENTS.md'), 'utf8')).startsWith('Project-owned instructions\n\n<!-- shipwright:begin -->'));

  const localReadme = path.join(project, '.codex', 'README.md');
  await writeFile(localReadme, 'Project customization');
  await writeFile(guide, `${await readFile(guide, 'utf8')}\nDisposable update marker two.\n`);
  await assert.rejects(execFileAsync(process.execPath, [installer, project, '--apply']));
  assert.equal(await readFile(localReadme, 'utf8'), 'Project customization');
  assert.doesNotMatch(await readFile(path.join(project, '.claude', 'README.md'), 'utf8'), /Disposable update marker two/);
});

test('a fresh bundle contains the plugin guide and its linked golden-output examples', async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'shipwright-fresh-bundle-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const output = path.join(root, 'bundle');
  await buildPlugin(output);
  assert.match(await readFile(path.join(output, 'docs', 'plugin-guide.md'), 'utf8'), /^# Leeward Plugin Guide/m);
  for (const name of ['prd.md', 'strategy.md', 'design-review.md']) {
    await readFile(path.join(output, 'examples', 'golden-outputs', name), 'utf8');
  }
});

test('packaged commands follow authorization and host-capability contracts', async () => {
  const files = await pluginFiles();
  const prd = files.get('commands/write-prd.md')?.toString('utf8') || '';
  const start = files.get('commands/start.md')?.toString('utf8') || '';
  assert.match(prd, /Use the problem statement, customer context, and evidence already supplied/);
  assert.match(prd, /Ask at most two\s+targeted questions/);
  assert.doesNotMatch(prd, /Review with the PM before proceeding/);
  assert.match(start, /Delegate specialist work only when the current host supports an agent tool/);
  assert.match(start, /Otherwise complete the workflow in the current session/);
  assert.match(start, /Do not run the helper when the PM gave an explicit command or named artifact/);
  const orchestrator = files.get('agents/orchestrator.md').toString('utf8');
  assert.doesNotMatch(orchestrator, /If `scripts\/route-request\.mjs` exists, run it/);
  assert.match(orchestrator, /A skipped or unavailable helper alone does not require escalation/);
  assert.match(start, /Skipping an unnecessary or unavailable helper alone does not require escalation/);
});

test('Light design review and evidence gates do not impose unsupported numeric quotas', async () => {
  const files = await pluginFiles();
  const design = files.get('skills/design-review/SKILL.md')?.toString('utf8') || '';
  assert.match(design, /At Light depth, use only Engineering, Customer Voice, and Devil's Advocate/);
  assert.match(design, /Overall Verdict \(Light\)/);

  for (const name of [
    'discovery-interview-prep', 'workflow-questionnaire', 'jobs-to-be-done',
    'competitive-battlecard', 'user-story-writing', 'artifact-quality-audit',
  ]) {
    const skill = files.get(`skills/${name}/SKILL.md`)?.toString('utf8') || '';
    const readiness = skill.slice(skill.indexOf('Pass/Fail Readiness'), skill.indexOf('Recommended Next Artifact'));
    assert.doesNotMatch(readiness, /at least 3|3\+ acceptance|2\+|at least 2 artifacts/i, name);
    assert.match(readiness, /evidence|supported|coverage|rationales/i, name);
  }
  const audit = files.get('skills/artifact-quality-audit/SKILL.md')?.toString('utf8') || '';
  assert.match(audit, /A single-artifact audit may PASS without a trend claim/);
});

test('CLI entry guards run when the script is reached through a directory link', async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'shipwright-symlink-'));
  const link = path.join(root, 'scripts-link');
  // The link points at the real scripts directory: remove the link itself before deleting the temp root.
  t.after(async () => {
    await unlink(link).catch(() => {});
    await rm(root, { recursive: true, force: true });
  });
  await symlink(path.join(SOURCE_ROOT, 'scripts'), link, process.platform === 'win32' ? 'junction' : 'dir');

  const project = path.join(root, 'project');
  await mkdir(project);
  await execFileAsync(process.execPath, [path.join(link, 'install.mjs'), project, '--apply']);
  assert.match(await readFile(path.join(project, '.claude', 'README.md'), 'utf8'), /^# Leeward Plugin Guide/m);

  const routed = await execFileAsync(process.execPath, [path.join(link, 'route-request.mjs'), 'size the market for a pricing tool', '--format', 'json']);
  assert.ok(JSON.parse(routed.stdout).topRoute);
});

test('no script uses the symlink-blind CLI entry guard', async () => {
  const dir = path.join(SOURCE_ROOT, 'scripts');
  for (const name of (await readdir(dir)).filter(file => file.endsWith('.mjs'))) {
    assert.doesNotMatch(await readFile(path.join(dir, name), 'utf8'), /import\.meta\.url === pathToFileURL\(/, name);
  }
});

test('packaged scripts name no variable like a credential, which the directory scan refuses', async () => {
  // The directory's MCP_FORWARDS_CREDENTIAL_ENV rule fired on `const token = argv[i]`.
  const credentialName = /\b(?:const|let|var)\s+(?:token|key|secret|password|apiKey)\b|\bfor\s*\(\s*(?:const|let)\s+(?:token|key)\b/;
  const offenders = [...await bundleFiles()]
    .filter(([name, content]) => name.startsWith('scripts/') && credentialName.test(content.toString('utf8')))
    .map(([name]) => name);
  assert.deepEqual(offenders, []);
});

test('the full edition listing README describes exactly what the plugin ships', async () => {
  const files = await bundleFiles();
  const manifest = JSON.parse(files.get('manifest.json'));
  const plugin = JSON.parse(files.get('.claude-plugin/plugin.json'));
  const readme = files.get('README.md').toString('utf8');
  assert.match(readme, new RegExp(`^# ${plugin.displayName}$`, 'm'));
  for (const heading of ['Try it', 'Data and network', 'Troubleshooting', 'Support']) assert.match(readme, new RegExp(`^## ${heading}$`, 'm'), heading);
  for (const example of FULL_LISTING.examples) assert.ok(readme.includes(`- "${example}"`), example);
  const folder = name => [...files.keys()].filter(file => file.startsWith(`${name}/`));
  const skills = folder('skills').map(file => file.split('/')[1]);
  for (const file of folder('commands')) assert.ok(readme.includes(`- \`/${plugin.name}:${path.basename(file, '.md')}\`:`), file);
  for (const file of folder('agents')) assert.ok(readme.includes(`- \`${path.basename(file, '.md')}\`:`), file);
  for (const name of skills) assert.ok(readme.includes(`\`${name}\``), name);
  assert.ok(readme.includes(`${skills.length} skills, ${folder('commands').length} commands, ${folder('agents').length} agents and ${folder('scripts').length} helper scripts.`));
  assert.equal(manifest.commands.length, folder('commands').length);
  assert.doesNotMatch(readme, /—|--/);
  for (const target of localLinks(readme)) assert.ok(files.has(target), target);
});

test('the full edition agents keep Bash for the helpers and do not ask to be called unprompted', async () => {
  const files = await bundleFiles();
  for (const [name, description] of Object.entries(DIRECTORY_AGENT_DESCRIPTIONS)) {
    const frontmatter = files.get(`agents/${name}.md`).toString('utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)[1];
    assert.equal(JSON.parse(frontmatter.match(/^description: (.*)$/m)[1]), description, name);
    assert.doesNotMatch(frontmatter, /proactive|continuously/i, name);
    assert.match(frontmatter, /^ {2}- Bash\s*$/m, name);
  }
});

test('the full edition holds only text files the directory can read, and no images', async () => {
  const files = await bundleFiles();
  assert.deepEqual([...files.keys()].filter(name => !/\.(?:md|json|mjs)$|^LICENSE$/.test(name)), []);
  assert.deepEqual([...files].filter(([, content]) => content.length > 256 * 1024).map(([name]) => name), []);
});

test('packaged scripts need nothing installed: built-in modules only, no child processes or environment reads', async () => {
  const { builtinModules } = await import('node:module');
  for (const [name, content] of await bundleFiles()) {
    if (!name.startsWith('scripts/')) continue;
    const text = content.toString('utf8');
    for (const [, target] of text.matchAll(/^\s*(?:import|export)\b[^;]*?from\s+['"]([^'"]+)['"]/gm)) {
      assert.ok(target.startsWith('./') || builtinModules.includes(target.replace(/^node:/, '')), `${name} imports ${target}`);
    }
    assert.doesNotMatch(text, /child_process|process\.env/, name);
  }
});

test('the complete directory edition holds the whole toolkit and no code or images', async () => {
  const files = await bundleFiles(SOURCE_ROOT, { edition: 'complete' });
  const full = await bundleFiles();
  const manifest = JSON.parse(await readFile(path.join(SOURCE_ROOT, 'manifest.json'), 'utf8'));
  for (const name of Object.values(manifest.skills).flat()) assert.ok(files.has(`skills/${name}/SKILL.md`), name);
  for (const name of manifest.commands) assert.ok(files.has(`commands/${name}.md`), name);
  for (const name of manifest.agents) assert.ok(files.has(`agents/${name}.md`), name);
  for (const name of manifest['golden-outputs']) assert.ok(files.has(`examples/golden-outputs/${name}.md`), name);
  assert.deepEqual([...files].filter(([name, content]) => !/(?:\.md|\.json)$|^LICENSE$/.test(name) || content.subarray(0, 2).toString() === '#!').map(([name]) => name), []);
  const pick = (bundle, field) => JSON.parse(bundle.get('.claude-plugin/plugin.json'))[field];
  for (const field of ['name', 'displayName', 'description', 'version']) assert.equal(pick(files, field), pick(full, field), field);
  assert.ok(pick(files, 'documentationUrl').endsWith(`/${EDITIONS.complete}/README.md`));
  for (const [name, text] of packagedMarkdown(files)) {
    assert.doesNotMatch(text, /Two-plugin edition/, name);
    const notes = text.split(DIRECTORY_NOTE).length - 1;
    if (/scripts\/[a-z-]+\.mjs/.test(text)) assert.equal(notes, 1, name);
    else assert.ok(notes <= 1, name);
  }
  for (const [name, description] of Object.entries(DIRECTORY_AGENT_DESCRIPTIONS)) {
    const frontmatter = files.get(`agents/${name}.md`).toString('utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)[1];
    assert.equal(JSON.parse(frontmatter.match(/^description: (.*)$/m)[1]), description, name);
    assert.doesNotMatch(frontmatter, /^ {2}- Bash\s*$/m, name);
  }
});

test('the complete directory edition README matches what ships and claims no scripts', async () => {
  const files = await bundleFiles(SOURCE_ROOT, { edition: 'complete' });
  const readme = files.get('README.md').toString('utf8');
  const count = folder => new Set([...files.keys()].filter(name => name.startsWith(`${folder}/`)).map(name => name.split('/')[1])).size;
  assert.ok(readme.includes(`${count('skills')} skills, ${count('commands')} commands and ${count('agents')} agents.`));
  for (const heading of ['Try it', 'Data and network', 'Troubleshooting', 'Support']) assert.match(readme, new RegExp(`^## ${heading}$`, 'm'), heading);
  assert.match(readme, /It contains no code and makes no network requests of its own/);
  assert.doesNotMatch(readme, /Node\.js|research collector|### Helper scripts|—|--/);
});

test('the privacy policy covers every folder the packaged scripts write to', async () => {
  const files = await bundleFiles();
  const policy = files.get('PRIVACY.md').toString('utf8');
  const collector = files.get('scripts/collect-research.mjs').toString('utf8');
  const folders = new Set([...collector.matchAll(/path\.join\('\.shipwright', '([a-z]+)'/g)].map(match => match[1]));
  assert.ok(folders.size >= 2);
  for (const folder of folders) assert.ok(policy.includes(`.shipwright/${folder}/`), folder);
});

const directoryEditions = Object.keys(DIRECTORY_PARTS);
const textBytes = files => [...files].filter(([name]) => !name.endsWith('.png')).reduce((sum, [, content]) => sum + content.length, 0);

for (const edition of directoryEditions) {
  test(`the ${edition} directory plugin holds only file types the directory accepts from unverified organizations`, async () => {
    const files = await bundleFiles(SOURCE_ROOT, { edition });
    const refused = [...files]
      // No images or fonts: the directory's automated review refuses ones it cannot check in a new plugin.
      .filter(([name, content]) => !/(?:\.md|\.json)$|^LICENSE$/.test(name) || content.subarray(0, 2).toString() === '#!')
      .map(([name]) => name);
    assert.deepEqual(refused, []);
  });

  test(`the ${edition} directory plugin stays under the directory's text limit for unverified organizations`, async () => {
    const bytes = textBytes(await bundleFiles(SOURCE_ROOT, { edition }));
    assert.ok(bytes <= DIRECTORY_TEXT_LIMIT, `${edition} holds ${(bytes / 1024).toFixed(1)} KiB of text; the limit is ${DIRECTORY_TEXT_LIMIT / 1024} KiB`);
  });

  test(`every ${edition} file that names a helper script tells the agent the helpers are absent`, async () => {
    const files = await bundleFiles(SOURCE_ROOT, { edition });
    for (const [name, text] of packagedMarkdown(files)) {
      const notes = text.split(DIRECTORY_NOTE).length - 1;
      if (/scripts\/[a-z-]+\.mjs/.test(text)) assert.equal(notes, 1, name);
      else assert.ok(notes <= 1, name);
    }
    assert.ok(files.get('docs/workflow-contract.md').toString('utf8').includes(DIRECTORY_NOTE));
    assert.ok(!files.has('scripts/collect-research.mjs'));
    const plugin = JSON.parse(files.get('.claude-plugin/plugin.json'));
    assert.equal(plugin.name, DIRECTORY_PARTS[edition].name);
    assert.ok(plugin.documentationUrl.endsWith(`/${EDITIONS[edition]}/README.md`), plugin.documentationUrl);
  });

  // The directory shows the README as the listing, and its review policy wants a description that
  // matches what ships, at least three working example prompts, and data and troubleshooting notes.
  test(`the ${edition} directory README describes exactly what this plugin ships`, async () => {
    const files = await bundleFiles(SOURCE_ROOT, { edition });
    const part = DIRECTORY_PARTS[edition];
    const readme = files.get('README.md').toString('utf8');
    assert.match(readme, new RegExp(`^# ${part.displayName}$`, 'm'));
    for (const heading of ['Try it', 'Data and network', 'Troubleshooting', 'Support']) assert.match(readme, new RegExp(`^## ${heading}$`, 'm'), heading);
    const examples = readme.split('## Try it')[1].split('\n## ')[0].match(/^- ".+"$/gm) || [];
    assert.ok(examples.length >= 3, `${examples.length} example prompts`);
    for (const name of part.commands) assert.ok(readme.includes(`\`/${part.name}:${name}\``), name);
    for (const name of part.agents) assert.ok(readme.includes(`- \`${name}\`:`), name);
    const skills = [...files.keys()].filter(name => /^skills\/[^/]+\/SKILL\.md$/.test(name)).map(name => name.split('/')[1]);
    for (const name of skills) assert.ok(readme.includes(`\`${name}\``), name);
    assert.match(readme, new RegExp(`^${skills.length} skills, ${part.commands.length} commands and ${part.agents.length} agents\\.$`, 'm'));
    // Nothing this edition leaves out: no helper commands, collector or source-checkout steps.
    assert.doesNotMatch(readme, /node "|collect-research|install\.mjs|Run included helpers/);
    assert.ok(!files.has('docs/plugin-guide.md'));
    assert.doesNotMatch(readme, /—|--/);
  });

  test(`the ${edition} directory agents describe their job without asking to be called unprompted`, async () => {
    const files = await bundleFiles(SOURCE_ROOT, { edition });
    for (const name of DIRECTORY_PARTS[edition].agents) {
      const frontmatter = files.get(`agents/${name}.md`).toString('utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)[1];
      assert.equal(JSON.parse(frontmatter.match(/^description: (.*)$/m)[1]), DIRECTORY_AGENT_DESCRIPTIONS[name], name);
      assert.doesNotMatch(frontmatter, /proactive|continuously/i, name);
      // Bash only ran the helper scripts this edition leaves out.
      assert.doesNotMatch(frontmatter, /^ {2}- Bash\s*$/m, name);
    }
  });

  test(`every ${edition} file that names a skill, command or agent from the other plugin carries the two-plugin note once`, async () => {
    const files = await bundleFiles(SOURCE_ROOT, { edition });
    const manifest = JSON.parse(await readFile(path.join(SOURCE_ROOT, 'manifest.json'), 'utf8'));
    const shipped = name => files.has(`skills/${name}/SKILL.md`) || files.has(`commands/${name}.md`) || files.has(`agents/${name}.md`);
    // Path-shaped references only, so this check does not share the builder's matching rules.
    const missingSkills = Object.values(manifest.skills).flat().filter(name => !files.has(`skills/${name}/SKILL.md`));
    const missingCommands = manifest.commands.filter(name => !files.has(`commands/${name}.md`));
    const missingAgents = manifest.agents.filter(name => !files.has(`agents/${name}.md`));
    assert.ok(missingSkills.length && missingCommands.length && missingAgents.length, 'a directory plugin should leave out part of the toolkit');
    const note = splitNote(edition);
    let noted = 0;
    for (const [name, text] of packagedMarkdown(files)) {
      const notes = text.split(note).length - 1;
      assert.ok(notes <= 1, name);
      noted += notes;
      const names = [...missingSkills.filter(skill => text.includes(`skills/${skill}/`)),
        ...missingCommands.filter(command => text.includes(`\`/${command}\``) || text.includes(`commands/${command}.md`)),
        ...missingAgents.filter(agent => text.includes(`@${agent}`) || text.includes(`agents/${agent}.md`))];
      if (names.length) assert.equal(notes, 1, `${name} names ${names.join(', ')} without the two-plugin note`);
    }
    assert.ok(noted > 0);
    assert.ok(!shipped(missingSkills[0]));
  });
}

test('the two directory plugins together ship every skill once and every command and agent', async () => {
  const manifest = JSON.parse(await readFile(path.join(SOURCE_ROOT, 'manifest.json'), 'utf8'));
  const parts = await Promise.all(directoryEditions.map(edition => bundleFiles(SOURCE_ROOT, { edition })));
  for (const name of Object.values(manifest.skills).flat()) {
    assert.equal(parts.filter(files => files.has(`skills/${name}/SKILL.md`)).length, 1, name);
  }
  for (const name of manifest.commands) assert.ok(parts.some(files => files.has(`commands/${name}.md`)), name);
  for (const name of manifest.agents) assert.ok(parts.some(files => files.has(`agents/${name}.md`)), name);
  const names = parts.map(files => JSON.parse(files.get('.claude-plugin/plugin.json')).name);
  assert.equal(new Set(names).size, names.length);
});

test('full-edition docs name only helper scripts the edition ships, unless they point at the source checkout', async () => {
  const files = await bundleFiles();
  const offenders = [];
  for (const [name, text] of packagedMarkdown(files)) {
    for (const line of text.split('\n')) {
      for (const [, script] of line.matchAll(/scripts\/([a-z-]+\.mjs)/g)) {
        if (!files.has(`scripts/${script}`) && !/source|path\/to\/shipwright/.test(line)) offenders.push(`${name}: ${script}`);
      }
    }
  }
  assert.deepEqual(offenders, []);
});
