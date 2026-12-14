import { Component, createRef, Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'framer-motion';
import { Volume2, VolumeX, Archive, MousePointer2, Briefcase, Power, PlugZap, ArrowDown } from 'lucide-react';
import { portfolioData } from '../data/portfolioData';

const HeroDeskScene = lazy(() => import('./HeroDeskScene'));

class HeroSceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

const MagneticButton = ({ children, className, style, href }) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 150, damping: 15 });
  const springY = useSpring(y, { stiffness: 150, damping: 15 });
  const shouldReduceMotion = useReducedMotion();

  const handleMouseMove = (e) => {
    if (shouldReduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const maxOffset = 8;
    const offsetX = ((e.clientX - centerX) / (rect.width / 2)) * maxOffset;
    const offsetY = ((e.clientY - centerY) / (rect.height / 2)) * maxOffset;
    x.set(offsetX);
    y.set(offsetY);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  const Tag = href ? 'a' : 'button';

  return (
    <motion.div
      style={{ x: shouldReduceMotion ? 0 : springX, y: shouldReduceMotion ? 0 : springY, display: 'inline-block' }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <Tag
        href={href}
        type={href ? undefined : 'button'}
        className={className}
        style={{ ...style, display: 'flex', alignItems: 'center', gap: '8px' }}
      >
        {children}
      </Tag>
    </motion.div>
  );
};

const TypewriterHeroText = ({ firstName, lastName, delayMs = 400 }) => {
  const shouldReduceMotion = useReducedMotion();

  const firstChars = useMemo(() => firstName.split(''), [firstName]);
  const lastChars = useMemo(() => lastName.split(''), [lastName]);

  return (
    <h1 className="hero-name" style={{ fontWeight: '800', lineHeight: 1, marginBottom: '1.5rem', letterSpacing: '-2px' }}>
      <span style={{ display: 'block', minHeight: '1em' }}>
        {firstChars.map((char, index) => (
          <motion.span
            key={index}
            initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 50, rotateX: shouldReduceMotion ? 0 : -90 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{
              duration: 0.8,
              ease: [0.2, 0.65, 0.3, 0.9],
              delay: shouldReduceMotion ? 0 : (delayMs / 1000) + (index * 0.05),
            }}
            style={{ display: 'inline-block', whiteSpace: 'pre' }}
          >
            {char}
          </motion.span>
        ))}
      </span>
      <span style={{ color: 'var(--color-neon-blue)', display: 'block', minHeight: '1em' }}>
        {lastChars.map((char, index) => (
          <motion.span
            key={index}
            initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 50, rotateX: shouldReduceMotion ? 0 : -90 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{
              duration: 0.8,
              ease: [0.2, 0.65, 0.3, 0.9],
              delay: shouldReduceMotion ? 0 : (delayMs / 1000) + ((firstChars.length + index) * 0.05),
            }}
            style={{ display: 'inline-block', whiteSpace: 'pre' }}
          >
            {char}
          </motion.span>
        ))}
      </span>
    </h1>
  );
};

const fallbackAvatar = `${import.meta.env.BASE_URL}hero-fallback.png`;

const StaticAvatarPoster = ({ src, alt }) => (
  <div className="hero-avatar-wrapper">
    <div style={{ position: 'absolute', inset: -10, borderRadius: '50%', background: 'linear-gradient(to right, rgba(239, 68, 68, 0.3), rgba(248, 113, 113, 0.1))', opacity: 0.5, filter: 'blur(12px)' }} />
    <div style={{ padding: '6px', background: 'linear-gradient(135deg, #ef4444, #dc2626)', borderRadius: '50%', position: 'relative', zIndex: 1, boxShadow: '0 0 30px rgba(239, 68, 68, 0.3)' }}>
      <img
        src={src}
        onError={({ currentTarget }) => {
          if (currentTarget.getAttribute('src') !== fallbackAvatar) currentTarget.src = fallbackAvatar;
        }}
        alt={alt}
        className="hero-avatar-img"
      />
    </div>
  </div>
);

