import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { CURVE_PARS, curveUniforms } from '../materials/curve'
import { atmo, updateAtmosphere } from './atmosphere'
import { runtime } from './runtime'
import { useGift } from './store'

/** Rechnet die Stimmung jedes Bild neu und färbt den Dunst. Muss vor allem anderen in der Szene stehen. */
export function AtmosphereDriver() {
  const scene = useThree((s) => s.scene)
  useFrame((_, dt) => {
    updateAtmosphere(Math.min(dt, 0.1), useGift.getState().scene !== 'island')
    const fog = scene.fog as THREE.Fog | null
    if (fog) {
      fog.color.copy(atmo.fog)
      fog.near = atmo.fogNear
      fog.far = atmo.fogFar
    }
  }, -2)
  return null
}

/** Himmelskuppel: Verlauf nach Tageszeit, Sterne und Mond in der Nacht, warmes Glühen morgens und abends */
export function SkyDome() {
  const ref = useRef<THREE.Mesh>(null)
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uZenith: { value: atmo.zenith },
          uMiddle: { value: atmo.middle },
          uHorizon: { value: atmo.horizon },
          uSun: { value: atmo.sun },
          uStars: { value: 0 },
          uGlow: { value: 0 },
          uTime: curveUniforms.uTime,
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            gl_Position.z = gl_Position.w; // ganz hinten
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uZenith; uniform vec3 uMiddle; uniform vec3 uHorizon; uniform vec3 uSun;
          uniform float uStars; uniform float uGlow; uniform float uTime;
          varying vec3 vDir;
          float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
          void main() {
            vec3 d = normalize(vDir);
            float h = d.y;
            vec3 c = mix(uHorizon, uMiddle, smoothstep(-0.02, 0.18, h));
            c = mix(c, uZenith, smoothstep(0.18, 0.7, h));
            // warmes Glühen dort, wo die Sonne auf- oder untergeht
            vec3 sunDir = normalize(vec3(-0.62, 0.1, -0.55));
            float g = max(dot(d, sunDir), 0.0);
            c += uSun * (pow(g, 6.0) * 0.28 + pow(g, 60.0) * 0.5) * uGlow;
            if (uStars > 0.01) {
              // Sterne: funkeln leicht, nur über dem Horizont
              vec3 q = d * 85.0;
              vec3 cell = floor(q);
              float n = hash(cell);
              float star = step(0.9962, n) * smoothstep(0.42, 0.08, length(fract(q) - 0.5));
              star *= 0.6 + 0.4 * sin(uTime * (1.5 + n * 3.0) + n * 40.0);
              c += vec3(1.0, 0.97, 0.9) * star * uStars * smoothstep(0.03, 0.3, h);
              // Mond mit weichem Hof
              vec3 moonDir = normalize(vec3(0.45, 0.5, -0.74));
              float m = dot(d, moonDir);
              c = mix(c, vec3(1.0, 0.98, 0.9), smoothstep(0.9988, 0.9992, m) * uStars);
              c += vec3(0.55, 0.62, 0.9) * pow(max(m, 0.0), 90.0) * 0.35 * uStars;
            }
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  )
  useFrame(({ camera }) => {
    ref.current?.position.copy(camera.position)
    material.uniforms.uStars.value = atmo.stars
    material.uniforms.uGlow.value = atmo.glow
  })
  return (
    <mesh ref={ref} material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[500, 32, 16]} />
    </mesh>
  )
}

// ---------------------------------------------------------------- Flocken, Blätter, Tropfen, Glühwürmchen

const BOX = 46
const HEIGHT = 20
type Kind = 'snow' | 'petals' | 'leaves' | 'rain' | 'fireflies'
/** shape: 0 = runde Flocke, 1 = flatterndes Blatt, 2 = Regenstrich, 3 = leuchtender Punkt */
const STYLE: Record<Kind, { count: number; size: number; fall: number; sway: number; spin: number; colors: string[]; shape: number }> = {
  snow: { count: 520, size: 0.09, fall: 0.8, sway: 0.7, spin: 0, colors: ['#ffffff'], shape: 0 },
  petals: { count: 220, size: 0.13, fall: 0.55, sway: 1.6, spin: 2.2, colors: ['#ffb7cf', '#ffd0df', '#fff0f5'], shape: 1 },
  leaves: { count: 180, size: 0.16, fall: 0.7, sway: 1.4, spin: 1.6, colors: ['#f29b38', '#e7663d', '#f2c14e', '#d9532f'], shape: 1 },
  rain: { count: 640, size: 0.26, fall: 15, sway: 0, spin: 0, colors: ['#d6ecff', '#bcdcf7'], shape: 2 },
  fireflies: { count: 70, size: 0.12, fall: 0.02, sway: 2.4, spin: 0, colors: ['#fff3a0', '#e8ff9a'], shape: 3 },
}

