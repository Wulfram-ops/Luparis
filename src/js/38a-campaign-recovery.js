// WEB-004: inventory local data before any online import. Nothing here writes to the cloud.
function campRecoveryAllowed(cid) {
  return (
    !TABLE_DISPLAY &&
    !!CLOUD.owner &&
    !!CLOUD.user &&
    CAMP.list.some(c => c.id === cid && !c.archived) &&
    CAMP.members.some(m => m.campaign_id === cid && m.user_id === CLOUD.user.id && m.role === 'gm')
  );
}
function campRecoveryInventory(folder) {
  const local = CH.list.filter(c => c && !c.demo && !c.cloud?.id && (c.camp || '') === folder);
  const online = CH.list.filter(c => c && !c.demo && c.cloud?.id && (c.camp || '') === folder);
  const maps = memList(),
    sessions = snHist();
  return {
    local: local.length,
    online: online.length,
    maps: Array.isArray(maps) ? maps.filter(m => m?.id && m.st).length : 0,
    sessions: Array.isArray(sessions) ? sessions.filter(s => s && typeof s === 'object').length : 0,
  };
}
function campRecoveryButton(cid, disabled) {
  return campRecoveryAllowed(cid)
    ? '<button type="button" data-camp-recovery="' +
        esc(cid) +
        '"' +
        disabled +
        '>' +
        L2('Preview a local import', 'Aperçu de la reprise locale') +
        '</button>'
    : '';
}
function campRecoveryDialog(cid) {
  if (!campRecoveryAllowed(cid)) return;
  const target = CAMP.list.find(c => c.id === cid);
  let dlg = $('camp_recovery');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'camp_recovery';
    document.body.appendChild(dlg);
  }
  dlg.dataset.cid = cid;
  dlg.dataset.user = CLOUD.user.id;
  const folders = [...new Set(campaignFolders().concat(CH.list.map(c => c?.camp || '').filter(Boolean)))];
  dlg.innerHTML =
    '<h3>' +
    L2('Local campaign recovery', 'Reprise d’une campagne locale') +
    '</h3><p>' +
    L2('Online destination:', 'Destination en ligne :') +
    ' <b>' +
    esc(target.name) +
    '</b></p>' +
    '<p class="small">' +
    L2(
      'Preview only. Nothing is sent and no local data is changed.',
      'Aperçu seulement. Rien n’est envoyé ni modifié en local.',
    ) +
    '</p><label>' +
    L2('Local character folder', 'Dossier local des personnages') +
    ' <select id="camp_recovery_folder"><option value="">' +
    L2('Unfiled', 'Sans dossier') +
    '</option>' +
    folders.map(f => '<option value="' + esc(f) + '">' + esc(f) + '</option>').join('') +
    '</select></label><div id="camp_recovery_counts" aria-live="polite"></div><div class="row"><button type="button" id="camp_recovery_backup">' +
    L2('Open full backup', 'Ouvrir la sauvegarde complète') +
    '</button><button type="button" id="camp_recovery_close">' +
    L2('Close', 'Fermer') +
    '</button></div>';
  const folder = $('camp_recovery_folder');
  function render() {
    if (!campRecoveryAllowed(cid) || CLOUD.user.id !== dlg.dataset.user) return dlg.close();
    const counts = campRecoveryInventory(folder.value);
    const entries = [
      ['local', L2('Local characters in this folder', 'Personnages locaux dans ce dossier')],
      ['online', L2('Already linked online (not copied)', 'Déjà liés en ligne (non copiés)')],
      [
        'maps',
        L2(
          'Saved maps in this browser (not assigned to this campaign)',
          'Cartes enregistrées dans ce navigateur (non rattachées à cette campagne)',
        ),
      ],
      [
        'sessions',
        L2(
          'Session archives in this browser (kept local)',
          'Archives de séance dans ce navigateur (conservées en local)',
        ),
      ],
    ];
    $('camp_recovery_counts').replaceChildren(
      Object.assign(document.createElement('ul'), {
        innerHTML: entries
          .map(
            ([key, title]) => '<li data-recovery-count="' + key + '">' + title + ' : <b>' + counts[key] + '</b></li>',
          )
          .join(''),
      }),
      Object.assign(document.createElement('p'), {
        className: 'small',
        textContent: L2(
          'Private GM notes and secrets are not part of this preview.',
          'Les notes privées du MJ et les secrets sont exclus de cet aperçu.',
        ),
      }),
    );
  }
  folder.onchange = render;
  $('camp_recovery_close').onclick = () => dlg.close();
  $('camp_recovery_backup').onclick = () => {
    dlg.close();
    if (campRecoveryAllowed(cid) && CLOUD.user.id === dlg.dataset.user) bkOpen();
  };
  dlg.showModal();
  render();
}
function campRecoveryGuard() {
  const dlg = $('camp_recovery');
  if (dlg?.open && (!campRecoveryAllowed(dlg.dataset.cid) || CLOUD.user?.id !== dlg.dataset.user)) dlg.close();
}
$('camp_box').addEventListener('click', e => {
  const button = e.target.closest('[data-camp-recovery]');
  if (button) campRecoveryDialog(button.dataset.campRecovery);
});
