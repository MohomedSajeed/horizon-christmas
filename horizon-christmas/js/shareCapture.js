// Editorial Minimalist Screenshot & Wish Card Composer

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 5) {
  const words = text.split(/\s+/);
  let line = '';
  let lineCount = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y + lineCount * lineHeight);
      line = words[i];
      lineCount++;
      if (lineCount >= maxLines - 1) {
        const rest = words.slice(i).join(' ');
        let clipped = rest;
        while (ctx.measureText(`${clipped}…`).width > maxWidth && clipped.length > 6) {
          clipped = clipped.slice(0, -1);
        }
        ctx.fillText(clipped === rest ? rest : `${clipped}…`, x, y + lineCount * lineHeight);
        return lineCount + 1;
      }
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, y + lineCount * lineHeight);
    lineCount++;
  }
  return lineCount;
}

export async function composeSceneShareImage(webglCanvas, options = {}) {
  const {
    studentName = '',
    message = 'Help us decorate the Horizon Campus Christmas Tree.',
    ornamentCount = 0,
  } = options;

  const outCanvas = document.createElement('canvas');
  const targetW = 1280;
  const aspect = Math.max(0.8, Math.min(1.85, webglCanvas.width / Math.max(1, webglCanvas.height)));
  const targetH = Math.round(targetW / aspect);
  outCanvas.width = targetW;
  outCanvas.height = targetH;

  const ctx = outCanvas.getContext('2d');

  // Center-crop WebGL screenshot cleanly
  const srcAspect = webglCanvas.width / webglCanvas.height;
  const dstAspect = targetW / targetH;
  let sx = 0, sy = 0, sw = webglCanvas.width, sh = webglCanvas.height;
  if (srcAspect > dstAspect) {
    sw = webglCanvas.height * dstAspect;
    sx = (webglCanvas.width - sw) / 2;
  } else {
    sh = webglCanvas.width / dstAspect;
    sy = (webglCanvas.height - sh) / 2;
  }
  ctx.drawImage(webglCanvas, sx, sy, sw, sh, 0, 0, targetW, targetH);

  // Subtle editorial vignette footer
  const grad = ctx.createLinearGradient(0, targetH * 0.65, 0, targetH);
  grad.addColorStop(0, 'rgba(9, 14, 24, 0)');
  grad.addColorStop(0.55, 'rgba(9, 14, 24, 0.72)');
  grad.addColorStop(1, 'rgba(9, 14, 24, 0.94)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, targetH * 0.65, targetW, targetH * 0.35);

  // Thin editorial hairline frame
  ctx.strokeStyle = 'rgba(212, 166, 86, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, targetW - 48, targetH - 48);

  // Top-left minimal label
  ctx.fillStyle = 'rgba(9, 14, 24, 0.72)';
  ctx.beginPath();
  ctx.roundRect(42, 40, 390, 44, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#F5F2EB';
  ctx.font = '600 17px Inter, Arial, sans-serif';
  ctx.fillText('HORIZON CAMPUS KANDY  •  2026', 68, 68);

  // Bottom typography
  const padX = 52;
  let textY = targetH - 110;
  if (studentName) {
    ctx.fillStyle = '#E7C580';
    ctx.font = '600 34px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(studentName, padX, textY);
    textY += 36;
  } else {
    textY += 12;
  }

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '400 22px Inter, Arial, sans-serif';
  wrapText(ctx, message, padX, textY, targetW - 280, 30, 2);

  // Subtle ornament count on bottom-right
  ctx.textAlign = 'right';
  ctx.fillStyle = '#E7C580';
  ctx.font = '600 18px Inter, Arial, sans-serif';
  ctx.fillText(`${ornamentCount} ornaments hung`, targetW - 52, targetH - 58);
  ctx.textAlign = 'left';

  return outCanvas.toDataURL('image/png');
}

export async function composeWishCardImage(studentName, wishText, logoSrc) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');

  // Deep refined obsidian-to-navy card background
  const bg = ctx.createLinearGradient(0, 0, 0, 1350);
  bg.addColorStop(0, '#0B101D');
  bg.addColorStop(1, '#141B2D');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1350);

  // Hairline champagne gold border
  ctx.strokeStyle = 'rgba(212, 166, 86, 0.65)';
  ctx.lineWidth = 3;
  ctx.strokeRect(52, 52, 976, 1246);
  ctx.strokeStyle = 'rgba(212, 166, 86, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(70, 70, 940, 1210);

  // Official Horizon Campus White Crest Logo (blended with 'screen' so black background disappears cleanly!)
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = logoSrc;
    });
    const maxH = 240;
    const w = maxH * (img.naturalWidth / Math.max(1, img.naturalHeight));
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(img, 540 - w / 2, 125, w, maxH);
    ctx.restore();
  } catch {
    // skip if missing
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#D4A656';
  ctx.font = '600 22px Inter, Arial, sans-serif';
  ctx.fillText('HORIZON CAMPUS', 540, 415);

  ctx.fillStyle = '#F5F2EB';
  ctx.font = '600 84px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Season’s Greetings', 540, 515);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 28px Inter, Arial, sans-serif';
  ctx.fillText(`FOR ${studentName.toUpperCase()}`, 540, 588);

  // Minimal gold divider
  ctx.fillStyle = '#D4A656';
  ctx.fillRect(480, 636, 120, 2);

  // Genuine Wish Copy
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '400 34px Inter, Arial, sans-serif';
  wrapText(ctx, wishText, 540, 730, 780, 54, 7);

  // Minimal Footer
  ctx.fillStyle = 'rgba(212, 166, 86, 0.8)';
  ctx.font = '500 22px Inter, Arial, sans-serif';
  ctx.fillText('Christmas Tree 2026  •  Horizon Campus', 540, 1220);

  return canvas.toDataURL('image/png');
}

export function downloadDataUrl(dataUrl, filename) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function shareImageWithMessage(dataUrl, title, text) {
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const file = new File([blob], 'horizon-campus-christmas.png', { type: 'image/png' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ title, text, files: [file] });
      return { shared: true, method: 'native-file' };
    }
    if (navigator.share) {
      await navigator.share({ title, text, url: window.location.href });
      return { shared: true, method: 'native-text' };
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return { shared: false, cancelled: true };
  }
  return { shared: false, fallback: true };
}
