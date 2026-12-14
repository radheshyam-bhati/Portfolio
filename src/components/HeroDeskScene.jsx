/* eslint-disable react/no-unknown-property */
import { createRef, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, extend, useFrame, useThree } from '@react-three/fiber';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';

extend({ RoundedBoxGeometry });

const DESK_BASE_ROT_Y = -0.27;
const MONITOR_Y = 0.4;
const MONITOR_Z = -0.34;
const SCREEN_Z = -0.305;
const PORTRAIT_Z = -0.3;
const SCREEN_WIDTH = 1.86;
const SCREEN_HEIGHT = 1.11;
const BEZEL_WIDTH = 1.92;
const BEZEL_HEIGHT = 1.18;

const ContactShadow = ({ x, z, width, depth }) => (
  <mesh position={[x, -0.409, z]} rotation={[-Math.PI / 2, 0, 0]}>
    <planeGeometry args={[width, depth]} />
    <shaderMaterial
      transparent
      depthWrite={false}
      vertexShader={`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }
      `}
      fragmentShader={`
        varying vec2 vUv;
        void main() {
          float falloff = smoothstep(.15, .5, distance(vUv, vec2(.5)));
          gl_FragColor = vec4(0., 0., 0., .68 * (1. - falloff));
        }
      `}
    />
  </mesh>
);

/**
 * Loads the resolved GitHub/fallback avatar as a WebGL texture.
 * If the remote avatar fails to load (e.g., CORS or network error),
 * automatically falls back to `fallbackUrl` so the monitor is never blank.
 *
 * @param {string} avatarUrl
 * @param {string} fallbackUrl
 * @returns {THREE.Texture|null}
 */
function useMonitorTexture(avatarUrl, fallbackUrl) {
  const [texture, setTexture] = useState(null);

  useEffect(() => {
    let active = true;
    let loadedTex = null;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');

    const loadUrl = (url, allowFallback) => {
      loader.load(
        url,
        (tex) => {
          if (!active) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.needsUpdate = true;
          loadedTex = tex;
          setTexture(tex);
        },
        undefined,
        () => {
          if (!active) return;
          if (allowFallback && fallbackUrl && url !== fallbackUrl) {
            loadUrl(fallbackUrl, false);
          }
        },
      );
    };

    loadUrl(avatarUrl || fallbackUrl, true);

    return () => {
      active = false;
      if (loadedTex) {
        loadedTex.dispose();
      }
    };
  }, [avatarUrl, fallbackUrl]);

  return texture;
}

/**
 * 65% mechanical keyboard with light cream keycaps and muted lavender modifiers.
 */
const KeyboardMesh = ({ keyboardMesh }) => {
  const alphaMeshRef = useRef(null);
  const modMeshRef = useRef(null);

  const { alphaKeys, modKeys } = useMemo(() => {
    const alphas = [];
    const mods = [];
    const rows = 5;
    const cols = 15;
    const startX = -0.44;
    const startZ = -0.105;
    const stepX = 0.062;
    const stepZ = 0.052;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r === 4 && c >= 4 && c <= 9) {
          if (c === 6) {
            alphas.push({ x: -0.02, z: startZ + r * stepZ, sx: 0.31 });
          }
          continue;
        }
        const x = startX + c * stepX;
        const z = startZ + r * stepZ;
        const isMod = c === 0 || c === cols - 1 || r === 4;
        if (isMod) {
          mods.push({ x, z, sx: 0.048 });
        } else {
          alphas.push({ x, z, sx: 0.048 });
        }
      }
    }
    return { alphaKeys: alphas, modKeys: mods };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (alphaMeshRef.current) {
      alphaKeys.forEach((k, i) => {
        dummy.position.set(k.x, 0.022, k.z);
        dummy.scale.set(k.sx, 0.016, 0.042);
        dummy.updateMatrix();
        alphaMeshRef.current.setMatrixAt(i, dummy.matrix);
      });
      alphaMeshRef.current.instanceMatrix.needsUpdate = true;
    }
    if (modMeshRef.current) {
      modKeys.forEach((k, i) => {
        dummy.position.set(k.x, 0.022, k.z);
        dummy.scale.set(k.sx, 0.016, 0.042);
        dummy.updateMatrix();
        modMeshRef.current.setMatrixAt(i, dummy.matrix);
      });
      modMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [alphaKeys, modKeys]);

  return (
    <group ref={keyboardMesh} position={[-0.08, -0.388, 0.29]} rotation={[0.04, 0.02, 0]}>
      {/* Silver/light-grey anodized case */}
      <mesh castShadow receiveShadow>
        <roundedBoxGeometry args={[0.98, 0.032, 0.32, 2, 0.012]} />
        <meshStandardMaterial color="#b4b6be" metalness={0.45} roughness={0.38} />
      </mesh>
      <instancedMesh ref={alphaMeshRef} args={[null, null, alphaKeys.length]}>
        <roundedBoxGeometry args={[1, 1, 1, 2, 0.14]} />
        <meshStandardMaterial color="#ece8e1" roughness={0.55} metalness={0.05} />
      </instancedMesh>
      <instancedMesh ref={modMeshRef} args={[null, null, modKeys.length]}>
        <roundedBoxGeometry args={[1, 1, 1, 2, 0.14]} />
        <meshStandardMaterial color="#968eb2" roughness={0.5} metalness={0.1} />
      </instancedMesh>
    </group>
  );
};

