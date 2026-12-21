import { SourceNote } from '@/components/SourceNote';
import { positionPath } from '@/lib/paths';
import { isPlainClick } from '@/lib/plain-click';
import type { CandidateListPayload, PositionOption } from '@/types/hr';

/** 지금 면접을 기다리는 실제 지원자 세 명. 무엇을 하는 곳인지 데이터로 먼저 보여 줍니다. */
export function WaitingRoom({ payload, onOpen }: { payload: CandidateListPayload; onOpen: () => void }) {
  const { position, candidates, mode, weekStart } = payload;
  if (candidates.length === 0) return null;
  return (
    <section className="mt-12 border-t border-[#1B1C20] pt-6" aria-labelledby="waiting-room">
      <h2 id="waiting-room" className="font-editorial text-xl font-black leading-snug tracking-tight text-[#1B1C20]">
        {position.groupLabel}에서는 지금 {candidates.length}곳이 면접을 기다려요
      </h2>
      <ul className="mt-3 flex flex-col gap-3">
        {candidates.slice(0, 3).map((c) => (
          <li key={c.id} className="text-[15px] leading-relaxed text-[#1B1C20]">
            <strong className="font-extrabold">{c.name}</strong>
            <span className="ml-1.5 text-xs text-[#5C5F66]">{c.recommendedBy.map((r) => r.modelName).join(', ')} 추천</span>
            {c.recommendedBy.some((r) => r.excerpt) && <span className="block text-[#4C4F57]">&ldquo;{c.summaryReason}&rdquo;</span>}
          </li>
        ))}
      </ul>
      <a
        href={positionPath(position.slug)}
        onClick={(e) => {
          if (!isPlainClick(e)) return;
          e.preventDefault();
          onOpen();
        }}
        className="mt-2 inline-flex min-h-[44px] items-center text-sm font-extrabold text-[#B83220] underline underline-offset-4"
      >
        이 자리 면접 보러 가기
      </a>
      <p className="text-[12px] leading-relaxed text-[#5C5F66]">
        <SourceNote mode={mode} weekStart={weekStart} questionSlug={position.slug} published={position.published} />
      </p>
    </section>
  );
}

/** 식당만 뽑는 곳으로 보이지 않게, 바로 열 수 있는 물건 자리를 분야마다 하나씩 보여 줍니다. */
export function ProductOpenings({ positions }: { positions: PositionOption[] }) {
  const products = [...new Map(positions.filter((p) => p.kind === 'product').map((p) => [p.groupLabel, p] as const)).values()].slice(0, 8);
  if (products.length === 0) return null;
  return (
    <nav className="mt-12 border-t border-[#1B1C20] pt-6" aria-labelledby="product-openings">
      <h2 id="product-openings" className="font-editorial text-xl font-black leading-snug tracking-tight text-[#1B1C20]">
        살까 말까 망설이는 물건도 불러 보세요
      </h2>
      <p className="mt-2 text-sm leading-[2.6] text-[#5C5F66]">
        {products.map((p, i) => (
          <span key={p.slug}>
            {i > 0 && ' · '}
            <a href={positionPath(p.slug)} className="whitespace-nowrap font-extrabold text-[#1B1C20] underline underline-offset-4 hover:text-[#B83220]">
              {p.title}
            </a>
          </span>
        ))}
      </p>
    </nav>
  );
}

/** 누가 언제 쓰는지, 지금까지의 방법과 무엇이 다른지, 왜 면접인지 */
export function WhyInterview() {
  return (
    <section className="mt-12 border-t border-[#1B1C20] pt-6 text-[15px] leading-relaxed text-[#1B1C20]" aria-labelledby="why-interview">
      <h2 id="why-interview" className="font-editorial text-xl font-black leading-snug tracking-tight">
        왜 면접을 보나요?
      </h2>
      <p className="mt-2">
        AI의 추천은 합격 통지서가 아니라 <strong>지원서</strong>라고 생각해요. 누가 추천했는지, 지난주에도 왔던 곳인지, 단점은 없는지 물어보고 뽑는 일은 사람 몫입니다.
      </p>
      <dl className="mt-4 flex flex-col gap-3">
        <div>
          <dt className="font-extrabold">지금까지는</dt>
          <dd className="text-[#4C4F57]">
            약속 잡은 사람 혼자 추천 글을 여러 개 열어 보고, 단톡방에 올려도 &ldquo;아무거나&rdquo;라는 답만 와서 늘 가던 데로 갑니다.
          </dd>
        </div>
        <div>
          <dt className="font-extrabold">여기서는</dt>
          <dd className="text-[#4C4F57]">
            후보 셋에게 가격, 예약, 단점을 똑같이 물어 답을 나란히 듣고, 같이 갈 사람에게 결재 링크를 보내 승인이나 반려를 받습니다. 뽑고 나면 지도와 예약, 가격 비교로 바로 넘어갑니다.
          </dd>
        </div>
      </dl>
    </section>
  );
}
