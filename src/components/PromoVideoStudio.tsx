import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Film,
  Image as ImageIcon,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  Smartphone,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { downloadProfileAvatarPng } from '../utils/profileAvatar';

interface PromoVideoStudioProps {
  open: boolean;
  onClose: () => void;
}

type AspectMode = '16:9' | '9:16';

const DURATION_SEC = 30;

function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function renderCommercialFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  siteUrl: string,
  aspect: AspectMode
) {
  const isVertical = aspect === '9:16';
  const sceneIndex = Math.min(5, Math.floor(timeSec / 5));
  const localT = timeSec - sceneIndex * 5; // 0..5
  const enter = easeOutCubic(localT / 0.85);
  const exitAlpha = localT > 4.4 ? clamp01((5 - localT) / 0.6) : 1;

  // Base dark obsidian background
  ctx.fillStyle = '#070A10';
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient emerald radial glow
  const glowX = w * (0.5 + 0.14 * Math.sin(timeSec * 0.6));
  const glowY = h * (0.45 + 0.1 * Math.cos(timeSec * 0.5));
  const grad = ctx.createRadialGradient(glowX, glowY, 20, glowX, glowY, Math.max(w, h) * 0.55);
  grad.addColorStop(0, 'rgba(16, 185, 129, 0.22)');
  grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.06)');
  grad.addColorStop(1, 'rgba(7, 10, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
  ctx.lineWidth = 1;
  const gridSize = 80;
  for (let x = 0; x < w; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.save();
  ctx.globalAlpha = exitAlpha;

  // Top corner subtle brand bar (scenes 1..4)
  if (sceneIndex >= 1 && sceneIndex <= 4) {
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 ${isVertical ? 34 : 28}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText('Rutin', 64, 72);
    const rW = ctx.measureText('Rutin').width;
    ctx.fillStyle = '#10B981';
    ctx.fillText('Pro', 64 + rW, 72);

    ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
    ctx.font = `600 ${isVertical ? 22 : 18}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'right';
    ctx.fillText(`0${sceneIndex + 1} / 06`, w - 64, 70);
  }

  // SCENE 0 (0-5s): HOOK
  if (sceneIndex === 0) {
    const slideY = (1 - enter) * 45;
    ctx.textAlign = 'center';

    ctx.fillStyle = '#10B981';
    ctx.font = `700 ${isVertical ? 30 : 24}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('YENİ NESİL DİSİPLİN PLATFORMU', w / 2, h * 0.36 + slideY);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 ${isVertical ? 76 : 86}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('"Yarın başlarım"', w / 2, h * 0.48 + slideY);
    ctx.fillText('demeyi bırak.', w / 2, h * 0.57 + slideY);

    const subAlpha = easeOutCubic(clamp01((localT - 1.1) / 0.8));
    ctx.globalAlpha = exitAlpha * subAlpha;
    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 ${isVertical ? 34 : 32}px "DM Sans", sans-serif`;
    ctx.fillText('Disiplin şansa bırakılmaz. Ölçülür.', w / 2, h * 0.67);
  }

  // SCENE 1 (5-10s): BRAND REVEAL
  if (sceneIndex === 1) {
    const cx = w / 2;
    const cy = isVertical ? h * 0.36 : h * 0.39;
    const radius = isVertical ? 140 : 120;

    // Outer dark track
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Animated emerald arc
    const arcProg = easeOutCubic(clamp01(localT / 1.8));
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.86 * arcProg);
    ctx.stroke();
    ctx.lineCap = 'butt';

    // Center R mark
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.font = `800 ${isVertical ? 110 : 96}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('R', cx, cy + (isVertical ? 38 : 34));

    // Wordmark
    const textY = cy + radius + (isVertical ? 130 : 105);
    ctx.font = `800 ${isVertical ? 88 : 80}px "Plus Jakarta Sans", sans-serif`;
    const totalW = ctx.measureText('RutinPro').width;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText('Rutin', cx - totalW / 2, textY);
    const rutW = ctx.measureText('Rutin').width;
    ctx.fillStyle = '#10B981';
    ctx.fillText('Pro', cx - totalW / 2 + rutW, textY);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 ${isVertical ? 32 : 28}px "DM Sans", sans-serif`;
    ctx.fillText(
      'Alışkanlık · Fitness · Beslenme · Odaklanma',
      cx,
      textY + (isVertical ? 70 : 58)
    );
  }

  // SCENE 2 (10-15s): HABITS + HEATMAP + WATER
  if (sceneIndex === 2) {
    const leftX = isVertical ? 80 : 110;
    const titleY = isVertical ? 230 : h * 0.36;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#10B981';
    ctx.font = `700 ${isVertical ? 26 : 22}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('01 · ALIŞKANLIK & SU TAKİBİ', leftX, titleY);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 ${isVertical ? 64 : 62}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('Her gün ölç.', leftX, titleY + 76);
    ctx.fillText('Serini asla kırma.', leftX, titleY + 148);

    ctx.fillStyle = '#94A3B8';
    ctx.font = `400 ${isVertical ? 30 : 25}px "DM Sans", sans-serif`;
    ctx.fillText('30 günlük ısı haritası ve anlık', leftX, titleY + 215);
    ctx.fillText('+250 ml su hedefi ile istikrar kazan.', leftX, titleY + 252);

    // UI Mock Card
    const cardW = isVertical ? w - 160 : 780;
    const cardH = isVertical ? 660 : 560;
    const cardX = (isVertical ? 80 : w - cardW - 100) + (1 - enter) * 80;
    const cardY = isVertical ? 620 : (h - cardH) / 2 + 20;

    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
    ctx.fillStyle = '#111622';
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Animated Streak & Ring inside card
    const ringX = cardX + 115;
    const ringY = cardY + 115;
    const ringR = 60;
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(ringX, ringY, ringR, 0, Math.PI * 2);
    ctx.stroke();

    const pct = easeOutCubic(clamp01(localT / 2.0));
    ctx.strokeStyle = '#10B981';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(ringX, ringY, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
    ctx.stroke();
    ctx.lineCap = 'butt';

    ctx.textAlign = 'center';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText(`%${Math.round(pct * 100)}`, ringX, ringY + 10);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 20px "DM Sans", sans-serif';
    ctx.fillText('Kesintisiz Seri', cardX + 210, cardY + 86);
    ctx.fillStyle = '#F59E0B';
    ctx.font = '800 44px "JetBrains Mono", monospace';
    ctx.fillText(`${Math.round(pct * 30)} GÜN`, cardX + 210, cardY + 140);

    // 30-day heatmap grid inside card
    const cols = 10;
    const cellSize = isVertical ? 64 : 56;
    const gap = 12;
    const gridStartX = cardX + (cardW - (cols * cellSize + (cols - 1) * gap)) / 2;
    const gridStartY = cardY + 230;
    const litCells = Math.floor(easeOutCubic(clamp01(localT / 2.6)) * 30);

    for (let i = 0; i < 30; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const gx = gridStartX + c * (cellSize + gap);
      const gy = gridStartY + r * (cellSize + gap);
      drawRoundedRect(ctx, gx, gy, cellSize, cellSize, 10);
      if (i < litCells) {
        ctx.fillStyle = i % 5 === 0 ? '#059669' : '#10B981';
      } else {
        ctx.fillStyle = '#1E293B';
      }
      ctx.fill();
    }

    // Water bar at bottom of card
    const barY = cardY + cardH - 95;
    ctx.fillStyle = '#38BDF8';
    ctx.font = '700 22px "DM Sans", sans-serif';
    ctx.fillText(`Günlük Su: ${Math.round(pct * 2500)} / 2500 ml`, cardX + 48, barY);
    drawRoundedRect(ctx, cardX + 48, barY + 18, cardW - 96, 18, 9);
    ctx.fillStyle = '#1E293B';
    ctx.fill();
    drawRoundedRect(ctx, cardX + 48, barY + 18, (cardW - 96) * pct, 18, 9);
    ctx.fillStyle = '#38BDF8';
    ctx.fill();
  }

  // SCENE 3 (15-20s): FOOD SCAN + WORKOUT CURVE
  if (sceneIndex === 3) {
    const leftX = isVertical ? 80 : 110;
    const titleY = isVertical ? 230 : h * 0.36;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#38BDF8';
    ctx.font = `700 ${isVertical ? 26 : 22}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('02 · YEMEK TARA & ANTRENMAN', leftX, titleY);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 ${isVertical ? 62 : 60}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('Kalorini tara.', leftX, titleY + 76);
    ctx.fillText('Gücünü artır.', leftX, titleY + 148);

    ctx.fillStyle = '#94A3B8';
    ctx.font = `400 ${isVertical ? 30 : 25}px "DM Sans", sans-serif`;
    ctx.fillText('Kamera ile anında makro analizi ve', leftX, titleY + 215);
    ctx.fillText('vücut ağırlığı değişim grafiği.', leftX, titleY + 252);

    const cardW = isVertical ? w - 160 : 780;
    const cardH = isVertical ? 700 : 560;
    const cardX = (isVertical ? 80 : w - cardW - 100) + (1 - enter) * 80;
    const cardY = isVertical ? 600 : (h - cardH) / 2 + 20;

    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
    ctx.fillStyle = '#111622';
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Food Scan Box
    const scanBoxW = cardW - 80;
    const scanBoxH = 210;
    const scanX = cardX + 40;
    const scanY = cardY + 40;
    drawRoundedRect(ctx, scanX, scanY, scanBoxW, scanBoxH, 20);
    ctx.fillStyle = '#0B0F17';
    ctx.fill();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Laser scan beam
    const scanYOffset = ((Math.sin(localT * 3.2) + 1) / 2) * (scanBoxH - 20) + 10;
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(scanX + 14, scanY + scanYOffset);
    ctx.lineTo(scanX + scanBoxW - 14, scanY + scanYOffset);
    ctx.stroke();

    ctx.fillStyle = '#10B981';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText('YEMEK TARA · ANALİZ TAMAMLANDI', scanX + 28, scanY + 52);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Izgara Tavuk & Fit Kase', scanX + 28, scanY + 102);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText('520 kcal · 46g Protein · 54g Karb', scanX + 28, scanY + 152);

    // Weight Loss / Strength Curve
    const chartX = cardX + 55;
    const chartY = cardY + 305;
    const chartW = cardW - 110;
    const chartH = cardH - 355;

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 20px "DM Sans", sans-serif';
    ctx.fillText('Vücut Ağırlığı Değişim Eğrisi', chartX, chartY);

    const pts = [
      { x: 0, y: 0.15 },
      { x: 0.25, y: 0.3 },
      { x: 0.5, y: 0.48 },
      { x: 0.75, y: 0.65 },
      { x: 1, y: 0.85 },
    ];
    const curveProg = easeOutCubic(clamp01(localT / 2.2));
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const px = chartX + p.x * chartW * curveProg;
      const py = chartY + 35 + p.y * (chartH - 50);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    pts.forEach((p) => {
      const px = chartX + p.x * chartW * curveProg;
      const py = chartY + 35 + p.y * (chartH - 50);
      ctx.fillStyle = '#10B981';
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // SCENE 4 (20-25s): DEEP FOCUS + AI COACH + LEADERBOARD
  if (sceneIndex === 4) {
    const leftX = isVertical ? 80 : 110;
    const titleY = isVertical ? 230 : h * 0.36;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#F59E0B';
    ctx.font = `700 ${isVertical ? 26 : 22}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('03 · ODAK KİLİDİ & AI KOÇ', leftX, titleY);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 ${isVertical ? 60 : 58}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('Dikkatini kilitle.', leftX, titleY + 76);
    ctx.fillText('Zirveye çık.', leftX, titleY + 148);

    ctx.fillStyle = '#94A3B8';
    ctx.font = `400 ${isVertical ? 30 : 25}px "DM Sans", sans-serif`;
    ctx.fillText('Tam ekran Odak Kilidi, Postür Asistanı,', leftX, titleY + 215);
    ctx.fillText('yerel AI Koç ve XP Liderlik Tablosu.', leftX, titleY + 252);

    const cardW = isVertical ? w - 160 : 780;
    const cardH = isVertical ? 680 : 560;
    const cardX = (isVertical ? 80 : w - cardW - 100) + (1 - enter) * 80;
    const cardY = isVertical ? 610 : (h - cardH) / 2 + 20;

    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
    ctx.fillStyle = '#111622';
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Focus Countdown
    const remSec = Math.max(0, 25 * 60 - Math.floor(localT * 6));
    const mm = String(Math.floor(remSec / 60)).padStart(2, '0');
    const ss = String(remSec % 60).padStart(2, '0');

    ctx.textAlign = 'center';
    ctx.fillStyle = '#10B981';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('DERİN ODAKLANMA MODU AKTİF', cardX + cardW / 2, cardY + 75);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 108px "JetBrains Mono", monospace';
    ctx.fillText(`${mm}:${ss}`, cardX + cardW / 2, cardY + 195);

    // Blocked apps chips
    const apps = ['Instagram · Kilitli', 'TikTok · Kilitli', 'YouTube · Kilitli'];
    apps.forEach((label, idx) => {
      const chipW = (cardW - 120) / 3;
      const cx = cardX + 40 + idx * (chipW + 20);
      drawRoundedRect(ctx, cx, cardY + 240, chipW, 52, 12);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.14)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#FDA4AF';
      ctx.font = '700 17px "DM Sans", sans-serif';
      ctx.fillText(label, cx + chipW / 2, cardY + 272);
    });

    // Leaderboard Preview inside card
    const rows = [
      { rank: '#1', name: 'Sen (RutinPro Üyesi)', xp: `${2100 + Math.floor(localT * 80)} XP`, highlight: true },
      { rank: '#2', name: 'Kaan Demir', xp: '1.840 XP', highlight: false },
      { rank: '#3', name: 'Selin Kaya', xp: '1.420 XP', highlight: false },
    ];
    rows.forEach((r, idx) => {
      const ry = cardY + 335 + idx * 66;
      drawRoundedRect(ctx, cardX + 40, ry, cardW - 80, 54, 14);
      ctx.fillStyle = r.highlight ? 'rgba(16, 185, 129, 0.16)' : '#0B0F17';
      ctx.fill();
      if (r.highlight) {
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.5)';
        ctx.stroke();
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = r.highlight ? '#10B981' : '#94A3B8';
      ctx.font = '700 21px "JetBrains Mono", monospace';
      ctx.fillText(`${r.rank}  ${r.name}`, cardX + 64, ry + 34);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(r.xp, cardX + cardW - 64, ry + 34);
    });
  }

  // SCENE 5 (25-30s): FINAL CTA
  if (sceneIndex === 5) {
    const scaleY = (1 - enter) * 35;
    ctx.textAlign = 'center';

    ctx.font = `800 ${isVertical ? 96 : 104}px "Plus Jakarta Sans", sans-serif`;
    const fullW = ctx.measureText('RutinPro').width;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText('Rutin', w / 2 - fullW / 2, h * 0.36 + scaleY);
    const rW = ctx.measureText('Rutin').width;
    ctx.fillStyle = '#10B981';
    ctx.fillText('Pro', w / 2 - fullW / 2 + rW, h * 0.36 + scaleY);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 ${isVertical ? 40 : 42}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('Bugün başla. Farkı 30 günde gör.', w / 2, h * 0.47 + scaleY);

    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 ${isVertical ? 28 : 26}px "DM Sans", sans-serif`;
    ctx.fillText('Android · iOS · Windows · Mac — Kurulabilir Uygulama', w / 2, h * 0.54 + scaleY);

    // CTA Button
    const btnW = isVertical ? 640 : 560;
    const btnH = 88;
    const btnX = (w - btnW) / 2;
    const btnY = h * 0.63 + scaleY;
    const pulse = 1 + 0.02 * Math.sin(localT * 6);

    ctx.save();
    ctx.translate(w / 2, btnY + btnH / 2);
    ctx.scale(pulse, pulse);
    drawRoundedRect(ctx, -btnW / 2, -btnH / 2, btnW, btnH, 20);
    ctx.fillStyle = '#10B981';
    ctx.fill();
    ctx.fillStyle = '#070A10';
    ctx.font = `800 ${isVertical ? 30 : 28}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('ÜCRETSİZ BAŞLA VE İNDİR', 0, 10);
    ctx.restore();

    ctx.fillStyle = '#10B981';
    ctx.font = `700 ${isVertical ? 28 : 26}px "JetBrains Mono", monospace`;
    ctx.fillText(siteUrl.trim() || 'rutinpro.vercel.app', w / 2, h * 0.79);
  }

  // Subtle bottom progress bar
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(0, h - 8, w, 8);
  ctx.fillStyle = '#10B981';
  ctx.fillRect(0, h - 8, w * (timeSec / DURATION_SEC), 8);

  ctx.restore();
}

function scheduleCommercialMusic(
  ctx: AudioContext,
  targetNodes: AudioNode[],
  durationSec: number
): () => void {
  const start = ctx.currentTime + 0.05;
  const nodes: AudioNode[] = [];
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.32, start);
  targetNodes.forEach((dest) => master.connect(dest));
  nodes.push(master);

  // Driving 120 BPM electronic pulse (every 0.5s)
  const chordRoots = [130.81, 146.83, 164.81, 174.61, 196.0, 261.63]; // C3..C4 progression across 6 scenes
  for (let beat = 0; beat < durationSec * 2; beat++) {
    const t = start + beat * 0.5;
    const sceneIdx = Math.min(5, Math.floor((beat * 0.5) / 5));

    // Soft kick on even beats
    if (beat % 2 === 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.16);
      gain.gain.setValueAtTime(0.55, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + 0.24);
    }

    // Modern plucky arpeggio synth
    const arp = ctx.createOscillator();
    const arpGain = ctx.createGain();
    arp.type = 'triangle';
    const root = chordRoots[sceneIdx];
    const mult = beat % 4 === 0 ? 1 : beat % 4 === 1 ? 1.25 : beat % 4 === 2 ? 1.5 : 2;
    arp.frequency.setValueAtTime(root * mult, t);
    arpGain.gain.setValueAtTime(0.001, t);
    arpGain.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
    arpGain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    arp.connect(arpGain);
    arpGain.connect(master);
    arp.start(t);
    arp.stop(t + 0.36);
  }

  // Scene transition bright chimes every 5 seconds
  for (let s = 1; s <= 5; s++) {
    const t = start + s * 5;
    const chime = ctx.createOscillator();
    const cGain = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(s === 5 ? 1046.5 : 783.99, t);
    cGain.gain.setValueAtTime(0.001, t);
    cGain.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
    cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
    chime.connect(cGain);
    cGain.connect(master);
    chime.start(t);
    chime.stop(t + 0.85);
  }

  return () => {
    try {
      master.disconnect();
    } catch {
      // ignore
    }
  };
}

