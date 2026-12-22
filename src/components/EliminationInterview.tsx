'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ExternalLink, MessageSquare, RotateCcw, Send, Undo2 } from 'lucide-react';
import { candidateAvatarSrc } from '@/lib/candidate-avatar';
import {
  applyQuestions,
  eliminate,
  eliminationChoices,
  leaderDrop,
  runElimination,
  summarizeEvidenceGaps,
  withoutQuestion,
  type EliminationRound,
} from '@/lib/interview';
import { genRankBrandUrl, genRankUrl } from '@/lib/source-text';
import type { CandidateListPayload, CandidateProfile } from '@/types/hr';

interface Props {
  payload: CandidateListPayload;
  candidates: CandidateProfile[];
  /** 주소(?q=)로 받은 조건. 있으면 그 조건으로 다시 계산해 보여 줍니다. */
  initialQuestions?: string[];
  /** 주소(?x=)로 뺀 지원자. 지난번에 뽑은 곳을 빼고 다시 뽑을 때 씁니다. */
  excludedIds?: string[];
  /** 링크를 만든 주와 그때 남은 곳 */
  linkWeek?: string;
  linkWinner?: string;
  onQuestionsChange?: (questions: string[]) => void;
  onInterview: (picked: CandidateProfile[], question?: string) => void;
  onOpenResume: (candidate: CandidateProfile) => void;
}

const cut = (s: string, n = 58) => (s.length > n ? `${s.slice(0, n)}…` : s);
const bare = (q: string) => q.replace(/\?$/, '');
const iGa = (name: string) => {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 ? `${name}${code % 28 > 0 ? '이' : '가'}` : `${name}이(가)`;
};
const eunNeun = (name: string) => {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 === 0 ? `${name}는` : code >= 0 && code <= 11171 ? `${name}은` : `${name}은(는)`;
};

/** 조건을 주소에 남겨, 새로고침하거나 보내도 같은 결과가 나오게 합니다. 만든 주와 그때 남은 곳도 함께 남깁니다. */
function conditionUrl(questions: string[], excluded: string[], week?: string, winner?: string | null): string {
  const qs = new URLSearchParams();
  for (const q of questions) qs.append('q', q);
  for (const x of excluded) qs.append('x', x);
  if (questions.length && week) qs.set('w', week);
  if (questions.length && winner) qs.set('r', winner);
  const s = qs.toString();
  return `${window.location.pathname}${s ? `?${s}` : ''}`;
}

/**
 * 탈락 면접: 질문마다 AI 답변 원문에 근거가 없는 곳은 "근거 부족"으로 빠집니다.
 * 처음에는 미리 돌린 결과를, 주소에 조건이 있으면 그 조건의 결과를 보여 줍니다(서버에서도 같은 결과).
 */
