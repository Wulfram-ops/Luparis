// ---- the ready-made battle map presets (size limits, sentence, description).
// ES module (WEB-014, docs/plan-modules-es.md): data only, it uses nothing from app.js.
export const MAP_PRESETS = {
  ambush: {
    name: ['Forest road', 'Route forestière'],
    description: [
      'A winding road with dense cover. Suitable for ambushes and pursuits.',
      'Un chemin sinueux bordé de couverts. Pour les embuscades et les poursuites.',
    ],
    min: 16,
    size: 'medium',
    seed: 14,
    recipe: { scene: 'forest_road' },
  },
  bridge: {
    name: ['River crossing', 'Passage de rivière'],
    description: [
      'A bridge between two banks, with a narrow crossing to defend.',
      'Un pont relie deux rives. Le passage étroit est facile à défendre.',
    ],
    min: 16,
    size: 'medium',
    seed: 23,
    recipe: { scene: 'bridge' },
  },
  tavern: {
    name: ['Roadside tavern', 'Auberge'],
    description: [
      'A furnished interior with an approach from the road. Useful for meetings or a close-quarters brawl.',
      'Un intérieur meublé et une entrée sur la route. Pour les rencontres ou une rixe au corps à corps.',
    ],
    min: 24,
    size: 'medium',
    seed: 8,
    recipe: { scene: 'tavern' },
  },
  vaults: {
    name: ['Connected vaults', 'Salles souterraines'],
    description: [
      'Two rooms with a connecting corridor, doors and cover. Ready for a room-by-room encounter.',
      'Deux salles, un couloir, des portes et des couverts. Pour progresser de salle en salle.',
    ],
    min: 32,
    size: 'large',
    seed: 17,
    recipe: {
      bio: 'donjon',
      add: [
        { k: 'room', pos: 'north', w: 10, h: 8, entrance: 'south' },
        { k: 'room', pos: 'south', w: 12, h: 9, entrance: 'north' },
      ],
      links: [{ from: 1, to: 2, width: 2 }],
      objs: [
        { k: 'brazier', n: 2, place: 1 },
        { k: 'crate', n: 3, place: 2 },
      ],
    },
  },
  shrine: {
    name: ['Ruined shrine', 'Sanctuaire en ruine'],
    description: [
      'An altar among broken walls and columns. Suitable for defending a ritual or exploring ruins.',
      'Un autel entouré de murs brisés et de colonnes. Pour défendre un rituel ou explorer des ruines.',
    ],
    min: 24,
    size: 'large',
    seed: 62,
    recipe: { bio: 'foret', add: ['temple'], ruin: 0.28 },
  },
  market: {
    name: ['Market square', 'Place du marché'],
    description: [
      'A central square, stalls and several approaches for a crowded encounter or chase.',
      'Une place centrale, des étals et plusieurs accès pour une rencontre ou une poursuite en ville.',
    ],
    min: 24,
    size: 'large',
    seed: 44,
    recipe: { bio: 'prairie', add: ['market'] },
  },
};
