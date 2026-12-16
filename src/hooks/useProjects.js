import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { getPinnedProjects, getProjects } from '../services/projectService';

/**
 * @typedef {import('../services/projectService').Project} Project
 */

/**
 * @typedef {object} UseProjectsResult
 * @property {Project[]} projects
 * @property {Project[]} repositories
 * @property {boolean} loading
 * @property {Error|null} error
 * @property {() => void} retry           – Visible refresh (shows skeleton + errors)
 * @property {() => void} refreshSilently – Background refresh (keeps current UI)
 */

/**
 * React hook that fetches GitHub-hosted projects and manages loading / error
 * state.
 *
 * The hook returns a stable `retry` callback that consumers can wire to a
 * "Retry" button in the error UI.
 *
 * @returns {UseProjectsResult}
 */
export function useProjects() {
  const [repositories, setRepositories] = useState(/** @type {Project[]} */ ([]));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(/** @type {Error|null} */ (null));

  // Track mounted state to avoid setting state after unmount.
  const mountedRef = useRef(true);

  // Track the latest request so stale responses are ignored.
  const requestIdRef = useRef(0);

  // ------------------------------------------------------------------
  // Fetch function (stable reference via useCallback)
  // ------------------------------------------------------------------
  const fetchProjects = useCallback(async ({ silent = false } = {}) => {
    const requestId = ++requestIdRef.current;

    // A visible fetch shows the skeleton and surfaces errors; a silent
    // (background) fetch keeps the current UI on screen — it only swaps in
    // new data when it arrives, and never replaces a good state with an error.
    if (!silent) {
      setLoading(true);
      setError(null);
    }

    try {
      const data = await getProjects({ featuredOnly: false });

      // Ignore stale responses from a previous request.
      if (!mountedRef.current || requestId !== requestIdRef.current) {
        return;
      }

      setRepositories(data);

      // A silent refresh that succeeds clears any stale error state.
      setError(null);
    } catch (err) {
      if (!mountedRef.current || requestId !== requestIdRef.current) {
        return;
      }

      // Silent refreshes never clobber the current view with an error;
      // the last good data stays on screen until the next fetch.
      if (!silent) {
        setRepositories((previous) => previous.length ? previous : getPinnedProjects());
        setError(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      // Always clear loading for the LATEST request, silent or not. Without
      // this, a silent refresh that supersedes an in-flight visible fetch
      // (e.g. tab-return during a manual refresh) would leave `loading` stuck
      // `true` and the skeleton visible forever.
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  // ------------------------------------------------------------------
  // Initial fetch on mount
  // ------------------------------------------------------------------
  useEffect(() => {
    mountedRef.current = true;
    // Strict Mode can immediately tear down an initial mount.
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) fetchProjects();
    });

    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
  }, [fetchProjects]);

  // ------------------------------------------------------------------
  // Stable retry callbacks (same references across renders)
  // ------------------------------------------------------------------
  const retry = useCallback(() => {
    fetchProjects({ silent: false });
  }, [fetchProjects]);

  const refreshSilently = useCallback(() => {
    fetchProjects({ silent: true });
  }, [fetchProjects]);

  const projects = useMemo(() => repositories.filter((item) => item.featured), [repositories]);
  return { projects, repositories, loading, error, retry, refreshSilently };
}
