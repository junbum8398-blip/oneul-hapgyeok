/** 눌러야 펼쳐지는 덧붙임 내용. 닫혀 있어도 HTML에는 들어 있습니다. */
export function Fold({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <details className="group border-t border-[#EFE8DA]">
      <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between text-sm font-bold text-[#1B1C20] [&::-webkit-details-marker]:hidden">
        {label}
        <span aria-hidden="true" className="text-lg font-medium text-[#5C5F66] group-open:rotate-45">+</span>
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}
