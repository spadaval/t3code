export const EXIT_CONFIRM_WINDOW_MS = 2000;

/** Takes a Back that would leave the app unless it follows another within the window. */
export function createExitGuard(now: () => number, warn: () => void) {
  let armedAt: number | undefined;
  return () => {
    const at = now();
    if (armedAt !== undefined && at - armedAt < EXIT_CONFIRM_WINDOW_MS) {
      armedAt = undefined;
      return false;
    }
    armedAt = at;
    warn();
    return true;
  };
}
