export const UPGRADES = [
  { name: 'Wider Beam', description: 'More sea in every sweep', cost: 100, detail: '+24% beam width' },
  { name: 'Faster Sweep', description: 'Turn before the tide can', cost: 90, detail: '+22% keyboard speed' },
  { name: 'Longer Chain', description: 'Keep the light connected', cost: 120, detail: '+0.65s chain window' },
  { name: 'Oil Tank', description: 'Hold the sun a little longer', cost: 140, detail: '+40 maximum oil' },
  { name: 'Quick Rekindle', description: 'A flame that returns faster', cost: 110, detail: '+50% oil recovery' },
  { name: 'Extra Lantern', description: 'One more promise to the shore', cost: 220, detail: '+1 lantern · maximum 5' },
];

export function upgradeCost(index, ranks) {
  return UPGRADES[index].cost * (ranks[index] + 1);
}

export function buyUpgrade(state, index) {
  const cost = upgradeCost(index, state.ranks);
  const glimmer = state.score ? state.score.glimmer : state.glimmer;
  const maxLanterns = state.shore ? state.shore.maxLanterns : state.maxLanterns;
  if (state.mode !== 'shop' || state.ranks[index] >= 3 || glimmer < cost || (index === 5 && maxLanterns >= 5)) return false;
  if (state.score) state.score.glimmer -= cost;
  else state.glimmer -= cost;
  state.ranks[index]++;
  if (index === 5) {
    if (state.shore) { state.shore.maxLanterns++; state.shore.lanterns++; }
    else { state.maxLanterns++; state.lanterns++; }
  }
  if (index === 3) { state.beam.capacity += 40; state.beam.oil += 40; }
  return true;
}
