import * as THREE from 'three';
import { OSASCOMP_MAP } from '../data/osascompData';
import { OsascompCategory } from '../types/game';

export function createSandTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#efd7a7';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle sand ripples
  for (let y = 0; y < 512; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(217, 179, 114, 0.22)' : 'rgba(255, 248, 228, 0.16)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.04 + y * 0.05) * 3);
    }
    ctx.lineTo(512, y + 6);
    ctx.lineTo(0, y + 6);
    ctx.closePath();
    ctx.fill();
  }

  // Fine mineral speckles
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = Math.random();
    ctx.fillStyle =
      shade > 0.65
        ? 'rgba(255, 252, 240, 0.45)'
        : shade > 0.3
          ? 'rgba(196, 152, 92, 0.28)'
          : 'rgba(162, 120, 68, 0.22)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWoodPlankTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9c663b';
  ctx.fillRect(0, 0, 512, 512);

  const planks = 6;
  const plankH = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * plankH;
    ctx.fillStyle = i % 2 === 0 ? '#a97144' : '#8f5b34';
    ctx.fillRect(0, y + 2, 512, plankH - 4);

    // Wood grain lines
    ctx.strokeStyle = 'rgba(72, 40, 18, 0.25)';
    ctx.lineWidth = 2;
    for (let g = 0; g < 8; g++) {
      ctx.beginPath();
      const gy = y + 8 + (g * (plankH - 16)) / 8;
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + (g % 2 ? 3 : -3), 340, gy + (g % 2 ? -3 : 3), 512, gy);
      ctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = '#4e2e16';
    ctx.fillRect(0, y, 512, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createRockTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#8b8378';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1 + Math.random() * 4;
    ctx.fillStyle =
      Math.random() > 0.5 ? 'rgba(110, 102, 92, 0.35)' : 'rgba(165, 155, 140, 0.3)';
    ctx.fillRect(x, y, r, r);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export interface WordBlockTextureOptions {
  word: string;
  keyNumber: number;
  category: OsascompCategory;
  meaningId: string;
  showHint: boolean;
  state: 'idle' | 'selected' | 'correct' | 'wrong';
  maxAnisotropy: number;
}

export function createWordBlockTexture(opts: WordBlockTextureOptions): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  const catInfo = OSASCOMP_MAP[opts.category];

  // Background based on state
  let bgTop = '#fffdf7';
  let bgBottom = '#f3ead8';
  let borderColor = '#c29b61';

  if (opts.state === 'selected') {
    bgTop = '#f0f9ff';
    bgBottom = '#dbeafe';
    borderColor = '#0284c7';
  } else if (opts.state === 'correct') {
    bgTop = '#ecfdf5';
    bgBottom = '#bbf7d0';
    borderColor = '#059669';
  } else if (opts.state === 'wrong') {
    bgTop = '#fff1f2';
    bgBottom = '#fecdd3';
    borderColor = '#e11d48';
  }

  const grad = ctx.createLinearGradient(0, 0, 0, 320);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  // Outer frame
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 300);

  // Key number badge (1..5) at top-left
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(28, 26, 56, 56, 14);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(opts.keyNumber), 56, 55);

  // If Petunjuk (hint) is active, render vivid OSASCOMP category banner at top-right
  if (opts.showHint) {
    ctx.fillStyle = catInfo.colorHex;
    ctx.beginPath();
    ctx.roundRect(100, 26, 384, 56, 14);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${catInfo.order}. ${catInfo.id}`, 292, 55);
  } else {
    ctx.fillStyle = 'rgba(100, 116, 139, 0.25)';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('KATA SIFAT', 480, 54);
  }

  // Main English Word
  ctx.fillStyle = '#0f172a';
  const wordLen = opts.word.length;
  const fontSize = wordLen > 9 ? 54 : wordLen > 6 ? 66 : 78;
  ctx.font = `800 ${fontSize}px "Outfit", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(opts.word, 256, 174);

  // Indonesian Meaning at bottom
  ctx.fillStyle = '#475569';
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`"${opts.meaningId}"`, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = opts.maxAnisotropy;
  return tex;
}

export function createNounBlockTexture(
  noun: string,
  nounMeaning: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 320);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 300);

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.roundRect(126, 26, 260, 48, 12);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 26px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('11. NOUN (INTI)', 256, 51);

  ctx.fillStyle = '#ffffff';
  const fontSize = noun.length > 8 ? 56 : 70;
  ctx.font = `800 ${fontSize}px "Outfit", sans-serif`;
  ctx.fillText(noun, 256, 172);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`(${nounMeaning})`, 256, 252);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createRackSlotTexture(slotNum: number, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 160);

  ctx.strokeStyle = '#38bdf8';
  ctx.setLineDash([12, 8]);
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 232, 136);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 44px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`#${slotNum}`, 128, 72);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SLOT KATA', 128, 118);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
