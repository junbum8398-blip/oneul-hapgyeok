import type { Metadata, Viewport } from 'next';
import { Noto_Sans_KR, Noto_Serif_KR } from 'next/font/google';
import { SITE_URL } from '@/lib/paths';
import { SCREENS_OG } from '@/lib/page-meta';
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
  metadataBase: new URL(SITE_URL),
  title: '오늘의 합격',
  description: '여러 AI가 추천한 식당과 물건을 지원자로 불러 면접 보고, 딱 한 곳을 뽑는 서비스입니다. 출처: GenRank.com',
  applicationName: '오늘의 합격',
  appleWebApp: { title: '오늘의 합격', statusBarStyle: 'default' },
  openGraph: { type: 'website', locale: 'ko_KR', siteName: '오늘의 합격', images: [SCREENS_OG] },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#E2E6DA',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${notoSansKr.variable} ${notoSerifKr.variable}`} suppressHydrationWarning>
      <head>
        {/* 홈 화면 앱으로 첫 화면을 처음 열 때만 입장 화면을 켭니다. 그리기 전에 실행돼야 해서 head에 둡니다. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var a=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;if(a&&location.pathname==='/'&&!sessionStorage.getItem('oh-splash')){sessionStorage.setItem('oh-splash','1');document.documentElement.classList.add('oh-launch')}}catch(e){}",
          }}
        />
      </head>
      <body className="min-h-screen antialiased selection:bg-[#D9432F]/20 selection:text-[#1B1C20]">
        {children}
      </body>
    </html>
  );
}
