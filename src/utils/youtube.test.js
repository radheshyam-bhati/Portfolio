import { describe, expect, it } from 'vitest';
import { parseYouTubeUrl } from './youtube';

describe('parseYouTubeUrl', () => {
  it('parses standard youtube.com/watch and youtu.be URLs', () => {
    const watch = parseYouTubeUrl('https://www.youtube.com/watch?v=jfKfPfyJRdk');
    expect(watch).toEqual({
      valid: true,
      embedUrl: 'https://www.youtube-nocookie.com/embed/jfKfPfyJRdk',
      openUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    });

    const short = parseYouTubeUrl('https://youtu.be/jfKfPfyJRdk');
    expect(short.valid).toBe(true);
  });

  it('parses YouTube playlist URLs', () => {
    const playlist = parseYouTubeUrl('https://www.youtube.com/playlist?list=PL8dPuuaLjXtNlUrzyH5r6jN9ulIgZBpdo');
    expect(playlist).toEqual({
      valid: true,
      embedUrl: 'https://www.youtube-nocookie.com/embed/videoseries?list=PL8dPuuaLjXtNlUrzyH5r6jN9ulIgZBpdo',
      openUrl: 'https://www.youtube.com/playlist?list=PL8dPuuaLjXtNlUrzyH5r6jN9ulIgZBpdo',
    });
  });

  it('rejects empty or non-YouTube URLs', () => {
    expect(parseYouTubeUrl('').valid).toBe(false);
    expect(parseYouTubeUrl('https://example.com/watch?v=jfKfPfyJRdk').valid).toBe(false);
    expect(parseYouTubeUrl('http://www.youtube.com/watch?v=jfKfPfyJRdk').valid).toBe(false);
  });
});
