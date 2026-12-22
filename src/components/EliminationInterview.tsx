'use client';

import { useMemo, useState } from 'react';
import { ExternalLink, MessageSquare, RotateCcw } from 'lucide-react';
import { candidateAvatarSrc } from '@/lib/candidate-avatar';
import { eliminate, eliminationChoices, runElimination, type EliminationRound } from '@/lib/interview';
import { genRankBrandUrl, genRankUrl } from '@/lib/source-text';
import type { CandidateListPayload, CandidateProfile } from '@/types/hr';

interface Props {
  payload: CandidateListPayload;
  candidates: CandidateProfile[];
  onInterview: (picked: CandidateProfile[], question?: string) => void;
  onOpenResume: (candidate: CandidateProfile) => void;
}

const cut = (s: string, n = 58) => (s.length > n ? `${s.slice(0, n)}…` : s);

/**
 * 탈락 면접: 질문마다 AI 답변 원문에 근거가 없는 곳은 불합격 도장을 받고 빠집니다.
 * 처음에는 미리 돌린 결과를 보여 주고(서버에서도 같은 결과), 직접 질문을 골라 다시 할 수 있습니다.
 */
export function EliminationInterview({ payload, candidates, onInterview, onOpenResume }: Props) {
  const { kind, recommendedQuestions } = payload.position;
  const auto = useMemo(() => runElimination(candidates, kind, recommendedQuestions), [candidates, kind, recommendedQuestions]);
  const [manual, setManual] = useState<EliminationRound[] | null>(null);
  const rounds = manual ?? auto;

  const remaining = useMemo(() => {
    const last = rounds.at(-1);
    if (!last) return candidates;
    const ids = new Set(last.kept.map((k) => k.id));
    return candidates.filter((c) => ids.has(c.id));
  }, [rounds, candidates]);

  const choices = manual
    ? eliminationChoices(remaining, kind, recommendedQuestions, rounds.map((r) => r.question)).sort(
        (a, b) => b.hits.length - a.hits.length
      )
    : [];

  if (auto.length === 0) return null;

  const total = candidates.length;
  const left = remaining.length;
  const winner = left === 1 ? remaining[0] : null;

  function ask(question: string) {
    const row = choices.find((c) => c.question === question);
    if (row) setManual([...(manual ?? []), eliminate(remaining, row)]);
  }

  return (
    <section aria-labelledby="elimination" className="mb-4 overflow-hidden rounded-2xl border border-[#D2DFD8] bg-white">
      <div className="bg-[#123429] px-4 pb-4 pt-3.5 text-white">
        <p className="text-[12px] font-bold text-[#9DBBAE]">탈락 면접 · AI 답변 원문에 근거가 없으면 불합격</p>
        <h2 id="elimination" className="mt-1 font-editorial text-[21px] font-black leading-snug">
          {rounds.length === 0
            ? `${total}곳 중 누가 남을까요?`
            : `질문 ${rounds.length}개로 ${total}곳 → ${left}곳`}
        </h2>
        {winner && rounds.length > 0 && (
          <p className="mt-1 text-[13px] leading-relaxed text-[#C9DCD2]">
            {rounds.map((r) => `"${r.question.replace(/\?$/, '')}"`).join(', ')}에 {rounds.length > 1 ? "모두 " : ""}근거가 있는 곳은 {winner.name}뿐이에요.
          </p>
        )}
      </div>

      <ol className="divide-y divide-[#DFEAE4] px-4">
        {rounds.map((r, i) => (
          <li key={r.question} className="py-3">
            <p className="text-sm font-extrabold text-[#1B1C20]">
              <span className="mr-1 font-editorial font-black text-[#A52B1B]">Q{i + 1}.</span>
              {r.question}
            </p>
            <p className="mt-1 text-[13px] text-[#3F424A]">
              <span className="font-extrabold text-[#1F6E54]">
                {r.before}곳 → {r.kept.length}곳
              </span>{' '}
              남음: {r.kept.map((k) => k.name).join(', ')}
            </p>
            <p className="mt-0.5 flex items-start gap-1.5 text-[12px] text-[#6B6E76]">
              <span className="mt-px shrink-0 rounded border border-[#D2402C] px-1 text-[10px] font-black leading-tight text-[#B8361F]">
                불합격 {r.dropped.length}
              </span>
              <span className="line-through decoration-[#D2402C]/50">{cut(r.dropped.map((d) => d.name).join(', '), 70)}</span>
            </p>
          </li>
        ))}
      </ol>

      {winner ? (
        <div className="mx-4 mb-4 rounded-xl border-2 border-[#123429] p-3">
          <div className="flex items-center gap-3">
            <img src={candidateAvatarSrc(winner, payload.candidates)} alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl bg-[#EEF3F0] object-contain" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-black text-[#B8361F]">최종 합격 후보 · {winner.rank}위</p>
              <p className="truncate text-base font-extrabold text-[#1B1C20]">{winner.name}</p>
            </div>
            {payload.mode === 'live' && winner.slug && (
              <a
                href={genRankBrandUrl(winner.slug)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${winner.name}의 GenRank.com 페이지 (새 탭)`}
                className="flex h-11 w-9 shrink-0 items-center justify-center text-[#5C5F66]"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>
          <ul className="mt-2 flex flex-col gap-1.5">
            {rounds.map((r) => {
              const ev = r.kept.find((k) => k.id === winner.id);
              return ev ? (
                <li key={r.question} className="text-[12px] leading-snug text-[#3F424A]">
                  “{cut(ev.sentence, 70)}” <span className="text-[#6B6E76]">{ev.model}</span>
                </li>
              ) : null;
            })}
          </ul>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onOpenResume(winner)}
              className="min-h-[44px] rounded-xl bg-[#D2402C] text-sm font-extrabold text-white hover:bg-[#BE3523]"
            >
              이력서 보고 합격
            </button>
            <button
              type="button"
              onClick={() => onInterview([winner], rounds[0]?.question)}
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-[#C0D2C8] text-sm font-extrabold text-[#1B1C20]"
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />더 물어보기
            </button>
          </div>
        </div>
      ) : (
        rounds.length > 0 &&
        choices.length === 0 && (
          <div className="mx-4 mb-4">
            <p className="text-[13px] text-[#5C5F66]">더 가를 질문이 없어요. 남은 {left}곳을 같은 질문으로 비교해 보세요.</p>
            <button
              type="button"
              onClick={() => onInterview(remaining.slice(0, 3), rounds.at(-1)?.question)}
              className="mt-2 min-h-[44px] w-full rounded-xl bg-[#D2402C] text-sm font-extrabold text-white"
            >
              남은 {Math.min(3, left)}곳과 면접 보기
            </button>
          </div>
        )
      )}

      {manual && !winner && choices.length > 0 && (
        <div className="border-t border-[#DFEAE4] px-4 py-3">
          <p className="text-[12px] font-bold text-[#5C5F66]">다음 질문을 고르세요 ({left}곳 남음)</p>
          <div className="mt-2 flex flex-col gap-1.5">
            {choices.slice(0, 5).map((c) => (
              <button
                key={c.question}
                type="button"
                onClick={() => ask(c.question)}
                className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-[#C4D5CC] px-3 text-left text-sm font-bold text-[#1B1C20] hover:bg-[#EEF3F0]"
              >
                <span className="min-w-0">{c.question}</span>
                <span className="shrink-0 text-[12px] font-extrabold text-[#1F6E54]">→ {c.hits.length}곳 남음</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-[#DFEAE4] px-4">
        <button
          type="button"
          onClick={() => setManual(manual ? null : [])}
          className="flex min-h-[44px] items-center gap-1 text-[13px] font-extrabold text-[#1F6E54]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {manual ? '처음 결과로' : '내 질문으로 직접 해 보기'}
        </button>
        {payload.mode === 'live' && (
          <a
            href={genRankUrl({ questionSlug: payload.position.slug, categoryKey: payload.position.categoryKey })}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[44px] items-center gap-1 text-[12px] font-bold text-[#5C5F66]"
          >
            원문 GenRank.com
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
      </div>
    </section>
  );
}
