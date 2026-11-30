import * as THREE from 'three';

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function createPlasterTexture(
  baseHex: string,
  maxAnisotropy: number,
  repeatX = 3,
  repeatY = 2,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, 'rgba(255,255,255,0.05)');
  grad.addColorStop(0.7, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(68,60,48,0.12)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 7500; i++) {
    const x = Math.floor(hash2(i, 1) * 512);
    const y = Math.floor(hash2(i, 2) * 512);
    const s = hash2(i, 3) > 0.62 ? 2 : 1;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(60,52,42,0.048)' : 'rgba(255,255,255,0.055)';
    ctx.fillRect(x, y, s, s);
  }

  return finalizeTexture(canvas, maxAnisotropy, repeatX, repeatY, true);
}

export function createPlasterBumpTexture(
  maxAnisotropy: number,
  repeatX = 4,
  repeatY = 2,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 5400; i++) {
    const x = Math.floor(hash2(i, 5) * 256);
    const y = Math.floor(hash2(i, 9) * 256);
    const v = 104 + Math.floor(hash2(i, 13) * 48);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }

  return finalizeTexture(canvas, maxAnisotropy, repeatX, repeatY, false);
}

export function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#6d6d76';
  ctx.fillRect(0, 0, 512, 512);

  const roadGrad = ctx.createLinearGradient(0, 0, 512, 0);
  roadGrad.addColorStop(0, 'rgba(39,39,42,0.24)');
  roadGrad.addColorStop(0.15, 'rgba(161,161,170,0.07)');
  roadGrad.addColorStop(0.5, 'rgba(212,212,216,0.1)');
  roadGrad.addColorStop(0.85, 'rgba(161,161,170,0.07)');
  roadGrad.addColorStop(1, 'rgba(39,39,42,0.24)');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 9500; i++) {
    const x = Math.floor(hash2(i, 17) * 512);
    const y = Math.floor(hash2(i, 23) * 512);
    ctx.fillStyle =
      i % 3 === 0 ? 'rgba(24,24,27,0.2)' : 'rgba(228,228,231,0.13)';
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = 'rgba(39,39,42,0.24)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  return finalizeTexture(canvas, maxAnisotropy, 5, 5, true);
}

export function createCourtyardPaverTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#aba08e';
  ctx.fillRect(0, 0, 512, 512);

  const cols = 6;
  const rows = 6;
  const tileW = 512 / cols;
  const tileH = 512 / rows;

  const shades = ['#d6ccb8', '#cec2ad', '#dfd6c4', '#c7baa3'];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const offset = r % 2 === 0 ? 0 : tileW * 0.5;
      const x = (c * tileW + offset) % 512;
      const y = r * tileH;
      ctx.fillStyle = shades[(r * 5 + c * 3) % shades.length];
      ctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
      if (x + tileW > 512) {
        ctx.fillRect(x - 512 + 2, y + 2, tileW - 4, tileH - 4);
      }
    }
  }

  for (let i = 0; i < 3600; i++) {
    const x = Math.floor(hash2(i, 31) * 512);
    const y = Math.floor(hash2(i, 37) * 512);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(87,77,64,0.09)' : 'rgba(255,255,255,0.07)';
    ctx.fillRect(x, y, 2, 2);
  }

  return finalizeTexture(canvas, maxAnisotropy, 8, 8, true);
}

export function createPaverBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#383838';
  ctx.fillRect(0, 0, 256, 256);

  const cols = 6;
  const rows = 6;
  const tileW = 256 / cols;
  const tileH = 256 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const offset = r % 2 === 0 ? 0 : tileW * 0.5;
      const x = (c * tileW + offset) % 256;
      const y = r * tileH;
      ctx.fillStyle = '#c8c8c8';
      ctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
      if (x + tileW > 256) {
        ctx.fillRect(x - 256 + 2, y + 2, tileW - 4, tileH - 4);
      }
    }
  }

  return finalizeTexture(canvas, maxAnisotropy, 8, 8, false);
}

export function createGrassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3c5c33';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 160; i++) {
    const x = hash2(i, 41) * 512;
    const y = hash2(i, 43) * 512;
    const rad = 18 + hash2(i, 47) * 44;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(
      0,
      i % 3 === 0 ? 'rgba(79,116,61,0.32)' : i % 3 === 1 ? 'rgba(46,72,38,0.32)' : 'rgba(120,142,76,0.18)',
    );
    g.addColorStop(1, 'rgba(60,92,51,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  for (let i = 0; i < 5500; i++) {
    const x = Math.floor(hash2(i, 53) * 512);
    const y = Math.floor(hash2(i, 59) * 512);
    ctx.fillStyle =
      i % 3 === 0 ? 'rgba(98,136,78,0.24)' : i % 3 === 1 ? 'rgba(38,60,31,0.26)' : 'rgba(162,180,108,0.15)';
    ctx.fillRect(x, y, 2, 4);
  }

  return finalizeTexture(canvas, maxAnisotropy, 28, 28, true);
}

