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

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// Wraps a transparent ornament PNG in a genuine thick white vinyl die-cut sticker border!
export async function createDieCutStickerFromImage(rawDataUrl, size = 320, borderPx = 11) {
  const img = await loadImage(rawDataUrl);

  // 1. Build a solid vintage warm-ivory alpha silhouette of the ornament
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = size;
  maskCanvas.height = size;
  const mctx = maskCanvas.getContext('2d');
  const pad = borderPx + 12;
  const drawSize = size - pad * 2;
  mctx.drawImage(img, pad, pad, drawSize, drawSize);
  mctx.globalCompositeOperation = 'source-in';
  mctx.fillStyle = '#FAF3E3';
  mctx.fillRect(0, 0, size, size);

  // 2. Dilate silhouette radially around 24 steps for a crisp smooth die-cut vinyl border
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const ctx = out.getContext('2d');
  const steps = 24;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    ctx.drawImage(maskCanvas, Math.cos(a) * borderPx, Math.sin(a) * borderPx);
  }
  // Fill inner ring slightly so thin gaps never break
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.drawImage(maskCanvas, Math.cos(a) * (borderPx * 0.55), Math.sin(a) * (borderPx * 0.55));
  }

  // 3. Draw the crisp 3D ornament centered on top
  ctx.drawImage(img, pad, pad, drawSize, drawSize);
  return out.toDataURL('image/png');
}

// Draws a matching die-cut handmade Christmas tree paper sticker directly onto a 2D card canvas
function drawChristmasTreeSticker(ctx, cx, cy, scale = 1, rotationRad = -0.15) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotationRad);
  ctx.scale(scale, scale);

  const drawTreeShape = () => {
    // Trunk
    ctx.beginPath();
    ctx.roundRect(-14, 66, 28, 30, 5);
    ctx.fill();
    // 3 pine tiers
    ctx.beginPath();
    ctx.moveTo(0, -68);
    ctx.lineTo(-64, 72);
    ctx.lineTo(64, 72);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -88);
    ctx.lineTo(-48, 12);
    ctx.lineTo(48, 12);
    ctx.closePath();
    ctx.fill();
    // Top Star silhouette
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 22 : 10;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(a) * r;
      const py = -96 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };

  // Thick white vinyl die-cut backing + soft lift shadow
  ctx.save();
  ctx.shadowColor = 'rgba(43, 35, 29, 0.28)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 9;
  ctx.fillStyle = '#FFFDF8';
  ctx.strokeStyle = '#FFFDF8';
  ctx.lineWidth = 22;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.roundRect(-14, 66, 28, 30, 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -68);
  ctx.lineTo(-64, 72);
  ctx.lineTo(64, 72);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -88);
  ctx.lineTo(-48, 12);
  ctx.lineTo(48, 12);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 22 : 10;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = Math.cos(a) * r;
    const py = -96 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  drawTreeShape();
  ctx.restore();

  // Trunk
  ctx.fillStyle = '#7C4F2B';
  ctx.beginPath();
  ctx.roundRect(-14, 66, 28, 30, 5);
  ctx.fill();

  // Layered lush pine tiers
  ctx.fillStyle = '#1D5A3B';
  ctx.beginPath();
  ctx.moveTo(0, -68);
  ctx.lineTo(-64, 72);
  ctx.lineTo(64, 72);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#256F49';
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.lineTo(-56, 42);
  ctx.lineTo(56, 42);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#2F8557';
  ctx.beginPath();
  ctx.moveTo(0, -86);
  ctx.lineTo(-44, 6);
  ctx.lineTo(44, 6);
  ctx.closePath();
  ctx.fill();

  // Gold garland arcs
  ctx.strokeStyle = '#E5B85C';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-36, -2);
  ctx.quadraticCurveTo(0, 14, 36, -4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-50, 38);
  ctx.quadraticCurveTo(0, 56, 50, 36);
  ctx.stroke();

  // Festive mini baubles
  [
    [-16, -22, 6.5, '#C42536'],
    [18, -14, 6.0, '#F3C969'],
    [-26, 20, 7.0, '#F3C969'],
    [10, 18, 7.4, '#C42536'],
    [34, 48, 6.5, '#FFFFFF'],
    [-36, 52, 6.6, '#C42536'],
    [0, 50, 6.4, '#F3C969'],
  ].forEach(([bx, by, br, col]) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  });

  // Golden Top Star
  ctx.fillStyle = '#E8B84B';
  ctx.strokeStyle = '#B37C1C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 22 : 10;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = Math.cos(a) * r;
    const py = -96 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

