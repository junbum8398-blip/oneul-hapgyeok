import { ImageResponse } from 'next/og';
import { SITE_URL } from '@/lib/paths';

export const OG_SIZE = { width: 1200, height: 630 };

/** 그림에 쓰는 글자만 담은 Noto Serif KR(OFL-1.1)을 Google Fonts에서 받습니다. */
async function loadFont(text: string): Promise<ArrayBuffer> {
  const letters = [...new Set(text)].join('');
  const options = { signal: AbortSignal.timeout(5000), cache: 'force-cache' as const };
  const css = await (
    await fetch(`https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@900&text=${encodeURIComponent(letters)}`, options)
  ).text();
  const src = css.match(/src: url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\) format\('(?:truetype|opentype)'\)/)?.[1];
  if (!src) throw new Error('글꼴 주소를 찾지 못했습니다.');
  const font = await fetch(src, options);
  if (!font.ok) throw new Error('글꼴을 받지 못했습니다.');
  return font.arrayBuffer();
}

interface OgText {
  /** 도장 위 작은 글: 서류 종류 */
  kicker: string;
  title: string;
  detail: string;
  stamp?: string;
  /** 데이터를 보여 주는 그림의 출처 한 줄 */
  source?: string;
}

/** 페이지마다 내용이 다른 공유 그림. 채용 서류 한 장 모양입니다. */
export async function renderOgImage({ kicker, title, detail, stamp = '면접중', source = '출처: GenRank.com' }: OgText): Promise<Response> {
  const footer = `오늘의 합격 · ${source}`;
  try {
    const font = await loadFont(`${kicker}${title}${detail}${stamp}${footer}…`);
    const image = new ImageResponse(
      (
        <div style={{ width: '100%', height: '100%', display: 'flex', padding: 44, background: '#EFE9DF', fontFamily: 'serif' }}>
          <div
            style={{
              position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
              padding: '48px 56px', background: '#FFFFFF', border: '4px solid #1B1C20', color: '#1B1C20',
            }}
          >
            <div style={{ display: 'flex', fontSize: 34, color: '#B83220' }}>{kicker}</div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', maxWidth: 820, fontSize: title.length > 16 ? 64 : 84, lineHeight: 1.25, wordBreak: 'keep-all' }}>
                {title.length > 40 ? `${title.slice(0, 39)}…` : title}
              </div>
              <div style={{ display: 'flex', marginTop: 24, maxWidth: 960, fontSize: 34, lineHeight: 1.4, color: '#4C4F57' }}>
                {detail.length > 64 ? `${detail.slice(0, 63)}…` : detail}
              </div>
            </div>
            <div style={{ display: 'flex', paddingTop: 22, borderTop: '3px solid #1B1C20', fontSize: 28 }}>{footer}</div>
            <div
              style={{
                position: 'absolute', top: 40, right: 48, width: 180, height: 180, display: 'flex', alignItems: 'center',
                justifyContent: 'center', borderRadius: 90, border: '8px solid #D9432F', color: '#D9432F', fontSize: 46, transform: 'rotate(-9deg)',
              }}
            >
              {stamp}
            </div>
          </div>
        </div>
      ),
      { ...OG_SIZE, fonts: [{ name: 'serif', data: font, weight: 900 }] }
    );
    // 그리다 실패해도 아래의 준비해 둔 그림으로 넘어가도록 끝까지 그린 뒤 보냅니다.
    return new Response(await image.arrayBuffer(), {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=3600, s-maxage=86400' },
    });
  } catch {
    return Response.redirect(`${SITE_URL}/og.png`, 302);
  }
}
