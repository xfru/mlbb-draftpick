export const SHARED_CAMERA_SLOTS = new Set([
  'caster1', 'caster2', 'casterFull', 'audience', 'breakCam', 'draftCam'
]);

export function cameraSessionQuery(slotId, search = window.location.search) {
  const params = new URLSearchParams(search);
  const tournamentId = params.get('tournamentId');
  const matchId = params.get('matchId');
  if (!tournamentId) return '';
  if (SHARED_CAMERA_SLOTS.has(slotId)) {
    return `?${new URLSearchParams({ tournamentId })}`;
  }
  return matchId ? `?${new URLSearchParams({ tournamentId, matchId })}` : '';
}
