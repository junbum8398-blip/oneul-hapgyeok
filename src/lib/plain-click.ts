/** 새 탭·새 창으로 여는 클릭은 브라우저에 맡기고, 보통 클릭만 앱 안에서 처리합니다. */
export function isPlainClick(e: React.MouseEvent): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}