const DeskControls = ({ startup, sound, onPower, onSkip }) => {
  const { powered, awake, phase } = startup;
  const hint = {
    off: 'Turn on the power strip to begin',
    lights: 'Scroll for the standard portfolio or start the Mac mini',
    welcome: 'Welcome to Radheshyam’s portfolio',
    portrait: 'Monitor mode',
    ready: 'Open a file on the desktop',
  }[phase];

  return (
    <div className="desk-controls" role="group" aria-label="Desk controls">
      <button type="button" aria-pressed={powered} onClick={() => onPower('strip')}>
        <PlugZap size={16} /> Power strip
      </button>
      <button type="button" aria-pressed={awake} disabled={!powered} onClick={() => onPower('mac')}>
        <Power size={15} /> Mac mini
      </button>
      <button type="button" className="skip-intro" onClick={onSkip}>
        {phase === 'ready' ? 'Skip to page' : 'Skip intro'} <ArrowDown size={14} />
      </button>
      <button
        type="button"
        aria-label="Desk sounds"
        aria-pressed={sound.enabled}
        title={sound.enabled ? 'Mute desk sounds' : 'Enable desk sounds'}
        onPointerDown={(event) => {
          if (document.activeElement?.closest('#contact form')) event.preventDefault();
        }}
        onClick={sound.toggle}
      >
        {sound.enabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
      </button>
      <span role="status" className="desk-hint">{hint}</span>
    </div>
  );
};

const lamps = [
  { id: 'warm', name: 'Warm task lamp', label: 'Warm' },
  { id: 'red', name: 'Red accent lamp', label: 'Red' },
];

function DialTarget({ lamp, target, level, onLevel }) {
  const drag = useRef(null);
  const dragged = useRef(false);

  const start = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragged.current = false;
    drag.current = { x: event.clientX, y: event.clientY, level };
  };

  const adjust = (event) => {
    if (!drag.current) return;
    const offset = event.clientX - drag.current.x + drag.current.y - event.clientY;
    if (Math.abs(offset) < 3 && !dragged.current) return;
    dragged.current = true;
    onLevel(lamp.id, Math.round(drag.current.level + offset));
  };

  return (
    <button
      type="button"
      ref={target}
      className="desk-hotspot dial-target"
      aria-label={`${lamp.name} dial`}
      title={`${lamp.name} · ${level}% · Drag or tap`}
      onPointerDown={start}
      onPointerMove={adjust}
      onLostPointerCapture={() => { drag.current = null; }}
      onClick={(event) => {
        if (!dragged.current || event.detail === 0) onLevel(lamp.id, level === 100 ? 0 : level + 10);
      }}
    />
  );
}

