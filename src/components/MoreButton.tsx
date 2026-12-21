interface MoreButtonProps {
  open: boolean;
  onToggle: () => void;
  /** 접혀 있을 때의 글 (예: "5명 더 보기") */
  more: string;
  className?: string;
}

/** 목록을 펼치고 다시 접는 버튼. 긴 목록을 접은 뒤에도 버튼이 화면 안에 남습니다. */
export function MoreButton({ open, onToggle, more, className = 'min-h-[48px] w-full' }: MoreButtonProps) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={(e) => {
        const button = e.currentTarget;
        onToggle();
        if (open) requestAnimationFrame(() => button.scrollIntoView({ block: 'center' }));
      }}
      className={`text-sm font-bold text-[#5C5F66] ${className}`}
    >
      {open ? '접기' : more}
    </button>
  );
}
