'use client';

import { useEffect, useState } from 'react';

/**
 * 휴대폰 홈 화면에 추가한 앱으로 첫 화면(/)을 열 때만 1초쯤 보이는 면접장 입장 화면.
 * - 웹 주소로 들어온 사람에게는 나오지 않고, 서버 HTML에도 들어 있지 않습니다. 첫 화면 내용과 버튼이 맨 앞에 옵니다.
 * - layout.tsx의 짧은 스크립트가 홈 화면 앱(display-mode: standalone)으로 처음 열 때만 html에 oh-launch를 붙이고,
 *   그동안 globals.css가 같은 무대 색으로 화면을 덮어 내용이 먼저 번쩍 보이지 않게 합니다.
 * - 화면을 누르면 바로 넘어가고, '동작 줄이기'를 켠 기기에서는 움직임 없이 짧게 보입니다. 장식이라 화면 읽기 프로그램에는 숨깁니다.
 */
export function Splash() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains('oh-launch')) return;
    setShow(true);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => finish(), reduce ? 900 : 1300);
    return () => window.clearTimeout(timer);
  }, []);

  function finish() {
    document.documentElement.classList.remove('oh-launch');
    setShow(false);
  }

  if (!show) return null;
  return (
    <div className="splash" aria-hidden="true" onClick={finish}>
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
    </div>
  );
}
