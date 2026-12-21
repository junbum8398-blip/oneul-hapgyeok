import type { Metadata, Viewport } from 'next';
import { Noto_Sans_KR, Noto_Serif_KR } from 'next/font/google';
import './globals.css';

const notoSansKr = Noto_Sans_KR({
  subsets: ['latin'],
  weight: ['400', '500', '700', '800'],
  variable: '--font-sans-kr',
  display: 'swap',
});

const notoSerifKr = Noto_Serif_KR({
  subsets: ['latin'],
  weight: ['600', '700', '900'],
  variable: '--font-serif-kr',
  display: 'swap',
});

export const metadata: Metadata = {
  title: '오늘의 합격 | AI 추천 식당·물건 면접 보고 뽑기',
  description:
    '뭘 먹을지, 뭘 살지 못 정할 때 면접관이 되어 여러 AI가 추천한 식당과 물건을 직접 면접 보고 한 명을 뽑는 서비스 (출처: GenRank.com)',
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: '오늘의 합격',
    title: '오늘의 합격 | 오늘 저녁, 면접 보고 뽑으세요',
    description: '여러 AI가 추천한 식당과 물건이 지원자로 옵니다. 면접 보고 딱 한 명만 뽑아 보세요.',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#FAF7F1',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${notoSansKr.variable} ${notoSerifKr.variable}`}>
      <body className="min-h-screen antialiased selection:bg-[#D9432F]/20 selection:text-[#1B1C20]">
        {children}
      </body>
    </html>
  );
}