function DrawerHandle({ target, travel, open, moveDrawer }) {
  const gesture = useRef(null);
  const pulled = useRef(false);

  function grab(event) {
    if (!event.isPrimary || event.button !== 0) return;
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    travel.stop();
    pulled.current = false;
    gesture.current = {
      start: event.clientY,
      offset: travel.get(),
      distance: Math.max(40, handle.parentElement.clientWidth * 0.1),
    };
  }

  function slide(event) {
    if (!gesture.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const { start, distance, offset } = gesture.current;
    const delta = event.clientY - start;
    if (!pulled.current && Math.abs(delta) < 3) return;
    pulled.current = true;
    travel.set(Math.max(0, Math.min(1, offset + delta / distance)));
  }

  function release(event) {
    if (!gesture.current || !event.isPrimary) return;
    gesture.current = null;
    moveDrawer(pulled.current && event.type === 'pointerup' ? travel.get() >= 0.5 : open);
  }

  return (
    <button
      type="button"
      ref={target}
      className="desk-hotspot drawer-target"
      aria-label="Drawer handle"
      title="Pull down to open or push up to close"
      aria-expanded={open}
      onPointerDown={grab}
      onPointerMove={slide}
      onPointerUp={release}
      onLostPointerCapture={release}
      onClick={(event) => {
        if (!pulled.current || event.detail === 0) moveDrawer(!open);
      }}
    />
  );
}

function DeskTools({ levels, onLevel, open, onDrawer }) {
  return (
    <div className="desk-tools" role="group" aria-label="Lighting and storage">
      {lamps.map(({ id, label, name }) => (
        <label key={id} className={`dimmer dimmer-${id}`}>
          {label}
          <input
            type="range"
            min="0"
            max="100"
            aria-label={name}
            aria-valuetext={`${levels[id]}%`}
            value={levels[id]}
            onChange={(event) => onLevel(id, event.target.valueAsNumber)}
          />
          <span>{levels[id]}%</span>
        </label>
      ))}
      <button type="button" aria-expanded={open} onClick={onDrawer}>
        <Archive size={15} /> {open ? 'Close drawer' : 'Open drawer'}
      </button>
    </div>
  );
}

const Hero = ({
  monitorMode, fileOpen, enhanced, startup, sound, levels, onLevel, onPower, onSkip, profile, onError,
  screenRef, onKeyboard, onScreenReady, children,
}) => {
  const targets = useMemo(() => ({ handle: createRef(), warm: createRef(), red: createRef() }), []);
  const [open, setOpen] = useState(false);
  const travel = useMotionValue(0);
  const reducedMotion = useReducedMotion();
  const moveDrawer = useCallback((next) => {
    setOpen(next);
    animate(travel, next ? 1 : 0, { duration: reducedMotion ? 0 : 0.28, ease: 'easeOut' });
  }, [travel, reducedMotion]);
  const hardware = useMemo(() => ({ targets, levels, travel }), [targets, levels, travel]);
  const changeLevel = onLevel;
  const stripTarget = useRef(null);
  const macTarget = useRef(null);
  const keyboardTarget = useRef(null);
  const dragOffset = useMotionValue({ x: 0, y: 0 });
  const dragStateRef = useRef({ active: false, startX: 0, startY: 0, baseX: 0, baseY: 0 });

  const { sceneReady } = startup;

  // Use GitHub profile data when available, fall back to hardcoded portfolioData
  const displayName = profile?.name || portfolioData.personalInfo.name;
  const displayAvatar = profile?.avatar || fallbackAvatar;
  const displayLocation = profile?.location || portfolioData.personalInfo.location;
  const displayTagline = profile?.bio || portfolioData.personalInfo.tagline;

  const [firstName, ...lastNameParts] = displayName.split(' ');
  const lastName = lastNameParts.join(' ');

  const { scrollY } = useScroll();
  const ready = monitorMode && startup.phase === 'ready';
  const reveal = useMotionValue(0);
  const progress = useMotionValue(0);
  const [screenOpen, setScreenOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    if (monitorMode && (!ready || fileOpen)) {
      moveDrawer(false);
      return;
    }
    return scrollY.on('change', () => moveDrawer(false));
  }, [open, scrollY, moveDrawer, monitorMode, ready, fileOpen]);

  useLayoutEffect(() => {
    if (!enhanced) return;
    const update = () => {
      let next = reveal.get();
      if (startup.phase === 'lights') {
        // Finish the portrait push before the sticky intro releases.
        next = 0.64 * Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.28)));
      } else if (!monitorMode) {
        next = 0;
      }
      progress.set(next);
      setScreenOpen(ready && next >= 0.91);
    };
    const stopScroll = scrollY.on('change', update);
    const stopReveal = reveal.on('change', update);
    window.addEventListener('resize', update);
    update();
    return () => {
      stopScroll();
      stopReveal();
      window.removeEventListener('resize', update);
    };
  }, [monitorMode, enhanced, startup.phase, ready, progress, scrollY, reveal]);

  useEffect(() => {
    if (!monitorMode || !sceneReady) {
      reveal.set(0);
      dragOffset.set({ x: 0, y: 0 });
      return;
    }
    const target = open ? 0 : ready ? 1 : 0.54;
    const animation = animate(reveal, target, { duration: 0.55, ease: 'easeInOut' });
    return () => animation.stop();
  }, [monitorMode, sceneReady, reveal, dragOffset, ready, open]);

  useLayoutEffect(() => {
    if (ready && sceneReady && screenOpen) onScreenReady();
  }, [ready, sceneReady, screenOpen, onScreenReady]);

  const handleDragStart = useCallback((e) => {
    if (progress.get() >= 0.5) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      baseX: dragOffset.get().x,
      baseY: dragOffset.get().y,
    };
  }, [dragOffset, progress]);

  const handleDragMove = useCallback((e) => {
    if (!dragStateRef.current.active) return;
    const dx = (e.clientX - dragStateRef.current.startX) * 0.003;
    const dy = (e.clientY - dragStateRef.current.startY) * 0.002;
    dragOffset.set({
      x: Math.max(-0.14, Math.min(0.14, dragStateRef.current.baseX + dy)),
      y: Math.max(-0.38, Math.min(0.38, dragStateRef.current.baseY + dx)),
    });
  }, [dragOffset]);

  const handleDragEnd = useCallback(() => {
    dragStateRef.current.active = false;
  }, []);

  const heroTextContent = (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="glass-panel"
        style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '8px 20px', borderRadius: '30px', marginBottom: '2rem', fontSize: '0.8rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--color-text-muted)' }}
      >
        <MousePointer2 size={16} color="var(--color-neon-blue)" />
        {displayLocation}
      </motion.div>

      <TypewriterHeroText firstName={firstName} lastName={lastName} delayMs={400} />

      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2 }}
        style={{ maxWidth: '540px', fontSize: '1.15rem', color: 'var(--color-text-muted)', marginBottom: '3rem', lineHeight: 1.6 }}
      >
        {displayTagline}
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.4 }}
        className="hero-actions"
      >
        <MagneticButton href="#projects" className="btn-primary" style={{ padding: '16px 36px', fontSize: '1.1rem' }}>
          <Briefcase size={20} /> View Work
        </MagneticButton>
        <MagneticButton href="#contact" className="btn-secondary" style={{ padding: '16px 36px', fontSize: '1.1rem' }}>
          Contact Me
        </MagneticButton>
      </motion.div>
    </>
  );

  return (
    <section
      className={enhanced ? (monitorMode ? 'desk-stage hero-scroll-stage' : 'desk-stage standard-stage') : undefined}
      data-phase={startup.phase}
      data-reading={ready && screenOpen}
      data-drawer={open}
    >
      <div className="hero-frame">
        <div className="hero-intro">
          <div className="section hero-layout">
            <div className="hero-content">{heroTextContent}</div>
            <div className="hero-visual">
              {!enhanced && <StaticAvatarPoster src={displayAvatar} alt={displayName} />}
              {enhanced && (
                <div
                  className="hero-canvas-layer"
                  onPointerDown={handleDragStart}
                  onPointerMove={handleDragMove}
                  onLostPointerCapture={handleDragEnd}
                >
                  <HeroSceneErrorBoundary onError={onError}>
                    <Suspense fallback={null}>
                      <HeroDeskScene
                        screenRef={screenRef}
                        keyboardTarget={keyboardTarget}
                        stripTarget={stripTarget}
                        macTarget={macTarget}
                        startup={startup}
                        hardware={hardware}
                        onError={onError}
                        avatarUrl={displayAvatar}
                        fallbackUrl={fallbackAvatar}
                        progress={progress}
                        dragOffset={dragOffset}
                      />
                    </Suspense>
                  </HeroSceneErrorBoundary>
                </div>
              )}
              {enhanced && (
                <>
                  {lamps.map((lamp) => (
                    <DialTarget
                      key={lamp.id}
                      lamp={lamp}
                      target={targets[lamp.id]}
                      level={levels[lamp.id]}
                      onLevel={changeLevel}
                    />
                  ))}
                  <DrawerHandle target={targets.handle} travel={travel} open={open} moveDrawer={moveDrawer} />
                  <button
                    type="button"
                    className="desk-hotspot strip-target"
                    ref={stripTarget}
                    aria-label="Power strip rocker"
                    aria-pressed={startup.powered}
                    onClick={() => onPower('strip')}
                  />
                  <button
                    type="button"
                    className="desk-hotspot mac-target"
                    ref={macTarget}
                    aria-label="Mac mini power button"
                    disabled={!startup.powered}
                    aria-pressed={startup.awake}
                    onClick={() => onPower('mac')}
                  />
                </>
              )}
              {enhanced && (
                <button
                  type="button"
                  className="desk-keyboard-target"
                  ref={keyboardTarget}
                  aria-label="Open contact keyboard"
                  title="Open contact keyboard"
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={onKeyboard}
                />
              )}
            </div>
            {enhanced && (
              <>
                <DeskControls sound={sound} startup={startup} onPower={onPower} onSkip={onSkip} />
                <DeskTools levels={levels} onLevel={changeLevel} open={open} onDrawer={() => moveDrawer(!open)} />
              </>
            )}
          </div>
        </div>
        <div ref={screenRef} className={monitorMode ? 'monitor-screen' : undefined} inert={monitorMode && (!ready || !sceneReady || !screenOpen)}>
          {children}
        </div>
      </div>
    </section>
  );
};

export default Hero;
