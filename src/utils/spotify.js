/**
 * Parses and validates a public Spotify playlist URL or URI.
 *
 * @param {string} rawInput
 * @returns {{ valid: true, id: string, embedUrl: string, openUrl: string } | { valid: false, error: string }}
 */
export function parseSpotifyPlaylistUrl(rawInput) {
  const value = String(rawInput ?? '').trim();
  if (!value) {
    return {
      valid: false,
      error: 'Enter a public Spotify playlist URL (e.g. https://open.spotify.com/playlist/...).',
    };
  }

  let id = null;

  const uriMatch = /^spotify:playlist:([a-zA-Z0-9]{10,32})$/.exec(value);
  if (uriMatch) {
    id = uriMatch[1];
  } else {
    try {
      const parsed = new URL(value);
      if (parsed.protocol === 'https:' && parsed.hostname === 'open.spotify.com') {
        const pathMatch = /^\/(?:intl-[a-z-]+\/)?playlist\/([a-zA-Z0-9]{10,32})\/?$/i.exec(
          parsed.pathname,
        );
        if (pathMatch) {
          id = pathMatch[1];
        }
      }
    } catch {
      // Invalid URL syntax; handled below.
    }
  }

  if (!id) {
    return {
      valid: false,
      error:
        'Invalid Spotify playlist URL. Use a public link like https://open.spotify.com/playlist/37i9dQZF1DX8Uebhn9wzrS.',
    };
  }

  return {
    valid: true,
    id,
    embedUrl: `https://open.spotify.com/embed/playlist/${id}?utm_source=generator&theme=0`,
    openUrl: `https://open.spotify.com/playlist/${id}`,
  };
}
