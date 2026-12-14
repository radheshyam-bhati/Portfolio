import { useEffect, useReducer, useState } from 'react';

const transitions = {
  off: { strip: 'lights' },
  lights: { strip: 'off', mac: 'welcome' },
  welcome: { strip: 'off', mac: 'lights', skip: 'ready', greeted: 'portrait' },
  portrait: { strip: 'off', mac: 'lights', skip: 'ready', revealed: 'ready' },
  ready: { strip: 'off', mac: 'lights' },
};

export function deskTransition(phase, action) {
  return transitions[phase][action] ?? phase;
}

export function useDeskStartup() {
  const [sceneReady, setSceneReady] = useState(false);
  const [phase, dispatch] = useReducer(deskTransition, 'lights');

  useEffect(() => {
    if (!sceneReady || (phase !== 'welcome' && phase !== 'portrait')) return;
    const greeting = phase === 'welcome';
    const timer = window.setTimeout(() => dispatch(greeting ? 'greeted' : 'revealed'), greeting ? 1500 : 1800);
    return () => window.clearTimeout(timer);
  }, [phase, sceneReady]);

  return {
    phase,
    dispatch,
    sceneReady,
    setSceneReady,
    powered: phase !== 'off',
    awake: phase !== 'off' && phase !== 'lights',
  };
}
