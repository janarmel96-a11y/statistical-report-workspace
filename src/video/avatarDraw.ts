// Created by Jan Armel Java Ajeno. Copyright (c) 2026. All rights reserved.
import type { Avatar, AvatarLook, HairStyle } from './avatars';

/**
 * Draws a presenter in a circle. The 3D cartoon style uses soft light and shading; the 2D cartoon style
 * uses flat colors with outlines. `mouth` is how open the mouth is, from 0 to 1. `t` drives blinking and small head movement.
 */

type Ctx = CanvasRenderingContext2D;

const ch = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const shift = (hex: string, by: number) => `#${ch(hex).map((c) => Math.round(Math.max(0, Math.min(255, by >= 0 ? c + (255 - c) * by : c * (1 + by)))).toString(16).padStart(2, '0')).join('')}`;
const alpha = (hex: string, a: number) => { const [r, g, b] = ch(hex); return `rgba(${r},${g},${b},${a})`; };

interface Pen { c: Ctx; flat: boolean; line: number; r: number }

/** Fills a path: flat color with an outline in 2D, a light-to-shade gradient in 3D. */
function paint(p: Pen, color: string, box?: { x: number; y: number; w: number; h: number }, outline = true) {
  const { c } = p;
  if (p.flat || !box) c.fillStyle = color;
  else {
    const g = c.createLinearGradient(box.x, box.y, box.x + box.w * 0.4, box.y + box.h);
    g.addColorStop(0, shift(color, 0.18));
    g.addColorStop(1, shift(color, -0.22));
    c.fillStyle = g;
  }
  c.fill();
  if (p.flat && outline) { c.strokeStyle = shift(color, -0.45); c.lineWidth = p.line; c.stroke(); }
}

export interface Frame { x: number; y: number; w: number; h: number }

function backdrop(p: Pen, look: AvatarLook, x: number, y: number, frame: Frame) {
  const { c, r } = p;
  const g = c.createLinearGradient(frame.x, frame.y, frame.x + frame.w, frame.y + frame.h);
  g.addColorStop(0, look.bg[0]);
  g.addColorStop(1, look.bg[1]);
  c.fillStyle = g;
  c.fillRect(frame.x, frame.y, frame.w, frame.h);
  // A window and a plant, softly out of focus in 3D and simple shapes in 2D.
  c.save();
  if (!p.flat) c.filter = `blur(${Math.max(1, r * 0.03)}px)`;
  c.fillStyle = p.flat ? shift(look.bg[0], 0.35) : 'rgba(255,255,255,.55)';
  c.beginPath(); c.roundRect(x + r * 0.3, y - r * 0.85, r * 0.6, r * 0.9, r * 0.05); c.fill();
  c.strokeStyle = p.flat ? shift(look.bg[1], -0.12) : 'rgba(255,255,255,.7)';
  c.lineWidth = r * 0.02;
  c.beginPath(); c.moveTo(x + r * 0.6, y - r * 0.85); c.lineTo(x + r * 0.6, y + r * 0.05); c.moveTo(x + r * 0.3, y - r * 0.4); c.lineTo(x + r * 0.9, y - r * 0.4); c.stroke();
  c.fillStyle = p.flat ? '#7fae7a' : 'rgba(96,150,92,.7)';
  [[-0.78, -0.1, 0.13], [-0.66, -0.24, 0.11], [-0.86, -0.3, 0.1], [-0.72, -0.42, 0.09]].forEach(([dx, dy, rr]) => { c.beginPath(); c.ellipse(x + r * dx, y + r * dy, r * rr, r * rr * 1.5, dx * 0.6, 0, Math.PI * 2); c.fill(); });
  c.restore();
}