const LampArm = ({ from, to }) => {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  return (
    <mesh position={[from[0] + dx / 2, from[1] + dy / 2, 0]} rotation={[0, 0, -Math.atan2(dx, dy)]} castShadow>
      <roundedBoxGeometry args={[0.035, Math.hypot(dx, dy), 0.045, 2, 0.008]} />
      <meshStandardMaterial color="#b8bcc4" metalness={0.48} roughness={0.32} />
    </mesh>
  );
};

/**
 * Brushed silver architect desk lamp on the left side of the desk.
 */
const ArchitectLamp = ({ bulb, light }) => (
  <group position={[-1.34, -0.41, 0.02]} rotation={[0, 0.32, 0]}>
    {/* Circular base */}
    <mesh position={[0, 0.018, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.19, 0.21, 0.036, 32]} />
      <meshStandardMaterial color="#b2b6be" metalness={0.48} roughness={0.28} />
    </mesh>
    {/* Base stem */}
    <mesh position={[0, 0.06, 0]}>
      <cylinderGeometry args={[0.03, 0.035, 0.06, 16]} />
      <meshStandardMaterial color="#9aa0a8" metalness={0.48} roughness={0.25} />
    </mesh>
    <LampArm from={[0, 0.09]} to={[-0.18, 0.68]} />
    <LampArm from={[-0.18, 0.68]} to={[0.08, 1.12]} />
    {[[0, 0.09], [-0.18, 0.68], [0.08, 1.12]].map(([x, y]) => (
      <group key={y} position={[x, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.042, 0.042, 0.068, 24]} />
          <meshStandardMaterial color="#46434a" metalness={0.4} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.022, 0.022, 0.078, 24]} />
          <meshStandardMaterial color="#d7c6af" metalness={0.5} />
        </mesh>
      </group>
    ))}
    <group position={[0.08, 1.12, 0]} rotation={[0, 0, 0.46]}>
      <group position={[0, -0.15, 0]}>
        <mesh position={[0, 0.09, 0]}>
          <cylinderGeometry args={[0.045, 0.055, 0.1, 20]} />
          <meshStandardMaterial color="#a6abb3" metalness={0.48} roughness={0.25} />
        </mesh>
        <mesh castShadow>
          <cylinderGeometry args={[0.055, 0.18, 0.18, 48, 1, true]} />
          <meshStandardMaterial
            color="#b8bcc4"
            metalness={0.48}
            roughness={0.26}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, -0.102, 0]}>
          <sphereGeometry args={[0.051, 20, 16]} />
          <meshStandardMaterial ref={bulb} color="#fff3d6" emissive="#ffd180" emissiveIntensity={0} />
        </mesh>
        <pointLight ref={light} position={[0, -0.18, 0]} color="#ffe0bb" intensity={0} distance={1.65} />
      </group>
    </group>
  </group>
);

/**
 * Small ceramic pencil cup with pencils.
 */
