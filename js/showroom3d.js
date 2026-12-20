// ==========================================================================
// HONOLULU CERAMIC PRO - 3D Detailing Garage (Three.js)
// Full 360° Matte-Charcoal Architectural Detailing Bay + Suspended Hexagrid
// 5600K LED Ceiling + Seamless Poured Black/White Liquid-Marble Metallic
// Epoxy Floor with Real-Time MSAA Reflections (Reflector) + Live 50/50
// Before/After 9H Ceramic PBR Clearcoat Shader on High-Poly Lexus RX 450h
// ==========================================================================

import * as THREE from "three";
import { GLTFLoader } from "./vendor/GLTFLoader.js";
import { DRACOLoader } from "./vendor/DRACOLoader.js";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { Reflector } from "./vendor/Reflector.js";
import { mergeGeometries } from "./vendor/BufferGeometryUtils.js";

const LEXUS_MODEL = {
  url: "models/lexus-rx.glb",
  label: "Lexus RX 450h",
  paintMatcher: (name) => /LexusBodyPaint/i.test(name),
  trimGlossMatcher: (name) => /LexusTrimGloss/i.test(name),
  trimMatteMatcher: (name) => /LexusTrimMatte/i.test(name),
  metalDarkMatcher: (name) => /LexusMetalDark/i.test(name),
  chromeMatcher: (name) => /LexusChrome/i.test(name),
  wheelMatcher: (name) => /LexusWheel/i.test(name),
  tireMatcher: (name) => /LexusTire|tire|rubber/i.test(name),
  glassMatcher: (name) => /LexusGlass/i.test(name),
  lightGlassMatcher: (name) => /LexusLightGlass/i.test(name),
  headLightMatcher: (name) => /LexusHeadLight/i.test(name),
  tailLightMatcher: (name) => /LexusTailLight/i.test(name),
  amberLightMatcher: (name) => /LexusAmberLight/i.test(name),
  targetLength: 4.5,
  rotateY: 0 // Front spindle grille & 50/50 hood face forward toward +Z Hero camera!
};

const FINISHES = {
  obsidian: { color: 0x05070a, beforeTint: 0x11141b, label: "Obsidian Black" },
  pearl: { color: 0xd9dde4, beforeTint: 0xc2c7cf, label: "Glacier White" }
};

// Carefully framed inside r <= 7.03m so ALL 4 garage walls (±8.4m) & cabinetry (inner face ±7.75m+)
// stay strictly BEHIND the camera at every single 360° orbit angle - no wall or cabinet clipping
const CAM_PRESETS = {
  hero: { pos: [4.55, 1.52, 5.6], target: [0, 1.0, 0] },
  hood: { pos: [0.5, 2.15, 4.5], target: [0, 0.92, 0.55] },
  headlights: { pos: [0.85, 1.02, 4.4], target: [0, 0.74, 1.55] },
  taillights: { pos: [-0.92, 1.16, -4.45], target: [0, 0.88, -1.55] },
  profile: { pos: [6.55, 1.32, 0.15], target: [0, 0.98, 0] },
  rear: { pos: [-4.5, 1.52, -5.5], target: [0, 1.0, 0] }
};

// Exact 3D surface anchor points on the normalized Lexus RX 450h mesh for interactive pins
const HOTSPOT_ANCHORS = {
  paint: new THREE.Vector3(-0.08, 1.04, 1.28),
  headlights: new THREE.Vector3(0.66, 0.85, 1.98),
  ceramic: new THREE.Vector3(0.98, 0.90, -0.05)
};

// Garage bay spatial constants
const BAY_HALF = 8.4; // 16.8m × 16.8m clean luxury detailing garage
const CEIL_Y = 3.86; // Realistic luxury detailing garage ceiling height (hex grid visible in hero + reflections!)

// ==========================================================================
// HIGH-DETAIL PROCEDURAL ARCHITECTURAL PBR TEXTURES (no EXTERNAL ASSETS)
// ==========================================================================

/**
 * 1K Multi-Channel Optical Clearcoat Micro-Defect Map (Physically-Based Swirls & Salt Haze)
 * - R channel: razor-fine hairline wash swirls, concentric spider-webs & micro-marring (view-dependent specular!)
 * - G channel: micro clearcoat oxidation haze & dried Hawaiian salt-air mineral water-spot rings
 * - B channel: subtle linear wash-mitt micro-scratches & orange-peel variation
 */
function createSwirlDefectTexture(maxAniso = 8) {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "rgb(0, 26, 18)";
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = "lighter";

  for (let i = 0; i < 160; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 10 + Math.random() * 38;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(0, 30, 0, 0.45)");
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let w = 0; w < 110; w++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rad = 3 + Math.random() * 8;
    ctx.strokeStyle = `rgba(0, ${40 + Math.floor(Math.random() * 48)}, 0, 0.55)`;
    ctx.lineWidth = 0.8 + Math.random() * 1.0;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.lineCap = "round";
  for (let cl = 0; cl < 72; cl++) {
    const cx = Math.random() * size;
    const cy = Math.random() * size;
    const rings = 6 + Math.floor(Math.random() * 7);
    for (let k = 0; k < rings; k++) {
      const rad = 6 + k * (3.5 + Math.random() * 4);
      const a0 = Math.random() * Math.PI * 2;
      const span = 0.28 + Math.random() * 0.95;
      const intensity = 100 + Math.floor(Math.random() * 130);
      ctx.strokeStyle = `rgba(${intensity}, 8, 22, 0.72)`;
      ctx.lineWidth = 0.55 + Math.random() * 0.55;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, a0, a0 + span);
      ctx.stroke();
    }
  }

  for (let s = 0; s < 950; s++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 8 + Math.random() * 34;
    const a = Math.random() * Math.PI;
    const rVal = 78 + Math.floor(Math.random() * 120);
    const bVal = 55 + Math.floor(Math.random() * 95);
    ctx.strokeStyle = `rgba(${rVal}, 4, ${bVal}, 0.54)`;
    ctx.lineWidth = 0.45 + Math.random() * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }

  ctx.globalCompositeOperation = "source-over";
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Deterministic Fast 2D Value Noise + Double Domain-Warped FBM
 * Generates museum-grade poured black/silver/white metallic liquid-marble epoxy resin
 * spanning the entire garage 1:1 with no tile seams and <45ms boot time
 */
function createLiquidMarbleEpoxyTextures(maxAniso = 8, isMobile = false) {
  const fieldRes = isMobile ? 512 : 768;
  const outRes = isMobile ? 1024 : 1536;

  // Deterministic permutation hash table (reproducible luxury marble flow every load)
  const perm = new Uint8Array(512);
  let seed = 73819;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = p[i];
    p[i] = p[j];
    p[j] = tmp;
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

  const vnoise = (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const X = xi & 255;
    const Y = yi & 255;
    const aa = perm[perm[X] + Y] / 255;
    const ba = perm[perm[X + 1] + Y] / 255;
    const ab = perm[perm[X] + Y + 1] / 255;
    const bb = perm[perm[X + 1] + Y + 1] / 255;
    const x1 = aa + u * (ba - aa);
    const x2 = ab + u * (bb - ab);
    return x1 + v * (x2 - x1);
  };

  // 5-octave rotated FBM for crisp organic billowing marble turbulence
  const fbm = (x, y, octaves = 5) => {
    let sum = 0;
    let amp = 0.5;
    let freq = 1.0;
    for (let o = 0; o < octaves; o++) {
      sum += amp * vnoise(x * freq, y * freq);
      const nx = x * 0.8 - y * 0.6;
      const ny = x * 0.6 + y * 0.8;
      x = nx;
      y = ny;
      freq *= 2.07;
      amp *= 0.51;
    }
    return sum;
  };

  // True neutral luxury metallic epoxy palette (NO blue cast - jet charcoal, ash pewter, silver silk & crisp alabaster white!)
  const stops = [
    [0.0, 14, 15, 17, 134],    // Deep obsidian resin (lower alpha = deep mirror catching hex lights!)
    [0.20, 26, 28, 31, 144],   // Rich charcoal resin current
    [0.36, 62, 65, 70, 158],   // Smoky slate band
    [0.52, 118, 121, 126, 172], // Neutral metallic pewter-silver
    [0.68, 176, 179, 183, 184], // Pearl silver plume
    [0.82, 222, 224, 227, 196], // Luminous poured white marble
    [1.0, 244, 245, 247, 206]   // Pure bright alabaster marble highlight
  ];

  const samplePalette = (t) => {
    const tc = t < 0 ? 0 : t > 1 ? 1 : t;
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i];
      const b = stops[i + 1];
      if (tc <= b[0]) {
        const f = (tc - a[0]) / (b[0] - a[0]);
        return [
          a[1] + (b[1] - a[1]) * f,
          a[2] + (b[2] - a[2]) * f,
          a[3] + (b[3] - a[3]) * f,
          a[4] + (b[4] - a[4]) * f
        ];
      }
    }
    const last = stops[stops.length - 1];
    return [last[1], last[2], last[3], last[4]];
  };

  const fCol = document.createElement("canvas");
  fCol.width = fieldRes;
  fCol.height = fieldRes;
  const fCtx = fCol.getContext("2d");
  const colImg = fCtx.createImageData(fieldRes, fieldRes);
  const colData = colImg.data;

  const fRough = document.createElement("canvas");
  fRough.width = fieldRes;
  fRough.height = fieldRes;
  const rCtx = fRough.getContext("2d");
  const roughImg = rCtx.createImageData(fieldRes, fieldRes);
  const roughData = roughImg.data;

  const fBump = document.createElement("canvas");
  fBump.width = fieldRes;
  fBump.height = fieldRes;
  const bCtx = fBump.getContext("2d");
  const bumpImg = bCtx.createImageData(fieldRes, fieldRes);
  const bumpData = bumpImg.data;

  // Higher frequency scale (4.8) gives realistic room-scale liquid marble rivers
  const scale = 4.65;
  for (let y = 0; y < fieldRes; y++) {
    const ny = (y / fieldRes) * scale;
    for (let x = 0; x < fieldRes; x++) {
      const nx = (x / fieldRes) * scale;

      // Double domain-warped fluid turbulence (authentic poured metallic resin eddies + fine marble strata)
      const qx = fbm(nx + 0.7, ny + 2.1, 4);
      const qy = fbm(nx + 5.2, ny + 1.3, 4);
      const rx = fbm(nx + 3.8 * qx + 1.7, ny + 3.8 * qy + 9.2, 5);
      const ry = fbm(nx + 3.8 * qx + 8.3, ny + 3.8 * qy + 2.8, 5);
      const fine = fbm(nx * 2.1 + 2.8 * rx, ny * 2.1 + 2.8 * ry, 4);

      // Dramatic flowing marble bands + crispy ridged dark veins (matches poured white/grey/black epoxy photos!)
      const strata = Math.sin((nx * 1.15 + ny * 0.72) * 2.35 + rx * 7.8 + qy * 3.4);
      const band = 0.5 + 0.5 * strata;

      // Sharp organic marble fracture veins & wispy metallic smoke filaments
      const ridge1 = Math.abs(Math.sin((nx * 1.45 - ny * 1.1) * 2.6 + ry * 8.4 + fine * 4.2));
      const darkCrack = Math.pow(1.0 - ridge1, 16.0);
      const ridge2 = Math.abs(Math.sin((nx * 0.9 + ny * 1.5) * 3.2 + rx * 6.5 - ry * 5.0));
      const whiteWisp = Math.pow(1.0 - ridge2, 10.0);

      // Metallic mica micro-sparkle variation embedded in resin swirls
      const mica = (vnoise(nx * 16.0 + rx * 6.0, ny * 16.0 + ry * 6.0) - 0.5) * 0.06;

      let tone = fine * 0.48 + band * 0.42 + whiteWisp * 0.32 - darkCrack * 0.56 + mica;
      // S-curve contrast boost: crisp bold black currents AND bright luminous white marble pools
      tone = (tone - 0.45) * 1.48 + 0.52;
      if (tone < 0) tone = 0;
      if (tone > 1) tone = 1;

      const [R, G, B, A] = samplePalette(tone);
      const idx = (y * fieldRes + x) * 4;
      colData[idx] = R;
      colData[idx + 1] = G;
      colData[idx + 2] = B;
      colData[idx + 3] = A;

      // Glass-smooth urethane topcoat with subtle micro-variation across dark vs white pigment swirls
      const roughVal = Math.floor(8 + (1.0 - tone) * 8 + darkCrack * 10 + ry * 6);
      roughData[idx] = roughVal;
      roughData[idx + 1] = roughVal;
      roughData[idx + 2] = roughVal;
      roughData[idx + 3] = 255;

      // Ultra-subtle poured resin micro-undulation so reflected hex lines shimmer organically
      const bumpVal = Math.floor(122 + (rx - 0.5) * 22 + (ry - 0.5) * 14);
      bumpData[idx] = bumpVal;
      bumpData[idx + 1] = bumpVal;
      bumpData[idx + 2] = bumpVal;
      bumpData[idx + 3] = 255;
    }
  }
  fCtx.putImageData(colImg, 0, 0);
  rCtx.putImageData(roughImg, 0, 0);
  bCtx.putImageData(bumpImg, 0, 0);

  const colC = document.createElement("canvas");
  colC.width = outRes;
  colC.height = outRes;
  const ctx = colC.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(fCol, 0, 0, outRes, outRes);

  const colorMap = new THREE.CanvasTexture(colC);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = maxAniso;

  const roughMap = new THREE.CanvasTexture(fRough);
  roughMap.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(fBump);
  bumpMap.anisotropy = maxAniso;

  return { colorMap, roughMap, bumpMap };
}

/** Smooth Architectural Matte Neutral-Charcoal Painted Drywall Texture */
function createGarageWallTexture(maxAniso = 8) {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  const bc = document.createElement("canvas");
  bc.width = size;
  bc.height = size;
  const bctx = bc.getContext("2d");

  // True neutral architectural graphite-charcoal drywall
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0.0, "#24272b");
  g.addColorStop(0.16, "#3a3e44");
  g.addColorStop(0.55, "#43484f");
  g.addColorStop(0.88, "#363a40");
  g.addColorStop(1.0, "#26292e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const bright = Math.random() > 0.5;
    ctx.fillStyle = bright ? "rgba(255,255,255,0.016)" : "rgba(0,0,0,0.024)";
    ctx.fillRect(x, y, 2, 2);
    bctx.fillStyle = bright ? "rgba(155,155,155,0.14)" : "rgba(102,102,102,0.14)";
    bctx.fillRect(x, y, 2, 2);
  }

  const colorMap = new THREE.CanvasTexture(c);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.ClampToEdgeWrapping;
  colorMap.repeat.set(3, 1);
  colorMap.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.repeat.set(3, 1);
  bumpMap.anisotropy = maxAniso;

  return { colorMap, bumpMap };
}

