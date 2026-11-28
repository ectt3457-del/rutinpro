export function renderProfileAvatarCanvas(size = 1024): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;

  // Deep obsidian background
  ctx.fillStyle = '#0B0F17';
  ctx.fillRect(0, 0, size, size);

  // Subtle emerald radial ambient glow
  const glow = ctx.createRadialGradient(cx, cy * 0.9, size * 0.04, cx, cy, size * 0.56);
  glow.addColorStop(0, 'rgba(16, 185, 129, 0.28)');
  glow.addColorStop(0.55, 'rgba(16, 185, 129, 0.07)');
  glow.addColorStop(1, 'rgba(11, 15, 23, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Crisp subtle outer border ring
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.9)';
  ctx.lineWidth = size * 0.008;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.43, 0, Math.PI * 2);
  ctx.stroke();

  // Inner discipline progress track
  const ringRadius = size * 0.31;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = size * 0.052;
  ctx.beginPath();
  ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
  ctx.stroke();

  // Signature emerald arc
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = size * 0.052;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, ringRadius, -Math.PI * 0.5, Math.PI * 1.12);
  ctx.stroke();

  // Bold geometric 'R' monogram scaled to 1024 viewBox
  const scale = size / 512;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(204, 328);
  ctx.lineTo(204, 184);
  ctx.lineTo(266, 184);
  ctx.bezierCurveTo(296, 184, 316, 202, 316, 230);
  ctx.bezierCurveTo(316, 254, 300, 270, 276, 274);
  ctx.lineTo(320, 328);
  ctx.lineTo(278, 328);
  ctx.lineTo(239, 278);
  ctx.lineTo(236, 278);
  ctx.lineTo(236, 328);
  ctx.closePath();

  // Inner counter cutout of 'R'
  ctx.moveTo(236, 210);
  ctx.lineTo(236, 252);
  ctx.lineTo(263, 252);
  ctx.bezierCurveTo(277, 252, 284, 244, 284, 231);
  ctx.bezierCurveTo(284, 218, 277, 210, 263, 210);
  ctx.closePath();
  ctx.fill('evenodd');
  ctx.restore();

  return canvas;
}

export function getProfileAvatarDataUrl(size = 512): string {
  const canvas = renderProfileAvatarCanvas(size);
  if (!canvas) return '/pwa-512x512.png';
  return canvas.toDataURL('image/png');
}

export function downloadProfileAvatarPng(size = 1024): void {
  const canvas = renderProfileAvatarCanvas(size);
  if (!canvas) return;
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rutinpro-profil-resmi-${size}x${size}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 'image/png');
}

export function downloadProfileAvatarSvg(): void {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <rect width="1024" height="1024" fill="#0B0F17" />
  <circle cx="512" cy="512" r="440" stroke="#1E293B" stroke-width="8" />
  <circle cx="512" cy="512" r="316" stroke="#1E293B" stroke-width="52" />
  <path d="M512 196 A316 316 0 1 1 217 624" stroke="#10B981" stroke-width="52" stroke-linecap="round" />
  <path fill-rule="evenodd" clip-rule="evenodd" d="M408 656V368H532C592 368 632 404 632 460C632 508 600 540 552 548L640 656H556L478 556H472V656H408ZM472 504H526C554 504 568 488 568 462C568 436 554 420 526 420H472V504Z" fill="#F8FAFC" />
</svg>`;
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'rutinpro-profil-resmi.svg';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
