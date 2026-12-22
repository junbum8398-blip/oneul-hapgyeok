'use client';

import { useEffect } from 'react';

/** 입장 화면을 누르면 바로 넘어가게 합니다. 화면에 그리는 것은 없습니다. */
export function SplashSkip() {
  useEffect(() => {
    const el = document.querySelector<HTMLElement>('.splash');
    if (!el) return;
    const skip = () => el.classList.add('splash-done');
    el.addEventListener('click', skip);
    return () => el.removeEventListener('click', skip);
  }, []);
  return null;
}