/** Matte-Charcoal Ribbed Architectural Slatwall Texture */
function createSlatwallTexture(maxAniso = 8) {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  const bc = document.createElement("canvas");
  bc.width = size;
  bc.height = size;
  const bctx = bc.getContext("2d");

  ctx.fillStyle = "#22252a";
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = "#909090";
  bctx.fillRect(0, 0, size, size);

  const rows = 24;
  const rh = size / rows;
  for (let i = 0; i < rows; i++) {
    const y = i * rh;
    ctx.fillStyle = "#2b2f36";
    ctx.fillRect(0, y, size, rh - 4);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fillRect(0, y, size, 1.5);
    ctx.fillStyle = "#0e1013";
    ctx.fillRect(0, y + rh - 4, size, 4);

    bctx.fillStyle = "#a2a2a2";
    bctx.fillRect(0, y, size, rh - 4);
    bctx.fillStyle = "#181818";
    bctx.fillRect(0, y + rh - 4, size, 4);
  }

  const colorMap = new THREE.CanvasTexture(c);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(4, 2);
  colorMap.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 2);
  bumpMap.anisotropy = maxAniso;

  return { colorMap, bumpMap };
}

/** Warm Natural Butcher-Block Oak Workbench Texture */
function createButcherBlockTexture(maxAniso = 8) {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  const staves = 14;
  const sh = size / staves;
  const tones = ["#a87c4f", "#9c7046", "#b58859", "#8f653e", "#aa7e52"];
  for (let r = 0; r < staves; r++) {
    let x = 0;
    while (x < size) {
      const segW = 90 + Math.floor(Math.random() * 140);
      ctx.fillStyle = tones[(r + Math.floor(x / 70)) % tones.length];
      ctx.fillRect(x, r * sh, segW, sh);
      for (let g = 0; g < 8; g++) {
        ctx.fillStyle = g % 2 === 0 ? "rgba(62,38,18,0.09)" : "rgba(235,205,165,0.07)";
        ctx.fillRect(x, r * sh + Math.random() * sh, segW, 1 + Math.random() * 1.5);
      }
      ctx.fillStyle = "rgba(42,26,12,0.22)";
      ctx.fillRect(x, r * sh, 1, sh);
      x += segW;
    }
    ctx.fillStyle = "rgba(38,22,10,0.24)";
    ctx.fillRect(0, r * sh + sh - 1, size, 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * High-Resolution Fine-Tube Pink-to-Purple Neon Sign Texture ("Jesus / is / King")
 * Stacked 3-line flowing Great Vibes calligraphy neon with slim glass-tube strokes and calm luminance
 */
function createNeonSignTextures(maxAniso = 8) {
  const w = 1536;
  const h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  const signTex = new THREE.CanvasTexture(c);
  signTex.colorSpace = THREE.SRGBColorSpace;
  signTex.anisotropy = maxAniso;

  const paintSign = (fontFamily) => {
    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.5;
    const lines = [
      { text: "Jesus", y: h * 0.27, font: `400 245px ${fontFamily}` },
      { text: "is", y: h * 0.51, font: `400 165px ${fontFamily}` },
      { text: "King", y: h * 0.75, font: `400 245px ${fontFamily}` }
    ];

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // Smooth diagonal rose-pink to deep amethyst-violet gradient
    const tubeGrad = ctx.createLinearGradient(w * 0.24, h * 0.14, w * 0.76, h * 0.86);
    tubeGrad.addColorStop(0.0, "#ea58b4");
    tubeGrad.addColorStop(0.48, "#c858e2");
    tubeGrad.addColorStop(1.0, "#8d50e8");

    const drawPass = (setupFn) => {
      lines.forEach((ln) => {
        ctx.save();
        ctx.font = ln.font;
        setupFn(ln);
        ctx.restore();
      });
    };

    // 1. Soft atmospheric violet halo (subtle, never blown out)
    drawPass((ln) => {
      ctx.shadowColor = "rgba(146, 54, 232, 0.74)";
      ctx.shadowBlur = 48;
      ctx.strokeStyle = "rgba(164, 68, 240, 0.34)";
      ctx.lineWidth = 10;
      ctx.strokeText(ln.text, cx, ln.y);
    });

    // 2. Refined rose-magenta inner bloom
    drawPass((ln) => {
      ctx.shadowColor = "rgba(232, 62, 168, 0.80)";
      ctx.shadowBlur = 22;
      ctx.strokeStyle = "rgba(236, 86, 184, 0.58)";
      ctx.lineWidth = 6.0;
      ctx.strokeText(ln.text, cx, ln.y);
    });

    // 3. Slim colored glass neon tube
    drawPass((ln) => {
      ctx.shadowColor = "rgba(226, 104, 224, 0.78)";
      ctx.shadowBlur = 8;
      ctx.strokeStyle = tubeGrad;
      ctx.lineWidth = 3.8;
      ctx.strokeText(ln.text, cx, ln.y);
    });

    // 4. Razor-thin warm-white/rose filament core
    drawPass((ln) => {
      ctx.shadowColor = "rgba(255, 206, 242, 0.68)";
      ctx.shadowBlur = 3;
      ctx.strokeStyle = "rgba(255, 238, 251, 0.86)";
      ctx.lineWidth = 1.8;
      ctx.strokeText(ln.text, cx, ln.y);
    });

    signTex.needsUpdate = true;
  };

  // Immediate render + crisp upgrade the moment Great Vibes finishes loading
  paintSign("'Great Vibes', Georgia, serif");
  if (document.fonts?.load) {
    document.fonts
      .load('400 200px "Great Vibes"')
      .then(() => paintSign("'Great Vibes', Georgia, serif"))
      .catch(() => {});
  }

  // Separate soft wall-spill glow texture (100% feathered elliptical falloff - subtle & atmospheric)
  const gw = 512;
  const gh = 512;
  const gc = document.createElement("canvas");
  gc.width = gw;
  gc.height = gh;
  const gctx = gc.getContext("2d");

  const topPink = gctx.createRadialGradient(gw * 0.46, gh * 0.42, 10, gw * 0.46, gh * 0.42, gw * 0.38);
  topPink.addColorStop(0.0, "rgba(232, 60, 170, 0.30)");
  topPink.addColorStop(0.45, "rgba(196, 52, 204, 0.11)");
  topPink.addColorStop(0.8, "rgba(150, 38, 210, 0.02)");
  topPink.addColorStop(1.0, "rgba(150, 38, 210, 0.0)");
  gctx.fillStyle = topPink;
  gctx.fillRect(0, 0, gw, gh);

  const botPurple = gctx.createRadialGradient(gw * 0.54, gh * 0.58, 10, gw * 0.54, gh * 0.58, gw * 0.38);
  botPurple.addColorStop(0.0, "rgba(146, 62, 242, 0.30)");
  botPurple.addColorStop(0.45, "rgba(116, 46, 224, 0.11)");
  botPurple.addColorStop(0.8, "rgba(92, 32, 190, 0.02)");
  botPurple.addColorStop(1.0, "rgba(92, 32, 190, 0.0)");
  gctx.fillStyle = botPurple;
  gctx.fillRect(0, 0, gw, gh);

  const glowTex = new THREE.CanvasTexture(gc);
  glowTex.colorSpace = THREE.SRGBColorSpace;

  return { signTex, glowTex };
}

/**
 * Matte-Black Detailing Ceiling Texture with True Physical Edge-Glow LED Bounce
 * Replicates the signature bright neutral halo hugging every single glowing hex tube
 * on the matte-black ceiling at no GPU bloom cost
 */
function createHexCeilingTexture(hexLayout, roomSize, maxAniso = 8) {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  // Matte-black ceiling paint
  ctx.fillStyle = "#0e1013";
  ctx.fillRect(0, 0, size, size);

  // Subtle matte ceiling acoustic/drywall grid seams
  ctx.strokeStyle = "rgba(255, 255, 255, 0.032)";
  ctx.lineWidth = 1.5;
  const step = size / 8;
  for (let i = 1; i < 8; i++) {
    ctx.beginPath(); ctx.moveTo(i * step, 0); ctx.lineTo(i * step, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * step); ctx.lineTo(size, i * step); ctx.stroke();
  }

  const toPx = (v) => ((v + roomSize * 0.5) / roomSize) * size;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1. Soft cell interior wash so the ceiling inside each hex is rich shaded graphite (never a dead black hole!)
  hexLayout.cells.forEach(([hx, hz, rad]) => {
    const px = toPx(hx);
    const py = toPx(hz);
    const pr = (rad / roomSize) * size * 1.25;
    const g = ctx.createRadialGradient(px, py, pr * 0.1, px, py, pr);
    g.addColorStop(0.0, "rgba(42, 46, 52, 0.52)");
    g.addColorStop(0.75, "rgba(68, 72, 78, 0.42)");
    g.addColorStop(1.0, "rgba(14, 16, 19, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  });

  // 2. Smooth photographic upward LED bounce glow directly tracing every hex rib (true Gaussian blur - zero banding!)
  ctx.save();
  ctx.filter = "blur(18px)";
  ctx.strokeStyle = "rgba(215, 220, 226, 0.42)";
  ctx.lineWidth = 14;
  ctx.beginPath();
  hexLayout.edges.forEach(([x1, z1, x2, z2]) => {
    ctx.moveTo(toPx(x1), toPx(z1));
    ctx.lineTo(toPx(x2), toPx(z2));
  });
  ctx.stroke();

  ctx.filter = "blur(5px)";
  ctx.strokeStyle = "rgba(240, 244, 248, 0.52)";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/** Custom Obsidian & Brushed Silver Honolulu Show License Plate */
function createHonoluluPlateTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#090b0e";
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = "#9aa6b4";
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = "#8cb2c9";
  ctx.font = "700 20px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("HAWAII · OʻAHU", 256, 42);
  ctx.fillStyle = "#f2f5f8";
  ctx.font = "800 50px sans-serif";
  ctx.fillText("HONOLULU", 256, 98);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Sculpted 4-Wheel + Underbody Ambient Occlusion Contact Shadow (Physically Grounds the SUV on Marbled Epoxy) */
function createContactShadowTexture() {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  ctx.save();
  ctx.translate(size * 0.5, size * 0.5);
  ctx.scale(0.82, 1.0);
  const body = ctx.createRadialGradient(0, 0, size * 0.08, 0, 0, size * 0.48);
  body.addColorStop(0, "rgba(0,0,0,0.92)");
  body.addColorStop(0.56, "rgba(0,0,0,0.58)");
  body.addColorStop(0.82, "rgba(0,0,0,0.16)");
  body.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.48, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const wheelPatches = [
    [size * 0.25, size * 0.24],
    [size * 0.75, size * 0.24],
    [size * 0.25, size * 0.76],
    [size * 0.75, size * 0.76]
  ];
  wheelPatches.forEach(([wx, wy]) => {
    const wg = ctx.createRadialGradient(wx, wy, 4, wx, wy, size * 0.13);
    wg.addColorStop(0, "rgba(0,0,0,0.98)");
    wg.addColorStop(0.45, "rgba(0,0,0,0.62)");
    wg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.arc(wx, wy, size * 0.13, 0, Math.PI * 2);
    ctx.fill();
  });

  return new THREE.CanvasTexture(c);
}

// ==========================================================================
// HEXAGRID LED GEOMETRY GENERATOR (DEDUPLICATED & MERGED - 2 DRAW CALLS TOTAL!)
// ==========================================================================

/** Generates deduplicated honeycomb edge segments + cell centers for a bold unified detailing Hexagrid */
function computeHexGridLayout() {
  const hexR = 0.68; // Hex cell radius in meters
  const dx = hexR * 1.5;
  const dz = hexR * Math.sqrt(3);

  const cells = [];

  // Unified bold architectural honeycomb canopy spanning the detailing bay cleanly (zero floating disconnected clusters!)
  for (let q = -4; q <= 4; q++) {
    for (let r = -3; r <= 3; r++) {
      const cx = q * dx;
      const cz = (r + (Math.abs(q) % 2) * 0.5) * dz;
      if (Math.abs(cx) <= 4.35 && Math.abs(cz) <= 3.75) {
        cells.push([cx, cz, hexR]);
      }
    }
  }

  // Deduplicate shared hexagonal edges so adjacent cells share a single clean LED tube
  const edgeMap = new Map();
  const keyPt = (x, z) => `${Math.round(x * 100)},${Math.round(z * 100)}`;

  cells.forEach(([cx, cz, rad]) => {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      pts.push([cx + Math.cos(a) * rad, cz + Math.sin(a) * rad]);
    }
    for (let i = 0; i < 6; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % 6];
      const k1 = keyPt(p1[0], p1[1]);
      const k2 = keyPt(p2[0], p2[1]);
      const eKey = k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`;
      if (!edgeMap.has(eKey)) {
        edgeMap.set(eKey, [p1[0], p1[1], p2[0], p2[1]]);
      }
    }
  });

  // Crisp outer rectangular perimeter LED frame enclosing the honeycomb canopy
  const fw = 5.05;
  const fd = 4.42;
  const borderEdges = [
    [-fw, -fd, fw, -fd],
    [fw, -fd, fw, fd],
    [fw, fd, -fw, fd],
    [-fw, fd, -fw, -fd]
  ];

  return {
    cells,
    edges: [...edgeMap.values(), ...borderEdges]
  };
}

/** Builds the entire Hexagrid LED Ceiling in just 2 merged BufferGeometries (Housing + Luminous Diffuser) */
function buildMergedHexCeilingMesh(edges, ceilY) {
  const housingGeos = [];
  const diffuserGeos = [];

  const up = new THREE.Vector3(0, 1, 0);
  const quat = new THREE.Quaternion();
  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const scale = new THREE.Vector3(1, 1, 1);

  edges.forEach(([x1, z1, x2, z2]) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return;
    const angle = Math.atan2(dx, dz);

    // Matte-black slim aluminum mounting channel
    const hGeo = new THREE.BoxGeometry(0.062, 0.044, len + 0.048);
    quat.setFromAxisAngle(up, angle);
    pos.set((x1 + x2) * 0.5, ceilY - 0.032, (z1 + z2) * 0.5);
    mat4.compose(pos, quat, scale);
    hGeo.applyMatrix4(mat4);
    housingGeos.push(hGeo);

    // Crisp luminous 5500K neutral daylight LED diffuser tube
    const dGeo = new THREE.BoxGeometry(0.04, 0.024, len + 0.03);
    pos.set((x1 + x2) * 0.5, ceilY - 0.056, (z1 + z2) * 0.5);
    mat4.compose(pos, quat, scale);
    dGeo.applyMatrix4(mat4);
    diffuserGeos.push(dGeo);
  });

  const mergedHousing = mergeGeometries(housingGeos, false);
  const mergedDiffuser = mergeGeometries(diffuserGeos, false);
  housingGeos.forEach((g) => g.dispose());
  diffuserGeos.forEach((g) => g.dispose());

  return { mergedHousing, mergedDiffuser };
}

/**
 * Custom Detailing Garage PMREM Environment Map
 * Projects the EXACT overhead Hexagonal LED Grid + neutral daylight windows + bright marbled floor bounce
 * onto the Lexus RX 450h clearcoat so the 9H side gleams with crisp hexagonal reflections from every angle
 */
function buildGarageEnv(renderer, hexEdges) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const env = new THREE.Scene();
  env.background = new THREE.Color(0x111316);

  // Neutral matte-charcoal enclosed garage walls in PMREM
  const wallBox = new THREE.Mesh(
    new THREE.BoxGeometry(17, 4.4, 17),
    new THREE.MeshBasicMaterial({ color: 0x2a2d33, side: THREE.BackSide })
  );
  wallBox.position.y = 2.1;
  env.add(wallBox);

  // Luminous neutral marbled epoxy floor bounce (gives silky metallic lower-door reflections!)
  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshBasicMaterial({ color: 0x62666d })
  );
  floorBounce.rotation.x = -Math.PI / 2;
  floorBounce.position.y = 0.0;
  env.add(floorBounce);

  // Crisp glowing Hexagonal LED Grid directly on the PMREM ceiling
  const envTubeGeos = [];
  const up = new THREE.Vector3(0, 1, 0);
  const quat = new THREE.Quaternion();
  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3(1, 1, 1);

  hexEdges.forEach(([x1, z1, x2, z2]) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return;
    const g = new THREE.BoxGeometry(0.088, 0.03, len + 0.04);
    quat.setFromAxisAngle(up, Math.atan2(dx, dz));
    pos.set((x1 + x2) * 0.5, 4.02, (z1 + z2) * 0.5);
    mat4.compose(pos, quat, sc);
    g.applyMatrix4(mat4);
    envTubeGeos.push(g);
  });
  const envHexGeo = mergeGeometries(envTubeGeos, false);
  envTubeGeos.forEach((g) => g.dispose());
  env.add(new THREE.Mesh(envHexGeo, new THREE.MeshBasicMaterial({ color: 0xffffff })));

  // Soft diffused ceiling fill halo around the hex canopy
  const softCanopy = new THREE.Mesh(
    new THREE.PlaneGeometry(10.6, 9.2),
    new THREE.MeshBasicMaterial({ color: 0x3b3f46, side: THREE.DoubleSide })
  );
  softCanopy.rotation.x = Math.PI / 2;
  softCanopy.position.set(0, 4.16, 0);
  env.add(softCanopy);

  // Subtle pink-purple neon sign bounce along +X wall (soft neon sheen on passenger-side clearcoat)
  const neonEnvPink = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.15),
    new THREE.MeshBasicMaterial({ color: 0x9e357c, side: THREE.DoubleSide })
  );
  neonEnvPink.position.set(8.2, 2.35, 1.25);
  neonEnvPink.rotation.y = -Math.PI / 2;
  env.add(neonEnvPink);

  const neonEnvPurple = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.15),
    new THREE.MeshBasicMaterial({ color: 0x6b32a8, side: THREE.DoubleSide })
  );
  neonEnvPurple.position.set(8.2, 2.35, -1.15);
  neonEnvPurple.rotation.y = -Math.PI / 2;
  env.add(neonEnvPurple);

  // Subtle horizontal workstation bounce along -X wall (sculpts driver-side doors cleanly in Side profile view!)
  const leftBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.45),
    new THREE.MeshBasicMaterial({ color: 0x767c85, side: THREE.DoubleSide })
  );
  leftBounce.position.set(-8.15, 1.85, 0.8);
  leftBounce.rotation.y = Math.PI / 2;
  env.add(leftBounce);

  // Cool frosted-glass sectional garage door glow along +Z wall
  const doorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.0, 2.7),
    new THREE.MeshBasicMaterial({ color: 0x7c8692, side: THREE.DoubleSide })
  );
  doorGlow.position.set(0, 1.55, 8.2);
  doorGlow.rotation.y = Math.PI;
  env.add(doorGlow);

  // Subtle warm butcher-block wood workbench bounce along -Z wall
  const wbBack = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 1.2),
    new THREE.MeshBasicMaterial({ color: 0x615040, side: THREE.DoubleSide })
  );
  wbBack.position.set(0, 1.15, -8.1);
  env.add(wbBack);

  const rt = pmrem.fromScene(env, 0.02);
  envHexGeo.dispose();
  pmrem.dispose();
  return rt;
}

/** Physically-Based Real-Time World-Space 50/50 Clearcoat Shader (Stage 1 / Stage 2 / 9H Ceramic + Interactive Hover Rim) */
function enhancePaintMaterial(baseMat, sharedUniforms) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: sharedUniforms.uPaintColor.value.clone(),
    metalness: 0.36,
    roughness: 0.018,
    ior: 1.54,
    clearcoat: 1.0,
    clearcoatRoughness: 0.004,
    envMapIntensity: 2.85,
    reflectivity: 1.0
  });

  if (baseMat && baseMat.normalMap) {
    mat.normalMap = baseMat.normalMap;
    mat.normalScale = baseMat.normalScale ? baseMat.normalScale.clone() : new THREE.Vector2(1, 1);
  }

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMode = sharedUniforms.uMode;
    shader.uniforms.uSplitX = sharedUniforms.uSplitX;
    shader.uniforms.uLineColor = sharedUniforms.uLineColor;
    shader.uniforms.uBeforeTint = sharedUniforms.uBeforeTint;
    shader.uniforms.uSwirlMap = sharedUniforms.uSwirlMap;
    shader.uniforms.uFinishLevel = sharedUniforms.uFinishLevel;
    shader.uniforms.uHoverPaint = sharedUniforms.uHoverPaint;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         varying vec3 vWorldPos;
         varying vec3 vWorldNormal;
         varying vec2 vSwirlUv;`
      )
      .replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
         vec4 hcpWp = modelMatrix * vec4(transformed, 1.0);
         vWorldPos = hcpWp.xyz;
         vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
         vSwirlUv = vec2(hcpWp.x * 1.55 + hcpWp.y * 0.72, hcpWp.z * 1.55 + hcpWp.y * 0.92);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform float uMode;
         uniform float uSplitX;
         uniform vec3 uLineColor;
         uniform vec3 uBeforeTint;
         uniform sampler2D uSwirlMap;
         uniform float uFinishLevel;
         uniform float uHoverPaint;
         varying vec3 vWorldPos;
         varying vec3 vWorldNormal;
         varying vec2 vSwirlUv;`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         float hcpPol = (uMode < 0.5) ? 0.0 : ((uMode < 1.5) ? (1.0 - smoothstep(uSplitX - 0.008, uSplitX + 0.008, vWorldPos.x)) : 1.0);
         vec3 swSample = texture2D(uSwirlMap, vSwirlUv * 1.45).rgb;
         float haze = swSample.g;
         vec3 beforeColor = mix(diffuseColor.rgb, uBeforeTint, 0.14 + haze * 0.14);
         // Stage 1 (0.95) -> Stage 2 (0.86) -> 9H Ceramic deep wet optical jetting (0.74)
         float jetFactor = (uFinishLevel < 0.5) ? 0.95 : ((uFinishLevel < 1.5) ? 0.86 : 0.74);
         vec3 afterColor = diffuseColor.rgb * jetFactor;
         diffuseColor.rgb = mix(beforeColor, afterColor, hcpPol);`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
         float hcpPolR = (uMode < 0.5) ? 0.0 : ((uMode < 1.5) ? (1.0 - smoothstep(uSplitX - 0.008, uSplitX + 0.008, vWorldPos.x)) : 1.0);
         vec3 swR = texture2D(uSwirlMap, vSwirlUv * 1.45).rgb;
         float rawRough = clamp(0.19 + swR.g * 0.16 + swR.r * 0.10, 0.17, 0.42);
         float targetRough = (uFinishLevel < 0.5) ? 0.068 : ((uFinishLevel < 1.5) ? 0.020 : 0.010);
         roughnessFactor = mix(rawRough, targetRough, hcpPolR);`
      )
      .replace(
        "#include <clearcoat_roughness_fragment>",
        `#include <clearcoat_roughness_fragment>
         float hcpPolC = (uMode < 0.5) ? 0.0 : ((uMode < 1.5) ? (1.0 - smoothstep(uSplitX - 0.008, uSplitX + 0.008, vWorldPos.x)) : 1.0);
         vec3 swC = texture2D(uSwirlMap, vSwirlUv * 1.45).rgb;
         float targetCc = (uFinishLevel < 0.5) ? 0.84 : 1.0;
         float targetCcR = (uFinishLevel < 0.5) ? 0.044 : ((uFinishLevel < 1.5) ? 0.008 : 0.0015);
         clearcoatFactor = mix(0.62, targetCc, hcpPolC);
         clearcoatRoughnessFactor = mix(clamp(0.22 + swC.g * 0.20 + swC.r * 0.16, 0.20, 0.48), targetCcR, hcpPolC);`
      )
      .replace(
        "#include <dithering_fragment>",
        `float hcpPolD = (uMode < 0.5) ? 0.0 : ((uMode < 1.5) ? (1.0 - smoothstep(uSplitX - 0.008, uSplitX + 0.008, vWorldPos.x)) : 1.0);
         vec3 V = normalize(cameraPosition - vWorldPos);
         vec3 N = normalize(vWorldNormal);
         float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.5);
         // Noticeable light residual hairline on Stage 1 (0.28), razor-clean on Stage 2 / 9H (0.0)
         float residualDefect = (uFinishLevel < 0.5) ? 0.28 : 0.0;
         float defectWeight = mix(1.0, residualDefect, hcpPolD);
         if (defectWeight > 0.01) {
           vec3 L1 = normalize(vec3(2.8, 3.8, 2.8) - vWorldPos);
           vec3 L2 = normalize(vec3(-2.8, 3.8, -2.8) - vWorldPos);
           vec3 L3 = normalize(vec3(-3.2, 3.8, 2.2) - vWorldPos);
           vec3 L4 = normalize(vec3(3.2, 3.8, -2.2) - vWorldPos);
           vec3 L5 = normalize(vec3(0.0, 3.8, 0.0) - vWorldPos);
           float specHalo =
             pow(max(dot(N, normalize(L1 + V)), 0.0), 18.0) * 1.05 +
             pow(max(dot(N, normalize(L2 + V)), 0.0), 18.0) * 0.9 +
             pow(max(dot(N, normalize(L3 + V)), 0.0), 16.0) * 0.8 +
             pow(max(dot(N, normalize(L4 + V)), 0.0), 16.0) * 0.8 +
             pow(max(dot(N, normalize(L5 + V)), 0.0), 14.0) * 0.95;
           vec3 swD = texture2D(uSwirlMap, vSwirlUv * 1.45).rgb;
           vec3 swD2 = texture2D(uSwirlMap, vSwirlUv * 2.85 + vec2(0.37, 0.19)).rgb;
           float fineHair = max(swD.r, swD2.r * 0.78);
           float waterHaze = swD.g;
           float swirlSpecular = fineHair * clamp(specHalo, 0.0, 1.35) * defectWeight;
           float milkyHaze = waterHaze * (0.025 + 0.14 * clamp(specHalo, 0.0, 1.0) + 0.04 * fresnel) * defectWeight;
           gl_FragColor.rgb += vec3(0.90, 0.93, 0.97) * (swirlSpecular * 0.34 + milkyHaze * 0.22);
         }
         if (uHoverPaint > 0.01) {
           gl_FragColor.rgb += vec3(0.56, 0.72, 0.86) * (fresnel * 0.22 + 0.025) * uHoverPaint;
         }
         if (uMode > 0.5 && uMode < 1.5) {
           float d = abs(vWorldPos.x - uSplitX);
           float seam = 1.0 - smoothstep(0.0, 0.0055, d);
           gl_FragColor.rgb = mix(gl_FragColor.rgb, uLineColor, seam * 0.58);
         }
         #include <dithering_fragment>`
      );
  };

  mat.customProgramCacheKey = () => "hcp-dual-paint-v8-interactive";
  return mat;
}

/** Procedural Cloudy Yellowed UV-Oxidation Map for Authentic Headlight & Taillight Restoration Before/After */
function createHeadlightOxidationTexture() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#cfc288";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 8 + Math.random() * 34;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const warm = i % 3 === 0;
    g.addColorStop(0, warm ? "rgba(218, 198, 126, 0.42)" : "rgba(232, 228, 206, 0.38)");
    g.addColorStop(1, "rgba(180, 168, 118, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 1400; i++) {
    const shade = Math.random() > 0.4 ? "rgba(242,236,204,0.16)" : "rgba(145,126,72,0.15)";
    ctx.fillStyle = shade;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Real-Time 3D Front Headlights & Rear Taillights Restoration Shader
 *  Front (z > 0.4): Cloudy UV-yellowed haze BEFORE vs crystal-clear optical glass AFTER
 *  Rear  (z < -0.4): Scuffed, chalky-scratched dull polycarbonate BEFORE vs deep glossy crystal AFTER
 */
function enhanceHeadlightGlassMaterial(sharedUniforms, oxTex) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xeef4fc,
    metalness: 0.05,
    roughness: 0.02,
    ior: 1.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.24,
    envMapIntensity: 2.5
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMode = sharedUniforms.uMode;
    shader.uniforms.uSplitX = sharedUniforms.uSplitX;
    shader.uniforms.uHoverLights = sharedUniforms.uHoverLights;
    shader.uniforms.uOxMap = { value: oxTex };
    shader.uniforms.uSwirlMap = sharedUniforms.uSwirlMap;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         varying vec3 vHlWorldPos;`
      )
      .replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
         vHlWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform float uMode;
         uniform float uSplitX;
         uniform float uHoverLights;
         uniform sampler2D uOxMap;
         uniform sampler2D uSwirlMap;
         varying vec3 vHlWorldPos;`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         float isFrontHl = smoothstep(0.4, 0.9, vHlWorldPos.z);
         float isRearTl = smoothstep(-0.4, -0.9, vHlWorldPos.z);
         float hlPol = (uMode < 0.5) ? 0.0 : ((uMode < 1.5) ? (1.0 - smoothstep(uSplitX - 0.02, uSplitX + 0.02, vHlWorldPos.x)) : 1.0);
         float frontCloudy = (1.0 - hlPol) * isFrontHl;
         float rearScuffed = (1.0 - hlPol) * isRearTl;
         vec3 oxCol = texture2D(uOxMap, vHlWorldPos.xy * 3.8 + vec2(0.15, 0.25)).rgb;
         vec3 rearSw1 = texture2D(uSwirlMap, vHlWorldPos.xy * 4.6 + vec2(0.12, 0.31)).rgb;
         vec3 rearSw2 = texture2D(uSwirlMap, vHlWorldPos.xy * 8.2 + vec2(0.43, 0.17)).rgb;
         float rearScratch = clamp(max(rearSw1.r, rearSw2.r * 0.85) + rearSw1.b * 0.45, 0.0, 1.0);
         float rearHaze = clamp(rearSw1.g * 0.8 + (oxCol.r - 0.5) * 0.45 + 0.35, 0.0, 1.0);
         // Realistic weathered, dull, micro-scuffed crimson-haze polycarbonate on oxidized rear lenses
         vec3 rearDullCol = mix(vec3(0.30, 0.06, 0.08), vec3(0.66, 0.46, 0.48), rearScratch * 0.68 + rearHaze * 0.24);
         diffuseColor.rgb = mix(diffuseColor.rgb, oxCol * 0.94, frontCloudy * 0.94);
         diffuseColor.rgb = mix(diffuseColor.rgb, rearDullCol, rearScuffed * 0.88);
         diffuseColor.a = mix(diffuseColor.a, 0.88, frontCloudy);
         diffuseColor.a = mix(diffuseColor.a, 0.54 + rearScratch * 0.18, rearScuffed);`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
         float isFrontHlR = smoothstep(0.4, 0.9, vHlWorldPos.z);
         float isRearTlR = smoothstep(-0.4, -0.9, vHlWorldPos.z);
         float hlPolR = (uMode < 0.5) ? 0.0 : ((uMode < 1.5) ? (1.0 - smoothstep(uSplitX - 0.02, uSplitX + 0.02, vHlWorldPos.x)) : 1.0);
         float cloudyR = (1.0 - hlPolR) * max(isFrontHlR, isRearTlR);
         roughnessFactor = mix(roughnessFactor, 0.74, cloudyR);`
      )
      .replace(
        "#include <clearcoat_roughness_fragment>",
        `#include <clearcoat_roughness_fragment>
         float isFrontHlC = smoothstep(0.4, 0.9, vHlWorldPos.z);
         float isRearTlC = smoothstep(-0.4, -0.9, vHlWorldPos.z);
         float hlPolC = (uMode < 0.5) ? 0.0 : ((uMode < 1.5) ? (1.0 - smoothstep(uSplitX - 0.02, uSplitX + 0.02, vHlWorldPos.x)) : 1.0);
         float cloudyC = (1.0 - hlPolC) * max(isFrontHlC, isRearTlC);
         clearcoatFactor = mix(1.0, 0.08, cloudyC);
         clearcoatRoughnessFactor = mix(0.02, 0.76, cloudyC);`
      )
      .replace(
        "#include <dithering_fragment>",
        `float isFrontHlD = smoothstep(0.4, 0.9, vHlWorldPos.z);
         float isRearTlD = smoothstep(-0.4, -0.9, vHlWorldPos.z);
         float hlPolD = (uMode < 0.5) ? 0.0 : ((uMode < 1.5) ? (1.0 - smoothstep(uSplitX - 0.02, uSplitX + 0.02, vHlWorldPos.x)) : 1.0);
         float frontCloudyD = (1.0 - hlPolD) * isFrontHlD;
         float rearScuffedD = (1.0 - hlPolD) * isRearTlD;
         // Soft milky UV scatter glow on yellowed unpolished front lens
         gl_FragColor.rgb += vec3(0.32, 0.29, 0.16) * frontCloudyD * 0.42;
         // Fine chalky wash-brush micro-scratches & weathered matte haze on unpolished rear taillights
         if (rearScuffedD > 0.01) {
           vec3 rSw = texture2D(uSwirlMap, vHlWorldPos.xy * 5.8 + vec2(0.21, 0.09)).rgb;
           vec3 rSw2 = texture2D(uSwirlMap, vHlWorldPos.xy * 9.5 + vec2(0.51, 0.33)).rgb;
           float scuffGlint = max(max(rSw.r, rSw2.r * 0.85), rSw.b * 0.72);
           gl_FragColor.rgb += vec3(0.46, 0.34, 0.36) * rearScuffedD * (0.06 + scuffGlint * 0.34);
         }
         if (uHoverLights > 0.01 && isFrontHlD > 0.5) {
           gl_FragColor.rgb += vec3(0.55, 0.76, 0.94) * 0.24 * uHoverLights;
         }
         #include <dithering_fragment>`
      );
  };

  mat.customProgramCacheKey = () => "hcp-headlight-taillight-glass-v3";
  return mat;
}

/** Real-Time 3D Headlight DRL Optics (Dim Warm-Foggy Yellow BEFORE vs Crisp 5800K White LED AFTER) */
function enhanceHeadlightLedMaterial(sharedUniforms) {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf5f9ff,
    emissive: 0xeef5ff,
    emissiveIntensity: 1.55,
    roughness: 0.12,
    metalness: 0.1
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMode = sharedUniforms.uMode;
    shader.uniforms.uSplitX = sharedUniforms.uSplitX;
    shader.uniforms.uHoverLights = sharedUniforms.uHoverLights;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         varying vec3 vLedWorldPos;`
      )
      .replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
         vLedWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform float uMode;
         uniform float uSplitX;
         uniform float uHoverLights;
         varying vec3 vLedWorldPos;`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
         float ledPol = (uMode < 0.5) ? 0.0 : ((uMode < 1.5) ? (1.0 - smoothstep(uSplitX - 0.02, uSplitX + 0.02, vLedWorldPos.x)) : 1.0);
         vec3 hazyBeam = vec3(0.46, 0.40, 0.20);
         vec3 crispBeam = totalEmissiveRadiance * 1.15;
         totalEmissiveRadiance = mix(hazyBeam, crispBeam, ledPol);
         totalEmissiveRadiance += vec3(0.35, 0.55, 0.72) * uHoverLights * 0.45;`
      );
  };

  mat.customProgramCacheKey = () => "hcp-headlight-led-v2";
  return mat;
}

/** Real-Time 3D Rear Taillight Ruby Optics (Dull Scuffed Faded Red BEFORE vs Jewel-Crisp Glossy Ruby AFTER) */
function enhanceTailLightLedMaterial(sharedUniforms) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x7c080c,
    emissive: 0xc2161d,
    emissiveIntensity: 1.05,
    roughness: 0.12,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMode = sharedUniforms.uMode;
    shader.uniforms.uSplitX = sharedUniforms.uSplitX;
    shader.uniforms.uSwirlMap = sharedUniforms.uSwirlMap;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         varying vec3 vTlWorldPos;`
      )
      .replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
         vTlWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform float uMode;
         uniform float uSplitX;
         uniform sampler2D uSwirlMap;
         varying vec3 vTlWorldPos;`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         float tlPol = (uMode < 0.5) ? 0.0 : ((uMode < 1.5) ? (1.0 - smoothstep(uSplitX - 0.02, uSplitX + 0.02, vTlWorldPos.x)) : 1.0);
         vec3 tlSw = texture2D(uSwirlMap, vTlWorldPos.xy * 5.2 + vec2(0.18, 0.24)).rgb;
         float tlScuff = max(tlSw.r, tlSw.b * 0.7);
         vec3 dullRuby = mix(vec3(0.40, 0.22, 0.23), vec3(0.68, 0.58, 0.60), tlScuff * 0.55);
         diffuseColor.rgb = mix(dullRuby, diffuseColor.rgb, tlPol);`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
         float tlPolR = (uMode < 0.5) ? 0.0 : ((uMode < 1.5) ? (1.0 - smoothstep(uSplitX - 0.02, uSplitX + 0.02, vTlWorldPos.x)) : 1.0);
         roughnessFactor = mix(0.72, 0.10, tlPolR);`
      )
      .replace(
        "#include <clearcoat_roughness_fragment>",
        `#include <clearcoat_roughness_fragment>
         float tlPolC = (uMode < 0.5) ? 0.0 : ((uMode < 1.5) ? (1.0 - smoothstep(uSplitX - 0.02, uSplitX + 0.02, vTlWorldPos.x)) : 1.0);
         clearcoatFactor = mix(0.08, 1.0, tlPolC);
         clearcoatRoughnessFactor = mix(0.74, 0.02, tlPolC);`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
         float tlPolE = (uMode < 0.5) ? 0.0 : ((uMode < 1.5) ? (1.0 - smoothstep(uSplitX - 0.02, uSplitX + 0.02, vTlWorldPos.x)) : 1.0);
         vec3 dimHazyRed = vec3(0.34, 0.11, 0.12);
         vec3 crispRuby = totalEmissiveRadiance * 1.15;
         totalEmissiveRadiance = mix(dimHazyRed, crispRuby, tlPolE);`
      );
  };

  mat.customProgramCacheKey = () => "hcp-taillight-led-v2";
  return mat;
}

