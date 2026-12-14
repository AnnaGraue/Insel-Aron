import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { PALETTE } from "../config";
import { flat, toon } from "../materials/toon";
import { StaticMerge } from "../scene/StaticMerge";
import { boardTex, brickTex, plasterTex, shingleTex, stoneTex } from "./textures";

/** Netz aus Vierecken und Dreiecken mit Textur-Koordinaten in Metern (geteilt durch die Kachelgröße) */
class Faces {
  pos: number[] = [];
  uv: number[] = [];
  constructor(private tile: number) {}
  quad(
    a: number[],
    b: number[],
    c: number[],
    d: number[],
    w: number,
    h: number,
    u0 = 0,
  ) {
    const t = this.tile;
    this.pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    this.uv.push(
      u0 / t,
      0,
      (u0 + w) / t,
      0,
      (u0 + w) / t,
      h / t,
      u0 / t,
      0,
      (u0 + w) / t,
      h / t,
      u0 / t,
      h / t,
    );
  }
  tri(a: number[], b: number[], c: number[], w: number, h: number, v0 = 0) {
    const t = this.tile;
    this.pos.push(...a, ...b, ...c);
    this.uv.push(0, v0 / t, w / t, v0 / t, w / 2 / t, (v0 + h) / t);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    return g;
  }
}

interface Shell {
  /** Länge entlang des Firsts, Tiefe quer dazu */
  len: number;
  dep: number;
  y0: number;
  y1: number;
  roofH: number;
  over: number;
}

function wallsGeo({ len, dep, y0, y1, roofH }: Shell) {
  const f = new Faces(1.25);
  const hx = len / 2;
  const hz = dep / 2;
  const h = y1 - y0;
  f.quad([-hx, y0, hz], [hx, y0, hz], [hx, y1, hz], [-hx, y1, hz], len, h);
  f.quad(
    [hx, y0, -hz],
    [-hx, y0, -hz],
    [-hx, y1, -hz],
    [hx, y1, -hz],
    len,
    h,
    0.4,
  );
  f.quad([hx, y0, hz], [hx, y0, -hz], [hx, y1, -hz], [hx, y1, hz], dep, h, 0.7);
  f.quad(
    [-hx, y0, -hz],
    [-hx, y0, hz],
    [-hx, y1, hz],
    [-hx, y1, -hz],
    dep,
    h,
    0.2,
  );
  f.tri([hx, y1, hz], [hx, y1, -hz], [hx, y1 + roofH, 0], dep, roofH, h);
  f.tri([-hx, y1, -hz], [-hx, y1, hz], [-hx, y1 + roofH, 0], dep, roofH, h);
  return f.build();
}

function roofGeo({ len, dep, y1, roofH, over }: Shell) {
  const f = new Faces(1.5);
  const L = len / 2 + over;
  const hz = dep / 2;
  const zE = hz + over;
  const yE = y1 - (over * roofH) / hz + 0.03;
  const yR = y1 + roofH + 0.03;
  const slope = Math.hypot(zE, yR - yE);
  f.quad([-L, yE, zE], [L, yE, zE], [L, yR, 0], [-L, yR, 0], L * 2, slope);
  f.quad(
    [L, yE, -zE],
    [-L, yE, -zE],
    [-L, yR, 0],
    [L, yR, 0],
    L * 2,
    slope,
    0.37,
  );
  return {
    geo: f.build(),
    L,
    zE,
    yE,
    yR,
    slope,
    angle: Math.atan2(yR - yE, zE),
  };
}

function baseGeo(w: number, h: number, d: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.getAttribute("uv");
  const t = 1.1;
  // Reihenfolge der Seiten: +x, -x, +y, -y, +z, -z (je 4 Ecken)
  const size = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  for (let i = 0; i < uv.count; i++) {
    const [a, b] = size[Math.floor(i / 4)];
    uv.setXY(i, (uv.getX(i) * a) / t, (uv.getY(i) * b) / t);
  }
  return g;
}