const PencilCup = () => (
  <group position={[-0.85, -0.41, -0.12]}>
    <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.068, 0.062, 0.18, 24]} />
      <meshStandardMaterial color="#c8c4bc" roughness={0.7} metalness={0.05} />
    </mesh>
    {/* Pencils */}
    {[
      { pos: [-0.015, 0.2, 0.01], rot: [0.12, 0, 0.16], color: '#52525b' },
      { pos: [0.02, 0.21, -0.01], rot: [-0.1, 0, -0.14], color: '#78716c' },
      { pos: [0, 0.19, 0.02], rot: [0.18, 0, -0.05], color: '#3f3f46' },
    ].map((p, i) => (
      <mesh key={i} position={p.pos} rotation={p.rot}>
        <cylinderGeometry args={[0.007, 0.007, 0.22, 8]} />
        <meshStandardMaterial color={p.color} roughness={0.6} />
      </mesh>
    ))}
  </group>
);

/**
 * Glowing crimson cylindrical ambient lamp on the right side of the desk.
 */
const CrimsonLamp = ({ bulb, light }) => (
  <group position={[1.32, -0.41, -0.16]}>
    {/* Dark base */}
    <mesh position={[0, 0.015, 0]}>
      <cylinderGeometry args={[0.105, 0.105, 0.03, 28]} />
      <meshStandardMaterial color="#18181b" metalness={0.6} roughness={0.35} />
    </mesh>
    {/* Glowing red glass cylinder */}
    <mesh position={[0, 0.18, 0]}>
      <cylinderGeometry args={[0.095, 0.095, 0.3, 28]} />
      <meshStandardMaterial
        ref={bulb}
        color="#67383c"
        emissive="#ff3939"
        emissiveIntensity={0}
        roughness={0.2}
        metalness={0.1}
      />
    </mesh>
    {/* Dark top cap */}
    <mesh position={[0, 0.335, 0]}>
      <cylinderGeometry args={[0.098, 0.098, 0.018, 28]} />
      <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.3} />
    </mesh>
    <pointLight ref={light} position={[0, 0.2, 0.15]} color="#ef4444" intensity={0} distance={3.5} decay={2} />
  </group>
);

function Cable({ points }) {
  const path = useMemo(() => new THREE.CatmullRomCurve3(
    points.map((point) => new THREE.Vector3(...point)),
  ), [points]);
  return (
    <mesh castShadow>
      <tubeGeometry args={[path, 44, 0.009, 8, false]} />
      <meshStandardMaterial color="#212124" roughness={0.78} />
    </mesh>
  );
}

const lampCord = [
  [-1.16, -0.22, 0.4], [-1.18, -0.2, 0.32], [-1.28, -0.31, 0.27],
  [-1.46, -0.398, 0.24], [-1.52, -0.398, 0.12], [-1.49, -0.39, 0.03],
];
const computerCord = [
  [-0.96, -0.22, 0.4], [-0.96, -0.2, 0.32], [-1, -0.35, 0.19],
  [-1, -0.398, 0.04], [-0.7, -0.398, -0.13], [-0.5, -0.398, -0.48],
  [0.12, -0.398, -0.6], [0.86, -0.398, -0.5], [1.04, -0.34, 0.04],
];
const supplyCord = [
  [-1.52, -0.36, 0.4], [-1.59, -0.37, 0.39], [-1.67, -0.47, 0.3],
  [-1.66, -0.59, -0.04], [-1.56, -0.62, -0.27], [-1.29, -0.61, -0.29],
];