function body(p: Pen, look: AvatarLook, x: number, y: number) {
  const { c, r } = p;
  // Shoulders and outfit
  c.beginPath(); c.ellipse(x, y + r * 1.02, r * 0.86, r * 0.62, 0, Math.PI, Math.PI * 2); c.lineTo(x + r * 0.86, y + r * 1.4); c.lineTo(x - r * 0.86, y + r * 1.4); c.closePath();
  paint(p, look.outfit, { x: x - r, y: y + r * 0.4, w: 2 * r, h: r });
  // Neck
  c.beginPath(); c.roundRect(x - r * 0.13, y + r * 0.12, r * 0.26, r * 0.34, r * 0.06);
  paint(p, look.shade, { x: x - r * 0.13, y: y + r * 0.12, w: r * 0.26, h: r * 0.34 });
  // Collar and lapels
  const o = look.outfitStyle;
  if (o === 'blazer' || o === 'shirt') {
    c.beginPath(); c.moveTo(x - r * 0.17, y + r * 0.4); c.lineTo(x, y + r * 0.66); c.lineTo(x + r * 0.17, y + r * 0.4); c.lineTo(x + r * 0.08, y + r * 0.86); c.lineTo(x - r * 0.08, y + r * 0.86); c.closePath();
    paint(p, o === 'blazer' ? '#f4f4f2' : shift(look.outfit, 0.35), undefined);
  }
  if (o === 'blazer') {
    c.fillStyle = shift(look.outfit, -0.25);
    [-1, 1].forEach((side) => { c.beginPath(); c.moveTo(x + side * r * 0.18, y + r * 0.42); c.lineTo(x + side * r * 0.04, y + r * 0.9); c.lineTo(x + side * r * 0.36, y + r * 0.62); c.closePath(); c.fill(); if (p.flat) { c.strokeStyle = shift(look.outfit, -0.5); c.lineWidth = p.line; c.stroke(); } });
  }
  if (o === 'tshirt' || o === 'sweater') {
    c.beginPath(); c.ellipse(x, y + r * 0.44, r * 0.2, r * 0.08, 0, 0, Math.PI);
    c.strokeStyle = shift(look.outfit, o === 'sweater' ? -0.3 : 0.25); c.lineWidth = r * (o === 'sweater' ? 0.05 : 0.03); c.stroke();
  }
}

function hairBack(p: Pen, look: AvatarLook, x: number, y: number) {
  const { c, r } = p;
  const s = look.hairStyle;
  const box = { x: x - r * 0.5, y: y - r * 0.6, w: r, h: r };
  c.beginPath();
  if (s === 'long') c.roundRect(x - r * 0.46, y - r * 0.5, r * 0.92, r * 1.02, [r * 0.4, r * 0.4, r * 0.12, r * 0.12]);
  else if (s === 'wavy') { c.moveTo(x - r * 0.46, y - r * 0.2); for (let i = 0; i <= 8; i++) c.lineTo(x - r * 0.46 + Math.sin(i * 1.4) * r * 0.03, y - r * 0.2 + i * r * 0.07); c.lineTo(x + r * 0.46, y + r * 0.36); for (let i = 8; i >= 0; i--) c.lineTo(x + r * 0.46 + Math.sin(i * 1.4) * r * 0.03, y - r * 0.2 + i * r * 0.07); c.closePath(); }
  else if (s === 'bob') c.roundRect(x - r * 0.47, y - r * 0.52, r * 0.94, r * 0.74, [r * 0.42, r * 0.42, r * 0.14, r * 0.14]);
  else if (s === 'braids') c.roundRect(x - r * 0.46, y - r * 0.52, r * 0.92, r * 0.62, r * 0.36);
  else if (s === 'curly') { for (let i = 0; i < 14; i++) { const ang = Math.PI * (0.95 + (i / 13) * 1.1); c.moveTo(x + Math.cos(ang) * r * 0.44 + r * 0.13, y - r * 0.12 + Math.sin(ang) * r * 0.48); c.arc(x + Math.cos(ang) * r * 0.44, y - r * 0.12 + Math.sin(ang) * r * 0.48, r * 0.13, 0, Math.PI * 2); } }
  else return;
  paint(p, look.hair, box);
  if (s === 'braids') {
    [-1, 1].forEach((side) => { for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x + side * r * 0.4, y + r * 0.05 + k * r * 0.13, r * 0.07, r * 0.075, 0, 0, Math.PI * 2); paint(p, look.hair, { x: x + side * r * 0.4 - r * 0.07, y: y + k * r * 0.13, w: r * 0.14, h: r * 0.15 }); } });
  }
}

