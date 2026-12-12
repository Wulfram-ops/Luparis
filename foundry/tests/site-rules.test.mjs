import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { validateRules } from '../luparis-playtest/scripts/engine.mjs';

test('Un seul fichier de règles : Afflux en d10 et les chiffres des héros passent dans le vrai build du site comme dans Foundry', async () => {
  const root = fileURLToPath(new URL('../..', import.meta.url));
  const work = await fs.mkdtemp(path.join(os.tmpdir(), 'luparis-site-rules-'));
  try {
    for (const dir of ['tools', 'src', 'css', 'foundry/luparis-playtest'])
      await fs.mkdir(path.join(work, dir), { recursive: true });
    const copy = file => fs.copyFile(path.join(root, file), path.join(work, file));
    await Promise.all(['tools/build_site.py', 'tools/js_modules.py', 'css/luparis.css', 'index.html'].map(copy));
    await fs.cp(path.join(root, 'src/js'), path.join(work, 'src/js'), { recursive: true });
    const file = 'foundry/luparis-playtest/rules.json';
    const base = JSON.parse(await fs.readFile(path.join(root, file), 'utf8'));
    assert.equal(base.spellDice.afflux, 8);
    const changed = {
      ...base,
      spellDice: { ...base.spellDice, afflux: 10 },
      hero: { ...base.hero, hpPerToughness: 12 },
    };
    await fs.writeFile(path.join(work, file), JSON.stringify(changed));
    execFileSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), [
      path.join(work, 'tools/build_site.py'),
    ]);
    const app = await fs.readFile(path.join(work, 'app.js'), 'utf8');
    const dice = JSON.parse(app.match(/const SDIE = Object.freeze\((\{.*\})\);/)[1]);
    assert.deepEqual(dice, validateRules(changed).spellDice);
    assert.equal(dice.afflux, 10);
    assert.equal(dice.egide, 8);
    const hero = JSON.parse(app.match(/const HERO = Object.freeze\((\{.*\})\);/)[1]);
    assert.deepEqual(hero, validateRules(changed).hero);
    assert.equal(hero.hpPerToughness, 12);
    assert.match(app, /rollDmg\(nm, maiOf\(C\), SDIE\[k\] \|\| 8,/);
    assert.match(app, /hDmg\(nm, D\.mai, SDIE\[k\] \|\| 8,/);
  } finally {
    await fs.rm(work, { recursive: true, force: true });
  }
});

test('Le module de règles et le bestiaire de Foundry sont à jour avec la fiche et le bestiaire du site', () => {
  const root = fileURLToPath(new URL('../..', import.meta.url));
  execFileSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), [
    path.join(root, 'foundry/build_rules.py'),
    '--check',
  ]);
});
