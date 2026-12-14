import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

export const SKY = {
  zenith: '#58aef2',
  middle: '#9fd6ff',
  horizon: '#e3f3ff',
  fog: '#e3f3ff',
}

/** Himmelskuppel mit weichem Verlauf; wandert mit der Kamera mit. */
export function Sky() {
  const ref = useRef<THREE.Mesh>(null)
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uZenith: { value: new THREE.Color(SKY.zenith) },
          uMiddle: { value: new THREE.Color(SKY.middle) },
          uHorizon: { value: new THREE.Color(SKY.horizon) },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            gl_Position.z = gl_Position.w; // ganz hinten
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uZenith; uniform vec3 uMiddle; uniform vec3 uHorizon;
          varying vec3 vDir;
          void main() {
            float h = vDir.y;
            vec3 c = mix(uHorizon, uMiddle, smoothstep(-0.02, 0.18, h));
            c = mix(c, uZenith, smoothstep(0.18, 0.7, h));
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  )
  useFrame(({ camera }) => ref.current?.position.copy(camera.position))
  return (
    <mesh ref={ref} material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[500, 32, 16]} />
    </mesh>
  )
}
