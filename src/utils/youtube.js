/**
 * Parses and validates a public YouTube video or playlist URL.
 *
 * @param {string} rawInput
 * @returns {{ valid: true, embedUrl: string, openUrl: string } | { valid: false, error: string }}
 */
export function parseYouTubeUrl(rawInput) {
  const value = String(rawInput ?? '').trim();
  if (!value) {
    return {
      valid: false,
      error: 'Enter a YouTube video or playlist URL (e.g. https://www.youtube.com/watch?v=...).',
    };
  }

  try {
    const parsed = new URL(value);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (parsed.protocol !== 'https:') {
      return { valid: false, error: 'YouTube URL must use https://.' };
    }

    if (host === 'youtu.be') {
      const videoId = parsed.pathname.slice(1).split('/')[0];
      if (/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
        return {
          valid: true,
          embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
          openUrl: `https://www.youtube.com/watch?v=${videoId}`,
        };
      }
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const listId = parsed.searchParams.get('list');
      if (listId && /^[a-zA-Z0-9_-]{10,64}$/.test(listId)) {
        return {
          valid: true,
          embedUrl: `https://www.youtube-nocookie.com/embed/videoseries?list=${listId}`,
          openUrl: `https://www.youtube.com/playlist?list=${listId}`,
        };
      }

      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return {
          valid: true,
          embedUrl: `https://www.youtube-nocookie.com/embed/${vParam}`,
          openUrl: `https://www.youtube.com/watch?v=${vParam}`,
        };
      }

      const embedMatch = /^\/embed\/([a-zA-Z0-9_-]{11})/.exec(parsed.pathname);
      if (embedMatch) {
        return {
          valid: true,
          embedUrl: `https://www.youtube-nocookie.com/embed/${embedMatch[1]}`,
          openUrl: `https://www.youtube.com/watch?v=${embedMatch[1]}`,
        };
      }
    }
  } catch {
    // Invalid URL syntax; handled below.
  }

  return {
    valid: false,
    error: 'Invalid YouTube URL. Use a link like https://www.youtube.com/watch?v=jfKfPfyJRdk.',
  };
}
