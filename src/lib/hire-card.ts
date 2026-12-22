/**
 * hire-card.ts (브라우저 전용)
 * 채용 기록을 단톡방·인스타에 올릴 수 있는 '합격 통지서' 그림(1080×1350 PNG)으로 그립니다.
 * 외부 라이브러리 없이 canvas로 그리고, 글꼴은 화면과 같은 Noto Serif KR / Noto Sans KR을 씁니다.
 */

import type { HireRecord } from '@/types/hr';

export const CARD_W = 1080;
export const CARD_H = 1350;

const INK = '#1B1C20';
const SUB = '#5C5F66';
const GREEN = '#123429';
const RED = '#D2402C';

function cssFont(varName: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return v ? `${v}, ${fallback}` : fallback;
}

/** 폭에 맞춰 줄을 나눕니다. 한국어는 글자 단위로, 너무 길면 maxLines에서 말줄임. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > width && line) {
      lines.push(line);
      line = ch.trimStart();
      if (lines.length === maxLines) break;
    } else line += ch;
  }
  if (lines.length < maxLines && line) lines.push(line);
  const used = lines.join('').length;
  if (used < text.trim().length && lines.length) {
    let last = lines[lines.length - 1];
    while (last && ctx.measureText(`${last}…`).width > width) last = last.slice(0, -1);
    lines[lines.length - 1] = `${last}…`;
  }
  return lines;
}

export async function drawHireCard(record: HireRecord): Promise<HTMLCanvasElement> {
  const serif = cssFont('--font-serif-kr', 'serif');
  const sans = cssFont('--font-sans-kr', 'sans-serif');
  const conditions = (record.conditions ?? []).map((q) => q.replace(/\?$/, ''));
  const all = [record.candidateName, record.groupLabel, record.situationLabel, record.reason, ...conditions, '합격 통지서 오늘의 합격 출처 주 측정 종합 위 조건 이유 자리 체험용 예시 0123456789'].join('');
  // canvas는 글꼴을 스스로 불러오지 않아, 쓸 글자를 먼저 불러 둡니다.
  await Promise.all([
    document.fonts.load(`900 80px ${serif}`, all),
    document.fonts.load(`700 40px ${sans}`, all),
    document.fonts.load(`400 40px ${sans}`, all),
  ]).catch(() => undefined);

  const c = document.createElement('canvas');
  c.width = CARD_W;
  c.height = CARD_H;
  const ctx = c.getContext('2d')!;
  ctx.textBaseline = 'top';

  // 바탕과 서류 한 장
  ctx.fillStyle = '#DFEAE4';
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(60, 60, CARD_W - 120, CARD_H - 120);
  ctx.strokeStyle = '#C4D5CC';
  ctx.lineWidth = 2;
  ctx.strokeRect(60, 60, CARD_W - 120, CARD_H - 120);

  // 머리
  ctx.fillStyle = GREEN;
  ctx.fillRect(60, 60, CARD_W - 120, 250);
  ctx.fillStyle = '#9DBBAE';
  ctx.font = `700 34px ${sans}`;
  ctx.fillText('오늘의 합격', 120, 110);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 92px ${serif}`;
  ctx.fillText('합격 통지서', 120, 165);

  const x = 120;
  const w = CARD_W - 240;
  let y = 370;

  ctx.fillStyle = SUB;
  ctx.font = `700 32px ${sans}`;
  ctx.fillText(`자리 · ${record.groupLabel} ${record.situationLabel}`.replace(/\s*\([^)]*\)/g, ''), x, y);
  y += 70;

  ctx.fillStyle = INK;
  // 이름은 한 줄에 들어가게 글자를 줄이고(84→56px), 그래도 길면 두 줄로 나눕니다.
  let size = 84;
  ctx.font = `900 ${size}px ${serif}`;
  while (size > 56 && ctx.measureText(record.candidateName).width > w - 220) {
    size -= 4;
    ctx.font = `900 ${size}px ${serif}`;
  }
  for (const l of wrap(ctx, record.candidateName, w - 220, 2)) {
    ctx.fillText(l, x, y);
    y += Math.round(size * 1.24);
  }
  ctx.fillStyle = '#1F6E54';
  ctx.font = `700 34px ${sans}`;
  ctx.fillText(`종합 ${record.rankAtHire}위 · ${record.weekStart} 주 측정`, x, y + 6);
  y += 90;

  ctx.strokeStyle = '#DFEAE4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();
  y += 40;

  if (conditions.length) {
    ctx.fillStyle = SUB;
    ctx.font = `700 30px ${sans}`;
    ctx.fillText('같이 정한 조건 (AI 답변 원문에 근거가 있는 곳만 남김)', x, y);
    y += 52;
    ctx.fillStyle = INK;
    ctx.font = `700 38px ${sans}`;
    for (const q of conditions.slice(0, 3)) {
      for (const l of wrap(ctx, `· ${q}`, w, 1)) {
        ctx.fillText(l, x, y);
        y += 56;
      }
    }
    y += 24;
  }

  ctx.fillStyle = SUB;
  ctx.font = `700 30px ${sans}`;
  ctx.fillText('뽑은 이유', x, y);
  y += 52;
  ctx.fillStyle = INK;
  ctx.font = `400 36px ${sans}`;
  for (const l of wrap(ctx, record.reason, w, conditions.length ? 3 : 5)) {
    ctx.fillText(l, x, y);
    y += 54;
  }

  // 합격 도장
  ctx.save();
  ctx.translate(CARD_W - 230, 560);
  ctx.rotate(-0.21);
  ctx.strokeStyle = RED;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, 105, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 88, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = RED;
  ctx.font = `900 72px ${serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('합격', 0, 4);
  ctx.restore();

  // 출처
  ctx.textBaseline = 'top';
  ctx.fillStyle = SUB;
  ctx.font = `400 28px ${sans}`;
  ctx.fillText(
    record.mode === 'demo' ? '체험용으로 지어낸 예시예요 · 오늘의 합격' : `출처: GenRank.com (${record.weekStart} 주 AI 답변) · 맛·품질 순위 아님`,
    x,
    CARD_H - 160
  );
  ctx.fillStyle = INK;
  ctx.font = `700 30px ${sans}`;
  ctx.fillText('oneul-hapgyeok.vercel.app', x, CARD_H - 115);
  return c;
}

/** 그림을 공유하거나(휴대폰), 파일로 저장합니다(PC). */
export async function saveHireCard(record: HireRecord): Promise<'shared' | 'saved'> {
  const canvas = await drawHireCard(record);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
  if (!blob) throw new Error('그림을 만들지 못했어요.');
  const file = new File([blob], `합격통지서-${record.candidateName}.png`, { type: 'image/png' });
  if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: `${record.candidateName} 합격 통지서` });
      return 'shared';
    } catch {
      // 공유 창을 닫으면 파일로 저장
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'saved';
}
