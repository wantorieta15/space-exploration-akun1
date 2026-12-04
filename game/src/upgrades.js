// upgrades.js — the ship upgrade shop of Starfall Charter.
// 5 systems x 5 tiers = 25 upgrades, bought with credits at any station.
// Each tier is a real multiplier the engine reads every step: hull adds max
// hull, engine adds thrust, scanner adds scan radius, cannon adds damage,
// cargo adds hold space for mined ore.

export const UPGRADE_SYSTEMS = [
  {
    key: 'hull', name: 'Hull Plating',
    desc: 'Reinforced bulkheads. +40 max hull per tier.',
    costs: [150, 300, 550, 900, 1400],
    apply: (tier) => ({ hullMaxBonus: tier * 40 }),
  },
  {
    key: 'engine', name: 'Ion Engine',
    desc: 'Hotter exhaust. +18% thrust per tier.',
    costs: [150, 320, 600, 950, 1500],
    apply: (tier) => ({ thrustMul: 1 + tier * 0.18 }),
  },
  {
    key: 'scanner', name: 'Deep Scanner',
    desc: 'Wider ears. +35 scan radius and +1 xenocrystal per scan per tier.',
    costs: [180, 360, 650, 1000, 1600],
    apply: (tier) => ({ scanRadiusBonus: tier * 35, scanBonus: tier }),
  },
  {
    key: 'cannon', name: 'Pulse Cannon',
    desc: 'Heavier bolts. +30% damage and faster fire per tier.',
    costs: [180, 380, 680, 1050, 1700],
    apply: (tier) => ({ damageMul: 1 + tier * 0.3, fireRateMul: 1 + tier * 0.12 }),
  },
  {
    key: 'cargo', name: 'Cargo Hold',
    desc: 'Bigger bays. +25 hold space per tier.',
    costs: [120, 260, 480, 800, 1300],
    apply: (tier) => ({ cargoMaxBonus: tier * 25 }),
  },
];

export function upgradeCost(systemKey, tier) {
  const sys = UPGRADE_SYSTEMS.find((s) => s.key === systemKey);
  if (!sys || tier < 1 || tier > 5) return null;
  return sys.costs[tier - 1];
}

// Fold all owned tiers into one stats object the engine reads.
export function computeUpgradeStats(tiers) {
  const stats = {
    hullMaxBonus: 0, thrustMul: 1, scanRadiusBonus: 0, scanBonus: 0,
    damageMul: 1, fireRateMul: 1, cargoMaxBonus: 0,
  };
  for (const sys of UPGRADE_SYSTEMS) {
    const tier = tiers[sys.key] || 0;
    if (tier > 0) Object.assign(stats, sys.apply(tier));
  }
  return stats;
}

export function canAffordUpgrade(state, systemKey) {
  const tier = state.ship.upgrades[systemKey] || 0;
  if (tier >= 5) return false;
  const cost = upgradeCost(systemKey, tier + 1);
  return cost !== null && state.resources.credits >= cost;
}

export function buyUpgrade(state, systemKey) {
  const tier = state.ship.upgrades[systemKey] || 0;
  if (tier >= 5) return { ok: false, reason: 'Already at max tier.' };
  const cost = upgradeCost(systemKey, tier + 1);
  if (cost === null) return { ok: false, reason: 'Unknown system.' };
  if (state.resources.credits < cost) return { ok: false, reason: 'Not enough credits.' };
  state.resources.credits -= cost;
  state.ship.upgrades[systemKey] = tier + 1;
  return { ok: true, tier: tier + 1, cost };
}
