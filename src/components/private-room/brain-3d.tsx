"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { BrainRegionId } from "@/shared/private-room/model";

const DEFAULT_CLARITY = 50;
const DEFAULT_REGION_HEALTH: Record<BrainRegionId, number> = {
  pfc: 50,
  nac: 50,
  amygdala: 50,
  acc: 50,
};

interface Brain3DProps {
  selectedRegion: BrainRegionId;
  onSelectRegion: (region: BrainRegionId) => void;
  blurred: boolean;
  clarityPercent?: number;
  regionHealth?: Record<BrainRegionId, number>;
}

interface HemisphereResult {
  geometry: THREE.BufferGeometry;
  samplePoints: Float32Array;
}

function buildHemisphereGeometry(side: -1 | 1): HemisphereResult {
  const geom = new THREE.IcosahedronGeometry(1.38, 6);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const sampled: number[] = [];

  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;

    // Human cerebral hemisphere macro proportions (NeuroAtlas-inspired anatomical shaping)
    z *= 1.38;
    y *= 0.95;
    x *= 0.67;

    // Flatten medial wall along the longitudinal fissure
    const medialLimit = 0.06;
    if (side === -1 && x > medialLimit) x = medialLimit + (x - medialLimit) * 0.14;
    if (side === 1 && x < -medialLimit) x = -medialLimit + (x + medialLimit) * 0.14;

    // Frontal pole taper (anterior +Z) and occipital taper (posterior -Z)
    if (z > 0.35) {
      const f = z - 0.35;
      x *= 1 - f * 0.18;
      y += f * 0.04 - f * f * 0.05;
    }
    if (z < -0.5) {
      const o = -z - 0.5;
      x *= 1 - o * 0.2;
      y -= o * 0.09;
    }

    // Temporal lobe lateral/inferior protrusion
    if (y < -0.08 && z > -0.65 && z < 0.68) {
      const tempFactor = (1 - Math.abs(z) / 0.68) * Math.min(1, (-y - 0.08) * 1.4);
      x += side * 0.22 * tempFactor;
      y -= 0.05 * tempFactor;
    }

    // Lateral sulcus (Sylvian fissure) indentation separating temporal & frontal/parietal lobes
    const sylvianLineY = -0.14 + 0.26 * z;
    if (Math.abs(x) > 0.45 && z > -0.45 && z < 0.58) {
      const distSylvian = Math.abs(y - sylvianLineY);
      if (distSylvian < 0.22) {
        const carve = (1 - distSylvian / 0.22) * 0.085;
        x -= side * carve;
      }
    }

    // Central sulcus subtle crease
    if (y > 0.25 && Math.abs(z - 0.08) < 0.14) {
      const carveCentral = (1 - Math.abs(z - 0.08) / 0.14) * 0.045;
      y -= carveCentral;
    }

    // Organic gyri & sulci cortical folds
    const domainWarp = Math.sin(nz * 6.5 + ny * 5.2) * 0.9;
    const foldPrimary =
      Math.sin(nx * 12 + domainWarp) * Math.cos(ny * 11 + nz * 7.5 + domainWarp * 0.5);
    const foldSecondary = Math.sin(nz * 16 - nx * 9.5) * Math.sin(ny * 13 + nx * 8.5);
    const foldFine = Math.cos((nx + ny + nz) * 20) * 0.22;
    const foldNorm = foldPrimary * 0.52 + foldSecondary * 0.34 + foldFine * 0.14;
    const ridge = foldNorm * 0.062;

    x += nx * ridge + side * 0.48;
    y += ny * ridge + 0.22;
    z += nz * ridge;

    pos.setXYZ(i, x, y, z);

    // Sulci (negative fold) shaded deeper than gyri (positive fold) for crisp anatomical depth
    const shade = Math.max(0.46, Math.min(1.12, 0.8 + foldNorm * 0.34));
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = shade;

    // Sample cortical surface nodes for the neural lattice overlay (3dbrain-inspired)
    if (i % 19 === 0 && Math.abs(x) > 0.24) {
      sampled.push(x * 1.008, y * 1.008, z * 1.008);
    }
  }

  geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  return { geometry: geom, samplePoints: new Float32Array(sampled) };
}