export function createFieldDirtTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#75644a';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 130; i++) {
    const x = hash2(i, 61) * 512;
    const y = hash2(i, 67) * 512;
    const rad = 20 + hash2(i, 71) * 50;
    const g = ctx.createRadialGradient(x, y, 4, x, y, rad);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(84,108,58,0.28)' : 'rgba(152,128,96,0.26)');
    g.addColorStop(1, 'rgba(117,100,74,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  for (let i = 0; i < 4200; i++) {
    const x = Math.floor(hash2(i, 73) * 512);
    const y = Math.floor(hash2(i, 79) * 512);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(65,55,40,0.2)' : 'rgba(186,162,126,0.18)';
    ctx.fillRect(x, y, 3, 3);
  }

  return finalizeTexture(canvas, maxAnisotropy, 4, 4, true);
}

export function createSandstoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e6dccb';
  ctx.fillRect(0, 0, 512, 512);

  const rowH = 64;
  for (let r = 0; r < 8; r++) {
    const y = r * rowH;
    const offset = r % 2 === 0 ? 0 : 64;
    ctx.strokeStyle = 'rgba(120, 102, 80, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();

    for (let x = offset; x < 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rowH);
      ctx.stroke();
    }
  }

  for (let i = 0; i < 4600; i++) {
    const x = Math.floor(hash2(i, 83) * 512);
    const y = Math.floor(hash2(i, 89) * 512);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(110,92,70,0.07)' : 'rgba(255,252,245,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  return finalizeTexture(canvas, maxAnisotropy, 5, 3, true);
}

export function createWoodPlankTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#5c3d24';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let p = 0; p < 8; p++) {
    const y = p * plankH;
    ctx.fillStyle = p % 2 === 0 ? '#654428' : '#533720';
    ctx.fillRect(0, y + 2, 512, plankH - 3);
    ctx.fillStyle = 'rgba(24,14,8,0.45)';
    ctx.fillRect(0, y, 512, 2);

    for (let g = 0; g < 14; g++) {
      ctx.strokeStyle = g % 2 === 0 ? 'rgba(38,24,12,0.18)' : 'rgba(148,104,68,0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const gy = y + 6 + g * 3.8;
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + (hash2(p, g) - 0.5) * 8, 340, gy + (hash2(g, p) - 0.5) * 8, 512, gy);
      ctx.stroke();
    }
  }

  return finalizeTexture(canvas, maxAnisotropy, 2, 2, true);
}

export function createCorrugatedRoofTexture(
  baseHex: string,
  ribHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = ribHex;
    ctx.fillRect(x, 0, 6, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fillRect(x + 6, 0, 2, 256);
  }

  return finalizeTexture(canvas, maxAnisotropy, 6, 3, true);
}

export function createBarkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#5c4636';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    const x = Math.floor(hash2(i, 97) * 256);
    const y = Math.floor(hash2(i, 101) * 256);
    const h = 16 + hash2(i, 103) * 34;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(42,30,22,0.35)' : 'rgba(128,104,84,0.22)';
    ctx.fillRect(x, y, 3, h);
  }
  ctx.strokeStyle = 'rgba(38,26,18,0.25)';
  ctx.lineWidth = 2;
  for (let y = 12; y < 256; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  return finalizeTexture(canvas, maxAnisotropy, 1, 3, true);
}

export function createSignboardTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, 988, 220);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, 964, 196);

  ctx.fillStyle = '#fafaf9';
  ctx.textAlign = 'center';
  ctx.font = '700 50px Georgia, serif';
  ctx.fillText(title, 512, 120);

  ctx.fillStyle = accentHex;
  ctx.font = '600 25px sans-serif';
  ctx.fillText(subtitle, 512, 182);

  return finalizeTexture(canvas, maxAnisotropy, 1, 1, true);
}

export function createWaterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#144e52');
  grad.addColorStop(0.5, '#196266');
  grad.addColorStop(1, '#124247');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle natural water caustics & ripples
  for (let i = 0; i < 220; i++) {
    const x = hash2(i, 107) * 512;
    const y = hash2(i, 109) * 512;
    const w = 18 + hash2(i, 113) * 34;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(186,230,240,0.12)' : 'rgba(8,30,32,0.16)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w * 0.5, y - 3, x + w, y);
    ctx.stroke();
  }

  return finalizeTexture(canvas, maxAnisotropy, 5, 4, true);
}

