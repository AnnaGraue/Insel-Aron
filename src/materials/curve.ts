import * as THREE from 'three'
import { CURVE } from '../config'

/**
 * „Rolling Log“: Die Welt biegt sich vor der Kamera nach unten weg, wie ein Baumstamm.
 * Die Biegung hängt nur von der Entfernung in Blickrichtung ab (zylindrisch).
 * Alle Materialien teilen sich diese Uniforms; die Kamera aktualisiert sie jedes Bild.
 */
export const curveUniforms = {
  uCurve: { value: CURVE.strength as number },
  uCurveOrigin: { value: new THREE.Vector2() },
  uCurveDir: { value: new THREE.Vector2(0, -1) },
  uCurveStart: { value: CURVE.startOffset as number },
  uTime: { value: 0 },
}

export const CURVE_PARS = /* glsl */ `
uniform float uCurve;
uniform vec2 uCurveOrigin;
uniform vec2 uCurveDir;
uniform float uCurveStart;
uniform float uTime;
vec4 curveWorld(vec4 wp) {
  float d = max(dot(wp.xz - uCurveOrigin, uCurveDir) - uCurveStart, 0.0);
  wp.y -= uCurve * d * d;
  return wp;
}
`

const project = (wind: number, extra = '') => /* glsl */ `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
  mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelMatrix * mvPosition;
${extra}
${
  wind > 0
    ? `{
  // Wind: oben mehr Bewegung als unten
  float h = max(transformed.y, 0.0);
  float gust = 0.6 + 0.4 * sin(uTime * 0.35 + mvPosition.x * 0.02);
  mvPosition.x += sin(uTime * 1.6 + mvPosition.x * 0.35 + mvPosition.z * 0.21) * ${wind.toFixed(4)} * h * h * gust;
  mvPosition.z += cos(uTime * 1.25 + mvPosition.z * 0.31) * ${(wind * 0.6).toFixed(4)} * h * h * gust;
}`
    : ''
}
mvPosition = curveWorld( mvPosition );
mvPosition = viewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;
`

/** weiches Kantenlicht: Formen wirken wie aus Knete */
const RIM = /* glsl */ `
{
  float rim = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
  // auf dunklen Farben zurückhaltender, sonst wirken sie milchig
  outgoingLight += mix(diffuseColor.rgb * 1.6, vec3(1.0, 0.96, 0.88), 0.4) * pow(rim, 3.0) * 0.28;
}
#include <opaque_fragment>
`

/**
 * Jahreszeit für alle Materialien, die sie zeigen sollen:
 * x = Schnee, y = Herbstlaub, z = Frühlingsgrün (je 0…1).
 */
export const seasonUniform = { value: new THREE.Vector4(0, 0, 0, 0) }

/** 'ground' = Wiese und Wege, 'leaf' = Laub und Gras, 'snow' = nur Schnee obenauf (Dächer, Steine, Stege) */
export type SeasonKind = 'ground' | 'leaf' | 'snow'

const seasonCode = (kind: SeasonKind) => /* glsl */ `
#include <normal_fragment_maps>
{
  vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  float top = dot(normal, upV);
  float green = smoothstep(0.02, 0.14, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
  float lum = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
  ${
    kind === 'leaf'
      ? `
  #ifdef USE_COLOR
    float pick = fract(vColor.g * 13.7 + vColor.r * 7.3 + vColor.b * 3.1);
  #else
    float pick = 0.5;
  #endif
  vec3 fall = mix(mix(vec3(0.86, 0.3, 0.08), vec3(0.95, 0.52, 0.1), smoothstep(0.2, 0.5, pick)), vec3(0.96, 0.76, 0.18), smoothstep(0.55, 0.9, pick)) * (0.6 + lum);
  diffuseColor.rgb = mix(diffuseColor.rgb, fall, uSeason.y * green * 0.9);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.9, 1.1, 0.8) + vec3(0.03, 0.05, 0.0), uSeason.z * green);
  float snow = uSeason.x * (0.3 + 0.7 * smoothstep(-0.15, 0.5, top));`
      : kind === 'ground'
        ? `
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.52, 0.16) * (0.7 + lum), uSeason.y * green * 0.42);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.9, 1.1, 0.8) + vec3(0.03, 0.05, 0.0), uSeason.z * green);
  float snow = uSeason.x * mix(0.26, 0.94, green);`
        : `
  float snow = uSeason.x * smoothstep(0.3, 0.75, top) * 0.94;`
  }
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.93, 1.0) * (0.86 + 0.14 * lum), snow);
}
`

