import { CardCombination, Message, MessageRole } from '../types';

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) => {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};

const loadImage = (src: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

const wrapCanvasText = (
  ctx: CanvasRenderingContext2D,
  rawText: string,
  maxWidth: number,
  maxLines: number
): string[] => {
  const paragraphs = rawText
    .replace(/\*\*/g, '')
    .replace(/\r/g, '')
    .split('\n')
    .map((p) => p.trim())
    .filter(Boolean);

  const lines: string[] = [];

  for (const para of paragraphs) {
    let current = '';
    for (const ch of Array.from(para)) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
        if (lines.length >= maxLines) break;
      } else {
        current = test;
      }
    }
    if (lines.length >= maxLines) break;
    if (current) lines.push(current);
    if (lines.length >= maxLines) break;
  }

  // Truncate cleanly with ellipsis if there was remaining text
  const fullJoined = paragraphs.join('');
  const renderedJoined = lines.join('');
  if (lines.length === maxLines && renderedJoined.length < fullJoined.length) {
    let last = lines[maxLines - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    lines[maxLines - 1] = `${last}…`;
  }

  return lines;
};

const pickInsightQuote = (messages: Message[], wordText: string): string => {
  const isErrorLike = (text: string) =>
    text.startsWith('请先在设置') ||
    text.startsWith('连接断开') ||
    text.startsWith('API 请求失败') ||
    text.startsWith('未知的 API');

  // Prefer the latest substantive AI reflection (excluding initial greeting)
  const latestAi = [...messages]
    .slice(1)
    .reverse()
    .find((m) => m.role === MessageRole.MODEL && !isErrorLike(m.text));

  if (latestAi) return latestAi.text;

  // Otherwise prefer the user's latest reflection
  const latestUser = [...messages]
    .reverse()
    .find((m) => m.role === MessageRole.USER && m.text.trim().length > 0);

  if (latestUser) return latestUser.text;

  // Gentle fallback for demo / pre-chat card export
  return `当「${wordText}」与眼前的画面相遇，第一眼浮现的感受，便是此刻内心寄给你的线索。`;
};

const formatDateDot = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
};

