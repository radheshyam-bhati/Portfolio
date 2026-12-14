import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'framer-motion';
import CustomCursor from './components/CustomCursor';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import MonitorDesktop from './components/MonitorDesktop';
import About from './components/About';
import Skills from './components/Skills';
import Projects from './components/Projects';
import Education from './components/Education';
import Contact from './components/Contact';
import Preloader from './components/Preloader';
import AssistantButton from './components/AssistantButton';
import AssistantModal from './components/AssistantModal';
import ProjectModal from './components/ProjectModal';
import { useProjects } from './hooks/useProjects';
import { fallbackProfile } from './data/portfolioData';
import { useProfile } from './hooks/useProfile';
import { useDeskSound } from './hooks/useDeskSound';
import { useDeskStartup } from './hooks/useDeskStartup';
import { shouldEnable3DHero } from './utils/webglSupport';

function useDeskSupport() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const staticMode = window.matchMedia(
      '(prefers-reduced-motion: reduce), (max-width: 768px), (max-height: 540px), (pointer: coarse) and (max-height: 600px)',
    );
    const update = () => setEnabled(!staticMode.matches && shouldEnable3DHero());
    update();
    staticMode.addEventListener('change', update);
    return () => staticMode.removeEventListener('change', update);
  }, []);
  const disable = useCallback(() => setEnabled(false), []);
  return [enabled, disable];
}

