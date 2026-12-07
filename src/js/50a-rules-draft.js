// WEB-012: local drafts only. Never assign to SDIE or publish from this editor.
const RD_DICE = [4, 6, 8, 10, 12];
const RD_SCHOOLS = [
  ['afflux', 'Surge', 'Afflux'],
  ['creuset', 'Alchemy', 'Alchimie'],
  ['egide', 'Aegis', 'Égide'],
  ['eidolon', 'Eidolon', 'Eidolon'],
  ['horizon', 'Horizon', 'Horizon'],
  ['harmonie', 'Harmony', 'Harmonie'],
  ['mirage', 'Mirage', 'Mirage'],
];
const RD = { user: null, seq: 0, dice: null, stale: false, archive: null, resetArmed: false, msg: '' };
const rulesDraftKey = uid => 'lp-private:rules-draft:' + uid; // outside the generic luparis-* backup namespace
function rulesDraftClear() {
  RD.seq++;
  RD.user = RD.dice = RD.archive = null;
  RD.stale = RD.resetArmed = false;
  RD.msg = '';
  const panel = $('rules_draft');
  panel.hidden = true;
  panel.replaceChildren();
}
function rulesDraftValid(dice) {
  return (
    !!dice &&
    typeof dice === 'object' &&
    !Array.isArray(dice) &&
    Object.keys(dice).length === RD_SCHOOLS.length &&
    RD_SCHOOLS.every(([k]) => Object.hasOwn(dice, k) && RD_DICE.includes(dice[k]))
  );
}
function rulesDraftPayload() {
  return {
    schema: 1,
    baseVersion: RULES_META.version,
    baseCommit: RULES_META.base,
    baseSpellDice: { ...SDIE },
    spellDice: { ...RD.dice },
  };
}
// A recovery file deliberately has a different format from an editable draft.
function rulesDraftArchive(draft) {
  if (
    draft?.schema !== 1 ||
    typeof draft.baseVersion !== 'string' ||
    !/^\d{1,8}\.\d{1,8}\.\d{1,8}$/.test(draft.baseVersion) ||
    typeof draft.baseCommit !== 'string' ||
    !/^[a-f0-9]{7,40}$/.test(draft.baseCommit) ||
    !rulesDraftValid(draft.baseSpellDice) ||
    !rulesDraftValid(draft.spellDice)
  ) {
    return null;
  }
  return {
    format: 'luparis-rules-recovery',
    version: 1,
    publishedBase: draft.baseVersion,
    publishedCommit: draft.baseCommit,
    previousValues: { ...draft.baseSpellDice },
    proposedValues: { ...draft.spellDice },
  };
}
function rulesDraftDownload(payload, name) {
  const file = new Blob([JSON.stringify(payload, null, 2) + '\n'], { type: 'application/json' }),
    url = URL.createObjectURL(file),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function rulesDraftIsOwner(uid, sb, seq) {
  if (!uid || !sb || TABLE_DISPLAY) return false;
  try {
    const { data, error } = await sb.from('owners').select('user_id').eq('user_id', uid).maybeSingle();
    return !error && data?.user_id === uid && CLOUD.user?.id === uid && CLOUD.sb === sb && RD.seq === seq;
  } catch {
    return false;
  }
}
async function rulesDraftAccess() {
  if ($('v-regles').hidden || TABLE_DISPLAY) return;
  const uid = CLOUD.user?.id;
  if (uid && RD.user === uid) return;
  rulesDraftClear();
  const seq = RD.seq,
    sb = CLOUD.sb;
  if (!(await rulesDraftIsOwner(uid, sb, seq)) || $('v-regles').hidden) return;
  RD.user = uid;
  const key = rulesDraftKey(uid);
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    RD.stale = true;
  }
  if (saved !== null) {
    RD.stale =
      saved?.schema !== 1 ||
      saved.baseVersion !== RULES_META.version ||
      saved.baseCommit !== RULES_META.base ||
      !rulesDraftValid(saved.baseSpellDice) ||
      !RD_SCHOOLS.every(([k]) => saved.baseSpellDice[k] === SDIE[k]) ||
      !rulesDraftValid(saved.spellDice);
  }
  RD.archive = RD.stale ? rulesDraftArchive(saved) : null;
  RD.dice = saved && !RD.stale ? { ...saved.spellDice } : { ...SDIE };
  rulesDraftRender();
}
function rulesDraftRender() {
  if (!RD.user || RD.user !== CLOUD.user?.id) return rulesDraftClear();
  const panel = $('rules_draft');
  panel.innerHTML = `
<h2>${L2('Magic dice draft', 'Brouillon des dés de magie')}</h2>
<p>${L2('Private to this browser. Does not change the published rules, rolls or Foundry.', 'Privé à ce navigateur. Ne change ni les règles publiées, ni les jets, ni Foundry.')}</p>
<p class="small">${L2('Published base:', 'Base publiée :')} ${esc(RULES_META.version)}</p>
${RD.stale ? `<p role="alert">${L2('The saved draft is invalid or based on another version. You can recover a copy if the old format is readable.', 'Le brouillon enregistré est invalide ou repose sur une autre version. Tu peux récupérer une copie si son ancien format est lisible.')}</p>` : ''}
<div class="scroll"><table><thead><tr><th scope="col">${L2('School', 'École')}</th><th scope="col">${L2('Published', 'Publié')}</th><th scope="col">${L2('Draft', 'Brouillon')}</th></tr></thead><tbody>
${RD_SCHOOLS.map(([k, en, fr]) => `<tr><th scope="row"><label for="rd_${k}">${L2(en, fr)}</label></th><td>d${SDIE[k]}</td><td><select id="rd_${k}" data-rd-school="${k}"${RD.stale ? ' disabled' : ''}>${RD_DICE.map(n => `<option value="${n}"${RD.dice[k] === n ? ' selected' : ''}>d${n}</option>`).join('')}</select></td></tr>`).join('')}
</tbody></table></div>
<div class="row"><button type="button" data-rd="save"${RD.stale ? ' disabled' : ''}>${L2('Save draft here', 'Enregistrer le brouillon ici')}</button>
<button type="button" data-rd="export"${RD.stale ? ' disabled' : ''}>${L2('Export draft', 'Exporter le brouillon')}</button>
${RD.archive ? '<button type="button" data-rd="recover">' + L2('Download recovery copy (not publishable)', 'Télécharger une copie de secours (non publiable)') + '</button>' : ''}
<button type="button" data-rd="reset">${RD.resetArmed ? L2('Confirm deleting the old draft', 'Confirmer la suppression de l’ancien brouillon') : L2('Reset to published values', 'Revenir aux valeurs publiées')}</button></div>
<p class="small" role="status">${esc(RD.msg)}</p>`;
  panel.hidden = false;
}
$('rules_draft').addEventListener('change', e => {
  const k = e.target.dataset.rdSchool,
    n = Number(e.target.value);
  if (!RD.stale && RD.user === CLOUD.user?.id && RD.dice && Object.hasOwn(SDIE, k) && RD_DICE.includes(n)) {
    RD.dice[k] = n;
    e.currentTarget.querySelector('[role=status]').textContent = L2(
      'Unsaved changes.',
      'Modifications non enregistrées.',
    );
  }
});
$('rules_draft').addEventListener('click', async e => {
  const action = e.target.closest('button[data-rd]')?.dataset.rd,
    uid = RD.user,
    seq = RD.seq,
    sb = CLOUD.sb;
  if (!['save', 'reset', 'export', 'recover'].includes(action) || !uid || uid !== CLOUD.user?.id) return;
  if (!(await rulesDraftIsOwner(uid, sb, seq))) {
    if (seq === RD.seq) rulesDraftClear();
    return;
  }
  if (action === 'recover') {
    if (!RD.stale || !RD.archive) return;
  } else if (action !== 'reset' && (RD.stale || !rulesDraftValid(RD.dice))) return;
  try {
    if (action === 'save') {
      localStorage.setItem(rulesDraftKey(uid), JSON.stringify(rulesDraftPayload()));
      RD.msg = L2('Draft saved on this browser only.', 'Brouillon enregistré dans ce navigateur uniquement.');
    } else if (action === 'reset') {
      if (RD.stale && !RD.resetArmed) {
        RD.resetArmed = true;
        RD.msg = L2(
          'This removes the old draft from this browser. Download a recovery copy first if needed.',
          'Cette action efface l’ancien brouillon de ce navigateur. Télécharge d’abord une copie de secours si nécessaire.',
        );
      } else {
        localStorage.removeItem(rulesDraftKey(uid));
        RD.dice = { ...SDIE };
        RD.archive = null;
        RD.stale = RD.resetArmed = false;
        RD.msg = L2('Published values restored in the draft.', 'Valeurs publiées restaurées dans le brouillon.');
      }
    } else if (action === 'recover') {
      rulesDraftDownload(RD.archive, 'luparis-rules-recovery.json');
      RD.resetArmed = false;
      RD.msg = L2(
        'Recovery copy downloaded. The old draft is still saved here.',
        'Copie de secours téléchargée. L’ancien brouillon est toujours enregistré ici.',
      );
    } else {
      rulesDraftDownload(rulesDraftPayload(), 'luparis-rules-draft.json');
      RD.msg = L2('Draft exported. Nothing was published.', 'Brouillon exporté. Rien n’a été publié.');
    }
  } catch {
    RD.msg = L2(
      'This browser could not store or export the draft.',
      'Ce navigateur n’a pas pu enregistrer ou exporter le brouillon.',
    );
  }
  rulesDraftRender();
});
new MutationObserver(() => rulesDraftAccess()).observe($('v-regles'), {
  attributes: true,
  attributeFilter: ['hidden'],
});
new MutationObserver(() => {
  if (RD.user === CLOUD.user?.id && RD.user) rulesDraftRender();
}).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
rulesDraftAccess();