export const exportInsightCardPng = async (
  cards: CardCombination,
  messages: Message[]
): Promise<void> => {
  const width = 900;
  const height = 1320;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const fontSans =
    '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';

  // 1. Soft atmospheric background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#eef2ff');
  bgGrad.addColorStop(0.5, '#f8fafc');
  bgGrad.addColorStop(1, '#f5f3ff');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative ambient glows
  ctx.save();
  ctx.fillStyle = 'rgba(99, 102, 241, 0.08)';
  ctx.beginPath();
  ctx.arc(130, 140, 220, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(168, 85, 247, 0.07)';
  ctx.beginPath();
  ctx.arc(780, 1180, 240, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Main paper card container
  const cardX = 56;
  const cardY = 56;
  const cardW = width - 112;
  const cardH = height - 112;

  ctx.save();
  ctx.shadowColor = 'rgba(79, 70, 229, 0.12)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.9)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.stroke();

  // 3. Top Header
  const now = new Date();
  ctx.fillStyle = '#4f46e5';
  ctx.font = `700 26px ${fontSans}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('MindMirror · 心镜', cardX + 48, cardY + 56);

  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 18px ${fontSans}`;
  const dateLabel = formatDateDot(now);
  const dateWidth = ctx.measureText(dateLabel).width;
  ctx.fillText(dateLabel, cardX + cardW - 48 - dateWidth, cardY + 56);

  // Header divider
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX + 48, cardY + 96);
  ctx.lineTo(cardX + cardW - 48, cardY + 96);
  ctx.stroke();

  // 4. Drawn OH Image Card
  const imgW = 396;
  const imgH = 540;
  const imgX = (width - imgW) / 2;
  const imgY = cardY + 132;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#f1f5f9';
  drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 22);
  ctx.fill();
  ctx.restore();

  const cardImg = await loadImage(cards.image.url);
  ctx.save();
  drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 22);
  ctx.clip();

  if (cardImg && cardImg.naturalWidth > 0) {
    // Aspect-fill (cover) draw
    const scale = Math.max(imgW / cardImg.naturalWidth, imgH / cardImg.naturalHeight);
    const drawW = cardImg.naturalWidth * scale;
    const drawH = cardImg.naturalHeight * scale;
    const drawX = imgX + (imgW - drawW) / 2;
    const drawY = imgY + (imgH - drawH) / 2;
    ctx.drawImage(cardImg, drawX, drawY, drawW, drawH);
  } else {
    const fallbackGrad = ctx.createLinearGradient(imgX, imgY, imgX + imgW, imgY + imgH);
    fallbackGrad.addColorStop(0, '#6366f1');
    fallbackGrad.addColorStop(1, '#9333ea');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(imgX, imgY, imgW, imgH);
    ctx.fillStyle = '#ffffff';
    ctx.font = `600 28px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.fillText(`图像卡 #${cards.image.index + 1}`, imgX + imgW / 2, imgY + imgH / 2);
    ctx.textAlign = 'left';
  }
  ctx.restore();

  // Subtle frame around image
  ctx.strokeStyle = 'rgba(99, 102, 241, 0.18)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 22);
  ctx.stroke();

  // 5. Word Card Title Pill & Metadata
  const wordLabel = `文字卡 · 「${cards.word.text}」`;
  ctx.font = `700 28px ${fontSans}`;
  const pillTextW = ctx.measureText(wordLabel).width;
  const pillW = Math.min(cardW - 120, pillTextW + 64);
  const pillH = 56;
  const pillX = (width - pillW) / 2;
  const pillY = imgY + imgH + 34;

  ctx.fillStyle = '#eef2ff';
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 28);
  ctx.fill();
  ctx.strokeStyle = '#c7d2fe';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#3730a3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(wordLabel, width / 2, pillY + pillH / 2 + 1);

  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 16px ${fontSans}`;
  ctx.fillText(`OH 图像卡 #${cards.image.index + 1}`, width / 2, pillY + pillH + 26);
  ctx.textAlign = 'left';

  // 6. Insight / Quote Panel
  const quoteBoxX = cardX + 48;
  const quoteBoxY = pillY + pillH + 54;
  const quoteBoxW = cardW - 96;
  const quoteBoxH = 266;

  ctx.fillStyle = '#f8fafc';
  drawRoundedRect(ctx, quoteBoxX, quoteBoxY, quoteBoxW, quoteBoxH, 20);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Left indigo accent bar
  ctx.fillStyle = '#6366f1';
  drawRoundedRect(ctx, quoteBoxX + 20, quoteBoxY + 26, 6, quoteBoxH - 52, 3);
  ctx.fill();

  // Section label
  ctx.fillStyle = '#6366f1';
  ctx.font = `700 15px ${fontSans}`;
  ctx.textBaseline = 'top';
  ctx.fillText('此刻心语 · INSIGHT', quoteBoxX + 44, quoteBoxY + 28);

  // Decorative quote mark
  ctx.fillStyle = 'rgba(99, 102, 241, 0.16)';
  ctx.font = `700 56px Georgia, serif`;
  ctx.fillText('“', quoteBoxX + quoteBoxW - 68, quoteBoxY + 12);

  // Quote body
  const quote = pickInsightQuote(messages, cards.word.text);
  ctx.fillStyle = '#334155';
  ctx.font = `400 22px ${fontSans}`;
  const lines = wrapCanvasText(ctx, quote, quoteBoxW - 88, 5);
  const lineHeight = 36;
  lines.forEach((line, idx) => {
    ctx.fillText(line, quoteBoxX + 44, quoteBoxY + 66 + idx * lineHeight);
  });

  // 7. Footer
  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 15px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    'MindMirror · 这不是占卜，这是一面映照内心的镜子',
    width / 2,
    cardY + cardH - 42
  );

  // 8. Export & download
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (!blob) return;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `mind-mirror-${cards.word.text}-${now.toISOString().slice(0, 10)}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
