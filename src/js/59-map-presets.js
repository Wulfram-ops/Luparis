let mapPresetKey = 'ambush',
  mapPresetSeed = MAP_PRESETS.ambush.seed,
  mapPresetContext,
  mapPresetCandidate = null;

function mapPresetLabels() {
  const preset = MAP_PRESETS[mapPresetKey];
  $('map_preset_choices').setAttribute('aria-label', L2('Map templates', 'Modèles de cartes'));
  $('map_preset_choices').innerHTML = Object.entries(MAP_PRESETS)
    .map(
      ([key, template]) =>
        `<button type="button" data-map-preset="${key}" aria-pressed="${key === mapPresetKey}">${tr(template.name)}</button>`,
    )
    .join('');
  $('map_preset_name').textContent = tr(preset.name);
  $('map_preset_description').textContent = tr(preset.description);
  $('map_preset_size_label').textContent = L2('Size', 'Taille');
  $('map_preset_variant').textContent = L2('New variant', 'Nouvelle variante');
  $('map_preset_apply').textContent = L2('Replace the map', 'Remplacer la carte');
  $('map_preset_canvas').setAttribute('aria-label', L2('Map preview', 'Aperçu de la carte'));
}

function previewMapPreset() {
  if (MP.role === 'player' || TABLE_DISPLAY) return;
  const preset = MAP_PRESETS[mapPresetKey],
    status = $('map_preset_status'),
    apply = $('map_preset_apply'),
    canvas = $('map_preset_canvas');
  const { span, taken, warnings, missing, access } = MG;
  try {
    mapPresetCandidate = mgBuild({ ...preset.recipe, size: $('map_preset_size').value }, mapPresetSeed, true);
    mapPresetContext = CTX;
    paintMapPreview(JSON.parse(mapPresetCandidate.state), canvas);
    canvas.hidden = false;
    apply.disabled = false;
    const issues = mapPresetCandidate.issues;
    status.textContent = issues.length
      ? L2('Could not place: ', 'Éléments non placés : ') + issues.join(', ')
      : L2('Replaces the active map. You can undo it.', 'Remplace la carte active. Tu peux annuler ensuite.');
  } catch (error) {
    mapPresetCandidate = null;
    canvas.hidden = true;
    apply.disabled = true;
    status.textContent = error.message;
  } finally {
    Object.assign(MG, { span, taken, warnings, missing, access });
  }
  $('map_preset_preview').hidden = false;
}

function selectMapPreset(key) {
  if (MP.role === 'player' || !Object.hasOwn(MAP_PRESETS, key)) return;
  const preset = MAP_PRESETS[key];
  mapPresetKey = key;
  mapPresetSeed = preset.seed;
  const sizes = Object.entries(MG_SIZE).filter(([, size]) => size >= preset.min);
  $('map_preset_size').replaceChildren(...sizes.map(([value, size]) => new Option(`${size}×${size}`, value)));
  $('map_preset_size').value = preset.size;
  mapPresetLabels();
  previewMapPreset();
}

$('map_preset_choices').addEventListener('click', event => {
  const button = event.target.closest('[data-map-preset]');
  if (!button) return;
  const { mapPreset } = button.dataset;
  if (mapPreset === mapPresetKey && mapPresetCandidate) return;
  selectMapPreset(mapPreset);
  $('map_preset_choices').querySelector(`[data-map-preset="${mapPreset}"]`)?.focus({ preventScroll: true });
});
$('map_preset_size').onchange = previewMapPreset;
$('map_preset_variant').onclick = () => {
  mapPresetSeed = (Math.random() * 4294967296) >>> 0;
  previewMapPreset();
};
$('map_preset_apply').onclick = () => {
  if (MP.role === 'player' || !mapPresetCandidate) return;
  if (mapPresetContext !== CTX || mapPresetCandidate.before !== mgSnapshot()) {
    previewMapPreset();
    if (mapPresetCandidate)
      $('map_preset_status').textContent = L2(
        'The map changed. Review the new preview before replacing it.',
        'La carte a changé. Vérifie le nouvel aperçu avant de la remplacer.',
      );
    return;
  }
  if (mgCommit(mapPresetCandidate)) {
    mapPresetCandidate = null;
    $('map_preset_apply').disabled = true;
    $('map_templates_dialog').close();
    $('save_msg').textContent = L2('Map applied. Undo is available.', 'Carte appliquée. Annuler est disponible.');
  }
};
$('map_templates_open').onclick = () => {
  if (MP.role === 'player' || TABLE_DISPLAY || !document.body.classList.contains('mode-edit')) return;
  if ($('map_preset_preview').hidden) selectMapPreset(mapPresetKey);
  else if (!mapPresetCandidate || mapPresetContext !== CTX || mapPresetCandidate.before !== mgSnapshot())
    previewMapPreset();
  $('map_templates_dialog').showModal();
};
document.addEventListener('play-labels', mapPresetLabels);
mapPresetLabels();