function buildCerebellumGeometry(): THREE.BufferGeometry {
  const geom = new THREE.IcosahedronGeometry(0.66, 5);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i) * 1.44;
    const y = pos.getY(i) * 0.64;
    let z = pos.getZ(i) * 0.88;

    // Vermis notch in midline
    if (Math.abs(x) < 0.18) {
      z -= 0.08 * (1 - Math.abs(x) / 0.18);
    }

    // Fine horizontal cerebellar folia ridges
    const foliaNorm = Math.sin(y * 38 + Math.cos(x * 6) * 0.5);
    const folia = foliaNorm * 0.024;
    x += (x > 0 ? 1 : -1) * folia * 0.45;
    z += folia;
    pos.setXYZ(i, x, y - 0.82, z - 0.94);

    const shade = Math.max(0.48, Math.min(1.06, 0.78 + foliaNorm * 0.28));
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = shade;
  }

  geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  return geom;
}

function buildCorpusCallosumGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.04, 0.62),
    new THREE.Vector3(0, 0.34, 0.32),
    new THREE.Vector3(0, 0.38, -0.18),
    new THREE.Vector3(0, 0.12, -0.58),
  ]);
  return new THREE.TubeGeometry(curve, 24, 0.14, 12, false);
}

function buildBrainstemGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.25, -0.08),
    new THREE.Vector3(0, -0.68, -0.22),
    new THREE.Vector3(0, -1.16, -0.34),
    new THREE.Vector3(0, -1.72, -0.44),
  ]);
  const geom = new THREE.TubeGeometry(curve, 20, 0.21, 16, false);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Slight anterior pons bulge around y = -0.68 and medulla taper below
    const pons = Math.exp(-Math.pow((y + 0.68) / 0.25, 2));
    const taper = y < -1.1 ? Math.max(0.68, 1 - (-1.1 - y) * 0.45) : 1;
    pos.setXYZ(i, x * taper, y, z * taper + pons * 0.12);
  }
  geom.computeVertexNormals();
  return geom;
}

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.28, "rgba(255, 255, 255, 0.72)");
    grad.addColorStop(0.65, "rgba(255, 255, 255, 0.18)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function healthToColor(health: number): THREE.Color {
  // Strained dark crimson (#8b2c2c) -> stabilizing amber (#e09a3c) -> restored neural aqua (#16e0bd)
  const t = Math.max(0, Math.min(1, health / 100));
  const low = new THREE.Color("#8b2c2c");
  const mid = new THREE.Color("#e09a3c");
  const high = new THREE.Color("#16e0bd");
  if (t < 0.5) return low.clone().lerp(mid, t * 2);
  return mid.clone().lerp(high, (t - 0.5) * 2);
}

function cortexColorFromClarity(clarityPercent: number): THREE.Color {
  // Starts near-black obsidian (#0f1218) at 0%, shifts through deep slate-teal (#1a4e52) at 50%,
  // and clears into bright neural aqua (#16e0bd) at 100% so recovery progress is unmistakable.
  const t = Math.max(0, Math.min(1, clarityPercent / 100));
  const dark = new THREE.Color("#0f1218");
  const mid = new THREE.Color("#1a4e52");
  const clean = new THREE.Color("#16e0bd");
  if (t < 0.5) return dark.clone().lerp(mid, t / 0.5);
  return mid.clone().lerp(clean, (t - 0.5) / 0.5);
}