function Window({
  accent,
  shutters = true,
  box = true,
  w = 1.05,
  h = 1.05,
}: {
  accent: string;
  shutters?: boolean;
  box?: boolean;
  w?: number;
  h?: number;
}) {
  const white = toon("#fffaf0");
  const shutter = toon(accent);
  const leaf = toon("#5fae55");
  return (
    <group>
      <mesh material={white}>
        <boxGeometry args={[w + 0.2, h + 0.2, 0.16]} />
      </mesh>
      <mesh material={flat("#ffe7a6")} position-z={0.085}>
        <planeGeometry args={[w - 0.06, h - 0.06]} />
      </mesh>
      {/* Vorhang-Andeutung und Spiegelung */}
      <mesh
        material={flat("#fff6d8")}
        position={[-w * 0.2, h * 0.12, 0.088]}
        rotation-z={0.5}
      >
        <planeGeometry args={[0.12, h * 0.7]} />
      </mesh>
      <mesh material={white} position-z={0.1}>
        <boxGeometry args={[0.07, h, 0.03]} />
      </mesh>
      <mesh material={white} position-z={0.1}>
        <boxGeometry args={[w, 0.07, 0.03]} />
      </mesh>
      {shutters &&
        [-1, 1].map((sd) => (
          <group key={sd} position={[sd * (w / 2 + 0.36), 0, 0.03]}>
            <mesh material={shutter}>
              <boxGeometry args={[0.46, h + 0.16, 0.08]} />
            </mesh>
            {[-0.3, -0.1, 0.1, 0.3].map((y) => (
              <mesh
                key={y}
                material={shutter}
                position={[0, y * h, 0.05]}
                rotation-x={0.5}
              >
                <boxGeometry args={[0.34, 0.1, 0.03]} />
              </mesh>
            ))}
          </group>
        ))}
      <mesh position={[0, -h / 2 - 0.12, 0.08]} material={white}>
        <boxGeometry args={[w + 0.34, 0.1, 0.26]} />
      </mesh>
      {box && (
        <group position={[0, -h / 2 - 0.3, 0.2]}>
          <mesh material={toon(PALETTE.holz)}>
            <boxGeometry args={[w + 0.14, 0.26, 0.3]} />
          </mesh>
          {[-0.36, -0.12, 0.14, 0.38].map((fx, i) => (
            <group key={fx} position={[fx * (w / 1.05), 0.2, 0.02]}>
              <mesh
                geometry={LEAF_BLOB}
                material={leaf}
                scale={[1.2, 0.8, 1]}
              />
              <mesh
                material={toon(
                  [PALETTE.koralle, PALETTE.gold, "#ff9fbf", "#fffaf0"][i],
                )}
                position={[0.02, 0.13, 0.06]}
              >
                <icosahedronGeometry args={[0.085, 0]} />
              </mesh>
              <mesh material={toon(PALETTE.gold)} position={[0.02, 0.15, 0.13]}>
                <sphereGeometry args={[0.03, 6, 4]} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}
const LEAF_BLOB = new THREE.IcosahedronGeometry(0.15, 1);

function Door({ w = 1.1, h = 1.9 }: { w?: number; h?: number }) {
  const wood = toon("#b9783f");
  const dark = toon("#96602f");
  const white = toon("#fffaf0");
  return (
    <group>
      <mesh position-y={0.05} material={white}>
        <boxGeometry args={[w + 0.26, h + 0.16, 0.14]} />
      </mesh>
      <RoundedBox
        args={[w, h, 0.18]}
        radius={0.07}
        smoothness={3}
        position-z={0.03}
        material={wood}
      />
      {[
        [0, h * 0.2, w * 0.66, h * 0.36],
        [0, -h * 0.25, w * 0.66, h * 0.34],
      ].map(([x, y, pw, ph]) => (
        <mesh key={y} position={[x, y, 0.115]} material={dark}>
          <boxGeometry args={[pw, ph, 0.05]} />
        </mesh>
      ))}
      {/* Guckfenster */}
      <mesh
        material={white}
        position={[0, h * 0.2, 0.14]}
        rotation-x={Math.PI / 2}
      >
        <cylinderGeometry args={[0.2, 0.2, 0.04, 16]} />
      </mesh>
      <mesh material={flat("#ffe7a6")} position={[0, h * 0.2, 0.165]}>
        <circleGeometry args={[0.15, 16]} />
      </mesh>
      <mesh material={toon(PALETTE.gold)} position={[w * 0.33, -0.05, 0.16]}>
        <sphereGeometry args={[0.075, 12, 10]} />
      </mesh>
    </group>
  );
}

export interface HutSpec {
  w: number;
  d: number;
  y0: number;
  wallH: number;
  roofH: number;
  over: number;
  doorX: number;
  doorH: number;
  doorW: number;
  wallTex: "bretter" | "putz" | "ziegel";
  /** Fenster vorn im Erdgeschoss (x) */
  front: number[];
  /** Fenster vorn im Obergeschoss (x); leer = einstöckig */
  upper: number[];
  /** Fenster vorn im zweiten Stock (x): dann hat das Haus drei Stockwerke */
  upper2?: number[];
  /** Garage als Anbau rechts (nur das Zuhause) */
  garage?: boolean;
  winW: number;
  winH: number;
  shutters: boolean;
  boxes: boolean;
  /** Vordach über der Tür: kleines Dach, gestreifte Markise oder nichts */
  awning: "dach" | "markise" | "keins";
  /** Balkon im Obergeschoss über die ganze Breite oder nur in der Mitte */
  balcony?: "breit" | "mitte";
  /** Obergeschoss aus dunklem Holz */
  timber?: boolean;
  smoke?: boolean;
  chimney: boolean;
}

const BASE: HutSpec = {
  w: 4,
  d: 3.4,
  y0: 0.3,
  wallH: 2.3,
  roofH: 1.55,
  over: 0.36,
  doorX: 0.7,
  doorH: 1.75,
  doorW: 1.02,
  wallTex: "bretter",
  front: [-0.95],
  upper: [],
  winW: 1,
  winH: 0.95,
  shutters: true,
  boxes: true,
  awning: "dach",
  chimney: true,
};

/** Die Hausformen: Zuhause, einfaches Häuschen und je eine für die Städte */
export const HUTS: Record<string, HutSpec> = {
  home: { ...BASE, w: 5, d: 4.4, y0: 0.4, wallH: 7.6, roofH: 2, over: 0.42, doorX: 0, doorH: 1.95, doorW: 1.15, front: [-1.65, 1.65], upper: [-1.5, 1.5], upper2: [-1.5, 1.5], winW: 0.95, winH: 1.05, smoke: true, balcony: "mitte", garage: true },
  cottage: BASE,
  // Zürcher Altstadthaus: hoch und schmal, steiles Dach, grüne Läden, Café-Markise
  stadthaus: { ...BASE, w: 4.3, d: 3.6, wallH: 4.5, roofH: 2.5, over: 0.3, doorX: 0.85, doorH: 1.85, front: [-0.95], upper: [-1, 1], wallTex: "putz", winW: 0.85, winH: 1.05, awning: "markise" },
  // Berliner Altbau: breit, flaches Dach, hohe Fenster, Balkon
  altbau: { ...BASE, w: 4.8, d: 3.6, wallH: 4.8, roofH: 0.85, over: 0.22, doorX: 0, doorH: 2.05, doorW: 1.1, front: [-1.6, 1.6], upper: [-1.6, 0, 1.6], wallTex: "putz", winW: 0.8, winH: 1.3, shutters: false, boxes: false, awning: "keins", balcony: "mitte" },
  // Ziegelhaus mit hohem Giebeldach
  ziegelhaus: { ...BASE, w: 4.6, d: 3.5, wallH: 2.8, roofH: 2.3, doorX: -0.95, front: [0.95], wallTex: "ziegel", winW: 1.15, winH: 1.05, shutters: false },
  // Gründerzeit: hoch, drei Fensterachsen, Läden
  gruenderzeit: { ...BASE, w: 4.2, d: 3.6, wallH: 4.5, roofH: 1.6, over: 0.3, doorX: 0, doorH: 2, doorW: 1.05, front: [-1.35, 1.35], upper: [-1.35, 0, 1.35], wallTex: "putz", winW: 0.72, winH: 1.15, boxes: false, awning: "keins" },
  // Chalet: weiß verputzt, Holz-Obergeschoss, breiter Balkon mit Blumen, weit überstehendes Dach
  // Glashaus im botanischen Garten: helle Wände, große Scheiben, flaches Glasdach
  glashaus: { ...BASE, w: 5.4, d: 3.8, wallH: 3.3, roofH: 1.5, over: 0.2, doorX: 0, doorH: 2, doorW: 1.1, front: [-1.75, 1.75], wallTex: "putz", winW: 1.25, winH: 1.7, shutters: false, boxes: false, awning: "keins", chimney: false },
  chalet: { ...BASE, w: 5.2, d: 3.8, wallH: 4.1, roofH: 1.35, over: 0.85, doorX: 0, doorH: 1.85, front: [-1.7, 1.7], upper: [-1.5, 1.5], wallTex: "putz", winW: 0.9, winH: 0.9, boxes: false, awning: "keins", balcony: "breit", timber: true },
};

export interface HutProps {
  kind: string;
  wall: string;
  roof: string;
  accent: string;
}

/**
 * Ein Haus mit Steinsockel, Wänden aus Brettern, Putz oder Ziegeln, Schindeldach, Eckpfosten,
 * Fenstern mit Läden und Blumenkästen. Die Form kommt aus `HUTS`.
 */
export function Hut({ kind, wall, roof, accent }: HutProps) {
  const sp = HUTS[kind] ?? HUTS.cottage;
  const home = kind === "home";
  const { w, d, y0, roofH, over, doorX, doorH } = sp;
  const y1 = y0 + sp.wallH;
  const two = sp.upper.length > 0;
  const three = !!sp.upper2 && sp.upper2.length > 0;
  const winY = y0 + (two ? 1.4 : sp.wallH * 0.56);
  const upY = y0 + sp.wallH * (three ? 0.8 : 0.72);
  // drei Stockwerke: die mittlere Fensterreihe, davor der Balkon
  const midY = y0 + sp.wallH * 0.47;
  const shell = useMemo<Shell>(
    () => ({ len: w, dep: d, y0, y1, roofH, over }),
    [w, d, y0, y1, roofH, over],
  );
  const walls = useMemo(() => wallsGeo(shell), [shell]);
  const top = useMemo(() => roofGeo(shell), [shell]);
  const base = useMemo(() => baseGeo(w + 0.5, y0 + 0.1, d + 0.5), [w, d, y0]);
  const upperH = sp.wallH * 0.46;
  const timber = useMemo(
    () => (sp.timber ? baseGeo(w + 0.08, upperH, d + 0.08) : null),
    [sp.timber, w, d, upperH],
  );
  const smoke = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    smoke.current?.children.forEach((c, i) => {
      const k = (t * 0.35 + i / 3) % 1;
      c.position.set(Math.sin(k * 5 + i) * 0.15, k * 2.2, 0);
      c.scale.setScalar(0.22 + k * 0.42);
      (c as THREE.Mesh).visible = k < 0.95;
    });
  });
  const white = toon("#fffaf0");
  const wood = toon(PALETTE.holz);
  const wallMap =
    sp.wallTex === "putz"
      ? plasterTex()
      : sp.wallTex === "ziegel"
        ? brickTex()
        : boardTex();
  const wallMat = toon(wall, {
    map: wallMap,
    emissive: wall,
    emissiveIntensity: 0.16,
  });
  const roofMat = toon(roof, { map: shingleTex(), side: THREE.DoubleSide, season: 'snow' });
  const trim = toon(new THREE.Color(roof).multiplyScalar(0.78).getStyle());
  const hx = shell.len / 2;
  const hz = shell.dep / 2;
  const chimX = w * 0.27;
  const chimZ = -d * 0.2;
  // Höhe des Dachs an der Stelle des Schornsteins (für Fuß und Länge)
  const across = Math.abs(chimZ);
  const roofAt = y1 + roofH * (1 - across / (shell.dep / 2));
  const chimTop = y1 + roofH + 0.55;
  const awW = sp.doorW + 0.75;
  const balW = sp.balcony === "breit" ? w + 0.3 : 1.9;
  const balY = (three ? midY : upY) - sp.winH / 2 - 0.42;
  return (
    <group>
      <StaticMerge bake>
        <mesh
          geometry={base}
          material={toon("#d6c6a8", { map: stoneTex() })}
          position-y={(y0 + 0.1) / 2 - 0.05}
          castShadow
          receiveShadow
        />
        <group>
          <mesh geometry={walls} material={wallMat} castShadow receiveShadow />
          {timber && (
            <mesh
              geometry={timber}
              material={toon("#a9744a", { map: boardTex() })}
              position-y={y1 - upperH / 2}
            />
          )}
          <mesh
            geometry={top.geo}
            material={roofMat}
            castShadow
            receiveShadow
          />
          {/* First, Traufen, Giebelbretter */}
          <mesh
            material={trim}
            position={[0, top.yR + 0.02, 0]}
            rotation-z={Math.PI / 2}
            castShadow
          >
            <cylinderGeometry args={[0.13, 0.13, top.L * 2 + 0.06, 10]} />
          </mesh>
          {[-1, 1].map((sz) => (
            <mesh
              key={sz}
              material={white}
              position={[0, top.yE - 0.02, sz * (top.zE + 0.01)]}
              rotation-z={Math.PI / 2}
            >
              <cylinderGeometry args={[0.075, 0.075, top.L * 2 + 0.04, 8]} />
            </mesh>
          ))}
          {[-1, 1].map((sx) =>
            [-1, 1].map((sz) => (
              <mesh
                key={`${sx}${sz}`}
                material={white}
                position={[
                  sx * (top.L + 0.01),
                  (top.yE + top.yR) / 2 - 0.02,
                  (sz * top.zE) / 2,
                ]}
                rotation-x={sz * top.angle}
              >
                <boxGeometry args={[0.1, 0.2, top.slope + 0.08]} />
              </mesh>
            )),
          )}
          {/* Eckpfosten und Gesims */}
          {[-1, 1].map((sx) =>
            [-1, 1].map((sz) => (
              <mesh
                key={`${sx}${sz}`}
                position={[sx * (hx - 0.02), (y0 + y1) / 2, sz * (hz - 0.02)]}
                material={white}
              >
                <boxGeometry args={[0.2, y1 - y0 + 0.04, 0.2]} />
              </mesh>
            )),
          )}
          {[-1, 1].map((sx) => (
            <mesh
              key={sx}
              material={white}
              position={[sx * (hx + 0.01), y1 - 0.02, 0]}
            >
              <boxGeometry args={[0.1, 0.16, shell.dep]} />
            </mesh>
          ))}
          {/* Gesims zwischen den Stockwerken */}
          {two && !sp.timber && !three && (
            <mesh material={white} position={[0, y0 + sp.wallH * 0.5, hz + 0.02]}>
              <boxGeometry args={[w - 0.1, 0.12, 0.1]} />
            </mesh>
          )}
          {three &&
            [0.31, 0.64].map((f) => (
              <mesh key={f} material={white} position={[0, y0 + sp.wallH * f, hz + 0.02]}>
                <boxGeometry args={[w - 0.1, 0.12, 0.1]} />
              </mesh>
            ))}
          {/* rundes Fensterchen im Giebel */}
          {roofH > 1.2 &&
            [-1, 1].map((sx) => (
              <group
                key={sx}
                position={[sx * (hx + 0.02), y1 + roofH * 0.38, 0]}
                rotation-y={(sx * Math.PI) / 2}
              >
                <mesh material={white} rotation-x={Math.PI / 2}>
                  <cylinderGeometry args={[0.36, 0.36, 0.1, 14]} />
                </mesh>
                <mesh material={flat("#ffe7a6")} position-z={0.055}>
                  <circleGeometry args={[0.27, 18]} />
                </mesh>
                <mesh material={white} position-z={0.06}>
                  <boxGeometry args={[0.05, 0.54, 0.02]} />
                </mesh>
                <mesh material={white} position-z={0.06}>
                  <boxGeometry args={[0.54, 0.05, 0.02]} />
                </mesh>
              </group>
            ))}
        </group>
        {/* Schornstein */}
        {sp.chimney && (
          <group position={[chimX, 0, chimZ]}>
            <mesh
              geometry={CHIMNEY}
              material={toon("#d6c6a8", { map: stoneTex() })}
              position-y={(roofAt - 0.3 + chimTop) / 2}
              scale={[1, chimTop - roofAt + 0.3, 1]}
              castShadow
            />
            <mesh position-y={chimTop + 0.04} material={toon("#bfae90")}>
              <boxGeometry args={[0.74, 0.16, 0.74]} />
            </mesh>
          </group>
        )}
        {/* Tür mit Vordach und Stufe */}
        <group position={[doorX, y0 + doorH / 2, d / 2 + 0.02]}>
          <Door w={sp.doorW} h={doorH} />
          {sp.awning === "dach" && (
            <group position={[0, doorH / 2 + 0.34, 0.42]}>
              <RoundedBox
                args={[awW, 0.12, 1]}
                radius={0.05}
                smoothness={1}
                rotation-x={0.42}
                material={toon(accent)}
                castShadow
              />
              <mesh
                material={white}
                position={[0, -0.21, 0.46]}
                rotation-z={Math.PI / 2}
              >
                <cylinderGeometry args={[0.055, 0.055, awW + 0.04, 8]} />
              </mesh>
              {[-1, 1].map((sd) => (
                <mesh
                  key={sd}
                  material={white}
                  position={[sd * (awW / 2 - 0.13), -0.28, 0.1]}
                  rotation-x={-0.75}
                >
                  <boxGeometry args={[0.07, 0.07, 0.7]} />
                </mesh>
              ))}
            </group>
          )}
          {sp.awning === "markise" && (
            <group position={[-doorX * 0.5, doorH / 2 + 0.42, 0.62]} rotation-x={0.5}>
              {[-3, -2, -1, 0, 1, 2, 3].map((i) => (
                <mesh
                  key={i}
                  material={i % 2 ? white : toon(accent)}
                  position={[i * 0.5, 0, 0]}
                  castShadow={i === 0}
                >
                  <boxGeometry args={[0.5, 0.07, 1.35]} />
                </mesh>
              ))}
              <mesh material={white} position={[0, -0.1, 0.66]}>
                <boxGeometry args={[3.5, 0.2, 0.05]} />
              </mesh>
            </group>
          )}
          {/* Laterne neben der Tür */}
          <group position={[doorX > 0.2 ? -0.82 : 0.98, 0.42, 0.12]}>
            <mesh material={toon("#5a4636")} position-y={0.17}>
              <coneGeometry args={[0.13, 0.12, 4]} />
            </mesh>
            <mesh material={flat("#ffe9a8")}>
              <boxGeometry args={[0.15, 0.22, 0.15]} />
            </mesh>
            <mesh material={toon("#5a4636")} position-y={-0.13}>
              <boxGeometry args={[0.19, 0.04, 0.19]} />
            </mesh>
          </group>
        </group>
        <mesh
          position={[doorX, y0 - 0.12, d / 2 + 0.52]}
          material={toon("#cbb992")}
          receiveShadow
        >
          <boxGeometry args={[sp.doorW + 0.6, 0.2, 0.8]} />
        </mesh>
        <mesh
          position={[doorX, y0, d / 2 + 0.52]}
          material={toon(home ? PALETTE.koralle : accent)}
          receiveShadow
        >
          <boxGeometry args={[sp.doorW + 0.1, 0.05, 0.6]} />
        </mesh>
        {/* Fenster vorne */}
        {sp.front.map((x) => (
          <group key={x} position={[x, winY, d / 2 + 0.02]}>
            <Window
              accent={accent}
              w={sp.winW}
              h={sp.winH}
              shutters={sp.shutters}
              box={sp.boxes}
            />
          </group>
        ))}
        {sp.upper.map((x) => (
          <group key={x} position={[x, upY, d / 2 + 0.02]}>
            <Window
              accent={accent}
              w={sp.winW}
              h={sp.winH}
              shutters={sp.shutters}
              box={sp.boxes && !sp.balcony}
            />
          </group>
        ))}
        {(sp.upper2 ?? []).map((x) => (
          <group key={"m" + x} position={[x, midY, d / 2 + 0.02]}>
            <Window accent={accent} w={sp.winW} h={sp.winH} shutters={sp.shutters} box={false} />
          </group>
        ))}
        {/* Garage als Anbau rechts: Flachdach, Rolltor, kleines Fenster */}
        {sp.garage && (
          <group position={[w / 2 + 1.75, y0, 0]}>
            <mesh material={toon("#f1e4c8")} position={[0, 1.35, 0]} castShadow receiveShadow>
              <boxGeometry args={[3.4, 2.7, d - 0.4]} />
            </mesh>
            <mesh material={toon("#8a7f74")} position={[0, 2.78, 0]} castShadow>
              <boxGeometry args={[3.7, 0.18, d - 0.1]} />
            </mesh>
            <mesh material={toon("#9aa0a8")} position={[0, 1.15, (d - 0.4) / 2 + 0.03]}>
              <boxGeometry args={[2.5, 2.2, 0.06]} />
            </mesh>
            {Array.from({ length: 6 }, (_, i) => (
              <mesh key={i} material={toon("#7d838c")} position={[0, 0.25 + i * 0.36, (d - 0.4) / 2 + 0.07]}>
                <boxGeometry args={[2.5, 0.04, 0.02]} />
              </mesh>
            ))}
            <mesh material={toon("#3b8fe3")} position={[1.2, 1.9, (d - 0.4) / 2 + 0.03]}>
              <boxGeometry args={[0.5, 0.45, 0.04]} />
            </mesh>
            <mesh material={toon("#cbb992")} position={[0, -0.12, (d - 0.4) / 2 + 0.6]} receiveShadow>
              <boxGeometry args={[2.9, 0.2, 1.1]} />
            </mesh>
          </group>
        )}
        {/* Balkon */}
        {sp.balcony && (
          <group position={[0, balY, d / 2 + 0.42]}>
            <mesh material={sp.timber ? wood : white} castShadow>
              <boxGeometry args={[balW, 0.12, 0.84]} />
            </mesh>
            <mesh material={sp.timber ? wood : toon("#4a4f58")} position={[0, 0.72, 0.38]}>
              <boxGeometry args={[balW, 0.08, 0.08]} />
            </mesh>
            {Array.from({ length: Math.round(balW / 0.42) + 1 }, (_, i) => (
              <mesh
                key={i}
                material={sp.timber ? wood : toon("#4a4f58")}
                position={[-balW / 2 + 0.04 + (i * (balW - 0.08)) / Math.round(balW / 0.42), 0.38, 0.38]}
              >
                <boxGeometry args={[sp.timber ? 0.16 : 0.05, 0.68, 0.05]} />
              </mesh>
            ))}
            {sp.timber &&
              Array.from({ length: 9 }, (_, i) => (
                <group key={i} position={[-balW / 2 + 0.35 + i * ((balW - 0.7) / 8), 0.86, 0.42]}>
                  <mesh geometry={LEAF_BLOB} material={toon("#5fae55")} scale={[1.5, 0.9, 1.1]} />
                  <mesh material={toon(i % 2 ? PALETTE.koralle : "#ff9fbf")} position={[0, 0.12, 0.07]}>
                    <icosahedronGeometry args={[0.1, 0]} />
                  </mesh>
                </group>
              ))}
          </group>
        )}
        {/* Fenster an den Seiten und hinten */}
        {[-1, 1].map((sx) => (
          <group
            key={sx}
            position={[sx * (w / 2 + 0.02), two ? upY : winY, home ? 0.2 : 0]}
            rotation-y={(sx * Math.PI) / 2}
          >
            <Window accent={accent} box={false} w={0.95} h={0.95} shutters={sp.shutters} />
          </group>
        ))}
        <group
          position={[home ? -1.2 : 0, two ? upY : winY, -d / 2 - 0.02]}
          rotation-y={Math.PI}
        >
          <Window accent={accent} box={false} w={0.95} h={0.95} shutters={sp.shutters} />
        </group>
      </StaticMerge>
      {sp.smoke && (
        <group ref={smoke} position={[chimX, chimTop + 0.2, chimZ]}>
          {[0, 1, 2].map((i) => (
            <mesh
              key={i}
              material={toon("#ffffff", { transparent: true, opacity: 0.85 })}
            >
              <icosahedronGeometry args={[1, 1]} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

const CHIMNEY = (() => {
  const g = new THREE.BoxGeometry(0.6, 1, 0.6);
  const uv = g.getAttribute("uv");
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * 0.55, uv.getY(i) * 1.1);
  return g;
})();