function PowerStrip({ powered, rocker }) {
  return (
    <>
      <Cable points={supplyCord} />
      <Cable points={lampCord} />
      <Cable points={computerCord} />
      <group position={[-1.1, -0.355, 0.4]}>
        <mesh castShadow receiveShadow>
          <roundedBoxGeometry args={[0.87, 0.11, 0.204, 3, 0.035]} />
          <meshStandardMaterial color="#d3cfc7" roughness={0.57} />
        </mesh>
        {[-0.06, 0.14, 0.34].map((x, index) => (
          <group key={x} position={[x, 0.055, 0]}>
            <mesh>
              <cylinderGeometry args={[0.078, 0.078, 0.004, 32]} />
              <meshStandardMaterial color="#968f88" />
            </mesh>
            {index < 2 ? (
              <mesh position={[0, 0.037, 0]} castShadow>
                <roundedBoxGeometry args={[0.127, 0.084, 0.127, 3, 0.025]} />
                <meshStandardMaterial color="#2b2c30" roughness={0.64} />
              </mesh>
            ) : (
              [[0, -0.035], [-0.034, 0.025], [0.034, 0.025]].map(([dx, z]) => (
                <mesh key={dx} position={[dx, 0.003, z]}>
                  <cylinderGeometry args={[0.013, 0.013, 0.004, 12]} />
                  <meshBasicMaterial color="#201f22" />
                </mesh>
              ))
            )}
          </group>
        ))}
        <group position={[-0.317, 0.054, 0.01]} rotation={[0.32, 0, 0]}>
          <mesh>
            <roundedBoxGeometry args={[0.171, 0.037, 0.155, 2, 0.014]} />
            <meshStandardMaterial color="#292628" />
          </mesh>
          <group ref={rocker} position={[0, 0.025, 0]} rotation={[powered ? -0.19 : 0.19, 0, 0]}>
            <mesh>
              <roundedBoxGeometry args={[0.143, 0.04, 0.126, 2, 0.012]} />
              <meshStandardMaterial color="#bc2626" emissive="#ec3016" emissiveIntensity={powered ? 0.75 : 0} />
            </mesh>
            <mesh position={[0, 0.021, -0.022]}>
              <boxGeometry args={[0.009, 0.002, 0.035]} />
              <meshBasicMaterial color="#fff6e5" />
            </mesh>
          </group>
        </group>
        <mesh position={[-0.196, 0.056, 0.03]}>
          <sphereGeometry args={[0.012, 12, 8]} />
          <meshBasicMaterial color={powered ? '#99ffb9' : '#494046'} toneMapped={false} />
        </mesh>
      </group>
    </>
  );
}

function MacMini({ awake, button }) {
  return (
    <group position={[1.064, -0.41, 0.264]} rotation={[0, -0.09, 0]}>
      <mesh position={[0, 0.019, 0]} castShadow>
        <cylinderGeometry args={[0.225, 0.204, 0.038, 48]} />
        <meshStandardMaterial color="#202126" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.104, 0]} castShadow receiveShadow>
        <roundedBoxGeometry args={[0.526, 0.156, 0.526, 5, 0.055]} />
        <meshStandardMaterial color="#d4d6d8" metalness={0.55} roughness={0.36} />
      </mesh>
      {[-0.168, -0.09].map((x) => (
        <mesh key={x} position={[x, 0.103, 0.263]}>
          <roundedBoxGeometry args={[0.053, 0.017, 0.006, 2, 0.005]} />
          <meshStandardMaterial color="#16171a" />
        </mesh>
      ))}
      {Array.from({ length: 9 }, (_, index) => (
        <mesh key={index} position={[-0.263, 0.088, -0.162 + index * 0.023]}>
          <roundedBoxGeometry args={[0.005, 0.035, 0.01, 1, 0.003]} />
          <meshStandardMaterial color="#34353b" />
        </mesh>
      ))}
      <mesh position={[0.054, 0.106, 0.264]}>
        <sphereGeometry args={[0.009, 14, 10]} />
        <meshBasicMaterial color={awake ? '#ffffff' : '#505157'} toneMapped={false} />
      </mesh>
      <group ref={button} position={[0.159, 0.105, 0.264]}>
        <mesh>
          <circleGeometry args={[0.039, 32]} />
          <meshStandardMaterial color="#45464a" />
        </mesh>
        <mesh position={[0, 0, 0.002]} rotation={[0, 0, 2.07]}>
          <torusGeometry args={[0.021, 0.0035, 8, 30, Math.PI * 1.68]} />
          <meshBasicMaterial color={awake ? '#b7ffdc' : '#e1e3e6'} />
        </mesh>
        <mesh position={[0, 0.016, 0.003]}>
          <boxGeometry args={[0.006, 0.023, 0.003]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      </group>
    </group>
  );
}

function WelcomeScreen() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 600;
    const context = canvas.getContext('2d');
    context.textAlign = 'center';
    context.fillStyle = '#ff6969';
    context.font = '500 55px system-ui';
    context.fillText('Welcome to', 512, 255);
    context.fillStyle = '#f7f6f5';
    context.font = 'bold 62px system-ui';
    context.fillText('Radheshyam’s portfolio', 512, 348);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={[0.16, MONITOR_Y, PORTRAIT_Z]}>
      <planeGeometry args={[SCREEN_WIDTH, SCREEN_HEIGHT]} />
      <meshBasicMaterial map={texture} transparent toneMapped={false} />
    </mesh>
  );
}

