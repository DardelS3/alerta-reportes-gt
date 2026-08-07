const TUTORIAL_SEEN_KEY = 'tutorial_seen_v1';

export function hasSeenTutorial(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_SEEN_KEY) === 'true';
  } catch {
    // fail-open: si localStorage está bloqueado (ej. modo privado), no
    // forzar el tutorial en cada carga.
    return true;
  }
}

export function markTutorialSeen(): void {
  try {
    localStorage.setItem(TUTORIAL_SEEN_KEY, 'true');
  } catch {
    // best-effort, ignorar
  }
}