// Builds an organic uneven deckled/torn old-paper path inside [x, y, w, h]
function traceDeckledPaperPath(ctx, x, y, w, h) {
  const pts = [];
  const topSteps = 18;
  const sideSteps = 22;
  const jitter = (seed, amp) => Math.sin(seed * 12.9898) * amp + Math.cos(seed * 7.233) * (amp * 0.55);

  // Top edge (left -> right)
  for (let i = 0; i <= topSteps; i++) {
    const t = i / topSteps;
    pts.push([x + t * w, y + jitter(i + 1.1, 7.5)]);
  }
  // Right edge (top -> bottom)
  for (let i = 1; i <= sideSteps; i++) {
    const t = i / sideSteps;
    pts.push([x + w + jitter(i + 31.7, 7.5), y + t * h]);
  }
  // Bottom edge (right -> left)
  for (let i = 1; i <= topSteps; i++) {
    const t = 1 - i / topSteps;
    pts.push([x + t * w, y + h + jitter(i + 67.3, 7.5)]);
  }
  // Left edge (bottom -> top)
  for (let i = 1; i < sideSteps; i++) {
    const t = 1 - i / sideSteps;
    pts.push([x + jitter(i + 101.9, 7.5), y + t * h]);
  }

  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
}

export async function composeWishCardImage(studentName, wishText, logoSrc, options = {}) {
  const {
    treeCampusDataUrl = '',
    ornamentStickerUrls = [],
    ornamentStickerDataUrl = '',
    ornamentCount = 0,
  } = options;

  const stickers = Array.isArray(ornamentStickerUrls) && ornamentStickerUrls.length > 0
    ? ornamentStickerUrls.filter(Boolean).slice(0, 3)
    : (ornamentStickerDataUrl ? [ornamentStickerDataUrl] : []);

  const W = 1080;
  const H = 1440;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. Rich Dark Espresso-Mahogany Backdrop so the uneven deckled old-paper edges pop cleanly!
  const outerBg = ctx.createRadialGradient(W / 2, H / 2, 160, W / 2, H / 2, 920);
  outerBg.addColorStop(0, '#261C15');
  outerBg.addColorStop(1, '#120D0A');
  ctx.fillStyle = outerBg;
  ctx.fillRect(0, 0, W, H);

  // 2. Deckled / Torn Aged Vintage Parchment Sheet with Drop Shadow
  const padX = 52;
  const padY = 52;
  const sheetW = W - padX * 2;
  const sheetH = H - padY * 2;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 18;
  traceDeckledPaperPath(ctx, padX, padY, sheetW, sheetH);
  ctx.fillStyle = '#E6D1A8';
  ctx.fill();
  ctx.restore();

  // Clip all paper texture, foxing, and aged patina strictly inside the deckled sheet!
  ctx.save();
  traceDeckledPaperPath(ctx, padX, padY, sheetW, sheetH);
  ctx.clip();

  const paperBg = ctx.createLinearGradient(padX, padY, padX + sheetW, padY + sheetH);
  paperBg.addColorStop(0, '#F2E4C7');
  paperBg.addColorStop(0.52, '#E7D2AA');
  paperBg.addColorStop(1, '#D7B987');
  ctx.fillStyle = paperBg;
  ctx.fillRect(padX - 20, padY - 20, sheetW + 40, sheetH + 40);

  // Tea-stained vintage corner blotches & warm aged patina
  [
    [padX + 90, padY + 110, 340, 'rgba(138, 92, 42, 0.16)'],
    [padX + sheetW - 80, padY + sheetH - 90, 390, 'rgba(126, 78, 32, 0.22)'],
    [padX + sheetW - 110, padY + 130, 280, 'rgba(148, 102, 48, 0.13)'],
    [padX + 110, padY + sheetH - 120, 310, 'rgba(134, 88, 38, 0.15)'],
  ].forEach(([cx, cy, r, col]) => {
    const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(138, 92, 42, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(padX - 20, padY - 20, sheetW + 40, sheetH + 40);
  });

  // Subtle organic antique paper grain & foxing specks
  for (let i = 0; i < 620; i++) {
    const px = padX + ((i * 197.3) % sheetW);
    const py = padY + ((i * 313.7) % sheetH);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(104, 68, 28, 0.085)' : 'rgba(128, 86, 38, 0.05)';
    ctx.fillRect(px, py, (i % 3) + 1.4, (i % 2) + 1.4);
  }

  // Aged sepia inner edge darkening along deckled perimeter
  const edgeVig = ctx.createRadialGradient(W / 2, H / 2, 340, W / 2, H / 2, 760);
  edgeVig.addColorStop(0, 'rgba(92, 58, 22, 0)');
  edgeVig.addColorStop(1, 'rgba(92, 58, 22, 0.28)');
  ctx.fillStyle = edgeVig;
  ctx.fillRect(padX - 20, padY - 20, sheetW + 40, sheetH + 40);

  // Classic Vintage Double Hairline Frame (no bright modern dashes!)
  ctx.strokeStyle = 'rgba(114, 82, 46, 0.42)';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(padX + 38, padY + 38, sheetW - 76, sheetH - 76);
  ctx.strokeStyle = 'rgba(114, 82, 46, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(padX + 50, padY + 50, sheetW - 100, sheetH - 100);

  // 3. Official Full-Color Horizon Campus Crest Header (NO "Postcard" / NO "Handmade")
  const headerBlockY = 128;
  try {
    const logoImg = await loadImage(logoSrc || './assets/horizon-logo-color.png');
    const logoH = 122;
    const logoW = logoH * (logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight));
    const totalGroupW = logoW + 24 + 410;
    const startX = (W - totalGroupW) / 2;
    ctx.drawImage(logoImg, startX, headerBlockY, logoW, logoH);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#7C1D24';
    ctx.font = '600 20px Inter, Arial, sans-serif';
    ctx.fillText('HORIZON CAMPUS KANDY', startX + logoW + 24, headerBlockY + 48);

    ctx.fillStyle = '#332418';
    ctx.font = '600 46px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('Season’s Greetings', startX + logoW + 24, headerBlockY + 96);
  } catch {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7C1D24';
    ctx.font = '600 22px Inter, Arial, sans-serif';
    ctx.fillText('HORIZON CAMPUS KANDY  •  SEASON’S GREETINGS', W / 2, headerBlockY + 64);
  }

  // 4. Vintage Cream-Matted Live Photo (Santa's POV: Decorated Tree + Horizon Logo Building, NO Tape!)
  const polW = 768;
  const polH = 544;
  const polX = W / 2;
  const polY = 562;

  ctx.save();
  ctx.translate(polX, polY);
  ctx.rotate(-0.02);

  // Soft vintage matte photo frame shadow
  ctx.save();
  ctx.shadowColor = 'rgba(51, 36, 24, 0.32)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 14;
  const frameGrad = ctx.createLinearGradient(-polW / 2, -polH / 2, polW / 2, polH / 2);
  frameGrad.addColorStop(0, '#FAF3E4');
  frameGrad.addColorStop(1, '#EFE2C7');
  ctx.fillStyle = frameGrad;
  ctx.beginPath();
  ctx.roundRect(-polW / 2, -polH / 2, polW, polH, 6);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(114, 82, 46, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-polW / 2, -polH / 2, polW, polH, 6);
  ctx.stroke();

  const photoPad = 20;
  const photoW = polW - photoPad * 2;
  const photoH = 456;
  const photoTop = -polH / 2 + photoPad;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-photoW / 2, photoTop, photoW, photoH, 4);
  ctx.clip();
  ctx.fillStyle = '#0E1930';
  ctx.fillRect(-photoW / 2, photoTop, photoW, photoH);

  if (treeCampusDataUrl) {
    try {
      const snapImg = await loadImage(treeCampusDataUrl);
      const srcAspect = snapImg.naturalWidth / Math.max(1, snapImg.naturalHeight);
      const dstAspect = photoW / photoH;
      let sx = 0, sy = 0, sw = snapImg.naturalWidth, sh = snapImg.naturalHeight;
      if (srcAspect > dstAspect) {
        sw = snapImg.naturalHeight * dstAspect;
        sx = (snapImg.naturalWidth - sw) / 2;
      } else {
        sh = snapImg.naturalWidth / dstAspect;
        sy = (snapImg.naturalHeight - sh) / 2;
      }
      ctx.drawImage(snapImg, sx, sy, sw, sh, -photoW / 2, photoTop, photoW, photoH);
    } catch {
      // keep navy fallback
    }
  }
  ctx.restore();

  // Centered vintage photo caption cleanly between stickers
  ctx.textAlign = 'center';
  ctx.fillStyle = '#4C3928';
  ctx.font = '600 32px "Caveat", "Cormorant Garamond", Georgia, cursive';
  const countSuffix = ornamentCount > 0 ? `  •  ${ornamentCount} ornaments` : '  •  2026';
  ctx.fillText(`Our Tree at Horizon${countSuffix}`, 0, polH / 2 - 20);
  ctx.restore();

  // 5. Die-Cut Vintage Christmas Tree Sticker (bottom-left)
  drawChristmasTreeSticker(ctx, 184, 796, 0.98, -0.15);

  // 6. Die-Cut Stickers for ALL of the Student's Placed Ornaments (1, 2, or all 3 fanned cleanly!)
  const layouts = {
    1: [{ x: 896, y: 798, s: 236, rot: 0.14 }],
    2: [
      { x: 916, y: 668, s: 196, rot: 0.18 },
      { x: 856, y: 808, s: 204, rot: -0.09 },
    ],
    3: [
      { x: 922, y: 468, s: 174, rot: 0.19 },
      { x: 922, y: 644, s: 180, rot: -0.09 },
      { x: 882, y: 814, s: 178, rot: 0.12 },
    ],
  };
  const chosenLayout = layouts[Math.min(3, stickers.length)] || [];

  for (let i = 0; i < chosenLayout.length; i++) {
    const slot = chosenLayout[i];
    try {
      const stickerImg = await loadImage(stickers[i]);
      ctx.save();
      ctx.translate(slot.x, slot.y);
      ctx.rotate(slot.rot);
      ctx.shadowColor = 'rgba(43, 31, 20, 0.34)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetX = 4;
      ctx.shadowOffsetY = 9;
      ctx.drawImage(stickerImg, -slot.s / 2, -slot.s / 2, slot.s, slot.s);
      ctx.restore();
    } catch {
      // skip if unavailable
    }
  }

  // 7. Handwritten Vintage Greeting + Ruled Stationery Wish Note
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7C1D24';
  ctx.font = '700 66px "Caveat", "Cormorant Garamond", Georgia, cursive';
  ctx.fillText(`Merry Christmas, ${studentName}`, W / 2, 968);

  ctx.fillStyle = 'rgba(143, 108, 62, 0.65)';
  ctx.fillRect(W / 2 - 74, 996, 148, 2.5);

  ctx.strokeStyle = 'rgba(114, 82, 46, 0.24)';
  ctx.lineWidth = 1.5;
  for (let lineY = 1078; lineY <= 1280; lineY += 54) {
    ctx.beginPath();
    ctx.moveTo(154, lineY);
    ctx.lineTo(W - 154, lineY);
    ctx.stroke();
  }

  ctx.fillStyle = '#332418';
  ctx.font = 'italic 500 38px "Cormorant Garamond", Georgia, serif';
  wrapText(ctx, wishText, W / 2, 1068, 760, 54, 5);

  // 8. Clean Vintage Footer (NO "Handmade Card")
  ctx.fillStyle = '#6D5840';
  ctx.font = '600 20px Inter, Arial, sans-serif';
  ctx.fillText('HORIZON CAMPUS KANDY  •  CHRISTMAS 2026', W / 2, 1326);

  ctx.restore();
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