// ==========================================================================
// 3D RUNNING YELLOW CONTOUR TRACE SYSTEM (EXACT MESH BOUNDARY EXTRACTION)
// Extracts exact closed 3D loops around Headlights, Hood, and Full Body
// and drives a continuous luminous golden-yellow perimeter comet shader.
// ==========================================================================

/** Extracts ordered closed boundary loops (edges shared by 1 triangle) from a normalized world-space mesh */
function extractBoundaryLoops(mesh, filterFn = null) {
  const geom = mesh.geometry;
  const pos = geom.attributes.position;
  const idx = geom.index;
  const m = mesh.matrixWorld;
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const qKey = (v) => `${Math.round(v.x * 400)},${Math.round(v.y * 400)},${Math.round(v.z * 400)}`;

  const ptMap = new Map();
  const edgeCount = new Map();
  const edgePairs = new Map();
  const triCount = idx ? idx.count / 3 : pos.count / 3;

  for (let t = 0; t < triCount; t++) {
    const i0 = idx ? idx.getX(t * 3) : t * 3;
    const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    vA.fromBufferAttribute(pos, i0).applyMatrix4(m);
    vB.fromBufferAttribute(pos, i1).applyMatrix4(m);
    vC.fromBufferAttribute(pos, i2).applyMatrix4(m);

    if (filterFn) {
      const cx = (vA.x + vB.x + vC.x) / 3;
      const cy = (vA.y + vB.y + vC.y) / 3;
      const cz = (vA.z + vB.z + vC.z) / 3;
      if (!filterFn(cx, cy, cz)) continue;
    }

    const vs = [vA.clone(), vB.clone(), vC.clone()];
    const ks = vs.map(qKey);
    ks.forEach((k, j) => {
      if (!ptMap.has(k)) ptMap.set(k, vs[j]);
    });

    const pairs = [
      [ks[0], ks[1]],
      [ks[1], ks[2]],
      [ks[2], ks[0]]
    ];
    for (const [a, b] of pairs) {
      if (a === b) continue;
      const ek = a < b ? `${a}|${b}` : `${b}|${a}`;
      edgeCount.set(ek, (edgeCount.get(ek) || 0) + 1);
      edgePairs.set(ek, [a, b]);
    }
  }

  const adj = new Map();
  for (const [ek, c] of edgeCount.entries()) {
    if (c !== 1) continue;
    const [a, b] = edgePairs.get(ek);
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push(b);
    adj.get(b).push(a);
  }

  const visited = new Set();
  const loops = [];
  for (const start of adj.keys()) {
    if (visited.has(start)) continue;
    const chain = [start];
    visited.add(start);
    let cur = start;
    while (true) {
      const nbs = (adj.get(cur) || []).filter((n) => !visited.has(n));
      if (!nbs.length) break;
      cur = nbs[0];
      visited.add(cur);
      chain.push(cur);
    }
    const pts = chain.map((k) => ptMap.get(k));
    const closed = (adj.get(cur) || []).includes(start) && chain.length >= 6;
    if (!closed) continue;

    let perim = 0;
    for (let i = 0; i < pts.length; i++) {
      perim += pts[i].distanceTo(pts[(i + 1) % pts.length]);
    }
    const box = new THREE.Box3().setFromPoints(pts);
    loops.push({ pts, closed, perim, box });
  }

  loops.sort((a, b) => b.perim - a.perim);
  return loops;
}

