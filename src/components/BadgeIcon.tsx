/** 앱 아이콘(새 사원증)의 화면용 그림. src/app/icon.svg와 같은 모양입니다. */
export function BadgeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true">
      <rect width="512" height="512" rx="116" fill="#1E2A44" />
      <path d="M156 0 256 150 356 0" fill="none" stroke="#7FA6E8" strokeWidth="34" strokeLinejoin="round" />
      <rect x="126" y="146" width="260" height="296" rx="48" fill="#FFFFFF" />
      <rect x="216" y="176" width="80" height="20" rx="10" fill="#1E2A44" />
      <path d="M190 318 238 366 326 268" fill="none" stroke="#1E2A44" strokeWidth="38" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
