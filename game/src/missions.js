// missions.js — the 80 mission patterns of Starfall Charter.
// 8 verbs x 10 targets. A pattern is a template; the engine instantiates it
// against the pilot's current sector, so pattern 37 is always "Recover 3
// Relics" wherever it is taken. Completing a mission pays credits, sometimes
// xenocrystals, and always writes a line in the discovery log.

export const MISSION_VERBS = [
  'Scan', 'Mine', 'Chart', 'Defend', 'Escort', 'Recover', 'Photograph', 'Deliver',
];

export const MISSION_TARGETS = [
  'Anomalies', 'Asteroids', 'Planets', 'Stations', 'Wrecks',
  'Drones', 'Beacons', 'Relics', 'Comets', 'Outposts',
];

export const MISSION_GOALS = [2, 3, 3, 4, 4, 5, 5, 6, 6, 8];

export const MISSION_PATTERNS = [];
for (let v = 0; v < MISSION_VERBS.length; v++) {
  for (let t = 0; t < MISSION_TARGETS.length; t++) {
    const id = v * 10 + t;
    MISSION_PATTERNS.push({
      id,
      verb: MISSION_VERBS[v],
      target: MISSION_TARGETS[t],
      goal: MISSION_GOALS[(v + t) % MISSION_GOALS.length],
      title: `${MISSION_VERBS[v]} ${MISSION_GOALS[(v + t) % MISSION_GOALS.length]} ${MISSION_TARGETS[t]}`,
      rewardCredits: 120 + id * 9,
      rewardXeno: (v + t) % 3 === 0 ? 4 + ((v + t) % 5) : 0,
      brief: missionBrief(MISSION_VERBS[v], MISSION_TARGETS[t]),
    });
  }
}

function missionBrief(verb, target) {
  const lines = {
    Scan: `Sweep the sector and log every ${target.toLowerCase()} the scanner catches.`,
    Mine: `Break rock and haul the ore home. The Charter pays by the tonne.`,
    Chart: `Put every ${target.toLowerCase()} on the map so the next pilot finds it.`,
    Defend: `Hold the line. Nothing hostile gets past you while the count runs.`,
    Escort: `Shepherd the convoy through. It is slow, loud and worth protecting.`,
    Recover: `Bring the lost ${target.toLowerCase()} back. Somebody out there misses them.`,
    Photograph: `Frame the ${target.toLowerCase()} dead-centre. The archive wants beauty.`,
    Deliver: `Carry the cargo to the far side. No detours, no excuses.`,
  };
  return lines[verb] || `Finish the ${verb.toLowerCase()} run on the ${target.toLowerCase()}.`;
}

export function missionPatternById(id) {
  return MISSION_PATTERNS[((id % 80) + 80) % 80];
}

// A live mission: a pattern plus progress against the pilot's current sector.
export function instantiateMission(pattern, sectorId, sectorName) {
  return {
    patternId: pattern.id,
    title: pattern.title,
    brief: pattern.brief,
    sectorId,
    sectorName,
    goal: pattern.goal,
    progress: 0,
    rewardCredits: pattern.rewardCredits,
    rewardXeno: pattern.rewardXeno,
    done: false,
  };
}