/** Extracts a clean closed 3D outer perimeter loop for curved/multi-piece rear taillight lenses (zero inward dips) */
function extractRearSilhouetteLoop(mesh, filterFn) {
  const pos = mesh.geometry.attributes.position;
  const m = mesh.matrixWorld;
  const v = new THREE.Vector3();
  const cellMap = new Map();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(m);
    if (!filterFn(v.x, v.y, v.z)) continue;
    const k = `${Math.round(v.x * 160)},${Math.round(v.y * 160)}`;
    const prev = cellMap.get(k);
    if (!prev || v.z < prev.z) cellMap.set(k, v.clone());
  }
  const uniq = Array.from(cellMap.values());
  if (uniq.length < 6) return null;

  // Monotone-chain 2D convex hull in (x, y) - guaranteed crisp outer outline with zero inward trunk-seam dips
  uniq.sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower = [];
  for (const p of uniq) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (let i = uniq.length - 1; i >= 0; i--) {
    const p = uniq[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  const hull = lower.concat(upper);
  if (hull.length < 4) return null;

  // Subdivide longer hull edges slightly so CatmullRom hugs the crisp taillight corners tightly without bulging
  const dense = [];
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i];
    const b = hull[(i + 1) % hull.length];
    dense.push(a);
    const dist = a.distanceTo(b);
    if (dist > 0.14) {
      dense.push(a.clone().lerp(b, 0.33));
      dense.push(a.clone().lerp(b, 0.67));
    }
  }
  return dense;
}

