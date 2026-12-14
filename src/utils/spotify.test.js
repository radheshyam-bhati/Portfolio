import { describe, expect, it } from 'vitest';
import { parseSpotifyPlaylistUrl } from './spotify';

describe('parseSpotifyPlaylistUrl', () => {
  it('parses a standard public playlist URL with query params', () => {
    const result = parseSpotifyPlaylistUrl(
      'https://open.spotify.com/playlist/37i9dQZF1DX8Uebhn9wzrS?si=abc123',
    );
    expect(result).toEqual({
      valid: true,
      id: '37i9dQZF1DX8Uebhn9wzrS',
      embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX8Uebhn9wzrS?utm_source=generator&theme=0',
      openUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX8Uebhn9wzrS',
    });
  });

  it('parses a localized open.spotify.com playlist URL and spotify URI', () => {
    expect(parseSpotifyPlaylistUrl('https://open.spotify.com/intl-en/playlist/37i9dQZF1DXcBWIGoYBM5M/').valid).toBe(true);
    expect(parseSpotifyPlaylistUrl('spotify:playlist:37i9dQZF1DXcBWIGoYBM5M').valid).toBe(true);
  });

  it('rejects empty, non-playlist, or non-Spotify URLs', () => {
    expect(parseSpotifyPlaylistUrl('').valid).toBe(false);
    expect(parseSpotifyPlaylistUrl('not a url').valid).toBe(false);
    expect(parseSpotifyPlaylistUrl('https://example.com/playlist/37i9dQZF1DX8Uebhn9wzrS').valid).toBe(false);
    expect(parseSpotifyPlaylistUrl('https://open.spotify.com/track/37i9dQZF1DX8Uebhn9wzrS').valid).toBe(false);
    expect(parseSpotifyPlaylistUrl('https://open.spotify.com/playlist/short').valid).toBe(false);
  });
});