function hairFront(p: Pen, look: AvatarLook, x: number, y: number, style: HairStyle) {
  const { c, r } = p;
  const box = { x: x - r * 0.45, y: y - r * 0.62, w: r * 0.9, h: r * 0.5 };
  const top = y - r * 0.5;
  c.beginPath();
  switch (style) {
    case 'buzz': c.ellipse(x, y - r * 0.24, r * 0.39, r * 0.3, 0, Math.PI * 1.05, Math.PI * 1.95); c.closePath(); break;
    case 'short': c.moveTo(x - r * 0.4, y - r * 0.16); c.quadraticCurveTo(x - r * 0.44, top - r * 0.08, x, top - r * 0.08); c.quadraticCurveTo(x + r * 0.44, top - r * 0.08, x + r * 0.4, y - r * 0.16); c.quadraticCurveTo(x + r * 0.2, y - r * 0.4, x - r * 0.05, y - r * 0.34); c.quadraticCurveTo(x - r * 0.3, y - r * 0.33, x - r * 0.4, y - r * 0.16); break;
    case 'swept': c.moveTo(x - r * 0.4, y - r * 0.12); c.quadraticCurveTo(x - r * 0.46, top - r * 0.12, x + r * 0.05, top - r * 0.1); c.quadraticCurveTo(x + r * 0.46, top - r * 0.04, x + r * 0.4, y - r * 0.14); c.quadraticCurveTo(x + r * 0.1, y - r * 0.44, x - r * 0.4, y - r * 0.12); break;
    case 'curly': for (let i = 0; i < 9; i++) { const cx = x - r * 0.34 + i * r * 0.085; const cy = y - r * 0.44 + Math.sin(i * 1.7) * r * 0.03; c.moveTo(cx + r * 0.1, cy); c.arc(cx, cy, r * 0.1, 0, Math.PI * 2); } break;
    case 'bun': c.moveTo(x - r * 0.4, y - r * 0.14); c.quadraticCurveTo(x - r * 0.4, top - r * 0.06, x, top - r * 0.06); c.quadraticCurveTo(x + r * 0.4, top - r * 0.06, x + r * 0.4, y - r * 0.14); c.quadraticCurveTo(x, y - r * 0.4, x - r * 0.4, y - r * 0.14); c.moveTo(x + r * 0.17, top - r * 0.14); c.arc(x, top - r * 0.14, r * 0.17, 0, Math.PI * 2); break;
    default: // long, wavy, bob, braids: a side part with a fringe
      c.moveTo(x - r * 0.42, y - r * 0.02); c.quadraticCurveTo(x - r * 0.46, top - r * 0.1, x + r * 0.02, top - r * 0.09); c.quadraticCurveTo(x + r * 0.46, top - r * 0.08, x + r * 0.42, y - r * 0.02); c.quadraticCurveTo(x + r * 0.3, y - r * 0.36, x - r * 0.02, y - r * 0.38); c.quadraticCurveTo(x - r * 0.28, y - r * 0.3, x - r * 0.42, y - r * 0.02);
  }
  paint(p, look.hair, box);
  if (!p.flat) { // a soft shine on the hair
    c.save(); c.globalAlpha = 0.22; c.fillStyle = '#ffffff';
    c.beginPath(); c.ellipse(x - r * 0.12, top + r * 0.02, r * 0.14, r * 0.035, -0.3, 0, Math.PI * 2); c.fill(); c.restore();
  }
}