export function Brain3D({
  selectedRegion,
  onSelectRegion,
  blurred,
  clarityPercent = DEFAULT_CLARITY,
  regionHealth = DEFAULT_REGION_HEALTH,
}: Brain3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const stateRef = useRef({
    selectedRegion,
    onSelectRegion,
    clarityPercent,
    regionHealth,
  });
  useEffect(() => {
    stateRef.current = { selectedRegion, onSelectRegion, clarityPercent, regionHealth };
  }, [selectedRegion, onSelectRegion, clarityPercent, regionHealth]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 380;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(3.45, 1.35, 4.15);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 3.1;
    controls.maxDistance = 8.4;

    scene.add(new THREE.AmbientLight(0xdbe8ff, 0.95));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.75);
    keyLight.position.set(5, 7, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x47e8cf, 1.25);
    rimLight.position.set(-6, -1.5, -5);
    scene.add(rimLight);

    const underLight = new THREE.DirectionalLight(0x88b4ff, 0.55);
    underLight.position.set(0, -6, 3);
    scene.add(underLight);

    const coreLight = new THREE.PointLight(0x88ffd8, 1.4, 9);
    coreLight.position.set(0, 0.1, 0.2);
    scene.add(coreLight);

    const brainGroup = new THREE.Group();
    scene.add(brainGroup);

    // Translucent outer cortex shell with vertex shading for anatomical gyri/sulci
    const cortexMaterial = new THREE.MeshPhysicalMaterial({
      color: cortexColorFromClarity(stateRef.current.clarityPercent),
      vertexColors: true,
      roughness: 0.44,
      metalness: 0.08,
      transparent: true,
      opacity: 0.78,
      clearcoat: 0.35,
      clearcoatRoughness: 0.38,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const leftRes = buildHemisphereGeometry(-1);
    const rightRes = buildHemisphereGeometry(1);
    const leftMesh = new THREE.Mesh(leftRes.geometry, cortexMaterial);
    const rightMesh = new THREE.Mesh(rightRes.geometry, cortexMaterial);
    brainGroup.add(leftMesh, rightMesh);

    // Surface neural lattice nodes (3dbrain-inspired outer point-cloud highlights)
    const combinedNodes = new Float32Array(
      leftRes.samplePoints.length + rightRes.samplePoints.length,
    );
    combinedNodes.set(leftRes.samplePoints, 0);
    combinedNodes.set(rightRes.samplePoints, leftRes.samplePoints.length);
    const surfacePointsGeom = new THREE.BufferGeometry();
    surfacePointsGeom.setAttribute("position", new THREE.BufferAttribute(combinedNodes, 3));
    const surfacePointsMat = new THREE.PointsMaterial({
      color: 0x7df5dd,
      size: 0.032,
      transparent: true,
      opacity: 0.1 + (stateRef.current.clarityPercent / 100) * 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const surfacePoints = new THREE.Points(surfacePointsGeom, surfacePointsMat);
    brainGroup.add(surfacePoints);

    // Subcortical white-matter structures: Corpus Callosum, Cerebellum, Brainstem
    const deepMat = new THREE.MeshStandardMaterial({
      color: cortexColorFromClarity(stateRef.current.clarityPercent * 0.9),
      vertexColors: true,
      roughness: 0.58,
      metalness: 0.06,
      transparent: true,
      opacity: 0.88,
    });
    const callosumMat = new THREE.MeshStandardMaterial({
      color: 0x5c6472,
      roughness: 0.5,
      metalness: 0.1,
      transparent: true,
      opacity: 0.65,
    });

    const callosumGeom = buildCorpusCallosumGeometry();
    const callosumMesh = new THREE.Mesh(callosumGeom, callosumMat);
    brainGroup.add(callosumMesh);

    const cerebellumGeom = buildCerebellumGeometry();
    const cerebellumMesh = new THREE.Mesh(cerebellumGeom, deepMat);
    brainGroup.add(cerebellumMesh);

    const stemGeom = buildBrainstemGeometry();
    const stemMat = new THREE.MeshStandardMaterial({
      color: 0x4b4a52,
      roughness: 0.58,
      metalness: 0.05,
      transparent: true,
      opacity: 0.84,
    });
    const stemMesh = new THREE.Mesh(stemGeom, stemMat);
    brainGroup.add(stemMesh);

    // Functional anatomical region clusters inside/along the lobes
    const regionSpecs: {
      id: BrainRegionId;
      positions: [number, number, number][];
      radius: number;
    }[] = [
      {
        id: "pfc",
        positions: [
          [-0.44, 0.26, 1.24],
          [0.44, 0.26, 1.24],
        ],
        radius: 0.24,
      },
      {
        id: "nac",
        positions: [
          [-0.22, -0.1, 0.42],
          [0.22, -0.1, 0.42],
        ],
        radius: 0.15,
      },
      {
        id: "amygdala",
        positions: [
          [-0.52, -0.36, 0.06],
          [0.52, -0.36, 0.06],
        ],
        radius: 0.14,
      },
      {
        id: "acc",
        positions: [
          [-0.16, 0.5, 0.24],
          [0.16, 0.5, 0.24],
        ],
        radius: 0.17,
      },
    ];

    const glowTex = createGlowSpriteTexture();
    const regionMaterials = new Map<BrainRegionId, THREE.MeshStandardMaterial>();
    const regionHalos = new Map<BrainRegionId, THREE.SpriteMaterial>();
    const interactiveMeshes: THREE.Mesh[] = [];
    const regionSprites: THREE.Sprite[] = [];
    const nodeGeom = new THREE.SphereGeometry(1, 24, 24);

    for (const spec of regionSpecs) {
      const health = stateRef.current.regionHealth[spec.id];
      const baseColor = healthToColor(health);
      const mat = new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: spec.id === stateRef.current.selectedRegion ? 1.25 : 0.55,
        roughness: 0.25,
        metalness: 0.12,
      });
      const haloMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: baseColor,
        transparent: true,
        opacity: spec.id === stateRef.current.selectedRegion ? 0.85 : 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      regionMaterials.set(spec.id, mat);
      regionHalos.set(spec.id, haloMat);

      for (const [px, py, pz] of spec.positions) {
        const mesh = new THREE.Mesh(nodeGeom, mat);
        mesh.position.set(px, py, pz);
        mesh.scale.setScalar(spec.radius);
        mesh.userData = { regionId: spec.id, baseRadius: spec.radius };
        brainGroup.add(mesh);
        interactiveMeshes.push(mesh);

        const halo = new THREE.Sprite(haloMat);
        halo.position.set(px, py, pz);
        halo.scale.setScalar(spec.radius * 3.8);
        halo.userData = { regionId: spec.id, baseScale: spec.radius * 3.8 };
        brainGroup.add(halo);
        regionSprites.push(halo);
      }
    }

    // Neural pathways connecting PFC <-> ACC <-> NAc <-> Amygdala (3dbrain-style curved tracts)
    const tractConnections: [
      BrainRegionId,
      BrainRegionId,
      [number, number, number],
      [number, number, number],
    ][] = [
      ["pfc", "acc", [-0.44, 0.26, 1.24], [-0.16, 0.5, 0.24]],
      ["pfc", "acc", [0.44, 0.26, 1.24], [0.16, 0.5, 0.24]],
      ["pfc", "nac", [-0.44, 0.26, 1.24], [-0.22, -0.1, 0.42]],
      ["pfc", "nac", [0.44, 0.26, 1.24], [0.22, -0.1, 0.42]],
      ["acc", "amygdala", [-0.16, 0.5, 0.24], [-0.52, -0.36, 0.06]],
      ["acc", "amygdala", [0.16, 0.5, 0.24], [0.52, -0.36, 0.06]],
      ["nac", "amygdala", [-0.22, -0.1, 0.42], [-0.52, -0.36, 0.06]],
      ["nac", "amygdala", [0.22, -0.1, 0.42], [0.52, -0.36, 0.06]],
    ];

    const tractGeoms: THREE.BufferGeometry[] = [];
    const tractLines: {
      line: THREE.Line;
      mat: THREE.LineBasicMaterial;
      a: BrainRegionId;
      b: BrainRegionId;
    }[] = [];

    for (const [a, b, start, end] of tractConnections) {
      const mid = new THREE.Vector3(
        (start[0] + end[0]) * 0.5,
        (start[1] + end[1]) * 0.5 + 0.14,
        (start[2] + end[2]) * 0.5,
      );
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(...start),
        mid,
        new THREE.Vector3(...end),
      );
      const pts = curve.getPoints(20);
      const lineGeom = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x56f0d0,
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
      });
      const line = new THREE.Line(lineGeom, lineMat);
      brainGroup.add(line);
      tractGeoms.push(lineGeom);
      tractLines.push({ line, mat: lineMat, a, b });
    }

    // Floating synaptic activity particles inside the volume
    const particleCount = 140;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      const u = Math.random() * Math.PI * 2;
      const v = Math.acos(2 * Math.random() - 1);
      const r = 0.35 + Math.random() * 0.92;
      particlePositions[i * 3] = r * Math.sin(v) * Math.cos(u) * 0.95;
      particlePositions[i * 3 + 1] = r * Math.cos(v) * 0.8 + 0.18;
      particlePositions[i * 3 + 2] = r * Math.sin(v) * Math.sin(u) * 1.25;
    }
    const particleGeom = new THREE.BufferGeometry();
    particleGeom.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      map: glowTex,
      color: 0x62f5d4,
      size: 0.085,
      transparent: true,
      opacity: 0.15 + (stateRef.current.clarityPercent / 100) * 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeom, particleMat);
    brainGroup.add(particles);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let hoveredRegion: BrainRegionId | null = null;
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerMove = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      hoveredRegion = (hits[0]?.object.userData.regionId as BrainRegionId | undefined) ?? null;
      renderer.domElement.style.cursor = hoveredRegion ? "pointer" : "grab";
    };

    const onPointerDown = (event: PointerEvent) => {
      pointerDownPos = { x: event.clientX, y: event.clientY };
    };

    const onPointerUp = (event: PointerEvent) => {
      const dist = Math.hypot(event.clientX - pointerDownPos.x, event.clientY - pointerDownPos.y);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      const regionId = hits[0]?.object.userData.regionId as BrainRegionId | undefined;
      if (regionId) stateRef.current.onSelectRegion(regionId);
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || 500;
      const h = container.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let smoothClarity = stateRef.current.clarityPercent;

    const renderLoop = () => {
      frameId = requestAnimationFrame(renderLoop);
      const elapsed = clock.getElapsedTime();
      const reduced =
        document.documentElement.dataset.reducedMotion === "true" ||
        matchMedia("(prefers-reduced-motion: reduce)").matches;

      const {
        selectedRegion: active,
        clarityPercent: targetClarity,
        regionHealth: liveHealth,
      } = stateRef.current;
      smoothClarity += (targetClarity - smoothClarity) * 0.08;
      const clarity = smoothClarity;

      const cortexCol = cortexColorFromClarity(clarity);
      cortexMaterial.color.copy(cortexCol);
      deepMat.color.copy(cortexColorFromClarity(clarity * 0.85));
      stemMat.color.copy(cortexColorFromClarity(clarity * 0.72));
      callosumMat.color.copy(cortexColorFromClarity(clarity * 1.05));
      coreLight.intensity = 0.45 + (clarity / 100) * 1.35;
      surfacePointsMat.opacity = 0.08 + (clarity / 100) * 0.52;
      particleMat.opacity = 0.12 + (clarity / 100) * 0.7;

      for (const [id, mat] of regionMaterials.entries()) {
        const c = healthToColor(liveHealth[id]);
        mat.color.copy(c);
        mat.emissive.copy(c);
        const isSelected = id === active || id === hoveredRegion;
        mat.emissiveIntensity = isSelected
          ? 1.25 + (reduced ? 0 : Math.sin(elapsed * 3.8) * 0.28)
          : 0.55;

        const halo = regionHalos.get(id);
        if (halo) {
          halo.color.copy(c);
          halo.opacity = isSelected ? 0.82 + (reduced ? 0 : Math.sin(elapsed * 3.8) * 0.16) : 0.36;
        }
      }

      for (const mesh of interactiveMeshes) {
        const id = mesh.userData.regionId as BrainRegionId;
        const base = mesh.userData.baseRadius as number;
        const scale =
          id === active ? base * (1.16 + (reduced ? 0 : Math.sin(elapsed * 3.2) * 0.06)) : base;
        mesh.scale.setScalar(scale);
      }

      for (const sprite of regionSprites) {
        const id = sprite.userData.regionId as BrainRegionId;
        const baseScale = sprite.userData.baseScale as number;
        const factor = id === active ? 1.24 + (reduced ? 0 : Math.sin(elapsed * 3.2) * 0.12) : 1;
        sprite.scale.setScalar(baseScale * factor);
      }

      for (const tract of tractLines) {
        const connectedToSelected = tract.a === active || tract.b === active;
        const avgHealth = (liveHealth[tract.a] + liveHealth[tract.b]) * 0.5;
        tract.mat.color.copy(healthToColor(avgHealth));
        tract.mat.opacity = connectedToSelected
          ? 0.62 + (reduced ? 0 : Math.sin(elapsed * 4.2) * 0.18)
          : 0.12 + (clarity / 100) * 0.28;
      }

      if (!reduced) {
        brainGroup.position.y = Math.sin(elapsed * 1.1) * 0.07;
        brainGroup.rotation.y += 0.002;
        particles.rotation.y = elapsed * 0.08;
      }

      controls.update();
      renderer.render(scene, camera);
    };

    renderLoop();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      leftRes.geometry.dispose();
      rightRes.geometry.dispose();
      surfacePointsGeom.dispose();
      callosumGeom.dispose();
      cerebellumGeom.dispose();
      stemGeom.dispose();
      nodeGeom.dispose();
      particleGeom.dispose();
      for (const g of tractGeoms) g.dispose();
      glowTex.dispose();
      cortexMaterial.dispose();
      deepMat.dispose();
      callosumMat.dispose();
      stemMat.dispose();
      surfacePointsMat.dispose();
      particleMat.dispose();
      for (const mat of regionMaterials.values()) mat.dispose();
      for (const halo of regionHalos.values()) halo.dispose();
      for (const tract of tractLines) tract.mat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="private-brain-fallback" role="img" aria-label="3D brain illustration">
        <p>3D WebGL view is unavailable on this browser.</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`private-brain-canvas ${blurred ? "is-blurred" : ""}`}
      aria-label="Interactive 3D brain illustration"
    />
  );
}