export function createWaterBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 180; i++) {
    const x = hash2(i, 131) * 256;
    const y = hash2(i, 137) * 256;
    const rad = 10 + hash2(i, 139) * 22;
    const g = ctx.createRadialGradient(x, y, 1, x, y, rad);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(210,210,210,0.28)' : 'rgba(60,60,60,0.28)');
    g.addColorStop(1, 'rgba(128,128,128,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  return finalizeTexture(canvas, maxAnisotropy, 6, 5, false);
}

export function createPondBedTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3f3b2e';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1800; i++) {
    const x = Math.floor(hash2(i, 149) * 256);
    const y = Math.floor(hash2(i, 151) * 256);
    const r = 1 + Math.floor(hash2(i, 157) * 3);
    ctx.fillStyle =
      i % 3 === 0 ? 'rgba(104,95,72,0.45)' : i % 3 === 1 ? 'rgba(42,48,34,0.45)' : 'rgba(138,124,96,0.3)';
    ctx.fillRect(x, y, r, r);
  }

  return finalizeTexture(canvas, maxAnisotropy, 6, 4, true);
}

export function createFootballTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 128);

  // Classic stitched pentagon spots
  ctx.fillStyle = '#1e293b';
  for (let y = 16; y < 128; y += 36) {
    for (let x = 18; x < 256; x += 48) {
      const ox = (Math.floor(y / 36) % 2) * 24;
      ctx.beginPath();
      ctx.arc((x + ox) % 256, y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeTexture(canvas, maxAnisotropy, 1, 1, true);
}

export function createSandTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#dec08a';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle wind-swept Brahmaputra river sand ripples
  for (let y = 0; y < 512; y += 16) {
    ctx.strokeStyle = y % 32 === 0 ? 'rgba(182, 142, 84, 0.22)' : 'rgba(247, 231, 194, 0.22)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 64) {
      ctx.lineTo(x, y + Math.sin(x * 0.04 + y * 0.1) * 3);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 6500; i++) {
    const x = Math.floor(hash2(i, 163) * 512);
    const y = Math.floor(hash2(i, 167) * 512);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(148,112,62,0.2)' : 'rgba(255,244,218,0.22)';
    ctx.fillRect(x, y, 2, 2);
  }

  return finalizeTexture(canvas, maxAnisotropy, 6, 3, true);
}

export function createFootballPitchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  // Alternating mowed Assam turf stripes
  const stripeW = 1024 / 12;
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#366f34' : '#3f7d3a';
    ctx.fillRect(i * stripeW, 0, stripeW + 1, 680);
  }

  // Natural worn center & goal box wear patches
  const wornMid = ctx.createRadialGradient(512, 340, 12, 512, 340, 130);
  wornMid.addColorStop(0, 'rgba(128, 108, 72, 0.28)');
  wornMid.addColorStop(1, 'rgba(128, 108, 72, 0)');
  ctx.fillStyle = wornMid;
  ctx.fillRect(360, 190, 304, 300);

  // Crisp chalk white football markings (length along X, width along Y)
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.lineWidth = 6;
  const pad = 42;
  const pw = 1024 - pad * 2;
  const ph = 680 - pad * 2;

  ctx.strokeRect(pad, pad, pw, ph);

  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(512, pad);
  ctx.lineTo(512, pad + ph);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(512, 340, 88, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(248, 250, 252, 0.95)';
  ctx.beginPath();
  ctx.arc(512, 340, 7, 0, Math.PI * 2);
  ctx.fill();

  // West & East penalty boxes & 6-yard goal boxes
  ctx.strokeRect(pad, 340 - 155, 138, 310);
  ctx.strokeRect(pad, 340 - 78, 52, 156);
  ctx.strokeRect(pad + pw - 138, 340 - 155, 138, 310);
  ctx.strokeRect(pad + pw - 52, 340 - 78, 52, 156);

  // Penalty arcs
  ctx.beginPath();
  ctx.arc(pad + 102, 340, 62, -0.9, 0.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pad + pw - 102, 340, 62, Math.PI - 0.9, Math.PI + 0.9);
  ctx.stroke();

  return finalizeTexture(canvas, maxAnisotropy, 1, 1, true);
}

export function createVolleyballTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const bands = ['#facc15', '#1d4ed8', '#f8fafc', '#facc15', '#1d4ed8', '#f8fafc'];
  const bw = 256 / bands.length;
  bands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(i * bw, 0, bw + 1, 128);
  });
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 3;
  for (let y = 32; y < 128; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  return finalizeTexture(canvas, maxAnisotropy, 1, 1, true);
}