function DimmerDial({ anchor, x, level, color }) {
  return (
    <group ref={anchor} position={[x, -0.498, 0.684]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.076, 0.06, 36]} />
        <meshStandardMaterial color="#29282c" roughness={0.55} />
      </mesh>
      <group rotation={[0, 0, (0.5 - level / 100) * Math.PI * 1.5]}>
        <mesh position={[0, 0, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.058, 0.063, 0.044, 36]} />
          <meshStandardMaterial color="#b8b5ae" metalness={0.56} roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.032, 0.069]}>
          <boxGeometry args={[0.014, 0.046, 0.004]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function Drawer({ travel, handle, tray }) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => travel.on('change', () => invalidate()), [travel, invalidate]);

  useFrame(() => {
    tray.current.position.z = travel.get() * 0.89;
  });

  return (
    <group position={[-0.62, 0, 0]}>
      {[-0.675, 0.675].map((x) => (
        <mesh key={x} position={[x, 0, 0]} receiveShadow>
          <roundedBoxGeometry args={[0.03, 0.28, 1.1, 2, 0.008]} />
          <meshStandardMaterial color="#343438" />
        </mesh>
      ))}
      <mesh position={[0, -0.133, 0]} receiveShadow>
        <boxGeometry args={[1.35, 0.018, 1.1]} />
        <meshStandardMaterial color="#25252a" />
      </mesh>
      <group ref={tray}>
        <mesh position={[0, -0.099, 0.035]} receiveShadow castShadow>
          <roundedBoxGeometry args={[1.29, 0.034, 1.02, 2, 0.009]} />
          <meshStandardMaterial color="#796250" roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.078, 0.048]} receiveShadow>
          <boxGeometry args={[1.2, 0.011, 0.96]} />
          <meshStandardMaterial color="#51525b" roughness={0.98} />
        </mesh>
        {[-0.624, 0.624].map((x) => (
          <mesh key={x} position={[x, -0.004, 0.035]} castShadow receiveShadow>
            <roundedBoxGeometry args={[0.041, 0.19, 1.02, 2, 0.009]} />
            <meshStandardMaterial color="#ad9077" roughness={0.64} />
          </mesh>
        ))}
        <mesh position={[0, -0.004, -0.456]} castShadow>
          <roundedBoxGeometry args={[1.21, 0.19, 0.038, 2, 0.008]} />
          <meshStandardMaterial color="#937761" />
        </mesh>
        <mesh position={[0, 0, 0.558]} castShadow receiveShadow>
          <roundedBoxGeometry args={[1.34, 0.245, 0.035, 2, 0.014]} />
          <meshStandardMaterial color="#49444a" roughness={0.48} />
        </mesh>
        <mesh ref={handle} position={[0, 0.04, 0.604]} castShadow>
          <roundedBoxGeometry args={[0.43, 0.038, 0.066, 2, 0.014]} />
          <meshStandardMaterial color="#dfcdb9" metalness={0.55} roughness={0.36} />
        </mesh>
      </group>
    </group>
  );
}

function DeskLights({ powered, levels }) {
  const key = useRef(null);
  const warm = useRef(null);
  const red = useRef(null);
  const bulb = useRef(null);
  const diffuser = useRef(null);
  const intensity = useRef({ main: 0, warm: 0, red: 0 });
  const targets = { main: 1, warm: levels.warm / 100, red: levels.red / 100 };

  useFrame(({ invalidate }, delta) => {
    const current = intensity.current;
    let fading = false;
    for (const channel in targets) {
      const target = powered ? targets[channel] : 0;
      const next = THREE.MathUtils.damp(current[channel], target, 12, Math.min(delta, 0.05));
      current[channel] = Math.abs(next - target) < 0.002 ? target : next;
      if (current[channel] !== target) fading = true;
    }
    key.current.intensity = 0.86 + 1.06 * current.main;
    warm.current.intensity = 2.4 * current.warm;
    red.current.intensity = 0.44 * current.red;
    bulb.current.emissiveIntensity = 2.65 * current.warm;
    diffuser.current.emissiveIntensity = 1.85 * current.red;
    if (fading) invalidate();
  });

  return (
    <>
      <directionalLight ref={key} position={[-2.5, 4.5, 4]} intensity={0.86} castShadow shadow-radius={5} shadow-normalBias={0.004} shadow-mapSize={[1024, 1024]} shadow-camera-zoom={4} />
      <ArchitectLamp bulb={bulb} light={warm} />
      <CrimsonLamp bulb={diffuser} light={red} />
    </>
  );
}

