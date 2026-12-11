let welcomed = false;

/** `true` the first time it is asked in a session: the app opens on the welcome screen once, at launch. */
export function takeLaunchWelcome(): boolean {
  if (welcomed) return false;
  welcomed = true;
  return true;
}

let introPlayed = false;

/** `true` until the welcome screen has been shown once in this session: the wordmark's intro plays only at launch. */
export function wasWelcomeIntroPlayed(): boolean {
  return introPlayed;
}

export function markWelcomeIntroPlayed(): void {
  introPlayed = true;
}