export function EliminationInterview({
  payload,
  candidates,
  initialQuestions = [],
  excludedIds = [],
  linkWeek,
  linkWinner,
  onQuestionsChange,
  onInterview,
  onOpenResume,
}: Props) {
  const { kind, recommendedQuestions } = payload.position;
  const roster = useMemo(() => candidates.filter((c) => !excludedIds.includes(c.id)), [candidates, excludedIds]);
  const excluded = candidates.filter((c) => excludedIds.includes(c.id));
  const fromLink = initialQuestions.length > 0;

  const auto = useMemo(() => runElimination(roster, kind, recommendedQuestions), [roster, kind, recommendedQuestions]);
  const [manualQs, setManualQs] = useState<string[] | null>(fromLink ? initialQuestions : null);
  const [sent, setSent] = useState(false);

  const result = useMemo(() => {
    if (manualQs) return applyQuestions(roster, kind, manualQs);
    const keptIds = new Set(auto.at(-1)?.kept.map((k) => k.id) ?? roster.map((c) => c.id));
    return { rounds: auto, remaining: roster.filter((c) => keptIds.has(c.id)), skipped: [] as string[] };
  }, [manualQs, roster, kind, auto]);
  const { rounds, remaining } = result;
  const questions = rounds.map((r) => r.question);

  // 직접 고르기 시작한 뒤에만 주소를 바꿉니다. 처음 열 때는 주소를 그대로 둡니다.
  const touched = useRef(false);
  useEffect(() => {
    onQuestionsChange?.(questions);
    if (!touched.current) return;
    const won = remaining.length === 1 ? remaining[0].name : null;
    window.history.replaceState(window.history.state, '', conditionUrl(manualQs ?? [], excludedIds, payload.weekStart, won));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions.join('|')]);

  const choices = manualQs
    ? eliminationChoices(remaining, kind, recommendedQuestions, questions).sort((a, b) => b.hits.length - a.hits.length)
    : [];

  if (auto.length === 0 && !fromLink) return null;

  const total = roster.length;
  const left = remaining.length;
  const winner = left === 1 ? remaining[0] : null;
  const leader = leaderDrop(roster, rounds);
  const leaderName = roster.length ? roster.reduce((a, b) => (b.rank < a.rank ? b : a)).name : '';
  const evidenceGap = useMemo(
    () => summarizeEvidenceGaps(roster, kind, recommendedQuestions),
    [roster, kind, recommendedQuestions]
  );

  function change(next: string[] | null) {
    touched.current = true;
    setSent(false);
    setManualQs(next);
  }

  function ask(question: string) {
    const row = choices.find((c) => c.question === question);
    if (row) {
      eliminate(remaining, row);
      change([...questions, question]);
    }
  }

  async function sendConditions() {
    const url = `${window.location.origin}${conditionUrl(questions, excludedIds, payload.weekStart, winner?.name)}`;
    const text = `[오늘의 합격] ${payload.position.groupLabel} 고르는 중이야. 내 조건: ${questions.map(bare).join(', ') || '아직 없음'}. 링크 열어서 네 조건도 하나 붙여서 다시 보내 줘.`;
    try {
      if (navigator.share) await navigator.share({ title: '오늘의 합격 조건', text, url });
      else await navigator.clipboard.writeText(`${text}\n${url}`);
      setSent(true);
    } catch {
      // 공유를 닫은 경우
    }
  }


  return (
    <section aria-labelledby="elimination" className="mb-4 overflow-hidden rounded-2xl border border-[#D2DFD8] bg-white">
      <div className="bg-[#123429] px-4 pb-4 pt-3.5 text-white">
        <p className="text-[12px] font-bold text-[#9DBBAE]">
          {fromLink && manualQs ? '받은 조건으로 다시 계산했어요' : '탈락 면접 · AI 답변 원문에 근거가 없으면 탈락'}
        </p>
        <h2 id="elimination" className="mt-1 font-editorial text-[21px] font-black leading-snug">
          {rounds.length === 0 ? `${total}곳 중 누가 남을까요?` : `질문 ${rounds.length}개로 ${total}곳 → ${left}곳`}
        </h2>
        {winner && rounds.length > 0 && (
          <p className="mt-1 text-[13px] leading-relaxed text-[#C9DCD2]">
            {questions.map((q) => `"${bare(q)}"`).join(', ')}에 {rounds.length > 1 ? '모두 ' : ''}근거가 있는 곳은 {winner.name}뿐이에요.
          </p>
        )}
        {rounds.length > 0 && (
          <p className="mt-1 text-[13px] font-bold leading-relaxed text-white">
            {leader
              ? `순위 1위 ${eunNeun(leader.name)} Q${leader.index + 1}에서 근거 부족으로 떨어졌어요.`
              : winner
                ? `순위 1위 ${iGa(winner.name)} 끝까지 남았어요.`
                : `순위 1위 ${leaderName}도 아직 남아 있어요.`}
          </p>
        )}
        {fromLink && linkWeek && linkWeek !== payload.weekStart && (
          <p role="status" className="mt-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-[12px] leading-relaxed text-[#F4E9C8]">
            이 링크는 {linkWeek} 주 자료로 만든 조건이에요. 지금은 {payload.weekStart} 주 자료로 다시 계산했어요.
            {linkWinner && (winner?.name !== linkWinner
              ? ` 그때 남은 곳: ${linkWinner} → 지금: ${winner ? winner.name : `${left}곳`}.`
              : ` 그때와 같은 ${iGa(linkWinner)} 남았어요.`)}
          </p>
        )}
        {excluded.length > 0 && (
          <p className="mt-1 text-[12px] text-[#9DBBAE]">지난번에 뽑은 {excluded.map((c) => c.name).join(', ')}는 빼고 뽑았어요.</p>
        )}
        {evidenceGap && (
          <p className="mt-2 rounded-xl bg-black/20 px-3 py-2 text-[12px] leading-relaxed text-[#DCE8E1]">
            <span className="font-extrabold text-[#FF9B8C]">조건별 근거 · </span>
            {evidenceGap.summary}
          </p>
        )}
      </div>

      <ol className="divide-y divide-[#DFEAE4] px-4">
        {rounds.map((r, i) => {
          const alt = rounds.length > 1 ? withoutQuestion(roster, kind, questions, r.question) : null;
          return (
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
                  근거 부족 {r.dropped.length}
                </span>
                <span className="line-through decoration-[#D2402C]/50">{cut(r.dropped.map((d) => d.name).join(', '), 70)}</span>
              </p>
              {alt && (
                <p className="mt-1 text-[12px] text-[#5C5F66]">
                  이 질문을 빼면 → {alt.length}곳 남음{alt.length <= 2 ? ` (${alt.map((c) => c.name).join(', ')})` : ''}
                </p>
              )}
            </li>
          );
        })}
      </ol>

      {result.skipped.length > 0 && (
        <p className="px-4 pb-2 text-[12px] text-[#5C5F66]">
          이번 주 자료로는 가를 수 없어 건너뛴 조건: {result.skipped.map(bare).join(', ')}
        </p>
      )}

      {winner ? (
        <div className="mx-4 mb-4 rounded-xl border-2 border-[#123429] p-3">
          <div className="flex items-center gap-3">
            <img src={candidateAvatarSrc(winner, payload.candidates)} alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl bg-[#EEF3F0] object-contain" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-black text-[#B8361F]">최종 합격 후보 · 종합 {winner.rank}위</p>
              <p className="text-base font-extrabold leading-snug text-[#1B1C20]">{winner.name}</p>
              {payload.mode === 'live' && winner.slug && (
                <a
                  href={genRankBrandUrl(winner.slug)}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex min-h-[44px] items-center gap-0.5 text-[12px] font-semibold text-[#5C5F66] underline underline-offset-2"
                >
                  GenRank.com 기록
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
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
              onClick={() => onInterview([winner], questions[0])}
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
              onClick={() => onInterview(remaining.slice(0, 3), questions.at(-1))}
              className="mt-2 min-h-[44px] w-full rounded-xl bg-[#D2402C] text-sm font-extrabold text-white"
            >
              남은 {Math.min(3, left)}곳과 면접 보기
            </button>
          </div>
        )
      )}

      {manualQs && !winner && choices.length > 0 && (
        <div className="border-t border-[#DFEAE4] px-4 py-3">
          <p className="text-[12px] font-bold text-[#5C5F66]">조건을 하나 고르세요 ({left}곳 남음)</p>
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

      <div className="flex flex-wrap items-center gap-x-4 border-t border-[#DFEAE4] px-4">
        {manualQs && rounds.length > 0 && (
          <button
            type="button"
            onClick={() => change(manualQs.filter((q) => q !== questions.at(-1)))}
            className="flex min-h-[44px] items-center gap-1 text-[13px] font-extrabold text-[#1F6E54]"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            마지막 조건 빼기
          </button>
        )}
        <button
          type="button"
          onClick={() => change(manualQs ? null : [])}
          className="flex min-h-[44px] items-center gap-1 text-[13px] font-extrabold text-[#1F6E54]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {manualQs ? '처음 결과로' : '내 조건으로 직접 해 보기'}
        </button>
        {rounds.length > 0 && (
          <button
            type="button"
            onClick={sendConditions}
            className="flex min-h-[44px] items-center gap-1 text-[13px] font-extrabold text-[#1F6E54]"
          >
            {sent ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Send className="h-3.5 w-3.5" aria-hidden="true" />}
            {sent ? '링크를 보냈어요' : '같이 갈 사람에게 조건 보내기'}
          </button>
        )}
        {payload.mode === 'live' && (
          <a
            href={genRankUrl({ questionSlug: payload.position.slug, categoryKey: payload.position.categoryKey })}
            target="_blank"
            rel="noopener"
            className="ml-auto flex min-h-[44px] items-center gap-1 text-[12px] font-bold text-[#5C5F66]"
          >
            원문 GenRank.com
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
      </div>
    </section>
  );
}