const DeskAssembly = ({ monitorTexture, progress, dragOffset, keyboardMesh, rocker, button, startup, hardware, parts }) => {
  const { phase, powered, awake } = startup;
  const groupRef = useRef(null);
  const portrait = useRef(null);

  useFrame(() => {
    const scroll = progress.get();
    const rotation = 1 - THREE.MathUtils.smoothstep(scroll, 0, 0.75);
    const { x, y } = dragOffset.get();
    groupRef.current.rotation.set(x * rotation, (DESK_BASE_ROT_Y + y) * rotation, 0);
    if (portrait.current) {
      portrait.current.opacity = 1 - 0.72 * THREE.MathUtils.smoothstep(scroll, 0.82, 1);
    }
  });

  return (
    <group ref={groupRef}>
      <ContactShadow x={0.16} z={-0.32} width={0.98} depth={0.68} />
      <ContactShadow x={-1.34} z={0.02} width={0.68} depth={0.64} />
      <ContactShadow x={-0.08} z={0.29} width={1.56} depth={0.59} />
      <ContactShadow x={0.56} z={0.29} width={0.32} depth={0.41} />
      <ContactShadow x={1.28} z={-0.02} width={0.46} depth={0.38} />
      <ContactShadow x={1.064} z={0.26} width={0.86} depth={0.8} />
      <ContactShadow x={-1.1} z={0.4} width={1.12} depth={0.39} />
      {/* Floating Desk Tabletop */}
      <mesh position={[0, -0.46, 0]} receiveShadow castShadow>
        <roundedBoxGeometry args={[3.24, 0.1, 1.38, 2, 0.03]} />
        <meshStandardMaterial color="#756760" metalness={0.35} roughness={0.42} />
      </mesh>

      {/* Under-desk Storage Console (left drawer + right open cubbies) */}
      <group position={[0, -0.65, -0.06]}>
        <Drawer travel={hardware.travel} handle={parts.handle} tray={parts.tray} />
        {/* Right open cubby frame: top/bottom/back/dividers */}
        <mesh position={[0.72, -0.125, 0]}>
          <roundedBoxGeometry args={[1.3, 0.03, 1.1, 2, 0.012]} />
          <meshStandardMaterial color="#36383e" metalness={0.3} roughness={0.5} />
        </mesh>
        <mesh position={[0.72, 0, -0.53]}>
          <roundedBoxGeometry args={[1.3, 0.28, 0.04, 2, 0.012]} />
          <meshStandardMaterial color="#25262a" metalness={0.25} roughness={0.6} />
        </mesh>
        <mesh position={[0.72, 0, 0]}>
          <roundedBoxGeometry args={[0.03, 0.26, 1.08, 2, 0.012]} />
          <meshStandardMaterial color="#36383e" metalness={0.3} roughness={0.5} />
        </mesh>
        <mesh position={[1.35, 0, 0]}>
          <roundedBoxGeometry args={[0.035, 0.28, 1.1, 2, 0.012]} />
          <meshStandardMaterial color="#45474e" metalness={0.35} roughness={0.45} />
        </mesh>
        {/* 2 stacked books inside right cubby */}
        <mesh position={[1.04, -0.085, 0.14]}>
          <roundedBoxGeometry args={[0.42, 0.04, 0.56, 2, 0.012]} />
          <meshStandardMaterial color="#b4b0a8" roughness={0.7} />
        </mesh>
        <mesh position={[1.04, -0.04, 0.14]}>
          <roundedBoxGeometry args={[0.38, 0.038, 0.52, 2, 0.012]} />
          <meshStandardMaterial color="#d0ccc4" roughness={0.7} />
        </mesh>
      </group>

      {/* iMac-style Aluminum Monitor Stand */}
      <mesh position={[0.16, -0.399, -0.34]} receiveShadow castShadow>
        <roundedBoxGeometry args={[0.56, 0.022, 0.36, 2, 0.012]} />
        <meshStandardMaterial color="#b2b6be" metalness={0.48} roughness={0.25} />
      </mesh>
      <mesh position={[0.16, -0.16, -0.39]} rotation={[0.12, 0, 0]} castShadow>
        <roundedBoxGeometry args={[0.18, 0.48, 0.035, 2, 0.012]} />
        <meshStandardMaterial color="#a6abb3" metalness={0.48} roughness={0.25} />
      </mesh>

      {/* Monitor Silver Outer Frame */}
      <mesh position={[0.16, MONITOR_Y, MONITOR_Z]} castShadow receiveShadow>
        <roundedBoxGeometry args={[BEZEL_WIDTH, BEZEL_HEIGHT, 0.064, 2, 0.03]} />
        <meshStandardMaterial color="#b8bcc4" metalness={0.48} roughness={0.26} />
      </mesh>

      {/* Monitor Dark Screen Backing */}
      <mesh position={[0.16, MONITOR_Y, SCREEN_Z]}>
        <roundedBoxGeometry args={[SCREEN_WIDTH, SCREEN_HEIGHT, 0.008, 2, 0.004]} />
        <meshBasicMaterial color={powered ? '#14151b' : '#090a0c'} toneMapped={false} />
      </mesh>
      {phase === 'welcome' && <WelcomeScreen />}
      {powered && phase !== 'welcome' && monitorTexture && (
        <mesh position={[0.16, MONITOR_Y, PORTRAIT_Z]}>
          <planeGeometry args={[1.04, 1.04]} />
          <meshBasicMaterial ref={portrait} map={monitorTexture} transparent toneMapped={false} />
        </mesh>
      )}

      {/* Mechanical Keyboard */}
      <KeyboardMesh keyboardMesh={keyboardMesh} />

      {/* White Wireless Mouse */}
      <mesh position={[0.56, -0.389, 0.29]} scale={[0.075, 0.032, 0.125]} castShadow>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color="#e4e4e7" roughness={0.35} metalness={0.1} />
      </mesh>

      <MacMini button={button} awake={awake} />
      <PowerStrip rocker={rocker} powered={powered} />
      <PencilCup />
      <DimmerDial anchor={parts.warm} x={-1.455} level={hardware.levels.warm} color="#ffb347" />
      <DimmerDial anchor={parts.red} x={1.465} level={hardware.levels.red} color="#e83339" />
      <DeskLights powered={powered} levels={hardware.levels} />
    </group>
  );
};

