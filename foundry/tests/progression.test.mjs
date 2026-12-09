import test from 'node:test';
import assert from 'node:assert/strict';
import { blank,validate,view,updateFor } from '../luparis-playtest/scripts/progression.mjs';

test('Disciplines (magic, weapon families, Apex) cost their Tier price, no multiclass surcharge',()=>{
  const d=blank(1700);
  d.sch.afflux=2; d.sch.horizon=1; d.fam.taille=5; d.apex=3;
  const c=validate(d);
  assert.equal(view(c).spent,840+280+120+40);
  assert.equal(view(c).mana,8);
  assert.equal(view(c).av,6);
  d.sch.afflux=5;
  assert.throws(()=>validate(d),/XPBudget/);
});
test('Stats, refunds, training, hit dice, expertise and all talent ranks price together',()=>{
  const d=blank(1100);
  // hit dice cost nothing any more and rank 1 of two Expertise fields is free (Fred, 9 Dec. 2026)
  d.st.R=3;d.st.men=-1;d.prof.arm=2;d.prof.shd=1;d.dv=8;
  d.tal.second=2;d.sf=[{n:'Cartographie',r:3}];
  const c=validate(d);
  assert.equal(view(c).spent,140-20+60+40+40+80+40+80);
  d.sf.push({n:'Pistage',r:1},{n:'Histoire',r:1});
  assert.equal(view(validate(d)).spent,140-20+60+40+40+80+40+80+20);
  d.st.R=2;
  assert.throws(()=>validate(d),/XPTalentReq/);
});
test('Level thresholds, cap, budget, aliases and illegal equipment reject bad builds',()=>{
  const d=blank(150);
  d.st.F=4;assert.throws(()=>validate(d),/XPStatCap/);
  d.st.F=3;d.sch.afflux=2;assert.throws(()=>validate(d),/XPRankGate/);
  d.sch.afflux=1;assert.throws(()=>validate(d),/XPBudget/);
  d.st.soc=-1;d.st.men=-1;assert.equal(view(validate(d)).remaining,10);
  d.weapon='martial';d.size='two';assert.throws(()=>validate(d),/BadStats/);
});
test('Respec persists canonical derived stats without healing spent resources',()=>{
  const a=blank(500); a.sch.afflux=2;a.fam.taille=2;a.weapon='taille';
  const before=validate(a);
  a.dv=8; a.st.men=1;
  const after=validate(a);
  const old=view(before);
  const obj=updateFor(after,before,{life:0,vitality:old.hp-2,stamina:old.st-1,mana:old.mana-4});
  assert.equal(obj['system.vitality'],old.hp-2);
  assert.equal(obj['system.stamina'],old.st-1);
  assert.equal(obj['system.mana'],old.mana-4);
  assert.equal(obj['system.tier'],2);
});
