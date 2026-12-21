/** 눌러야 펼쳐지는 덧붙임 내용. 닫혀 있어도 HTML에는 들어 있습니다. */
export function Fold({
  label,
  iconSrc,
  children,
}: {
  label: string;
  iconSrc?: string;
  children: React.ReactNode;
}) {
  return (
    <details className="group border-t border-[#DFEAE4]">
      <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-2.5 text-sm font-bold text-[#1B1C20] [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2.5">
          {iconSrc && (
            <img
              src={iconSrc}
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 shrink-0 object-contain"
              aria-hidden="true"
            />
          )}
          <span>{label}</span>
        </span>
        <span aria-hidden="true" className="text-lg font-medium text-[#5C5F66] group-open:rotate-45">+</span>
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}
