import { positionPath } from '@/lib/paths';
import { isPlainClick } from '@/lib/plain-click';
import type { CandidateListPayload } from '@/types/hr';

/** 지금 면접을 기다리는 실제 지원자. 무엇을 하는 곳인지 이름으로 먼저 보여 줍니다. */
export function WaitingRoom({ payload, onOpen }: { payload: CandidateListPayload; onOpen: () => void }) {
  const { position, candidates } = payload;
  if (candidates.length === 0) return null;
  return (
    <section className="mt-9 border-t border-[#D2DFD8] pt-6" aria-labelledby="waiting-room">
      <h2 id="waiting-room" className="font-editorial text-lg font-black leading-snug tracking-tight text-[#1B1C20]">
        {position.groupLabel}에서는 지금 {candidates.length}곳이 면접을 기다려요
      </h2>
      <p className="mt-2 text-[15px] leading-relaxed text-[#1B1C20]">
        {candidates.slice(0, 3).map((c) => c.name).join(', ')}
        {candidates.length > 3 && ` 외 ${candidates.length - 3}곳`}
      </p>
      <a
        href={positionPath(position.slug)}
        onClick={(e) => {
          if (!isPlainClick(e)) return;
          e.preventDefault();
          onOpen();
        }}
        className="inline-flex min-h-[44px] items-center text-sm font-extrabold text-[#B83220] underline underline-offset-4"
      >
        이 자리 면접 보러 가기
      </a>
    </section>
  );
}

/** 누가 언제 쓰는지, 지금까지의 방법과 무엇이 다른지, 왜 면접인지 */
export function WhyInterview() {
  return (
    <section className="mt-9 border-t border-[#D2DFD8] pt-6 text-[15px] leading-relaxed text-[#1B1C20]" aria-labelledby="why-interview">
      <h2 id="why-interview" className="font-editorial text-lg font-black leading-snug tracking-tight">
        왜 면접을 보나요?
      </h2>
      <p className="mt-2">
        AI의 추천은 합격 통지서가 아니라 <strong>지원서</strong>라고 생각해요. 묻고 뽑는 일은 사람 몫입니다.
      </p>
      <p className="mt-2 text-[#4C4F57]">
        <strong className="text-[#1B1C20]">지금까지는</strong> 한 사람이 추천 글을 뒤지다 늘 가던 데로 갔다면, <strong className="text-[#1B1C20]">여기서는</strong> 후보 셋의 답을 나란히 듣고 같이 갈 사람에게 결재까지 받아요.
      </p>
    </section>
  );
}