const CameraRig = ({
  progress, dragOffset, screenRef, keyboardMesh, keyboardTarget,
  rocker, stripTarget, button, macTarget, parts, hardware,
}) => {
  const point = useMemo(() => new THREE.Vector3(), []);
  const placeControl = (mesh, target, camera) => {
    if (!mesh.current || !target.current) return;
    mesh.current.getWorldPosition(point).project(camera);
    target.current.style.left = `${(1 + point.x) * 50}%`;
    target.current.style.top = `${(1 - point.y) * 50}%`;
    target.current.hidden = Math.abs(point.x) > 0.97 || Math.abs(point.y) > 0.96;
  };
  const bounds = useMemo(() => new THREE.Box3(
    new THREE.Vector3(-0.49, -0.016, -0.16),
    new THREE.Vector3(0.49, 0.032, 0.16),
  ), []);
  const projection = useMemo(() => new THREE.Matrix4(), []);
  const projected = useMemo(() => new THREE.Box3(), []);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const stopScroll = progress.on('change', () => invalidate());
    const stopDrag = dragOffset.on('change', () => invalidate());
    return () => {
      stopScroll();
      stopDrag();
    };
  }, [progress, dragOffset, invalidate]);

  useFrame(({ camera, size }) => {
    const push = THREE.MathUtils.smoothstep(progress.get(), 0, 0.82);
    // Fit both axes of the perspective frustum, accounting for the near desk edge.
    const halfSlope = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const fit = (width, height) => Math.max(width / camera.aspect, height) / (2 * halfSlope);
    const start = fit(3.82, 2.52) + 0.72;
    // Leave room for the keyboard below the bezel on short laptop screens.
    const bezelHeight = Math.min(size.height * 0.76, size.height - 314);
    const end = fit(BEZEL_WIDTH / 0.84, BEZEL_HEIGHT * size.height / bezelHeight) + 0.032;
    // Leave additional room for the extended drawer without moving the monitor view.
    const extension = parts.tray.current.position.z * (1 - push);
    const distance = THREE.MathUtils.lerp(start, end, push) + 0.55 * extension;
    const pitch = 0.29 * (1 - push) + 0.115 * extension;
    const x = 0.16 * push;
    const y = THREE.MathUtils.lerp(0.09, MONITOR_Y, push);
    const z = MONITOR_Z * push;
    camera.position.set(x, y + distance * Math.sin(pitch), z + distance * Math.cos(pitch));
    camera.lookAt(x, y, z);

    // The HTML controls only appear once the screen faces the camera squarely.
    const pixelsPerUnit = size.height / (2 * halfSlope * (end + MONITOR_Z - SCREEN_Z));
    const screen = screenRef.current;
    if (screen) {
      const fade = THREE.MathUtils.smoothstep(progress.get(), 0.84, 0.98);
      screen.style.setProperty('--slot-width', `${size.width}px`);
      screen.style.setProperty('--screen-width', `${SCREEN_WIDTH * pixelsPerUnit}px`);
      screen.style.setProperty('--screen-height', `${SCREEN_HEIGHT * pixelsPerUnit}px`);
      screen.style.setProperty('--fade', fade);
    }

    // Project the actual key bed, including the desk's rotation during the intro.
    camera.updateMatrixWorld();
    placeControl(rocker, stripTarget, camera);
    placeControl(button, macTarget, camera);
    placeControl(parts.handle, hardware.targets.handle, camera);
    placeControl(parts.warm, hardware.targets.warm, camera);
    placeControl(parts.red, hardware.targets.red, camera);
    const target = keyboardTarget.current;
    if (target && keyboardMesh.current) {
      keyboardMesh.current.updateWorldMatrix(true, false);
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
        .multiply(keyboardMesh.current.matrixWorld);
      const { min, max } = projected.copy(bounds).applyMatrix4(projection);
      target.style.left = `${(1 + min.x) * 50}%`;
      target.style.top = `${(1 - max.y) * 50}%`;
      target.style.width = `${(max.x - min.x) * 50}%`;
      target.style.height = `${(max.y - min.y) * 50}%`;
    }
  });

  return null;
};