/** Casts 360° inward horizontal rays onto the Lexus exterior to form a seamless full-body ceramic contour */
function extractFullBodyContour(targetMeshes, yHeight = 0.78, steps = 84) {
  const rc = new THREE.Raycaster();
  const origin = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const rawPts = [];

  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const rx = Math.cos(angle);
    const rz = Math.sin(angle);
    origin.set(rx * 4.2, yHeight, rz * 4.2);
    dir.set(-rx, 0, -rz).normalize();
    rc.set(origin, dir);
    const hits = rc.intersectObjects(targetMeshes, false);
    if (hits.length) {
      const p = hits[0].point.clone();
      p.x += rx * 0.016;
      p.z += rz * 0.016;
      rawPts.push(p);
    }
  }
  if (rawPts.length < 24) return null;

  // Light 3-point Laplacian smoothing to iron out tiny wheel-arch or door-handle steps
  const smooth = rawPts.map((p, i) => {
    const prev = rawPts[(i - 1 + rawPts.length) % rawPts.length];
    const next = rawPts[(i + 1) % rawPts.length];
    return new THREE.Vector3(
      prev.x * 0.22 + p.x * 0.56 + next.x * 0.22,
      p.y,
      prev.z * 0.22 + p.z * 0.56 + next.z * 0.22
    );
  });
  return smooth;
}