function Particles({ kind }: { kind: Kind }) {
  const dpr = useThree((s) => s.viewport.dpr)
  const reduced = useGift((s) => s.settings.reducedMotion)
  const st = STYLE[kind]
  const ref = useRef<THREE.Points>(null)
  const count = Math.round(st.count * (reduced ? 0.35 : 1))
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    const col = new Float32Array(count * 3)
    const c = new THREE.Color()
    for (let i = 0; i < count; i++) {
      pos.set([Math.random(), Math.random(), Math.random()], i * 3)
      seed[i] = Math.random()
      c.set(st.colors[i % st.colors.length])
      col.set([c.r, c.g, c.b], i * 3)
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5)
    const low = kind === 'fireflies'
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: low ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { ...curveUniforms, uAmount: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        ${CURVE_PARS}
        attribute float aSeed;
        attribute vec3 aColor;
        uniform float uAmount; uniform vec3 uCenter; uniform float uScale;
        varying float vAlpha;
        varying float vAngle;
        varying vec3 vColor;
        void main() {
          float fall = uTime * (${st.fall.toFixed(2)} + aSeed * ${(st.fall * 0.6).toFixed(2)});
          float sway = ${st.sway.toFixed(2)};
          vec3 p;
          p.x = uCenter.x + mod(position.x * ${BOX}.0 - uCenter.x + sin(uTime * 0.6 + aSeed * 30.0) * sway, ${BOX}.0) - ${BOX / 2}.0;
          p.z = uCenter.z + mod(position.z * ${BOX}.0 - uCenter.z + cos(uTime * 0.5 + aSeed * 20.0) * sway, ${BOX}.0) - ${BOX / 2}.0;
          ${
            low
              ? // Glühwürmchen schweben knapp über der Wiese
                `p.y = uCenter.y + 0.5 + aSeed * 2.4 + sin(uTime * 0.7 + aSeed * 50.0) * 0.5;`
              : `p.y = uCenter.y + mod(position.y * ${HEIGHT}.0 - fall, ${HEIGHT}.0) - 1.0;`
          }
          vec4 wp = curveWorld(vec4(p, 1.0));
          vec4 mv = viewMatrix * wp;
          gl_Position = projectionMatrix * mv;
          float depth = -mv.z;
          gl_PointSize = uScale * (${st.size.toFixed(3)} + aSeed * 0.08) * 900.0 / max(depth, 1.0);
          vAlpha = uAmount * smoothstep(1.0, 3.0, depth) * (1.0 - smoothstep(30.0, 48.0, depth));
          ${low ? `vAlpha *= 0.35 + 0.65 * smoothstep(-0.2, 0.8, sin(uTime * (1.2 + aSeed * 1.8) + aSeed * 90.0));` : ''}
          vAngle = aSeed * 6.283 + uTime * ${st.spin.toFixed(2)} * (aSeed - 0.5);
          vColor = aColor;
        }`,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        varying float vAngle;
        varying vec3 vColor;
        void main() {
          vec2 q = gl_PointCoord - 0.5;
          float a;
          if (${st.shape} == 0 || ${st.shape} == 3) {
            a = smoothstep(0.5, ${st.shape === 3 ? '0.0' : '0.2'}, length(q));
          } else if (${st.shape} == 2) {
            // Regenstrich, leicht schräg
            a = smoothstep(0.07, 0.02, abs(q.x + q.y * 0.18)) * smoothstep(0.5, 0.3, abs(q.y)) * 0.8;
          } else {
            // gedrehtes Blatt / Blütenblatt, das beim Fallen „flattert“
            float s = sin(vAngle), c = cos(vAngle);
            q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
            q.x *= 1.0 + 0.9 * abs(sin(vAngle * 1.7));
            a = smoothstep(0.5, 0.36, length(q * vec2(1.0, 1.9)));
          }
          a *= vAlpha;
          if (a < 0.01) discard;
          gl_FragColor = vec4(vColor, a * 0.95);
          #include <colorspace_fragment>
        }`,
    })
    return { geometry: g, material: m }
  }, [count, st, kind])

  useFrame(() => {
    const u = material.uniforms
    u.uCenter.value.copy(runtime.player)
    u.uScale.value = dpr
    u.uAmount.value = atmo[kind]
    if (ref.current) ref.current.visible = u.uAmount.value > 0.02
  })

  return <points ref={ref} geometry={geometry} material={material} frustumCulled={false} renderOrder={5} />
}

/** Schnee, Kirschblüten, Herbstlaub, Regen und nachts Glühwürmchen: je nach Jahreszeit, Wetter und Uhrzeit */
export function WeatherParticles() {
  return (
    <>
      <Particles kind="snow" />
      <Particles kind="petals" />
      <Particles kind="leaves" />
      <Particles kind="rain" />
      <Particles kind="fireflies" />
    </>
  )
}