function face(p: Pen, look: AvatarLook, x: number, y: number, t: number, mouth: number) {
  const { c, r, flat } = p;
  const big = flat ? 1 : 1.18;
  // Ears and head
  [-1, 1].forEach((side) => { c.beginPath(); c.ellipse(x + side * r * 0.36, y + r * 0.02, r * 0.06, r * 0.09, 0, 0, Math.PI * 2); paint(p, look.shade, { x: x + side * r * 0.36 - r * 0.06, y, w: r * 0.12, h: r * 0.18 }); });
  c.beginPath(); c.ellipse(x, y, r * 0.36, r * 0.43, 0, 0, Math.PI * 2);
  if (flat) { c.fillStyle = look.skin; c.fill(); c.strokeStyle = shift(look.shade, -0.35); c.lineWidth = p.line; c.stroke(); } else {
    const g = c.createRadialGradient(x - r * 0.12, y - r * 0.16, r * 0.05, x, y, r * 0.5);
    g.addColorStop(0, shift(look.skin, 0.16)); g.addColorStop(0.65, look.skin); g.addColorStop(1, look.shade);
    c.fillStyle = g; c.fill();
  }
  // Cheeks
  c.fillStyle = alpha('#ff6b6b', flat ? 0.28 : 0.2);
  [-1, 1].forEach((side) => { c.beginPath(); c.ellipse(x + side * r * 0.2, y + r * 0.1, r * 0.07, r * 0.045, 0, 0, Math.PI * 2); c.fill(); });
  // Eyes, with a blink every few seconds
  const blink = (t % 3.9) < 0.12 ? 0.1 : 1;
  const ey = y - r * 0.04;
  [-1, 1].forEach((side) => {
    const ex = x + side * r * 0.14;
    if (flat) {
      c.fillStyle = '#1d1712'; c.beginPath(); c.ellipse(ex, ey, r * 0.038, r * 0.05 * blink, 0, 0, Math.PI * 2); c.fill();
      if (blink === 1) { c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + r * 0.012, ey - r * 0.015, r * 0.012, 0, Math.PI * 2); c.fill(); }
    } else {
      c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(ex, ey, r * 0.07 * big, r * 0.055 * big * blink, 0, 0, Math.PI * 2); c.fill();
      if (blink === 1) {
        c.fillStyle = '#3b2717'; c.beginPath(); c.arc(ex + r * 0.006, ey + r * 0.004, r * 0.04 * big, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#0d0907'; c.beginPath(); c.arc(ex + r * 0.006, ey + r * 0.004, r * 0.019 * big, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + r * 0.02, ey - r * 0.014, r * 0.012 * big, 0, Math.PI * 2); c.fill();
      }
      c.strokeStyle = shift(look.shade, -0.45); c.lineWidth = r * 0.012; c.beginPath(); c.ellipse(ex, ey, r * 0.07 * big, r * 0.055 * big * blink, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    }
  });
  // Eyebrows move a little while talking
  const lift = mouth * r * 0.012;
  c.strokeStyle = shift(look.hair, flat ? 0 : -0.1); c.lineCap = 'round'; c.lineWidth = r * (flat ? 0.028 : 0.032);
  [-1, 1].forEach((side) => { c.beginPath(); c.moveTo(x + side * r * 0.08, ey - r * 0.1 - lift); c.quadraticCurveTo(x + side * r * 0.15, ey - r * 0.135 - lift, x + side * r * 0.22, ey - r * 0.105 - lift); c.stroke(); });
  // Nose
  c.strokeStyle = alpha(look.shade, flat ? 0.9 : 0.75); c.lineWidth = r * 0.018;
  c.beginPath(); c.moveTo(x - r * 0.01, y + r * 0.02); c.quadraticCurveTo(x + r * 0.035, y + r * 0.1, x - r * 0.025, y + r * 0.11); c.stroke();
  // Mouth: a smile at rest, open while speaking
  const my = y + r * 0.21;
  const mw = r * (flat ? 0.12 : 0.13);
  const open = Math.max(0, Math.min(1, mouth)) * r * 0.1;
  if (open < r * 0.01) {
    c.strokeStyle = flat ? '#5b2a22' : '#8a3c30'; c.lineWidth = r * 0.024;
    c.beginPath(); c.moveTo(x - mw * 0.8, my - r * 0.01); c.quadraticCurveTo(x, my + r * 0.05, x + mw * 0.8, my - r * 0.01); c.stroke();
  } else {
    c.beginPath(); c.moveTo(x - mw, my - r * 0.01); c.quadraticCurveTo(x, my + r * 0.02, x + mw, my - r * 0.01); c.quadraticCurveTo(x, my + open + r * 0.04, x - mw, my - r * 0.01);
    c.fillStyle = '#4a1712'; c.fill();
    if (flat) { c.strokeStyle = '#2d0d0a'; c.lineWidth = p.line * 0.8; c.stroke(); }
    c.save(); c.clip();
    c.fillStyle = '#fbfbf8'; c.fillRect(x - mw, my - r * 0.02, mw * 2, r * 0.035);
    c.fillStyle = '#d9605a'; c.beginPath(); c.ellipse(x, my + open + r * 0.035, mw * 0.6, r * 0.035, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  // Glasses, beard, earrings
  if (look.extras.includes('glasses')) {
    c.strokeStyle = '#23201d'; c.lineWidth = r * 0.02;
    [-1, 1].forEach((side) => { c.beginPath(); c.roundRect(x + side * r * 0.14 - r * 0.09, ey - r * 0.065, r * 0.18, r * 0.13, r * 0.04); c.stroke(); });
    c.beginPath(); c.moveTo(x - r * 0.05, ey - r * 0.01); c.lineTo(x + r * 0.05, ey - r * 0.01); c.stroke();
  }
  if (look.extras.includes('beard')) {
    c.save(); c.globalAlpha = flat ? 1 : 0.9;
    c.beginPath(); c.moveTo(x - r * 0.34, y + r * 0.05); c.quadraticCurveTo(x - r * 0.3, y + r * 0.44, x, y + r * 0.45); c.quadraticCurveTo(x + r * 0.3, y + r * 0.44, x + r * 0.34, y + r * 0.05);
    c.quadraticCurveTo(x + r * 0.2, y + r * 0.2, x + mw * 1.1, my - r * 0.03); c.quadraticCurveTo(x, my - r * 0.07, x - mw * 1.1, my - r * 0.03); c.quadraticCurveTo(x - r * 0.2, y + r * 0.2, x - r * 0.34, y + r * 0.05);
    c.moveTo(x - mw * 1.05, my + r * 0.06 + open); c.quadraticCurveTo(x, my + r * 0.1 + open, x + mw * 1.05, my + r * 0.06 + open); c.lineTo(x + mw * 0.6, my + r * 0.04 + open); c.quadraticCurveTo(x, my + r * 0.07 + open, x - mw * 0.6, my + r * 0.04 + open); c.closePath();
    paint(p, look.hair, { x: x - r * 0.34, y, w: r * 0.68, h: r * 0.45 });
    c.restore();
  }
  if (look.extras.includes('earrings')) {
    c.fillStyle = '#e2b13c';
    [-1, 1].forEach((side) => { c.beginPath(); c.arc(x + side * r * 0.37, y + r * 0.12, r * 0.022, 0, Math.PI * 2); c.fill(); });
  }
}

/**
 * One frame of a character presenter at size r around (x, y), clipped to a circle of radius r,
 * or to a rectangle when `frame` is given (portrait cards).
 */
export function drawAvatar(c: Ctx, avatar: Avatar, x: number, y: number, r: number, t: number, mouth: number, frame?: Frame) {
  const p: Pen = { c, flat: avatar.style === '2d', line: Math.max(1, r * 0.022), r };
  const look = avatar.look;
  const box = frame ?? { x: x - r, y: y - r, w: 2 * r, h: 2 * r };
  c.save();
  c.beginPath();
  if (frame) c.rect(frame.x, frame.y, frame.w, frame.h); else c.arc(x, y, r, 0, Math.PI * 2);
  c.clip();
  backdrop(p, look, x, y, box);
  // The whole figure breathes a little; the head nods slightly while talking.
  const breathe = Math.sin(t * 1.6) * r * 0.008;
  const hx = x + Math.sin(t * 0.7) * r * 0.012;
  const hy = y - r * 0.08 + Math.sin(t * 1.9) * r * 0.01 - mouth * r * 0.008;
  c.translate(0, breathe);
  body(p, look, x, y + r * 0.08);
  c.save();
  c.translate(hx, hy);
  c.rotate(Math.sin(t * 0.9) * 0.035);
  c.translate(-hx, -hy);
  hairBack(p, look, hx, hy);
  face(p, look, hx, hy, t, mouth);
  hairFront(p, look, hx, hy, look.hairStyle);
  c.restore();
  if (!p.flat) { // soft light from the window
    const g = c.createRadialGradient(x + r * 0.6, y - r * 0.6, 0, x + r * 0.6, y - r * 0.6, r * 1.3);
    g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(box.x, box.y, box.w, box.h);
  }
  c.restore();
}

/** A photo presenter: the picture fills the circle and moves gently; it is never altered to look like it speaks. */
export function drawPhotoAvatar(c: Ctx, img: CanvasImageSource & { width: number; height: number }, x: number, y: number, r: number, t: number) {
  c.save();
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip();
  const scale = (2 * r) / Math.min(img.width, img.height) * (1.04 + Math.sin(t * 0.5) * 0.015);
  const w = img.width * scale;
  const h = img.height * scale;
  c.drawImage(img, x - w / 2 + Math.sin(t * 0.3) * r * 0.01, y - h / 2 - h * 0.04, w, h);
  c.restore();
}

/** A ring around the presenter that pulses with the voice. */
export function speakingRing(c: Ctx, x: number, y: number, r: number, color: string, level: number) {
  c.save();
  c.strokeStyle = color;
  c.lineWidth = Math.max(2, r * (0.05 + level * 0.06));
  c.globalAlpha = 0.55 + level * 0.45;
  c.beginPath(); c.arc(x, y, r + c.lineWidth / 2, 0, Math.PI * 2); c.stroke();
  c.restore();
}
