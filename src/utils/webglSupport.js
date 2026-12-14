/**
 * Feature detection for the 3D WebGL Hero scene.
 *
 * Returns `false` when:
 * - `prefers-reduced-motion: reduce` is enabled
 * - WebGL / WebGL2 context cannot be created
 * - Running on a constrained/slow mobile device
 */

/**
 * Checks whether the browser can create a WebGL2 or WebGL rendering context.
 *
 * @returns {boolean}
 */
export function hasWebGLSupport() {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: true }) ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

/**
 * Heuristic check for low-power mobile devices or Data Saver mode.
 *
 * @returns {boolean}
 */
export function isSlowMobileDevice() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;

  const isSmallScreen = window.matchMedia?.('(max-width: 768px)')?.matches ?? false;
  if (!isSmallScreen) return false;

  const saveData = Boolean(navigator.connection?.saveData);
  const lowCores =
    typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
  const lowMemory =
    typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2;

  return saveData || lowCores || lowMemory;
}

/**
 * Determines whether the interactive 3D hero should be mounted.
 *
 * @param {boolean|null} [prefersReducedMotion]
 * @returns {boolean}
 */
export function shouldEnable3DHero(prefersReducedMotion = null) {
  if (typeof window === 'undefined') return false;

  const reduced =
    prefersReducedMotion !== null
      ? Boolean(prefersReducedMotion)
      : (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false);

  if (reduced) return false;
  if (isSlowMobileDevice()) return false;
  return hasWebGLSupport();
}
