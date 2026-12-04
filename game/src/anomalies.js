// anomalies.js — the 100 anomaly kinds of Starfall Charter.
// 10 families x 10 variants, each with a fixed id, name, scan value, rarity
// and colour. Scanning an anomaly logs it in the discovery log and pays
// xenocrystals; rare kinds pay far more. The table is data, not chance:
// kind 42 is always the same kind in every run of the same seed.

export const ANOMALY_FAMILIES = [
  { name: 'Void Echo', color: '#9d7bff', base: 6 },
  { name: 'Star Forge', color: '#ffb347', base: 8 },
  { name: 'Crystal Bloom', color: '#5ef2d6', base: 10 },
  { name: 'Gravity Well', color: '#ff6b81', base: 9 },
  { name: 'Ion Storm', color: '#7fd4ff', base: 7 },
  { name: 'Relic Field', color: '#e8d27a', base: 12 },
  { name: 'Plasma Bloom', color: '#ff9d5c', base: 8 },
  { name: 'Dark Matter Veil', color: '#b388ff', base: 14 },
  { name: 'Quantum Reef', color: '#7dff9e', base: 11 },
  { name: 'Solar Flare Remnant', color: '#ffd23f', base: 7 },
];

export const ANOMALY_VARIANTS = [
  'Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon',
  'Zeta', 'Eta', 'Theta', 'Iota', 'Kappa',
];

export const ANOMALY_KINDS = [];
for (let f = 0; f < ANOMALY_FAMILIES.length; f++) {
  for (let v = 0; v < ANOMALY_VARIANTS.length; v++) {
    const fam = ANOMALY_FAMILIES[f];
    const id = f * 10 + v;
    ANOMALY_KINDS.push({
      id,
      family: fam.name,
      variant: ANOMALY_VARIANTS[v],
      name: `${fam.name} ${ANOMALY_VARIANTS[v]}`,
      color: fam.color,
      // Scan value grows with family base and variant index; rare variants pay more.
      value: fam.base + v,
      rarity: v >= 8 ? 'Mythic' : v >= 5 ? 'Rare' : 'Common',
      blurb: v >= 8
        ? 'A once-in-a-chart find. The scanner sings.'
        : v >= 5
          ? 'Unusual readings. Worth a careful pass.'
          : 'A steady signal on the long-range scan.',
    });
  }
}

export function anomalyKindById(id) {
  return ANOMALY_KINDS[((id % 100) + 100) % 100];
}

export function anomalyKindName(id) {
  return anomalyKindById(id).name;
}
