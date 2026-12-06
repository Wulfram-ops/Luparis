import { GATE,TGL,INT,DOM,SCH,FAM,ARM,SHD,SZ,START_XP,talReq,stCap,syncCells,lvl,spent,derived } from './xp-rules.mjs';
import { TAL,PATR } from './xp-talents.mjs';

export const statMap = { P:'power', F:'finesse', R:'resist', phy:'physical', men:'mental', soc:'social' };
const zeros = o => Object.fromEntries(Object.keys(o).map(k => [k,0]));
export const blank = (xp=START_XP) => ({
  xp, st:zeros(statMap), cells:{}, sch:zeros(SCH), fam:zeros(FAM), apex:0,
  tal:zeros(TAL), sf:[], dv:6, prof:{arm:0,shd:0}, armor:'none', shield:'none', patron:'',
  weapon:'', size:'one',
});

export function validate(d) {
  const err = code => { throw new Error(code); };
  const n = (v,min,max) => Number.isSafeInteger(v) && v>=min && v<=max;
  if (!n(d.xp,0,9999)) err('BadStats');
  const c = blank(d.xp);
  const level = lvl(c);
  for (const k of Object.keys(statMap)) {
    if (!n(d.st?.[k],-1,stCap(c))) err('XPStatCap');
    c.st[k]=d.st[k];
  }
  for(const [field, keys] of [['sch',SCH],['fam',FAM]]) {
    for(const k of Object.keys(keys)) {
      const v=d[field]?.[k];
      if (!n(v,0,5) || GATE[v]>level) err('XPRankGate');
      c[field][k]=v;
    }
  }
  if (!n(d.apex,0,5) || GATE[d.apex]>level) err('XPRankGate');
  c.apex=d.apex;
  for(const [k, talent] of Object.entries(TAL)) {
    const v=d.tal?.[k];
    if (!n(v,0,talent.c.length) || TGL[v]>level) err('XPRankGate');
    if(v && !talReq(talent,c)) err('XPTalentReq');
    c.tal[k]=v;
  }
  if (!Array.isArray(d.sf) || d.sf.length>40) err('BadStats');
  for(const f of d.sf) {
    if (!n(f?.r,1,3) || TGL[f.r]>level) err('XPRankGate');
    if (typeof f.n!=='string' || !f.n.trim() || f.n.length>60) err('BadStats');
    c.sf.push({n:f.n.trim(),r:f.r});
  }
  if (![6,8,10,12].includes(d.dv) || !n(d.prof?.arm,0,3) || !n(d.prof?.shd,0,1) ||
      !Object.hasOwn(ARM,d.armor) || !Object.hasOwn(SHD,d.shield) ||
      (d.patron && (!c.tal.pact || !Object.hasOwn(PATR,d.patron))) ||
      (d.weapon && !Object.hasOwn(FAM,d.weapon)) || !Object.hasOwn(SZ,d.size) ||
      (d.weapon && FAM[d.weapon].sz && !Object.hasOwn(FAM[d.weapon].sz,d.size))) err('BadStats');
  Object.assign(c,{dv:d.dv,prof:{arm:d.prof.arm,shd:d.prof.shd},armor:d.armor,
    shield:d.shield,patron:d.patron || '',weapon:d.weapon || '',size:d.size});
  syncCells(c);
  const used=spent(c);
  if (!Number.isSafeInteger(used) || used>d.xp) err('XPBudget');
  return c;
}

export function view(c) {
  const stats=derived(c);
  return {...stats,spent:spent(c),remaining:c.xp-spent(c),maxVitality:stats.hp,
    evasion:stats.eva, mana:Math.max(0,stats.mana)};
}

export function updateFor(c,old,system) {
  const d=view(c);
  return {
    ...Object.fromEntries(Object.entries(statMap).map(([k,f])=>['system.'+f,c.st[k]])),
    'system.level':d.L, 'system.hitDie':c.dv,'system.armor':d.av,'system.weaponDie':SZ[c.size],
    'system.tier':Math.max(1,c.fam[c.weapon]||0),
    'system.vitality':old ? Math.min(d.hp,system.vitality) : d.hp,
    'system.stamina':old ? Math.min(d.st,system.stamina) : d.st,
    'system.mana':old ? Math.min(d.mana,system.mana) : d.mana,
  };
}

export { INT,DOM,SCH,FAM,ARM,SHD,SZ,TAL,PATR };