export interface CurveExtras {
  /** zeigt die Jahreszeit (siehe seasonUniform) */
  season?: SeasonKind
  /** je Instanz ausblendbar (Attribut aFade 0…1): gepunktet durchsichtig, wenn etwas die Sicht verdeckt */
  fade?: boolean
  /** kachelnde Feinstruktur über die Welt gelegt (R = Wiese, G = Sand und Weg) */
  detail?: THREE.Texture
  /** Kachelgröße der Feinstruktur in Metern */
  detailSize?: number
}

/** Hängt Biegung (und optional Wind, Ausblenden, Feinstruktur) an ein eingebautes three.js-Material. */
export function applyCurve<T extends THREE.Material>(mat: T, wind = 0, extras: CurveExtras = {}): T {
  const isToon = (mat as unknown as { isMeshToonMaterial?: boolean }).isMeshToonMaterial
  const { fade, detail, season } = extras
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, curveUniforms)
    if (season) shader.uniforms.uSeason = seasonUniform
    if (detail) {
      shader.uniforms.uDetail = { value: detail }
      shader.uniforms.uDetailScale = { value: 1 / (extras.detailSize ?? 5) }
    }
    const pars = (fade ? 'attribute float aFade;\nvarying float vFade;\n' : '') + (detail ? 'varying vec2 vWxz;\n' : '')
    const extra = (fade ? 'vFade = aFade;\n' : '') + (detail ? 'vWxz = mvPosition.xz;\n' : '')
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n' + CURVE_PARS + pars)
      .replace('#include <project_vertex>', project(wind, extra))
    if (isToon) shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', RIM)
    if (fade) {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vFade;')
        .replace(
          '#include <clipping_planes_fragment>',
          `#include <clipping_planes_fragment>
          if (vFade > 0.01) {
            // gepunktetes Ausblenden: wirkt auf dem Handy wie echte Transparenz, kostet aber nichts
            float n = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
            if (n < vFade) discard;
          }`,
        )
    }
    if (season && isToon) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uSeason;').replace('#include <normal_fragment_maps>', seasonCode(season))
    }
    if (detail) {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D uDetail;\nuniform float uDetailScale;\nvarying vec2 vWxz;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          {
            vec3 dt = texture2D(uDetail, vWxz * uDetailScale).rgb;
            float meadow = smoothstep(0.02, 0.14, diffuseColor.g - diffuseColor.r);
            diffuseColor.rgb *= 0.62 + 0.76 * mix(dt.g, dt.r, meadow);
          }`,
        )
    }
  }
  mat.customProgramCacheKey = () => `curved-v4-${wind}-${isToon ? 'rim' : ''}-${fade ? 'fade' : ''}-${detail ? 'detail' : ''}-${season ?? ''}`
  return mat
}

/** Dieselbe Biegung auf der CPU (fürs Antippen und Stern-Positionen). */
export function curveDrop(x: number, z: number): number {
  const o = curveUniforms.uCurveOrigin.value
  const d = curveUniforms.uCurveDir.value
  const t = Math.max((x - o.x) * d.x + (z - o.y) * d.y - curveUniforms.uCurveStart.value, 0)
  return curveUniforms.uCurve.value * t * t
}
