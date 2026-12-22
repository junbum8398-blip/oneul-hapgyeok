import { SplashSkip } from '@/components/SplashSkip';

/**
 * 첫 화면(/)을 처음 열 때 1초쯤 보이는 면접장 입장 화면. 자리·지원자 주소로 바로 들어오면 나오지 않습니다.
 * - 서버 HTML에 들어 있어 내용이 먼저 번쩍 보이지 않고, CSS 움직임만으로 사라집니다(자바스크립트 없이도 사라짐).
 * - 같은 탭에서 다시 열면 layout.tsx의 짧은 스크립트가 html에 no-splash를 붙여 바로 건너뜁니다.
 * - 화면을 누르면 바로 넘어가고, '동작 줄이기'를 켠 기기에서는 움직임 없이 짧게 보입니다.
 * - 장식이라 화면 읽기 프로그램에는 숨깁니다.
 */
export function Splash() {
  return (
    <div className="splash" aria-hidden="true">
      <div className="splash-beam" />
      <div className="relative z-10 flex flex-col items-center px-8 text-center">
        <p className="splash-plate">면접장 입장 중</p>
        <div className="mt-6 flex items-end gap-3">
          <img src="/avatars/avatar-veteran.webp" alt="" width={56} height={56} className="splash-seat h-14 w-14 object-contain" />
          <div className="relative">
            <img src="/avatars/avatar-ace.webp" alt="" width={84} height={84} className="splash-seat splash-seat-main h-[84px] w-[84px] object-contain" />
            <span className="splash-stamp">합격</span>
          </div>
          <img src="/avatars/avatar-rookie.webp" alt="" width={56} height={56} className="splash-seat h-14 w-14 object-contain" />
        </div>
        <p className="splash-title mt-7 font-editorial text-[30px] font-black text-[#E2E6DA]">오늘의 합격</p>
        <p className="splash-sub mt-1.5 text-[13px] text-[#B7CFC4]">AI가 추천한 지원자들이 면접을 기다리고 있어요</p>
      </div>
      <SplashSkip />
    </div>
  );
}