const SceneContent = ({
  avatarUrl, fallbackUrl, progress, dragOffset,
  screenRef, keyboardTarget, stripTarget, macTarget, startup, hardware, onError,
}) => {
  const parts = useMemo(() => ({
    handle: createRef(), tray: createRef(), warm: createRef(), red: createRef(),
  }), []);
  const rocker = useRef(null);
  const button = useRef(null);
  const keyboardMesh = useRef(null);
  const canvas = useThree((state) => state.gl.domElement);
  useEffect(() => {
    canvas.addEventListener('webglcontextlost', onError);
    return () => canvas.removeEventListener('webglcontextlost', onError);
  }, [canvas, onError]);
  const monitorTexture = useMonitorTexture(avatarUrl, fallbackUrl);

  const { setSceneReady } = startup;
  useEffect(() => {
    setSceneReady(true);
    return () => setSceneReady(false);
  }, [setSceneReady]);

  return (
    <>
      <hemisphereLight intensity={1.18} groundColor="#8c7880" />
      <directionalLight position={[3, 2, -3]} intensity={1.65} color="#f2e3dc" />
      <DeskAssembly
        parts={parts}
        hardware={hardware}
        startup={startup}
        rocker={rocker}
        button={button}
        keyboardMesh={keyboardMesh}
        monitorTexture={monitorTexture}
        progress={progress}
        dragOffset={dragOffset}
      />
      <CameraRig
        parts={parts}
        hardware={hardware}
        rocker={rocker}
        button={button}
        stripTarget={stripTarget}
        macTarget={macTarget}
        screenRef={screenRef}
        progress={progress}
        dragOffset={dragOffset}
        keyboardMesh={keyboardMesh}
        keyboardTarget={keyboardTarget}
      />
    </>
  );
};

const HeroDeskScene = (props) => (
  <Canvas
    aria-hidden="true"
    frameloop="demand"
    shadows
    dpr={[1, 2]}
    camera={{ fov: 42, near: 0.1, far: 30 }}
    gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
    style={{ pointerEvents: 'none' }}
  >
    <SceneContent {...props} />
  </Canvas>
);

export default HeroDeskScene;