/** Luminous Animated Warm-Gold / Yellow Running Perimeter Shader (Zero Jagged Edges) */
function createRunningContourMaterial({ speed = 0.36, comets = 2.0, isHalo = false } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uBoost: { value: 0 },
      uSpeed: { value: speed },
      uComets: { value: comets },
      uIsHalo: { value: isHalo ? 1.0 : 0.0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uBoost;
      uniform float uSpeed;
      uniform float uComets;
      uniform float uIsHalo;
      varying vec2 vUv;

      void main() {
        // Continuous chasing golden-yellow light comet(s) wrapping 0..1 around the closed contour
        float phase = fract(vUv.x * uComets - uTime * uSpeed);
        float headSharp = smoothstep(1.0, 0.945, phase);
        float tail = pow(phase, 3.2) * headSharp;
        float tip = smoothstep(0.88, 0.965, phase) * headSharp;

        // Subtle continuous warm-gold base outline so the full selected part boundary is always readable
        float baseRail = mix(0.24, 0.38, uBoost);
        float intensity = baseRail + tail * mix(0.85, 1.35, uBoost) + tip * 0.75;

        // Luxury warm-gold -> vivid yellow -> crisp white-gold tip palette
        vec3 colTail = vec3(1.00, 0.66, 0.06);
        vec3 colMid  = vec3(1.00, 0.86, 0.20);
        vec3 colTip  = vec3(1.00, 0.97, 0.72);
        vec3 col = mix(colTail, colMid, clamp(tail * 1.15, 0.0, 1.0));
        col = mix(col, colTip, tip * (1.0 - uIsHalo * 0.65));

        // Soft cylindrical falloff across tube circumference
        float edgeSoft = sin(clamp(vUv.y, 0.0, 1.0) * 3.14159265);
        float alpha = uOpacity * intensity * mix(0.95, 0.32, uIsHalo) * mix(1.0, 0.55 + 0.45 * edgeSoft, uIsHalo);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `
  });
}

/** Builds a smooth dual-layer (crisp core + soft warm glow halo) closed 3D contour loop */
function buildContourLoopMeshes(rawPts, { radius = 0.0065, segments = 140, offsetOut = 0.009, offsetY = 0.003, stride = 1, coreMat, haloMat }) {
  const pts = [];
  for (let i = 0; i < rawPts.length; i += stride) pts.push(rawPts[i].clone());
  if (pts.length < 4) return [];

  const center = new THREE.Vector3();
  pts.forEach((p) => center.add(p));
  center.divideScalar(pts.length);

  const lifted = pts.map((p) => {
    const out = p.clone().sub(center);
    if (out.lengthSq() > 1e-6) out.normalize();
    return p.clone().addScaledVector(out, offsetOut).add(new THREE.Vector3(0, offsetY, 0));
  });

  const curve = new THREE.CatmullRomCurve3(lifted, true, "centripetal", 0.5);
  const coreGeo = new THREE.TubeGeometry(curve, segments, radius, 6, true);
  const haloGeo = new THREE.TubeGeometry(curve, segments, radius * 2.35, 6, true);

  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  coreMesh.renderOrder = 12;
  haloMesh.renderOrder = 11;
  return [haloMesh, coreMesh];
}

// ==========================================================================
// BUILD FULL 360° LUXURY HEX-LED & MARBLED EPOXY DETAILING GARAGE
// Zero posters, zero brand flags, zero logo plaques - pure architectural craft
// ==========================================================================
function buildLuxuryDetailingGarage(scene, hexLayout, maxAniso = 8, isMobile = false) {
  const garage = new THREE.Group();
  const roomW = BAY_HALF * 2; // 16.8m

  // ------------------------------------------------------------------------
  // 1. SEAMLESS POURED LIQUID-MARBLE METALLIC EPOXY FLOOR + HD MSAA REFLECTOR
  // ------------------------------------------------------------------------
  const reflRes = isMobile ? 1024 : 1536;
  const reflector = new Reflector(new THREE.PlaneGeometry(roomW + 0.2, roomW + 0.2), {
    clipBias: 0.0025,
    textureWidth: reflRes,
    textureHeight: reflRes,
    multisample: isMobile ? 2 : 4,
    color: 0xdce0e6 // Crisp pure mirror clarity so the hex ceiling lights reflect vividly across the marbled resin!
  });
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.y = -0.004;
  garage.add(reflector);

  const { colorMap: epoxyColor, roughMap: epoxyRough, bumpMap: epoxyBump } = createLiquidMarbleEpoxyTextures(
    maxAniso,
    isMobile
  );
  const epoxyFloorMat = new THREE.MeshPhysicalMaterial({
    map: epoxyColor,
    roughnessMap: epoxyRough,
    bumpMap: epoxyBump,
    bumpScale: 0.0028, // Subtle organic self-leveling poured resin shimmer
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true, // Per-pixel resin alpha: dark currents = deep mirror, white marble = lush pigment
    opacity: 0.85,
    depthWrite: false,
    envMapIntensity: 0.62
  });
  const epoxyFloor = new THREE.Mesh(new THREE.PlaneGeometry(roomW + 0.1, roomW + 0.1), epoxyFloorMat);
  epoxyFloor.rotation.x = -Math.PI / 2;
  epoxyFloor.position.y = 0.0;
  epoxyFloor.receiveShadow = true;
  garage.add(epoxyFloor);

  // Soft 4-wheel + chassis ambient occlusion contact shadow grounding the Lexus onto the epoxy
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 5.3),
    new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.9, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.004;
  garage.add(contactShadow);

  // ------------------------------------------------------------------------
  // SHARED ARCHITECTURAL GARAGE MATERIALS
  // ------------------------------------------------------------------------
  const { colorMap: wallColor, bumpMap: wallBump } = createGarageWallTexture(maxAniso);
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallColor,
    bumpMap: wallBump,
    bumpScale: 0.005,
    roughness: 0.86,
    metalness: 0.03,
    envMapIntensity: 0.36
  });

  const { colorMap: slatColor, bumpMap: slatBump } = createSlatwallTexture(maxAniso);
  const slatwallMat = new THREE.MeshStandardMaterial({
    map: slatColor,
    bumpMap: slatBump,
    bumpScale: 0.018,
    roughness: 0.72,
    metalness: 0.12,
    envMapIntensity: 0.42
  });

  const woodTex = createButcherBlockTexture(maxAniso);
  const butcherBlockMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.44,
    metalness: 0.04,
    envMapIntensity: 0.55
  });

  const cabinetMat = new THREE.MeshStandardMaterial({ color: 0x2c3037, roughness: 0.44, metalness: 0.38, envMapIntensity: 0.85 });
  const cabinetDarkMat = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.38, metalness: 0.48, envMapIntensity: 0.88 });
  const blackSteelMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.36, metalness: 0.76, envMapIntensity: 0.92 });
  const brushedAluminumMat = new THREE.MeshStandardMaterial({ color: 0xd8dde3, roughness: 0.22, metalness: 0.9, envMapIntensity: 1.45 });
  const galvanizedSteelMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.34, metalness: 0.84, envMapIntensity: 1.15 });
  const whiteTrimMat = new THREE.MeshStandardMaterial({ color: 0xe2e5e9, roughness: 0.42, metalness: 0.04, envMapIntensity: 0.48 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.54, metalness: 0.16, envMapIntensity: 0.42 });
  const ledWhiteMat = new THREE.MeshBasicMaterial({ color: 0xfbfdff }); // Crisp pure 5500K detailing LED white

  // ------------------------------------------------------------------------
  // 2. MATTE-BLACK CEILING WITH BAKED HEX BOUNCE + MERGED HEXAGRID LED ARRAY
  // ------------------------------------------------------------------------
  const ceilTex = createHexCeilingTexture(hexLayout, roomW, maxAniso);
  const ceilingDeck = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW + 0.2, roomW + 0.2),
    new THREE.MeshStandardMaterial({
      map: ceilTex,
      emissive: 0xd0d5dc,
      emissiveMap: ceilTex,
      emissiveIntensity: 0.62,
      roughness: 0.88,
      metalness: 0.04,
      envMapIntensity: 0.22
    })
  );
  ceilingDeck.rotation.x = Math.PI / 2;
  ceilingDeck.position.y = CEIL_Y;
  garage.add(ceilingDeck);

  // Subtle matte-black architectural structural ceiling soffit drop beam flanking side bay
  const soffitBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, roomW), blackSteelMat);
  soffitBeam.position.set(-5.85, CEIL_Y - 0.12, 0);
  garage.add(soffitBeam);

  // Merged Hexagrid LED Ceiling (ONLY 2 draw calls for the entire honeycomb light system!)
  const { mergedHousing, mergedDiffuser } = buildMergedHexCeilingMesh(hexLayout.edges, CEIL_Y);
  garage.add(new THREE.Mesh(mergedHousing, blackSteelMat));
  garage.add(new THREE.Mesh(mergedDiffuser, ledWhiteMat));

  // Overhead Galvanized Steel Garage Door Ceiling Tracks + Center Opener Rail (high at y=3.54m, clear of all cameras!)
  const railTrackZStart = 3.1;
  const railTrackLen = BAY_HALF - railTrackZStart;
  [-2.85, 2.85].forEach((tx) => {
    const track = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, railTrackLen), galvanizedSteelMat);
    track.position.set(tx, CEIL_Y - 0.34, railTrackZStart + railTrackLen * 0.5);
    garage.add(track);
    // Vertical slotted angle-iron hangers bolted to ceiling
    [railTrackZStart + 0.2, railTrackZStart + railTrackLen * 0.55].forEach((hz) => {
      const hanger = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.34, 0.032), galvanizedSteelMat);
      hanger.position.set(tx, CEIL_Y - 0.17, hz);
      garage.add(hanger);
    });
  });
  // Slim center opener T-rail + sleek matte-black motor housing tucked well behind the main hex canopy
  const centerRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, railTrackLen + 0.5), galvanizedSteelMat);
  centerRail.position.set(0, CEIL_Y - 0.28, railTrackZStart + railTrackLen * 0.5 - 0.25);
  garage.add(centerRail);
  const openerBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.44), blackSteelMat);
  openerBox.position.set(0, CEIL_Y - 0.28, railTrackZStart - 0.42);
  garage.add(openerBox);

  // ------------------------------------------------------------------------
  // 3. FOUR ENCLOSED ARCHITECTURAL GARAGE WALLS + CRISP BASEBOARD MOLDING
  // ------------------------------------------------------------------------
  const wallH = CEIL_Y + 0.05;
  const buildWallPlane = (w, x, z, rotY) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, wallH), wallMat);
    m.position.set(x, wallH * 0.5, z);
    m.rotation.y = rotY;
    m.receiveShadow = true;
    garage.add(m);
  };
  buildWallPlane(roomW, 0, -BAY_HALF, 0); // Back wall (-Z)
  buildWallPlane(roomW, 0, BAY_HALF, Math.PI); // Front wall (+Z)
  buildWallPlane(roomW, BAY_HALF, 0, -Math.PI / 2); // Right wall (+X)
  buildWallPlane(roomW, -BAY_HALF, 0, Math.PI / 2); // Left wall (-X)

  // Clean architectural two-tone garage baseboard (dark rubber shoe + crisp light-platinum molding strip)
  const addBaseboard = (len, x, z, rotY) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const blackBase = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, 0.04), darkTrimMat);
    blackBase.position.y = 0.08;
    g.add(blackBase);
    const whiteTrim = new THREE.Mesh(new THREE.BoxGeometry(len, 0.045, 0.048), whiteTrimMat);
    whiteTrim.position.y = 0.18;
    g.add(whiteTrim);
    garage.add(g);
  };
  addBaseboard(roomW, 0, -BAY_HALF + 0.02, 0);
  addBaseboard(roomW, BAY_HALF - 0.02, 0, -Math.PI / 2);
  addBaseboard(roomW, -BAY_HALF + 0.02, 0, Math.PI / 2);
  // Front wall baseboards flanking the sectional garage door
  addBaseboard(5.4, -5.7, BAY_HALF - 0.02, Math.PI);
  addBaseboard(5.4, 5.7, BAY_HALF - 0.02, Math.PI);

  // Subtle matte-black corner wall pilasters for architectural framing
  [
    [-BAY_HALF + 0.08, -BAY_HALF + 0.08],
    [BAY_HALF - 0.08, -BAY_HALF + 0.08],
    [-BAY_HALF + 0.08, BAY_HALF - 0.08],
    [BAY_HALF - 0.08, BAY_HALF - 0.08]
  ].forEach(([px, pz]) => {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.18, wallH, 0.18), darkTrimMat);
    pil.position.set(px, wallH * 0.5, pz);
    garage.add(pil);
  });

  // ------------------------------------------------------------------------
  // 4. BACK WALL (-Z = -8.4m) - PRO CABINETRY, TOOL CHEST & BUTCHER-BLOCK WORKBENCH
  //    no posters, no car-outline art, no logos
  // ------------------------------------------------------------------------
  const backStation = new THREE.Group();
  backStation.position.set(0, 0, -BAY_HALF + 0.34);

  // Left & Right Tall Matte-Charcoal Pro Locker Cabinets with Brushed Aluminum Vertical Handles
  [-2.62, 2.62].forEach((lx) => {
    const locker = new THREE.Group();
    locker.position.set(lx, 0, 0);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2.16, 0.56), cabinetMat);
    body.position.y = 1.08;
    body.castShadow = true;
    body.receiveShadow = true;
    locker.add(body);

    // Center vertical dark door seam
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.014, 2.08, 0.015), darkTrimMat);
    seam.position.set(0, 1.08, 0.282);
    locker.add(seam);

    // Full-height signature brushed-aluminum vertical handle strips
    [-0.036, 0.036].forEach((hx) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 2.06, 0.022), brushedAluminumMat);
      strip.position.set(hx, 1.08, 0.285);
      locker.add(strip);
    });

    // Recessed toe-kick plinth
    const toe = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.5), darkTrimMat);
    toe.position.set(0, 0.04, -0.02);
    locker.add(toe);

    backStation.add(locker);
  });

  // Flanking Low 4-Drawer Side Cabinets (between lockers and central rolling tool chest)
  [-1.66, 1.66].forEach((sx) => {
    const sideCab = new THREE.Group();
    sideCab.position.set(sx, 0, 0);

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.88, 0.54), cabinetDarkMat);
    box.position.y = 0.44;
    sideCab.add(box);

    for (let d = 0; d < 4; d++) {
      const pull = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.022, 0.02), brushedAluminumMat);
      pull.position.set(0, 0.16 + d * 0.195, 0.278);
      sideCab.add(pull);
    }
    backStation.add(sideCab);
  });

  // Central Pro 12-Drawer Steel Rolling Tool Chest with Warm Butcher-Block Wood Top
  const chest = new THREE.Group();
  const chestBody = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.86, 0.56), cabinetDarkMat);
  chestBody.position.y = 0.52;
  chestBody.castShadow = true;
  chestBody.receiveShadow = true;
  chest.add(chestBody);

  // Heavy-duty caster wheels under rolling chest
  [[-1.06, -0.2], [1.06, -0.2], [-1.06, 0.2], [1.06, 0.2]].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.036, 14), blackSteelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.045, wz);
    chest.add(wheel);
  });

  // Crisp full-width & split stainless horizontal drawer pulls
  const topPull = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.022, 0.022), brushedAluminumMat);
  topPull.position.set(0, 0.86, 0.288);
  chest.add(topPull);

  [-0.57, 0.57].forEach((colX) => {
    [0.72, 0.59, 0.46, 0.33, 0.19].forEach((dy) => {
      const pull = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.02, 0.022), brushedAluminumMat);
      pull.position.set(colX, dy, 0.288);
      chest.add(pull);
      const line = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.008, 0.012), darkTrimMat);
      line.position.set(colX, dy - 0.062, 0.282);
      chest.add(line);
    });
  });

  // Warm Natural Butcher-Block Wood Countertop spanning the rolling chest
  const chestWoodTop = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.052, 0.62), butcherBlockMat);
  chestWoodTop.position.set(0, 0.976, 0.015);
  chest.add(chestWoodTop);
  backStation.add(chest);

  // Sleek Minimalist Wall-Mounted Dark Glass Bay Display Screen above the workbench (clean standby off-glass, zero logos!)
  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.82, 0.038), blackSteelMat);
  tvFrame.position.set(0, 1.72, -0.29);
  backStation.add(tvFrame);
  const tvGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 0.76),
    new THREE.MeshPhysicalMaterial({ color: 0x090c11, roughness: 0.08, metalness: 0.2, clearcoat: 1.0, envMapIntensity: 1.25 })
  );
  tvGlass.position.set(0, 1.72, -0.269);
  backStation.add(tvGlass);

  // Two Subtle Minimalist Floating Dark Shelves Flanking the Monitor (Minimalist ceramic coating bottles & towels)
  const bottleDark = new THREE.MeshPhysicalMaterial({ color: 0x161c24, roughness: 0.1, metalness: 0.2, clearcoat: 1.0 });
  const bottleSlate = new THREE.MeshPhysicalMaterial({ color: 0x3b586e, roughness: 0.12, metalness: 0.24, clearcoat: 1.0 });
  const towelMat = new THREE.MeshStandardMaterial({ color: 0x383f4a, roughness: 0.92, metalness: 0.0 });
  [-1.38, 1.38].forEach((fx) => {
    [1.46, 1.84].forEach((fy, idx) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.03, 0.2), darkTrimMat);
      shelf.position.set(fx, fy, -0.22);
      backStation.add(shelf);
      if (idx === 0) {
        [-0.16, 0, 0.16].forEach((bx, bi) => {
          const b = new THREE.Mesh(
            new THREE.CylinderGeometry(0.028, 0.03, 0.15, 12),
            bi % 2 === 0 ? bottleDark : bottleSlate
          );
          b.position.set(fx + bx, fy + 0.09, -0.2);
          backStation.add(b);
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.035, 10), brushedAluminumMat);
          cap.position.set(fx + bx, fy + 0.18, -0.2);
          backStation.add(cap);
        });
      } else {
        const stack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.15), towelMat);
        stack.position.set(fx, fy + 0.055, -0.21);
        backStation.add(stack);
      }
    });
  });

  // Brushed Stainless Cylindrical Step Trash Bin neatly tucked beside left locker
  const trashBin = new THREE.Group();
  trashBin.position.set(-3.55, 0, 0.04);
  const binBody = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.68, 24), brushedAluminumMat);
  binBody.position.y = 0.34;
  trashBin.add(binBody);
  const binLid = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.035, 24), blackSteelMat);
  binLid.position.y = 0.69;
  trashBin.add(binLid);
  backStation.add(trashBin);

  garage.add(backStation);

  // ------------------------------------------------------------------------
  // 5. RIGHT WALL (+X = +8.4m) - REFINED 3-LINE PINK-PURPLE "Jesus / is / King" NEON
  // ------------------------------------------------------------------------
  const { signTex, glowTex } = createNeonSignTextures(maxAniso);

  const neonGroup = new THREE.Group();
  neonGroup.position.set(BAY_HALF - 0.04, 2.58, 0.1);
  neonGroup.rotation.y = -Math.PI / 2;

  const signW = 3.85;
  const signH = 2.56;

  // Soft understated rose-to-violet atmospheric spill onto the matte-charcoal wall
  const wallSpillMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  });
  const wallSpill = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 5.2), wallSpillMat);
  wallSpill.position.z = -0.015;
  neonGroup.add(wallSpill);

  // Slim glowing pink-purple neon tube layer floating cleanly off the dark charcoal wall
  const neonSignMat = new THREE.MeshBasicMaterial({
    map: signTex,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    toneMapped: false
  });
  const neonFace = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), neonSignMat);
  neonFace.position.z = 0.068;
  neonGroup.add(neonFace);

  // Subtle physical neon bounce onto wall and epoxy floor
  const neonLight = new THREE.PointLight(0xd452f0, 0.95, 9.5, 1.55);
  neonLight.position.set(0, 0, 1.2);
  neonGroup.add(neonLight);

  garage.add(neonGroup);

  // ------------------------------------------------------------------------
  // 6. LEFT WALL (-X = -8.4m) - MATTE-BLACK SLATWALL, SIDE WOOD COUNTER & FRENCH GLASS DOOR
  //    Detailing bay wall geometry
  // ------------------------------------------------------------------------
  // Matte-black horizontal architectural slatwall feature panel along left wall
  const slatPanel = new THREE.Mesh(new THREE.PlaneGeometry(8.8, wallH - 0.26), slatwallMat);
  slatPanel.position.set(-BAY_HALF + 0.025, wallH * 0.5 + 0.08, -0.4);
  slatPanel.rotation.y = Math.PI / 2;
  garage.add(slatPanel);

  // Side Workstation Counter with Butcher-Block Wood Top & Upper Matte Cabinets (z = 0.2 to 4.4)
  const leftCounter = new THREE.Group();
  leftCounter.position.set(-BAY_HALF + 0.34, 0, 2.2);

  const lBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.88, 3.8), cabinetDarkMat);
  lBase.position.y = 0.44;
  leftCounter.add(lBase);

  for (let i = 0; i < 4; i++) {
    const pz = -1.42 + i * 0.94;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.58, 0.028), brushedAluminumMat);
    handle.position.set(0.288, 0.48, pz);
    leftCounter.add(handle);
  }

  const lWoodTop = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.055, 3.9), butcherBlockMat);
  lWoodTop.position.set(0.02, 0.908, 0);
  leftCounter.add(lWoodTop);

  // Upper wall cabinets with subtle under-cabinet LED task strip
  const lUpper = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.72, 3.2), cabinetMat);
  lUpper.position.set(-0.08, 2.26, 0);
  leftCounter.add(lUpper);
  const underLed = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.014, 3.0), ledWhiteMat);
  underLed.position.set(0.06, 1.895, 0);
  leftCounter.add(underLed);
  garage.add(leftCounter);

  // Matte-Black French Glass-Grid Entry Door
  const entryDoor = new THREE.Group();
  entryDoor.position.set(-BAY_HALF + 0.05, 0, -5.65);
  entryDoor.rotation.y = Math.PI / 2;

  const doorOuterFrame = new THREE.Mesh(new THREE.BoxGeometry(1.92, 2.42, 0.1), darkTrimMat);
  doorOuterFrame.position.y = 1.21;
  entryDoor.add(doorOuterFrame);

  // Warm dimly lit interior vestibule backdrop behind glass panes so black mullions read crisply
  const vestibuleBack = new THREE.Mesh(
    new THREE.PlaneGeometry(1.74, 2.26),
    new THREE.MeshBasicMaterial({ color: 0x26231e })
  );
  vestibuleBack.position.set(0, 1.15, 0.042);
  entryDoor.add(vestibuleBack);

  // Subtle smoked door glass + crisp matte-black 8-lite grid mullions
  const doorGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.72, 2.24),
    new THREE.MeshPhysicalMaterial({ color: 0x0d1218, roughness: 0.06, metalness: 0.18, clearcoat: 1.0, transparent: true, opacity: 0.42 })
  );
  doorGlass.position.set(0, 1.15, 0.054);
  entryDoor.add(doorGlass);

  [-0.84, -0.02, 0.02, 0.84, -0.43, 0.43].forEach((mx) => {
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.036, 2.28, 0.025), blackSteelMat);
    vBar.position.set(mx, 1.15, 0.06);
    entryDoor.add(vBar);
  });
  [0.14, 0.68, 1.22, 1.76, 2.28].forEach((my) => {
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.036, 0.025), blackSteelMat);
    hBar.position.set(0, my, 0.06);
    entryDoor.add(hBar);
  });
  // Slim brushed-aluminum door lever + tiny white wall switch plate
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.05), brushedAluminumMat);
  lever.position.set(0.11, 1.04, 0.08);
  entryDoor.add(lever);
  const switchPlate = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.13, 0.015), whiteTrimMat);
  switchPlate.position.set(1.16, 1.28, 0.01);
  entryDoor.add(switchPlate);
  garage.add(entryDoor);

  // ------------------------------------------------------------------------
  // 7. FRONT WALL (+Z = +8.4m) - MODERN BLACK ALUMINUM & FROSTED GLASS SECTIONAL GARAGE DOOR
  //    Clean 360° completion behind the default camera
  // ------------------------------------------------------------------------
  const gDoor = new THREE.Group();
  gDoor.position.set(0, 0, BAY_HALF - 0.06);
  gDoor.rotation.y = Math.PI;

  const doorW = 5.75;
  const doorH = 2.95;
  // Crisp matte-black perimeter surround casing
  const dHeader = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.24, 0.14, 0.14), blackSteelMat);
  dHeader.position.y = doorH + 0.07;
  gDoor.add(dHeader);
  [-1, 1].forEach((s) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.14, doorH, 0.14), blackSteelMat);
    jamb.position.set(s * (doorW * 0.5 + 0.07), doorH * 0.5, 0);
    gDoor.add(jamb);
  });

  // 4 horizontal sectional panels with frosted architectural glass lites
  const frostedGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x34414f,
    emissive: 0x253240,
    emissiveIntensity: 0.42,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.7
  });
  const secH = doorH / 4;
  for (let row = 0; row < 4; row++) {
    const ry = row * secH + secH * 0.5;
    const hRailBot = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.075, 0.06), blackSteelMat);
    hRailBot.position.set(0, row * secH + 0.038, 0.01);
    gDoor.add(hRailBot);
    const hRailTop = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.055, 0.06), blackSteelMat);
    hRailTop.position.set(0, (row + 1) * secH - 0.028, 0.01);
    gDoor.add(hRailTop);

    // 4 frosted glass lites across each horizontal section
    const liteW = (doorW - 0.45) / 4;
    for (let col = 0; col < 4; col++) {
      const lx = -doorW * 0.5 + 0.09 + liteW * 0.5 + col * (liteW + 0.09);
      const lite = new THREE.Mesh(new THREE.PlaneGeometry(liteW, secH - 0.12), frostedGlassMat);
      lite.position.set(lx, ry, 0.015);
      gDoor.add(lite);
    }
    // Vertical aluminum stiles dividing the glass lites
    for (let col = 0; col <= 4; col++) {
      const sx = -doorW * 0.5 + 0.045 + col * (liteW + 0.09);
      const stile = new THREE.Mesh(new THREE.BoxGeometry(0.085, secH, 0.06), blackSteelMat);
      stile.position.set(sx, ry, 0.01);
      gDoor.add(stile);
    }
  }
  garage.add(gDoor);

  scene.add(garage);
  return { garage };
}

// ==========================================================================
// MAIN SHOWROOM CONTROLLER
// ==========================================================================
export function initShowroom3D({ canvas, loaderEl, onModelReady, onPartClick, onPartHover, onHotspotsUpdate }) {
  if (!canvas) return null;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance"
  });
  const isMobileGPU = window.innerWidth < 768;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileGPU ? 2 : 2.25));
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 16);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0d10);
  // Ultra-clean studio air (minimal haze so black paint, reflections & walls stay razor sharp)
  scene.fog = new THREE.FogExp2(0x0d0f13, 0.0042);

  const camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 80);
  const getScaledPreset = (presetKey) => {
    const p = CAM_PRESETS[presetKey] || CAM_PRESETS.hero;
    const tgt = new THREE.Vector3(...p.target);
    const pos = new THREE.Vector3(...p.pos);
    const isPortrait = (canvas.parentElement?.clientWidth || window.innerWidth) < 640;
    if (isPortrait) {
      const offset = pos.clone().sub(tgt).multiplyScalar(1.24);
      pos.copy(tgt).add(offset);
      pos.x = Math.max(-7.45, Math.min(7.45, pos.x));
      pos.z = Math.max(-7.45, Math.min(7.45, pos.z));
    }
    return { pos, tgt };
  };
  let activePresetKey = "hero";
  const initCam = getScaledPreset("hero");
  camera.position.copy(initCam.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minPolarAngle = 0.72;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.target.copy(initCam.tgt);
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.28;

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) controls.autoRotate = false;

  let idleResumeTimeout = null;
  controls.addEventListener("start", () => {
    controls.autoRotate = false;
    if (camAnim) {
      camAnim = null;
      camera.fov = baseFov;
      camera.updateProjectionMatrix();
      keyLight.position.set(2.4, 5.4, 3.2);
      keyLight.intensity = 1.82;
    }
    clearTimeout(idleResumeTimeout);
  });
  controls.addEventListener("end", () => {
    clearTimeout(idleResumeTimeout);
    idleResumeTimeout = setTimeout(() => {
      if (!prefersReduced) controls.autoRotate = true;
    }, 5000);
  });

  // Compute Hexagrid Layout ONCE and share between physical ceiling + PMREM reflection map
  const hexLayout = computeHexGridLayout();

  // Studio Hex-LED Garage PMREM Reflections
  const envRT = buildGarageEnv(renderer, hexLayout.edges);
  scene.environment = envRT.texture;

  // Lightweight, High-Precision Neutral 5500K Detailing Garage Rig
  // 1. Neutral ceiling-to-marbled-epoxy hemisphere ambient
  scene.add(new THREE.HemisphereLight(0xf5f7fa, 0x383c44, 0.76));

  // 2. Crisp overhead 5500K Hex-Grid primary key light casting soft contact shadow
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.82);
  keyLight.position.set(2.4, 5.4, 3.2);
  keyLight.castShadow = true;
  const shadowSize = isMobileGPU ? 1024 : 2048;
  keyLight.shadow.mapSize.set(shadowSize, shadowSize);
  keyLight.shadow.camera.near = 0.8;
  keyLight.shadow.camera.far = 18;
  keyLight.shadow.camera.left = -4.5;
  keyLight.shadow.camera.right = 4.5;
  keyLight.shadow.camera.top = 4.5;
  keyLight.shadow.camera.bottom = -4.5;
  keyLight.shadow.bias = -0.00035;
  scene.add(keyLight);

  // 3. Soft rear-quarter overhead rim sculpting roofline, rear glass & taillights
  const rearQuarterFill = new THREE.DirectionalLight(0xf4f6f9, 0.92);
  rearQuarterFill.position.set(-3.8, 4.6, -4.8);
  scene.add(rearQuarterFill);

  // 3b. Sculpted studio side-rim highlight tracing doors, shoulder line & machined wheels
  const sideSculptRim = new THREE.DirectionalLight(0xf0f4fa, 0.72);
  sideSculptRim.position.set(-5.6, 2.7, 1.6);
  scene.add(sideSculptRim);

  // 4. Overhead Hex-Canopy broad interior fill washing the marbled epoxy floor naturally
  const hexCanopyGlow = new THREE.PointLight(0xffffff, 5.2, 24, 1.4);
  hexCanopyGlow.position.set(0, 3.42, 0);
  scene.add(hexCanopyGlow);

  // 5. Back cabinetry & butcher-block workbench wash (illuminates lockers, aluminum pulls & warm wood!)
  const backBayWash = new THREE.PointLight(0xfaf8f5, 4.4, 17, 1.45);
  backBayWash.position.set(0, 3.25, -5.6);
  scene.add(backBayWash);

  // 6. Left slatwall & workstation counter fill (brings out the matte horizontal ribs & French glass door!)
  const leftStationWash = new THREE.PointLight(0xf6f7fa, 3.6, 16, 1.45);
  leftStationWash.position.set(-5.2, 2.75, -0.5);
  scene.add(leftStationWash);

  // Build the 360° Luxury Detailing Garage
  buildLuxuryDetailingGarage(scene, hexLayout, maxAniso, isMobileGPU);

  const swirlTex = createSwirlDefectTexture(maxAniso);
  const hlOxTex = createHeadlightOxidationTexture();
  const sharedUniforms = {
    uMode: { value: 1.0 },
    uSplitX: { value: 0.0 },
    uLineColor: { value: new THREE.Color(0xdce4ec) },
    uPaintColor: { value: new THREE.Color(FINISHES.obsidian.color) },
    uBeforeTint: { value: new THREE.Color(FINISHES.obsidian.beforeTint) },
    uSwirlMap: { value: swirlTex },
    uFinishLevel: { value: 2.0 }, // 0 = Stage 1, 1 = Stage 2, 2 = 9H Ceramic
    uHoverPaint: { value: 0.0 },
    uHoverLights: { value: 0.0 }
  };

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath("js/vendor/draco/");
  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  let activeCarRoot = null;
  let contourRoot = null;
  let contourTraces = null;
  let selectedZones = new Set();
  let focusedZone = null;
  let paintMaterials = [];
  let interactiveMeshes = [];
  let currentFinish = "obsidian";
  let currentSplitNorm = 0.5;
  let camAnim = null;
  let hoveredZone = null;
  let forcedHoverZone = null;

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const projVec = new THREE.Vector3();

  let loaderHideTimer = null;
  const showLoader = () => {
    if (!loaderEl) return;
    clearTimeout(loaderHideTimer);
    loaderEl.style.display = "flex";
    loaderEl.classList.remove("is-hidden");
  };
  const hideLoader = () => {
    if (!loaderEl) return;
    clearTimeout(loaderHideTimer);
    loaderEl.classList.add("is-hidden");
    loaderHideTimer = setTimeout(() => {
      if (loaderEl.classList.contains("is-hidden")) loaderEl.style.display = "none";
    }, 260);
  };

  async function loadLexusModel() {
    const spec = LEXUS_MODEL;
    showLoader();

    return new Promise((resolve, reject) => {
      gltfLoader.load(
        spec.url,
        (gltf) => {
          if (activeCarRoot) {
            scene.remove(activeCarRoot);
            activeCarRoot = null;
          }
          paintMaterials = [];

          const root = gltf.scene;
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          box.getSize(size);
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          root.scale.setScalar((spec.targetLength || 4.55) / maxDim);
          if (spec.rotateY) root.rotation.y = spec.rotateY;

          const scaledBox = new THREE.Box3().setFromObject(root);
          const scaledCenter = new THREE.Vector3();
          scaledBox.getCenter(scaledCenter);
          root.position.x -= scaledCenter.x;
          root.position.z -= scaledCenter.z;
          root.position.y -= scaledBox.min.y;

          const hnlPlateMat = new THREE.MeshStandardMaterial({
            map: createHonoluluPlateTexture(),
            roughness: 0.28,
            metalness: 0.35
          });
          const chromeUpgrade = new THREE.MeshPhysicalMaterial({
            color: 0xf0f5fb,
            metalness: 0.98,
            roughness: 0.06,
            clearcoat: 0.85,
            envMapIntensity: 2.35
          });
          const trimGlossUpgrade = new THREE.MeshPhysicalMaterial({
            color: 0x06080b,
            metalness: 0.18,
            roughness: 0.07,
            clearcoat: 1.0,
            clearcoatRoughness: 0.03,
            envMapIntensity: 2.2
          });
          const trimMatteUpgrade = new THREE.MeshStandardMaterial({
            color: 0x101318,
            metalness: 0.08,
            roughness: 0.55,
            envMapIntensity: 0.68
          });
          const metalDarkUpgrade = new THREE.MeshStandardMaterial({
            color: 0x2d333d,
            metalness: 0.88,
            roughness: 0.22,
            envMapIntensity: 1.65
          });
          const alloyUpgrade = new THREE.MeshPhysicalMaterial({
            color: 0xd6dce6,
            metalness: 0.94,
            roughness: 0.13,
            clearcoat: 0.65,
            clearcoatRoughness: 0.08,
            envMapIntensity: 2.15
          });
          const tireUpgrade = new THREE.MeshStandardMaterial({
            color: 0x0e1015,
            metalness: 0.04,
            roughness: 0.68,
            envMapIntensity: 0.52
          });
          const ceramicTintGlass = new THREE.MeshPhysicalMaterial({
            color: 0x06080c,
            metalness: 0.16,
            roughness: 0.025,
            ior: 1.52,
            clearcoat: 1.0,
            clearcoatRoughness: 0.015,
            transparent: true,
            opacity: 0.91,
            envMapIntensity: 2.55,
            reflectivity: 1.0
          });
          const headlightGlass = enhanceHeadlightGlassMaterial(sharedUniforms, hlOxTex);
          const headLightLed = enhanceHeadlightLedMaterial(sharedUniforms);
          const tailLightLed = enhanceTailLightLedMaterial(sharedUniforms);
          const amberLightLed = new THREE.MeshStandardMaterial({
            color: 0x9c480a,
            emissive: 0xd97318,
            emissiveIntensity: 0.72,
            roughness: 0.2,
            metalness: 0.1
          });

          interactiveMeshes = [];
          const lightGlassMeshes = [];
          const bodyPaintMeshes = [];
          const exteriorMeshes = [];

          root.traverse((obj) => {
            if (!obj.isMesh) return;
            const meshName = obj.name || "";
            const matName = obj.material?.name || "";

            if (/^plane(\.\d+)?_0$/i.test(meshName) || /material\.001/i.test(matName)) {
              const mb = new THREE.Box3().setFromObject(obj);
              if (mb.max.y - mb.min.y < 0.08 && mb.min.y < 0.15) {
                obj.visible = false;
                return;
              }
            }

            obj.castShadow = true;
            obj.receiveShadow = true;

            if (obj.material) {
              ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap"].forEach((k) => {
                if (obj.material[k]) obj.material[k].anisotropy = maxAniso;
              });
            }

            if (/license|plate/i.test(matName) || /plate/i.test(meshName)) {
              if (hnlPlateMat.map) hnlPlateMat.map.anisotropy = maxAniso;
              obj.material = hnlPlateMat;
              return;
            }

            if (spec.paintMatcher(matName)) {
              const upgraded = enhancePaintMaterial(obj.material, sharedUniforms);
              obj.material = upgraded;
              paintMaterials.push(upgraded);
              obj.userData.partZone = "paint";
              interactiveMeshes.push(obj);
              bodyPaintMeshes.push(obj);
              exteriorMeshes.push(obj);
            } else if (spec.trimGlossMatcher?.(matName)) {
              obj.material = trimGlossUpgrade;
              exteriorMeshes.push(obj);
            } else if (spec.trimMatteMatcher?.(matName)) {
              obj.material = trimMatteUpgrade;
              exteriorMeshes.push(obj);
            } else if (spec.metalDarkMatcher?.(matName)) {
              obj.material = metalDarkUpgrade;
            } else if (spec.chromeMatcher?.(matName)) {
              obj.material = chromeUpgrade;
              exteriorMeshes.push(obj);
            } else if (spec.wheelMatcher?.(matName)) {
              obj.material = alloyUpgrade;
            } else if (spec.tireMatcher?.(matName)) {
              obj.material = tireUpgrade;
            } else if (spec.headLightMatcher?.(matName)) {
              obj.material = headLightLed;
              obj.userData.partZone = "headlights";
              interactiveMeshes.push(obj);
            } else if (spec.tailLightMatcher?.(matName)) {
              obj.material = tailLightLed;
            } else if (spec.amberLightMatcher?.(matName)) {
              obj.material = amberLightLed;
            } else if (spec.lightGlassMatcher?.(matName)) {
              obj.material = headlightGlass;
              obj.userData.partZone = "lightGlass";
              interactiveMeshes.push(obj);
              lightGlassMeshes.push(obj);
              exteriorMeshes.push(obj);
            } else if (spec.glassMatcher?.(matName) || /window|glass/i.test(matName)) {
              obj.material = ceramicTintGlass;
            } else if (obj.material && "envMapIntensity" in obj.material) {
              obj.material.envMapIntensity = 1.4;
            }
          });

          const fin = FINISHES[currentFinish];
          paintMaterials.forEach((m) => m.color.setHex(fin.color));

          activeCarRoot = root;
          scene.add(root);
          root.updateMatrixWorld(true);

          // Build exact 3D running golden-yellow contour traces around Headlights, Hood (Paint), and Full Body (Ceramic)
          if (contourRoot) {
            scene.remove(contourRoot);
            contourRoot = null;
          }
          contourRoot = new THREE.Group();
          const makeTraceEntry = (speed, comets) => {
            const group = new THREE.Group();
            group.visible = false;
            const coreMat = createRunningContourMaterial({ speed, comets, isHalo: false });
            const haloMat = createRunningContourMaterial({ speed, comets, isHalo: true });
            contourRoot.add(group);
            return { group, coreMat, haloMat, opacity: 0, boost: 0 };
          };

          contourTraces = {
            headlights: makeTraceEntry(0.46, 2.0),
            taillights: makeTraceEntry(0.46, 2.0),
            paint: makeTraceEntry(0.30, 2.0),
            ceramic: makeTraceEntry(0.22, 3.0)
          };

          // 1. Front Headlights exact closed perimeter loops (both left & right lenses)
          lightGlassMeshes.forEach((m) => {
            const loops = extractBoundaryLoops(m, (_x, _y, z) => z > 0.5);
            loops.slice(0, 2).forEach((loop) => {
              // Nudge points subtly forward (+Z) so the running gold ring hugs the front headlight lens cleanly
              const nudged = loop.pts.map((p) => p.clone().add(new THREE.Vector3(0, 0.002, 0.009)));
              const meshes = buildContourLoopMeshes(nudged, {
                radius: 0.0068,
                segments: 130,
                offsetOut: 0.006,
                offsetY: 0.0,
                stride: 1,
                coreMat: contourTraces.headlights.coreMat,
                haloMat: contourTraces.headlights.haloMat
              });
              meshes.forEach((tm) => contourTraces.headlights.group.add(tm));
            });

            // 1b. Rear Taillights exact closed outer loops (left & right rear lenses)
            [
              { sign: -1, fn: (x, _y, z) => z < -0.5 && x < -0.1 },
              { sign: 1, fn: (x, _y, z) => z < -0.5 && x > 0.1 }
            ].forEach(({ sign, fn }) => {
              const hullPts = extractRearSilhouetteLoop(m, fn);
              if (!hullPts) return;
              const nudged = hullPts.map((p) => p.clone().add(new THREE.Vector3(sign * 0.018, 0.004, -0.024)));
              const meshes = buildContourLoopMeshes(nudged, {
                radius: 0.0078,
                segments: 140,
                offsetOut: 0.006,
                offsetY: 0.0,
                stride: 1,
                coreMat: contourTraces.taillights.coreMat,
                haloMat: contourTraces.taillights.haloMat
              });
              meshes.forEach((tm) => contourTraces.taillights.group.add(tm));
            });
          });

          // 2. Hood exact closed perimeter loop from LexusBodyPaint (Stage 1 / Stage 2 Paint Polishing)
          bodyPaintMeshes.forEach((m) => {
            const loops = extractBoundaryLoops(m, null);
            const hoodLoop = loops.find(
              (l) => l.perim > 4.1 && l.perim < 5.5 && l.box.min.z > 0.85 && l.box.max.z > 1.85 && l.box.min.y > 0.72
            );
            if (hoodLoop) {
              const meshes = buildContourLoopMeshes(hoodLoop.pts, {
                radius: 0.0072,
                segments: 210,
                offsetOut: 0.004,
                offsetY: 0.012,
                stride: 2,
                coreMat: contourTraces.paint.coreMat,
                haloMat: contourTraces.paint.haloMat
              });
              meshes.forEach((tm) => contourTraces.paint.group.add(tm));
            }
          });

          // 3. Full-Body 360° Ceramic Coating shoulder contour hugging the entire Lexus silhouette
          const beltPts = extractFullBodyContour(exteriorMeshes, 0.78, 84);
          if (beltPts) {
            const meshes = buildContourLoopMeshes(beltPts, {
              radius: 0.0082,
              segments: 240,
              offsetOut: 0.003,
              offsetY: 0.0,
              stride: 1,
              coreMat: contourTraces.ceramic.coreMat,
              haloMat: contourTraces.ceramic.haloMat
            });
            meshes.forEach((tm) => contourTraces.ceramic.group.add(tm));
          }

          scene.add(contourRoot);
          renderer.render(scene, camera);
          hideLoader();
          onModelReady?.(spec.label);
          resolve(root);
        },
        undefined,
        (err) => {
          console.error("GLB load error:", err);
          hideLoader();
          reject(err);
        }
      );
    });
  }

  let baseFov = 35;
  let wasPortrait = (canvas.parentElement?.clientWidth || window.innerWidth) < 640;
  const resize = () => {
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth || window.innerWidth;
    const h = parent.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const isPortrait = w < 640;
    baseFov = isPortrait ? 54 : w < 1024 ? 40 : 35;
    camera.fov = baseFov;
    camera.updateProjectionMatrix();
    if (isPortrait !== wasPortrait) {
      wasPortrait = isPortrait;
      const p = getScaledPreset(activePresetKey);
      camera.position.copy(p.pos);
      controls.target.copy(p.tgt);
      controls.update();
    }
  };
  resize();
  window.addEventListener("resize", resize);

  let rafId = 0;
  const clock = new THREE.Clock();

  // Visibility-Aware GPU Auto-Pause: freezes WebGL loop completely when scrolled past Hero or tab hidden
  let isStudioVisible = true;
  let isTabVisible = !document.hidden;
  let isLoopRunning = false;

  const syncLoop = () => {
    const shouldRun = isStudioVisible && isTabVisible;
    if (shouldRun && !isLoopRunning) {
      isLoopRunning = true;
      clock.getDelta();
      animate();
    } else if (!shouldRun && isLoopRunning) {
      isLoopRunning = false;
      cancelAnimationFrame(rafId);
    }
  };

  const studioObserver = new IntersectionObserver(
    (entries) => {
      isStudioVisible = entries[0]?.isIntersecting ?? true;
      syncLoop();
    },
    { threshold: 0.02 }
  );
  studioObserver.observe(canvas);

  const onVisChange = () => {
    isTabVisible = !document.hidden;
    syncLoop();
  };
  document.addEventListener("visibilitychange", onVisChange);

  // ------------------------------------------------------------------------
  // DIRECT 3D RAYCAST CLICK & HOVER ON LEXUS PARTS (Zero Conflict with 360° Orbit Drag!)
  // ------------------------------------------------------------------------
  const raycastPart = (clientX, clientY) => {
    if (!interactiveMeshes.length) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    if (!hits.length) return null;
    const first = hits[0];
    const zType = first.object.userData.partZone;
    if (zType === "headlights") return "headlights";
    if (zType === "lightGlass") {
      // Front headlight lens (z > 0.5) -> headlights; rear taillight lens (z < -0.5) -> taillights
      if (first.point.z > 0.5) return "headlights";
      if (first.point.z < -0.5) return "taillights";
      return "paint";
    }
    return "paint";
  };

  let downX = 0;
  let downY = 0;
  let isPointerDown = false;

  const onPointerDown = (e) => {
    isPointerDown = true;
    downX = e.clientX;
    downY = e.clientY;
  };
  const onPointerMove = (e) => {
    if (isPointerDown || e.pointerType !== "mouse") return;
    const hit = raycastPart(e.clientX, e.clientY);
    if (hit !== hoveredZone) {
      hoveredZone = hit;
      canvas.style.cursor = hit ? "pointer" : "";
      onPartHover?.(hit);
    }
  };
  const onPointerLeave = () => {
    isPointerDown = false;
    if (hoveredZone !== null) {
      hoveredZone = null;
      canvas.style.cursor = "";
      onPartHover?.(null);
    }
  };
  const onPointerUp = (e) => {
    if (!isPointerDown) return;
    isPointerDown = false;
    const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (dist < 6) {
      const hit = raycastPart(e.clientX, e.clientY);
      if (hit) onPartClick?.(hit);
    }
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("pointerup", onPointerUp);

  const projectHotspots = () => {
    if (!onHotspotsUpdate || !activeCarRoot) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;

    const out = {};
    for (const [key, anchor] of Object.entries(HOTSPOT_ANCHORS)) {
      projVec.copy(anchor).project(camera);
      const inFront = projVec.z > -1 && projVec.z < 1;
      // Hide front-specific pins cleanly when orbiting behind the vehicle so pins never clip through the car
      let facing = true;
      if (key === "headlights") facing = camera.position.z > -0.6;
      else if (key === "ceramic") facing = camera.position.x > -1.0;

      const x = (projVec.x * 0.5 + 0.5) * w;
      const y = (-projVec.y * 0.5 + 0.5) * h;
      const bottomMargin = w < 640 ? 270 : 245;
      const onScreen = x > 32 && x < w - 32 && y > 110 && y < h - bottomMargin;
      out[key] = { x, y, visible: inFront && facing && onScreen };
    }
    onHotspotsUpdate(out);
  };

  let contourElapsed = 0;

  const updateContourTraces = (dt, activeHover, snap = false) => {
    if (!contourTraces) return;
    contourElapsed += prefersReduced ? dt * 0.25 : dt;
    const lerp = snap ? 1 : Math.min(1, dt * 9.5);

    for (const [key, trace] of Object.entries(contourTraces)) {
      const isFocused = focusedZone === key;
      const isSelected = selectedZones.has(key);
      const targetOp = isFocused ? 1.0 : isSelected ? 0.36 : 0.0;
      const targetBoost = isFocused ? 1.0 : isSelected ? 0.28 : 0.0;

      trace.opacity += (targetOp - trace.opacity) * lerp;
      trace.boost += (targetBoost - trace.boost) * lerp;

      const vis = trace.opacity > 0.008;
      trace.group.visible = vis;
      if (vis) {
        trace.coreMat.uniforms.uTime.value = contourElapsed;
        trace.haloMat.uniforms.uTime.value = contourElapsed;
        trace.coreMat.uniforms.uOpacity.value = trace.opacity;
        trace.haloMat.uniforms.uOpacity.value = trace.opacity;
        trace.coreMat.uniforms.uBoost.value = trace.boost;
        trace.haloMat.uniforms.uBoost.value = trace.boost;
      }
    }
  };

  const animate = () => {
    if (!isLoopRunning) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);

    // Smooth tactile hover rim glow on Lexus body or headlights
    const activeHover = forcedHoverZone || hoveredZone;
    const targetPaintHov = activeHover === "paint" || activeHover === "ceramic" ? 1.0 : 0.0;
    const targetLightsHov = activeHover === "headlights" ? 1.0 : 0.0;
    const hoverLerp = Math.min(1, dt * 10);
    sharedUniforms.uHoverPaint.value += (targetPaintHov - sharedUniforms.uHoverPaint.value) * hoverLerp;
    sharedUniforms.uHoverLights.value += (targetLightsHov - sharedUniforms.uHoverLights.value) * hoverLerp;

    updateContourTraces(dt, activeHover, false);

    if (camAnim) {
      camAnim.elapsed += dt;
      const u = Math.min(1, camAnim.elapsed / camAnim.duration);
      const ease = u < 0.5 ? 16 * u * u * u * u * u : 1 - Math.pow(-2 * u + 2, 5) / 2;
      const bell = Math.sin(Math.PI * u);

      const curTarget = new THREE.Vector3().lerpVectors(camAnim.fromTarget, camAnim.toTarget, ease);
      const rLerp = camAnim.fromSph.radius + (camAnim.toSph.radius - camAnim.fromSph.radius) * ease;
      const rArc = Math.min(7.35, rLerp + (prefersReduced ? 0 : camAnim.pullOut * bell));
      const theta = camAnim.fromSph.theta + camAnim.dTheta * ease;
      const phi = camAnim.fromSph.phi + (camAnim.toSph.phi - camAnim.fromSph.phi) * ease - (prefersReduced ? 0 : 0.045 * bell);

      const offset = new THREE.Vector3().setFromSphericalCoords(rArc, Math.max(0.68, Math.min(Math.PI / 2 - 0.04, phi)), theta);
      camera.position.copy(curTarget).add(offset);
      controls.target.copy(curTarget);

      if (!prefersReduced) {
        camera.fov = baseFov + camAnim.fovKick * bell;
        camera.updateProjectionMatrix();
        keyLight.position.set(2.4 + Math.sin(theta) * 1.3 * bell, 5.4 + 0.35 * bell, 3.2 + Math.cos(theta) * 1.0 * bell);
        keyLight.intensity = 1.72 + 0.3 * bell;
      }

      if (u >= 1) {
        camera.position.copy(camAnim.toPos);
        controls.target.copy(camAnim.toTarget);
        camera.fov = baseFov;
        camera.updateProjectionMatrix();
        keyLight.position.set(2.4, 5.4, 3.2);
        keyLight.intensity = 1.72;
        camAnim = null;
      }
    }

    controls.update();
    renderer.render(scene, camera);
    projectHotspots();
  };
  syncLoop();

  loadLexusModel();

  return {
    setPolishMode(mode) {
      sharedUniforms.uMode.value = mode === "before" ? 0.0 : mode === "split" ? 1.0 : 2.0;
    },
    setFinishLevel(level) {
      // 0 = Stage 1 Polishing, 1 = Stage 2 Polishing, 2 = 9H Ceramic Coating
      sharedUniforms.uFinishLevel.value = Number(level);
    },
    setHoverZone(zone) {
      forcedHoverZone = zone || null;
    },
    setSelectedZones(zones, focus = undefined) {
      selectedZones = new Set(Array.isArray(zones) ? zones : []);
      if (focus !== undefined) focusedZone = focus;
      updateContourTraces(0.016, forcedHoverZone || hoveredZone, prefersReduced);
    },
    setFocusZone(focus) {
      focusedZone = focus || null;
      updateContourTraces(0.016, forcedHoverZone || hoveredZone, prefersReduced);
    },
    setSplitNorm(norm) {
      currentSplitNorm = Math.max(0.05, Math.min(0.95, norm));
      sharedUniforms.uSplitX.value = (currentSplitNorm - 0.5) * 2.15;
    },
    setFinish(key) {
      const fin = FINISHES[key];
      if (!fin) return;
      currentFinish = key;
      sharedUniforms.uPaintColor.value.setHex(fin.color);
      sharedUniforms.uBeforeTint.value.setHex(fin.beforeTint);
      paintMaterials.forEach((m) => m.color.setHex(fin.color));
    },
    setCameraPreset(presetKey) {
      if (!CAM_PRESETS[presetKey]) return;
      activePresetKey = presetKey;
      const p = getScaledPreset(presetKey);
      controls.autoRotate = false;

      if (prefersReduced) {
        camera.position.copy(p.pos);
        controls.target.copy(p.tgt);
        controls.update();
        projectHotspots();
        return;
      }

      const fromSph = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      const toSph = new THREE.Spherical().setFromVector3(p.pos.clone().sub(p.tgt));
      let dTheta = toSph.theta - fromSph.theta;
      if (dTheta > Math.PI) dTheta -= Math.PI * 2;
      if (dTheta < -Math.PI) dTheta += Math.PI * 2;

      const absAngle = Math.abs(dTheta);
      camAnim = {
        elapsed: 0,
        duration: 0.72 + Math.min(0.46, absAngle * 0.16),
        fromSph,
        toSph,
        dTheta,
        fromTarget: controls.target.clone(),
        toTarget: p.tgt,
        toPos: p.pos,
        pullOut: Math.min(0.42, 0.16 + absAngle * 0.14),
        fovKick: 3.4 + Math.min(3.2, absAngle * 1.25)
      };
    },
    dispose() {
      isLoopRunning = false;
      cancelAnimationFrame(rafId);
      studioObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisChange);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      renderer.dispose();
    }
  };
}
