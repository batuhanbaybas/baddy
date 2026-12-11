let welcomed = false;

/** `true` the first time it is asked in a session: the app opens on the welcome screen once, at launch. */
export function takeLaunchWelcome(): boolean {
  if (welcomed) return false;
  welcomed = true;
  return true;
}
