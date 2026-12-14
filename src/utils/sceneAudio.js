export function resolveSceneAudioEntry(sceneAudio = {}, audioKey) {
  const visited = new Set();
  let key = audioKey;
  while (key && !visited.has(key)) {
    visited.add(key);
    const entry = sceneAudio[key];
    if (!entry) return { entry: null, sourceKey: key };
    if (!entry.sharedFrom) return { entry, sourceKey: key };
    key = entry.sharedFrom;
  }
  return { entry: null, sourceKey: null };
}
