// Official MLBB Tournament Draft Sequences

export const SEQUENCE_5_BAN = [
  // Ban Phase 1 (6 Bans: Blue-Red alternating)
  { side: 'blue', type: 'ban', index: 0, phase: 'BAN PHASE 1', label: 'Blue Ban 1' },
  { side: 'red', type: 'ban', index: 0, phase: 'BAN PHASE 1', label: 'Red Ban 1' },
  { side: 'blue', type: 'ban', index: 1, phase: 'BAN PHASE 1', label: 'Blue Ban 2' },
  { side: 'red', type: 'ban', index: 1, phase: 'BAN PHASE 1', label: 'Red Ban 2' },
  { side: 'blue', type: 'ban', index: 2, phase: 'BAN PHASE 1', label: 'Blue Ban 3' },
  { side: 'red', type: 'ban', index: 2, phase: 'BAN PHASE 1', label: 'Red Ban 3' },

  // Pick Phase 1 (6 Picks: B1 - R1,R2 - B2,B3 - R3)
  { side: 'blue', type: 'pick', index: 0, phase: 'PICK PHASE 1', label: 'Blue Pick 1' },
  { side: 'red', type: 'pick', index: 0, phase: 'PICK PHASE 1', label: 'Red Pick 1' },
  { side: 'red', type: 'pick', index: 1, phase: 'PICK PHASE 1', label: 'Red Pick 2' },
  { side: 'blue', type: 'pick', index: 1, phase: 'PICK PHASE 1', label: 'Blue Pick 2' },
  { side: 'blue', type: 'pick', index: 2, phase: 'PICK PHASE 1', label: 'Blue Pick 3' },
  { side: 'red', type: 'pick', index: 2, phase: 'PICK PHASE 1', label: 'Red Pick 3' },

  // Ban Phase 2 (4 Bans: Red-Blue alternating)
  { side: 'red', type: 'ban', index: 3, phase: 'BAN PHASE 2', label: 'Red Ban 4' },
  { side: 'blue', type: 'ban', index: 3, phase: 'BAN PHASE 2', label: 'Blue Ban 4' },
  { side: 'red', type: 'ban', index: 4, phase: 'BAN PHASE 2', label: 'Red Ban 5' },
  { side: 'blue', type: 'ban', index: 4, phase: 'BAN PHASE 2', label: 'Blue Ban 5' },

  // Pick Phase 2 (4 Picks: R4 - B4,B5 - R5)
  { side: 'red', type: 'pick', index: 3, phase: 'PICK PHASE 2', label: 'Red Pick 4' },
  { side: 'blue', type: 'pick', index: 3, phase: 'PICK PHASE 2', label: 'Blue Pick 4' },
  { side: 'blue', type: 'pick', index: 4, phase: 'PICK PHASE 2', label: 'Blue Pick 5' },
  { side: 'red', type: 'pick', index: 4, phase: 'PICK PHASE 2', label: 'Red Pick 5' }
];

export const SEQUENCE_3_BAN = [
  // Ban Phase 1 (4 Bans)
  { side: 'blue', type: 'ban', index: 0, phase: 'BAN PHASE 1', label: 'Blue Ban 1' },
  { side: 'red', type: 'ban', index: 0, phase: 'BAN PHASE 1', label: 'Red Ban 1' },
  { side: 'blue', type: 'ban', index: 1, phase: 'BAN PHASE 1', label: 'Blue Ban 2' },
  { side: 'red', type: 'ban', index: 1, phase: 'BAN PHASE 1', label: 'Red Ban 2' },

  // Pick Phase 1 (6 Picks)
  { side: 'blue', type: 'pick', index: 0, phase: 'PICK PHASE 1', label: 'Blue Pick 1' },
  { side: 'red', type: 'pick', index: 0, phase: 'PICK PHASE 1', label: 'Red Pick 1' },
  { side: 'red', type: 'pick', index: 1, phase: 'PICK PHASE 1', label: 'Red Pick 2' },
  { side: 'blue', type: 'pick', index: 1, phase: 'PICK PHASE 1', label: 'Blue Pick 2' },
  { side: 'blue', type: 'pick', index: 2, phase: 'PICK PHASE 1', label: 'Blue Pick 3' },
  { side: 'red', type: 'pick', index: 2, phase: 'PICK PHASE 1', label: 'Red Pick 3' },

  // Ban Phase 2 (2 Bans)
  { side: 'red', type: 'ban', index: 2, phase: 'BAN PHASE 2', label: 'Red Ban 3' },
  { side: 'blue', type: 'ban', index: 2, phase: 'BAN PHASE 2', label: 'Blue Ban 3' },

  // Pick Phase 2 (4 Picks)
  { side: 'red', type: 'pick', index: 3, phase: 'PICK PHASE 2', label: 'Red Pick 4' },
  { side: 'blue', type: 'pick', index: 3, phase: 'PICK PHASE 2', label: 'Blue Pick 4' },
  { side: 'blue', type: 'pick', index: 4, phase: 'PICK PHASE 2', label: 'Blue Pick 5' },
  { side: 'red', type: 'pick', index: 4, phase: 'PICK PHASE 2', label: 'Red Pick 5' }
];

export function getSequence(banMode = 5) {
  return Number(banMode) === 3 ? SEQUENCE_3_BAN : SEQUENCE_5_BAN;
}

export function getActiveTarget(state) {
  if (!state) return null;
  if (state.manualTarget) {
    return {
      ...state.manualTarget,
      phase: state.manualTarget.type === 'ban' ? 'MANUAL BAN' : 'MANUAL PICK',
      label: `${state.manualTarget.side === 'blue' ? 'Blue' : 'Red'} ${state.manualTarget.type === 'ban' ? 'Ban' : 'Pick'} ${state.manualTarget.index + 1}`,
      isManual: true
    };
  }
  const seq = getSequence(state.banMode);
  if (state.currentStepIndex >= 0 && state.currentStepIndex < seq.length) {
    return { ...seq[state.currentStepIndex], isManual: false };
  }
  return null;
}

export function findNextEmptyStepIndex(teams, banMode = 5) {
  const seq = getSequence(banMode);
  for (let i = 0; i < seq.length; i++) {
    const step = seq[i];
    const arr = step.type === 'ban' ? teams[step.side].bans : teams[step.side].picks;
    if (!arr[step.index]) return i;
  }
  return seq.length; // Draft finished
}

export function getUsedHeroIds(teams, banMode = 5) {
  const used = new Set();
  if (!teams) return used;
  const maxBans = Number(banMode) === 3 ? 3 : 5;
  ['blue', 'red'].forEach((side) => {
    (teams[side]?.bans || []).slice(0, maxBans).forEach((id) => {
      if (id) used.add(id);
    });
    (teams[side]?.picks || []).forEach((id) => {
      if (id) used.add(id);
    });
  });
  return used;
}