export const PromoVideoStudio: React.FC<PromoVideoStudioProps> = ({ open, onClose }) => {
  const [aspect, setAspect] = useState<AspectMode>('16:9');
  const [siteUrl, setSiteUrl] = useState(
    typeof window !== 'undefined' ? window.location.host : 'rutinpro.vercel.app'
  );
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCleanupRef = useRef<(() => void) | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const width = aspect === '16:9' ? 1920 : 1080;
  const height = aspect === '16:9' ? 1080 : 1920;

  const stopAll = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCleanupRef.current) {
      audioCleanupRef.current();
      audioCleanupRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    if (!open) {
      if (recorderRef.current && recorderRef.current.state === 'recording') {
        recorderRef.current.stop();
      }
      stopAll();
    }
  }, [open, stopAll]);

  // Draw static/scrubbed frame whenever idle
  useEffect(() => {
    if (!open || isPlaying || isRecording) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderCommercialFrame(ctx, width, height, currentTime, siteUrl, aspect);
  }, [open, isPlaying, isRecording, currentTime, siteUrl, aspect, width, height]);

  const startPlayback = () => {
    if (isRecording) return;
    stopAll();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const startOffset = currentTime >= DURATION_SEC - 0.1 ? 0 : currentTime;
    const startPerf = performance.now() - startOffset * 1000;

    if (soundOn) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ac = new AudioCtx();
        audioCtxRef.current = ac;
        audioCleanupRef.current = scheduleCommercialMusic(
          ac,
          [ac.destination],
          DURATION_SEC - startOffset
        );
      }
    }

    setIsPlaying(true);
    const loop = (now: number) => {
      const elapsed = (now - startPerf) / 1000;
      if (elapsed >= DURATION_SEC) {
        setCurrentTime(DURATION_SEC);
        renderCommercialFrame(ctx, width, height, DURATION_SEC, siteUrl, aspect);
        stopAll();
        return;
      }
      setCurrentTime(elapsed);
      renderCommercialFrame(ctx, width, height, elapsed, siteUrl, aspect);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  };

  const handleExportVideo = () => {
    stopAll();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (typeof MediaRecorder === 'undefined') {
      setStatusNote('Tarayıcınız video kaydını desteklemiyor. Lütfen güncel Chrome veya Edge kullanın.');
      return;
    }

    setStatusNote('1080p HD reklam videosu ve müziği oluşturuluyor (30 sn)...');
    setIsRecording(true);
    setCurrentTime(0);

    const videoStream = canvas.captureStream(30);
    const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      const ac = new AudioCtx();
      audioCtxRef.current = ac;
      const dest = ac.createMediaStreamDestination();
      const targets: AudioNode[] = soundOn ? [dest, ac.destination] : [dest];
      audioCleanupRef.current = scheduleCommercialMusic(ac, targets, DURATION_SEC);
      tracks.push(...dest.stream.getAudioTracks());
    }

    const combined = new MediaStream(tracks);
    const preferredTypes = [
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    const mimeType = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
    const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';

    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(
      combined,
      mimeType ? { mimeType, videoBitsPerSecond: 6_000_000 } : { videoBitsPerSecond: 6_000_000 }
    );
    recorderRef.current = recorder;

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = () => {
      stopAll();
      setIsRecording(false);
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `RutinPro-YouTube-Reklam-${aspect === '16:9' ? 'Yatay' : 'Shorts'}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatusNote(
        `Video indirildi! (${ext.toUpperCase()} formatı YouTube'a doğrudan yüklenebilir.)`
      );
    };

    recorder.start(250);
    const startPerf = performance.now();

    const loop = (now: number) => {
      const elapsed = (now - startPerf) / 1000;
      if (elapsed >= DURATION_SEC) {
        setCurrentTime(DURATION_SEC);
        renderCommercialFrame(ctx, width, height, DURATION_SEC, siteUrl, aspect);
        if (recorder.state === 'recording') recorder.stop();
        return;
      }
      setCurrentTime(elapsed);
      renderCommercialFrame(ctx, width, height, elapsed, siteUrl, aspect);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="my-auto w-full max-w-5xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-5 sm:p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
              <Film className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                YouTube Reklam Videosu Stüdyosu (30 sn HD)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                RutinPro için müzikli, 6 sahneli Full HD reklam videosunu önizleyin ve YouTube’a yüklemek üzere indirin.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              if (recorderRef.current && recorderRef.current.state === 'recording') {
                recorderRef.current.stop();
              }
              stopAll();
              onClose();
            }}
            aria-label="Kapat"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Settings Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#141B29] p-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isRecording}
              onClick={() => {
                stopAll();
                setCurrentTime(0);
                setAspect('16:9');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                aspect === '16:9'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              YouTube Yatay (16:9)
            </button>
            <button
              type="button"
              disabled={isRecording}
              onClick={() => {
                stopAll();
                setCurrentTime(0);
                setAspect('9:16');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                aspect === '9:16'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              YouTube Shorts (9:16)
            </button>
          </div>

          <div className="flex items-center gap-2 flex-1 max-w-xs">
            <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Site Linki:</span>
            <input
              type="text"
              disabled={isRecording}
              value={siteUrl}
              onChange={(e) => setSiteUrl(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Canvas Preview */}
        <div className="mt-4 flex justify-center rounded-xl bg-[#05070B] border border-slate-800 p-3">
          <canvas
            ref={canvasRef}
            width={width}
            height={height}
            className={`rounded-lg shadow-2xl ${
              aspect === '16:9' ? 'w-full max-w-3xl aspect-video' : 'h-[420px] aspect-[9/16]'
            }`}
          />
        </div>

        {/* Timeline Scrubber */}
        <div className="mt-4 flex items-center gap-3">
          <span className="font-mono text-xs text-slate-500 tabular-nums w-12">
            {currentTime.toFixed(1)}s
          </span>
          <input
            type="range"
            min={0}
            max={DURATION_SEC}
            step={0.1}
            disabled={isRecording}
            value={currentTime}
            onChange={(e) => {
              stopAll();
              setCurrentTime(parseFloat(e.target.value));
            }}
            className="flex-1 accent-emerald-500"
          />
          <span className="font-mono text-xs text-slate-500 tabular-nums w-10 text-right">
            {DURATION_SEC}s
          </span>
        </div>

        {/* Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isRecording}
              onClick={isPlaying ? stopAll : startPlayback}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-900 dark:text-white hover:border-emerald-500 disabled:opacity-50"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isPlaying ? 'Duraklat' : 'Reklamı Oynat'}
            </button>
            <button
              type="button"
              disabled={isRecording}
              onClick={() => {
                stopAll();
                setCurrentTime(0);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              <RotateCcw className="h-4 w-4" />
              Başa Sar
            </button>
            <button
              type="button"
              disabled={isRecording}
              onClick={() => setSoundOn((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              {soundOn ? <Volume2 className="h-4 w-4 text-emerald-500" /> : <VolumeX className="h-4 w-4" />}
              {soundOn ? 'Müzik Açık' : 'Sessiz'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadProfileAvatarPng(1024)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-emerald-500 transition-colors"
            >
              <ImageIcon className="h-4 w-4 text-emerald-500" />
              Profil Resmini İndir (PNG)
            </button>
            <button
              type="button"
              disabled={isRecording}
              onClick={handleExportVideo}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 transition-colors disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {isRecording
                ? `Kaydediliyor (%${Math.round((currentTime / DURATION_SEC) * 100)})...`
                : "Videoyu Oluştur ve İndir (YouTube'a Hazır)"}
            </button>
          </div>
        </div>

        {statusNote && (
          <p className="mt-3 text-xs font-semibold text-emerald-500">{statusNote}</p>
        )}
      </div>
    </div>
  );
};
