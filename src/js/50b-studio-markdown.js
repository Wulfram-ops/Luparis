// WEB-016: Studio edits Markdown files chosen by the owner; never publishes or changes game data.
const studioDialog = $('studio_md'),
  studioButton = $('studio_open'),
  studioText = $('studio_text'),
  studioList = $('studio_list');
const STUDIO = { uid: null, request: 0, pages: [], current: null, original: '', busy: false };
const studioLabel = (el, en, fr) => (el.textContent = L2(en, fr));
const studioOwner = () => !TABLE_DISPLAY && !!STUDIO.uid && CLOUD.user?.id === STUDIO.uid;
const studioDirty = () => !!STUDIO.current && STUDIO.original !== studioText.value;
const studioStatus = (en, fr) => studioLabel($('studio_status'), en, fr);
const STUDIO_LIMIT = 1024 * 1024;

function studioClear() {
  STUDIO.pages = [];
  STUDIO.current = null;
  STUDIO.original = studioText.value = '';
  studioList.replaceChildren();
  studioStatus('', '');
  studioControls();
}
async function studioAccess() {
  const request = ++STUDIO.request;
  STUDIO.uid = null;
  studioButton.hidden = true;
  if (studioDialog.open) studioDialog.close();
  studioClear();
  const uid = CLOUD.user?.id,
    sb = CLOUD.sb;
  if (!uid || !sb || TABLE_DISPLAY) return;
  try {
    const { data, error } = await sb.from('owners').select('user_id').eq('user_id', uid).maybeSingle();
    if (error || data?.user_id !== uid || request !== STUDIO.request || CLOUD.user?.id !== uid || CLOUD.sb !== sb)
      return;
    STUDIO.uid = uid;
    studioButton.hidden = false;
  } catch {
    // Fail closed; a local flag does not establish ownership.
  }
}
function studioControls() {
  const current = STUDIO.current;
  $('studio_save').disabled = STUDIO.busy || !current?.handle || !studioDirty();
  $('studio_export').disabled = STUDIO.busy || !current;
  $('studio_folder').disabled = STUDIO.busy || !window.showDirectoryPicker;
  $('studio_import').disabled = STUDIO.busy;
  studioText.disabled = STUDIO.busy || !current;
}
function studioRender() {
  studioLabel(studioButton, 'Studio', 'Studio');
  studioLabel($('studio_title'), 'Compendium Studio', 'Studio du Compendium');
  studioLabel($('studio_folder'), 'Open Markdown folder', 'Ouvrir un dossier Markdown');
  studioLabel($('studio_import'), 'Open a .md file', 'Ouvrir un fichier .md');
  studioLabel($('studio_save'), 'Save to file', 'Enregistrer dans le fichier');
  studioLabel($('studio_export'), 'Download .md', 'Télécharger le .md');
  studioLabel($('studio_close'), 'Close', 'Fermer');
  studioLabel(
    $('studio_help'),
    'Open your Compendium folder to edit its files. Published examples are copies. Nothing is published or sent.',
    'Ouvre le dossier de ton Compendium pour modifier ses fichiers. Les exemples publiés sont des copies. Rien n’est publié ni envoyé.',
  );
  studioText.setAttribute('aria-label', L2('Markdown text', 'Texte Markdown'));
  studioList.setAttribute('aria-label', L2('Pages by category', 'Pages par catégorie'));
  studioList.replaceChildren();
  const sections = new Map();
  for (const [i, page] of STUDIO.pages.entries()) {
    const key = (page.groupKey ? L2(...page.groupKey) : page.group) || L2('Files at root', 'Fichiers à la racine');
    if (!sections.has(key)) {
      const group = document.createElement('section'),
        title = document.createElement('h3');
      title.textContent = key;
      group.append(title);
      studioList.append(group);
      sections.set(key, group);
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.studioPage = i;
    button.textContent = page.name.replace(/\.md$/i, '');
    if (STUDIO.current === page) button.setAttribute('aria-current', 'true');
    sections.get(key).append(button);
  }
  $('studio_page_name').textContent = STUDIO.current?.name || L2('Choose a page', 'Choisis une page');
  studioControls();
}
function studioLeave() {
  return (
    !STUDIO.busy &&
    (!studioDirty() ||
      confirm(
        L2('Leave this page without saving your changes?', 'Quitter cette page sans enregistrer tes modifications ?'),
      ))
  );
}
async function studioReadFile(file) {
  if (file.size > STUDIO_LIMIT) throw new Error('size');
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer());
}
async function studioPage(page, confirmed = false) {
  if (!studioOwner() || page === STUDIO.current || STUDIO.busy || (!confirmed && !studioLeave())) return;
  const request = STUDIO.request;
  STUDIO.busy = true;
  studioControls();
  try {
    let value;
    if (page.handle || page.file) value = await studioReadFile(page.file || (await page.handle.getFile()));
    else {
      const response = await fetch(page.url);
      if (!response.ok) throw new Error('read');
      value = await response.text();
    }
    if (!studioOwner() || request !== STUDIO.request || !studioDialog.open) return;
    STUDIO.current = page;
    // Textareas normalize CRLF. Keep the exact original for change detection and preserve its line endings on save.
    STUDIO.original = studioText.value = value.replace(/\r\n?/g, '\n');
    page.raw = value;
    studioStatus('', '');
    studioRender();
    studioText.focus();
  } catch {
    if (request === STUDIO.request)
      studioStatus(
        'Could not read this UTF-8 Markdown file (1 MB max).',
        'Impossible de lire ce Markdown UTF-8 (1 Mo max).',
      );
  } finally {
    STUDIO.busy = false;
    studioControls();
  }
}
studioButton.addEventListener('click', () => {
  if (!studioOwner() || studioDialog.open) return;
  STUDIO.pages = [
    { groupKey: ['Rules', 'Règles'], name: 'rules.fr.md', url: 'ai/rules.fr.md' },
    { groupKey: ['Rules', 'Règles'], name: 'rules.en.md', url: 'ai/rules.en.md' },
    { groupKey: ['World', 'Monde'], name: 'world.md', url: 'ai/world.md' },
  ];
  studioRender();
  studioDialog.showModal();
});
studioList.addEventListener('click', e => {
  const index = e.target.closest('[data-studio-page]')?.dataset.studioPage;
  if (index !== undefined && STUDIO.pages[index]) studioPage(STUDIO.pages[index]);
});
$('studio_close').addEventListener('click', () => {
  if (studioLeave()) studioDialog.close();
});
studioDialog.addEventListener('cancel', e => {
  if (!studioLeave()) e.preventDefault();
});
studioDialog.addEventListener('close', studioClear);
studioText.addEventListener('input', studioControls);
$('studio_folder').addEventListener('click', async () => {
  if (!studioOwner() || !window.showDirectoryPicker || !studioLeave()) return;
  const request = STUDIO.request,
    pages = [];
  STUDIO.busy = true;
  studioControls();
  try {
    const dir = await window.showDirectoryPicker({ mode: 'readwrite' });
    // Only the chosen folder and its first-level categories; never read file bodies during enumeration.
    async function list(folder, group, root = false) {
      for await (const handle of folder.values()) {
        if (pages.length >= 1000) throw new Error('limit');
        if (handle.name.startsWith('.')) continue;
        if (handle.kind === 'file' && /\.md$/i.test(handle.name)) pages.push({ group, name: handle.name, handle });
        else if (root && handle.kind === 'directory') await list(handle, handle.name);
      }
    }
    await list(dir, '', true);
    if (!studioOwner() || request !== STUDIO.request || !studioDialog.open) return;
    if (!pages.length) {
      studioStatus(
        'No .md files at the root or in immediate subfolders.',
        'Aucun fichier .md à la racine ou dans les sous-dossiers immédiats.',
      );
      return;
    }
    STUDIO.pages = pages.sort((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name));
    STUDIO.current = null;
    STUDIO.original = studioText.value = '';
    studioStatus('', '');
    studioRender();
  } catch (error) {
    if (request === STUDIO.request && error.name !== 'AbortError')
      studioStatus(
        'Could not open this folder. Try a smaller Markdown folder or open a single file.',
        'Impossible d’ouvrir ce dossier. Essaie un dossier Markdown plus petit ou ouvre un fichier seul.',
      );
  } finally {
    STUDIO.busy = false;
    studioControls();
  }
});
$('studio_import').addEventListener('click', () => {
  if (studioOwner() && studioLeave()) $('studio_picker').click();
});
$('studio_picker').addEventListener('change', e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!studioOwner() || !file || !/\.md$/i.test(file.name)) return;
  const page = { groupKey: ['Opened files', 'Fichiers ouverts'], name: file.name, file };
  STUDIO.pages.push(page);
  studioPage(page, true);
});
$('studio_save').addEventListener('click', async () => {
  const page = STUDIO.current,
    request = STUDIO.request;
  if (!studioOwner() || STUDIO.busy || !page?.handle || !studioDirty()) return;
  const edited = studioText.value,
    value = page.raw.includes('\r\n') ? edited.replace(/\n/g, '\r\n') : edited;
  if (new Blob([value]).size > STUDIO_LIMIT) {
    studioStatus(
      'File exceeds 1 MB. Download a copy instead.',
      'Le fichier dépasse 1 Mo. Télécharge plutôt une copie.',
    );
    return;
  }
  STUDIO.busy = true;
  studioControls();
  let writer;
  try {
    if ((await studioReadFile(await page.handle.getFile())) !== page.raw) {
      if (request === STUDIO.request)
        studioStatus(
          'This file changed outside Studio. Nothing overwritten; download your edit as a copy.',
          'Ce fichier a changé en dehors du Studio. Rien n’a été écrasé : télécharge ta version.',
        );
      return;
    }
    if (!studioOwner() || request !== STUDIO.request || !studioDialog.open) return;
    writer = await page.handle.createWritable({ mode: 'exclusive' });
    if (
      !studioOwner() ||
      request !== STUDIO.request ||
      !studioDialog.open ||
      (await studioReadFile(await page.handle.getFile())) !== page.raw
    )
      throw new Error('changed');
    await writer.write(value);
    if (!studioOwner() || request !== STUDIO.request || !studioDialog.open) throw new Error('account');
    await writer.close();
    writer = null;
    if (request !== STUDIO.request) return;
    page.raw = value;
    STUDIO.original = edited;
    studioStatus('Saved to the chosen file.', 'Enregistré dans le fichier choisi.');
  } catch {
    if (writer) await writer.abort().catch(() => {});
    if (request === STUDIO.request)
      studioStatus(
        'Not saved. Your text is still here; you can download a copy.',
        'Non enregistré. Ton texte est toujours là : tu peux télécharger une copie.',
      );
  } finally {
    STUDIO.busy = false;
    studioControls();
  }
});
$('studio_export').addEventListener('click', () => {
  if (!studioOwner() || STUDIO.busy || !STUDIO.current) return;
  const url = URL.createObjectURL(new Blob([studioText.value], { type: 'text/markdown;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = STUDIO.current.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
window.addEventListener('beforeunload', e => {
  if (studioDialog.open && studioDirty()) {
    e.preventDefault();
    e.returnValue = '';
  }
});
new MutationObserver(studioRender).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
studioRender();
studioAccess();
