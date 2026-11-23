import type { DetailDraft, DetailStyle } from './detailPageApi';

type Theme = { paper: string; ink: string; muted: string; accent: string; panel: string };
const themes: Record<DetailStyle, Theme> = {
  minimal: { paper: '#faf9f6', ink: '#292b2b', muted: '#777875', accent: '#83513c', panel: '#f0ebe5' },
  warm: { paper: '#fff8f0', ink: '#493329', muted: '#907b6a', accent: '#ae6b4e', panel: '#f1e1d1' },
  premium: { paper: '#252525', ink: '#f7f3e9', muted: '#bcb4a6', accent: '#ccad7c', panel: '#3b3935' },
};

function loadImage(data: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('상세페이지 이미지를 열지 못했어요.'));
    image.src = data;
  });
}

function cover(ctx: CanvasRenderingContext2D, image: HTMLImageElement,
  x: number, y: number, width: number, height: number) {
  const ratio = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const dw = image.naturalWidth * ratio;
  const dh = image.naturalHeight * ratio;
  ctx.drawImage(image, x - (dw - width) / 2, y - (dh - height) / 2, dw, dh);
}

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number,
  width: number, height: number, radius: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of (text || '').split(/\r?\n/)) {
    let line = '';
    for (const part of paragraph.split(/(\s+)/)) {
      if (!part) continue;
      if (ctx.measureText(line + part).width <= maxWidth) {
        line += part;
        continue;
      }
      if (line.trim()) lines.push(line.trim());
      line = part.trimStart();
      // Long unbroken Korean/Latin text should never escape the canvas.
      while (line.length && ctx.measureText(line).width > maxWidth) {
        let chunk = '';
        for (const char of line) {
          if (ctx.measureText(chunk + char).width > maxWidth && chunk) break;
          chunk += char;
        }
        lines.push(chunk);
        line = line.slice(chunk.length);
      }
    }
    if (line.trim()) lines.push(line.trim());
  }
  return lines;
}

function paintText(ctx: CanvasRenderingContext2D, text: string,
  x: number, y: number, maxWidth: number, options: {
    size: number; lineHeight: number; weight?: number; color: string; maxLines?: number;
  }): number {
  ctx.font = String(options.weight || 400) + ' ' + options.size + 'px "Noto Sans KR",sans-serif';
  ctx.fillStyle = options.color;
  ctx.textBaseline = 'top';
  const lines = wrapLines(ctx, text, maxWidth).slice(0, options.maxLines || 100);
  for (const [index, line] of lines.entries()) {
    ctx.fillText(line, x, y + index * options.lineHeight);
  }
  return y + lines.length * options.lineHeight;
}

export async function renderDetailPagePng(draft: DetailDraft, project: string): Promise<string> {
  if (!draft.result || !draft.photos.length) {
    throw new Error('상품 사진과 생성된 상세페이지가 필요해요.');
  }
  // Make typography deterministic before measuring line lengths.
  if (document.fonts?.ready) await document.fonts.ready;
  const images = await Promise.all(draft.photos.map(photo => loadImage(photo.data)));
  const content = draft.result;
  const theme = themes[draft.style] || themes.minimal;
  const width = 900;
  const sectionHeight = 510;
  const totalHeight = 960 + sectionHeight * content.sections.length + 280;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('PNG 이미지 생성 기능을 사용할 수 없어요.');

  ctx.fillStyle = theme.paper;
  ctx.fillRect(0, 0, width, totalHeight);
  ctx.fillStyle = theme.accent;
  ctx.fillRect(0, 0, width, 8);
  let y = 65;
  paintText(ctx, 'AX STUDIO  /  PRODUCT STORY', 55, y, 740,
    { size: 16, lineHeight: 24, weight: 700, color: theme.accent });
  y += 75;
  y = paintText(ctx, content.headline, 55, y, 785, {
    size: 49, lineHeight: 69, weight: 750, color: theme.ink, maxLines: 3,
  }) + 20;
  paintText(ctx, content.subheading, 58, y, 765, {
    size: 23, lineHeight: 37, color: theme.muted, maxLines: 3,
  });
  const heroY = 410;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(52, heroY, 796, 515, 14);
  ctx.clip();
  cover(ctx, images[0], 52, heroY, 796, 515);
  ctx.restore();
  y = 970;
  for (const [index, section] of content.sections.entries()) {
    const slot = Math.max(0, Math.min(images.length - 1, Number(section.imageSlot) || 0));
    const reverse = index % 2 === 1;
    const photoX = reverse ? 485 : 54;
    const textX = reverse ? 54 : 478;
    rounded(ctx, 36, y - 20, 828, 470, 17, theme.panel);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(photoX, y, 361, 429, 12);
    ctx.clip();
    cover(ctx, images[slot], photoX, y, 361, 429);
    ctx.restore();
    paintText(ctx, '0' + (index + 1) + '  /  DETAIL', textX, y + 42, 352, {
      size: 17, lineHeight: 24, weight: 700, color: theme.accent,
    });
    const endTitle = paintText(ctx, section.title, textX, y + 107, 350, {
      size: 32, lineHeight: 46, weight: 750, color: theme.ink, maxLines: 3,
    });
    paintText(ctx, section.body, textX, endTitle + 23, 349, {
      size: 21, lineHeight: 35, color: theme.muted, maxLines: 7,
    });
    y += sectionHeight;
  }
  paintText(ctx, project, 56, y + 30, 780, {
    size: 23, lineHeight: 33, weight: 700, color: theme.ink,
  });
  paintText(ctx, '상품의 구성, 가격, 배송 및 사용 정보를 구매 전에 확인해 주세요.', 56, y + 93, 790, {
    size: 17, lineHeight: 27, color: theme.muted,
  });
  ctx.fillStyle = theme.accent;
  ctx.fillRect(55, totalHeight - 54, 790, 2);
  return canvas.toDataURL('image/png');
}
