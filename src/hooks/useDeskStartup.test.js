import { describe, expect, it } from 'vitest';
import { deskTransition } from './useDeskStartup';

describe('desk startup', () => {
  it('requires main power before the Mac can wake', () => {
    expect(deskTransition('off', 'mac')).toBe('off');
    expect(deskTransition('off', 'skip')).toBe('off');
    expect(deskTransition('off', 'strip')).toBe('lights');
    expect(deskTransition('lights', 'skip')).toBe('lights');
    expect(deskTransition('lights', 'mac')).toBe('welcome');
  });

  it('holds the portrait between the welcome and the portfolio', () => {
    expect(deskTransition('welcome', 'greeted')).toBe('portrait');
    expect(deskTransition('portrait', 'revealed')).toBe('ready');
    expect(deskTransition('ready', 'greeted')).toBe('ready');
  });

  it.each(['welcome', 'portrait', 'ready'])('supports shutdown during %s', (phase) => {
    expect(deskTransition(phase, 'mac')).toBe('lights');
    expect(deskTransition(phase, 'strip')).toBe('off');
    expect(deskTransition(phase, 'skip')).toBe('ready');
  });

  it('ignores delayed boot events after either switch is turned off', () => {
    for (const phase of ['off', 'lights']) {
      expect(deskTransition(phase, 'greeted')).toBe(phase);
      expect(deskTransition(phase, 'revealed')).toBe(phase);
    }
  });
});