function App() {
  const [enhanced, disableDesk] = useDeskSupport();
  const sound = useDeskSound();
  const startup = useDeskStartup();
  const monitorMode = enhanced && startup.awake;
  const { dispatch } = startup;
  const [isLoading, setIsLoading] = useState(true);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [skill, setSkill] = useState(null);
  const [file, setFile] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [levels, setLevels] = useState({ warm: 68, red: 58 });
  const changeLevel = useCallback((id, value) => {
    if (!Number.isFinite(value)) return;
    setLevels((previous) => ({ ...previous, [id]: Math.max(0, Math.min(value, 100)) }));
  }, []);
  const projectState = useProjects();
  const { profile: liveProfile } = useProfile();
  const profile = liveProfile || fallbackProfile;
  const loading = isLoading && !enhanced;
  const screenRef = useRef(null);
  const contentRef = useRef(null);
  const keyboardRef = useRef(null);
  const lastProjectButton = useRef(null);
  const pendingNavigation = useRef(null);
  const initialHash = useRef(window.location.hash);

  // Restore a direct link after the project grid replaces its loading skeleton.
  useEffect(() => {
    if (!initialHash.current || loading || projectState.loading) return;
    let frame;
    const restore = () => {
      frame = requestAnimationFrame(() => {
        const hash = initialHash.current;
        initialHash.current = '';
        if (monitorMode || window.location.hash !== hash) return;
        const section = document.getElementById(hash.slice(1));
        if (section && contentRef.current?.contains(section)) {
          section.scrollIntoView({ behavior: 'instant' });
        }
      });
    };
    if (document.readyState === 'complete') restore();
    else window.addEventListener('load', restore, { once: true });
    return () => {
      window.removeEventListener('load', restore);
      cancelAnimationFrame(frame);
    };
  }, [loading, monitorMode, projectState.loading]);

  const finishNavigation = useCallback(() => {
    const content = contentRef.current;
    const action = pendingNavigation.current;
    if (!action || !content || screenRef.current?.inert) return;
    pendingNavigation.current = null;
    if (action.keyboard) keyboardRef.current?.show();
    else content.querySelector('.file-window, .desktop-icons a')?.focus({ preventScroll: true });
  }, []);

  const navigate = useCallback((hash, keyboard = false) => {
    if (!monitorMode) return;
    keyboardRef.current?.dismiss();
    setSelectedProject(null);
    setSkill(null);
    setFile(hash.slice(1) || null);
    pendingNavigation.current = { keyboard };
    dispatch('skip');
    requestAnimationFrame(finishNavigation);
  }, [monitorMode, dispatch, finishNavigation]);

  useEffect(() => {
    if (!monitorMode || loading) {
      pendingNavigation.current = null;
      return;
    }
    const sync = () => navigate(window.location.hash);
    if (window.location.hash) sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [monitorMode, loading, navigate]);

  const power = (device) => {
    if (device === 'strip') sound.play('strip');
    if (device === 'mac' && startup.powered && !startup.awake) sound.play('wake');
    pendingNavigation.current = null;
    setFile(null);
    keyboardRef.current?.dismiss();
    setSelectedProject(null);
    if (contentRef.current) contentRef.current.scrollTop = 0;
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname + window.location.search);
    window.scrollTo({ top: 0, behavior: 'instant' });
    dispatch(device);
  };

  const skipIntro = () => {
    if (monitorMode) power('mac');
    window.history.pushState(null, '', '#about');
    requestAnimationFrame(() => {
      const about = document.getElementById('about');
      about?.scrollIntoView({ behavior: 'instant' });
      about?.focus({ preventScroll: true });
    });
  };

  const handleNavigation = (event) => {
    if (!monitorMode || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    event.preventDefault();
    const hash = link.hash;
    if (window.location.hash !== hash) {
      window.history.pushState(null, '', hash || window.location.pathname + window.location.search);
    }
    navigate(hash);
  };

  const openProject = (project, button) => {
    keyboardRef.current?.dismiss();
    lastProjectButton.current = button;
    setSelectedProject(project);
  };

  const closeProject = useCallback(() => {
    setSelectedProject(null);
    requestAnimationFrame(() => (lastProjectButton.current || contentRef.current)?.focus({ preventScroll: true }));
  }, []);
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();

  const progressScale = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  const handlePreloaderComplete = useCallback(() => {
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    if (enhanced) setIsLoading(false);
    if (loading) {
      document.body.style.overflow = 'hidden';

      if (!window.location.hash) {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }
    }

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [loading, enhanced]);

  return (
    <div className="app-container" onClick={handleNavigation}>
      {!enhanced && <AnimatePresence mode="wait">
        {loading && <Preloader key="preloader" onComplete={handlePreloaderComplete} />}
      </AnimatePresence>}

      <CustomCursor />

      <motion.div
        style={{
          scaleX: shouldReduceMotion ? scrollYProgress : progressScale,
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: '#ef4444',
          transformOrigin: '0%',
          zIndex: 99999,
        }}
      />

      <div className="fixed-background" />

      <Navbar />

      {/* Floating assistant */}
      <AssistantButton
        isOpen={assistantOpen}
        onClick={() => setAssistantOpen((prev) => !prev)}
      />
      <AssistantModal
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        onOpenProject={(repoName) => {
          const project = projectState.projects.find((p) => p.repoName === repoName);
          if (project) {
            if (monitorMode) navigate('#projects');
            openProject(project, null);
            setAssistantOpen(false);
          }
        }}
      />

      <main>
        <Hero
          monitorMode={monitorMode}
          fileOpen={Boolean(file)}
          enhanced={enhanced}
          startup={startup}
          sound={sound}
          levels={levels}
          onLevel={changeLevel}
          onPower={power}
          onSkip={skipIntro}
          profile={profile}
          onError={disableDesk}
          screenRef={screenRef}
          onScreenReady={finishNavigation}
          onKeyboard={() => {
            if (!monitorMode) {
              if (window.location.hash !== '#contact') window.history.pushState(null, '', '#contact');
              keyboardRef.current?.show();
            } else if (keyboardRef.current?.activeField()) keyboardRef.current.show();
            else navigate('#contact', true);
          }}
        >
          <div ref={contentRef}>
            {!monitorMode && (
              <>
                <About />
                <Skills />
                <Projects projectState={projectState} onOpen={openProject} />
                <Education />
              </>
            )}
            <MonitorDesktop
              enabled={monitorMode}
              profile={profile}
              file={file}
              skill={skill}
              onSkill={setSkill}
              projects={projectState}
              project={selectedProject}
              onProject={setSelectedProject}
              onNavigate={navigate}
              deskSettings={{
                levels,
                onLevel: changeLevel,
                sound,
                onReturnToNormal: () => power('mac'),
              }}
              onClose={() => {
                keyboardRef.current?.dismiss();
                setFile(null);
                setSelectedProject(null);
                window.history.pushState(null, '', window.location.pathname + window.location.search);
              }}
            >
              <Contact
                profile={profile}
                screenRef={monitorMode ? screenRef : null}
                keyboardRef={enhanced ? keyboardRef : null}
                onType={() => sound.play('key')}
              />
            </MonitorDesktop>
          </div>
          {!monitorMode && selectedProject && (
            <ProjectModal project={selectedProject} onClose={closeProject} />
          )}
        </Hero>
      </main>
    </div>
  );
}

export default App;
