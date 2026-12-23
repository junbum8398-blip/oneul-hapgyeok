'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ExternalLink, MapPin, MessageSquare, RotateCcw, Send, Undo2 } from 'lucide-react';
import { candidateAvatarSrc } from '@/lib/candidate-avatar';
import {
  applyQuestions,
  eliminate,
  eliminationChoices,
  leaderDrop,
  runElimination,
  silentTopics,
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
 * 탈락 면접: 사용자가 조건(질문)을 누를 때마다 AI 답변 원문에 근거가 없는 곳이 "근거 부족"으로 빠집니다.
 * 처음에는 아무도 떨어지지 않은 10곳에서 시작합니다. 주소에 조건이 있으면 그 조건의 결과를 보여 줍니다(서버에서도 같은 결과).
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
  const [manualQs, setManualQs] = useState<string[]>(fromLink ? initialQuestions : []);
  const [sent, setSent] = useState(false);

  const result = useMemo(() => applyQuestions(roster, kind, manualQs), [manualQs, roster, kind]);
  const { rounds, remaining } = result;
  const questions = rounds.map((r) => r.question);

  // 직접 고르기 시작한 뒤에만 주소를 바꿉니다. 처음 열 때는 주소를 그대로 둡니다.
  const touched = useRef(false);
  useEffect(() => {
    onQuestionsChange?.(questions);
    if (!touched.current) return;
    const won = remaining.length === 1 ? remaining[0].name : null;
    window.history.replaceState(window.history.state, '', conditionUrl(manualQs, excludedIds, payload.weekStart, won));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions.join('|')]);

  const choices = eliminationChoices(remaining, kind, recommendedQuestions, questions).sort((a, b) => b.hits.length - a.hits.length);

  const total = roster.length;
  const left = remaining.length;
  const winner = left === 1 ? remaining[0] : null;
  const leader = leaderDrop(roster, rounds);
  const leaderName = roster.length ? roster.reduce((a, b) => (b.rank < a.rank ? b : a)).name : '';
  // 직접 고르기 전, 접어 두는 '추천 질문으로 본 결과'. 고르는 재미는 지키고 결과 글은 첫 HTML에 남깁니다.
  const autoLast = auto.at(-1);
  const autoWinner = autoLast && autoLast.kept.length === 1 ? roster.find((c) => c.id === autoLast.kept[0].id) : undefined;
  const autoLeader = leaderDrop(roster, auto);
  function change(next: string[]) {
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

  // 남은 곳을 추천한 AI 답 어디에도 없는 조건: 가기 전에 직접 물어볼 것
  const silent = winner ? silentTopics(winner, payload.position.kind) : [];
  const autoSilent = autoWinner ? silentTopics(autoWinner, payload.position.kind) : [];
  const [askSent, setAskSent] = useState(false);
  async function sendAsks() {
    if (!winner || silent.length === 0) return;
    const text = `[오늘의 합격] ${winner.name} 가기 전에 물어볼 것\n${silent.map((t) => `- ${t.ask}`).join('\n')}\nAI 답 ${winner.recommendedBy.length}개가 이건 말하지 않았어.`;
    try {
      if (navigator.share) await navigator.share({ title: '가기 전에 물어볼 것', text });
      else await navigator.clipboard.writeText(text);
      setAskSent(true);
    } catch {
      // 공유를 닫은 경우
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


  // 스포트라이트 무대 3석 구성: 합격자 중앙 + 마지막 라운드 탈락자(또는 상위 탈락자) 양옆
  const stageSeats = useMemo(() => {
    if (!winner || rounds.length === 0) return [];
    const lastDroppedIds = rounds.at(-1)?.dropped.map((d) => d.id) ?? [];
    const droppedCands = roster.filter((c) => lastDroppedIds.includes(c.id) && c.id !== winner.id);
    const fallbackDropped = roster.filter((c) => c.id !== winner.id && !droppedCands.some((d) => d.id === c.id));
    const sides = [...droppedCands, ...fallbackDropped].slice(0, 2);
    if (sides.length === 0) return [{ cand: winner, isWin: true }];
    if (sides.length === 1) return [{ cand: sides[0], isWin: false }, { cand: winner, isWin: true }];
    return [
      { cand: sides[0], isWin: false },
      { cand: winner, isWin: true },
      { cand: sides[1], isWin: false },
    ];
  }, [winner, rounds, roster]);

  // 가를 질문이 하나도 없는 자리(자료가 적은 주)에서는 탈락 면접을 숨깁니다. 모든 훅 다음에 둡니다.
  if (auto.length === 0 && !fromLink) return null;

  return (
    <section aria-labelledby="elimination" className="mb-4 overflow-hidden rounded-2xl border border-[#C8CEBC] bg-[#FAFBF7]">
      <div className="stage-spotlight relative overflow-hidden px-4 pb-4 pt-3.5 text-white">
        {/* 빛줄기는 남은 곳의 좌석 위에만 떨어집니다 (좌석이 없으면 빛도 없음) */}
        {stageSeats.length > 0 && (
          <div
            aria-hidden="true"
            style={{ left: `${((stageSeats.findIndex((s) => s.isWin) + 0.5) / stageSeats.length) * 100}%` }}
            className="spotlight-beam pointer-events-none absolute -top-2 h-64 w-52 -translate-x-1/2 transition-[left] duration-500"
          />
        )}
        <div className="relative z-10">
          <p className="text-[12px] font-bold text-[#9DBBAE]">
            {fromLink && rounds.length > 0 ? '받은 조건으로 다시 계산했어요' : '탈락 면접 · AI 답변 원문에 근거가 없으면 탈락'}
          </p>
          <h2
            id="elimination"
            key={`${rounds.length}-${left}`}
            className="animate-slot-pop mt-1 font-editorial text-[21px] font-black leading-snug"
          >
            {rounds.length === 0 ? `${total}곳 중 누가 남을까요?` : `질문 ${rounds.length}개로 ${total}곳 → ${left}곳`}
          </h2>
          {rounds.length === 0 && (
            <p className="mt-1 text-[13px] leading-relaxed text-[#C9DCD2]">
              같이 갈 사람들이 신경 쓰는 조건을 눌러 보세요. AI 답변 원문에 그 조건의 근거가 없는 곳은 떨어져요.
            </p>
          )}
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
          {stageSeats.length > 1 && (
            <div className={`mt-3.5 grid gap-2 ${stageSeats.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
              {stageSeats.map(({ cand, isWin }) => (
                <div
                  key={cand.id}
                  className={`relative flex flex-col items-center rounded-2xl px-2 py-2.5 text-center transition-all ${
                    isWin
                      ? 'border-2 border-[#F2C97D] bg-white/15 shadow-[0_8px_24px_rgba(242,201,125,0.22)]'
                      : 'border border-white/10 bg-black/25 opacity-55 grayscale'
                  }`}
                >
                  {!isWin && (
                    <span className="animate-out-stamp absolute top-6 rounded border border-[#FF8A7A] bg-[#1D0C0A]/85 px-1.5 py-0.5 text-[9px] font-black tracking-wide text-[#FF9C8F]">
                      근거 부족
                    </span>
                  )}
                  <img
                    src={candidateAvatarSrc(cand, payload.candidates)}
                    alt=""
                    width={46}
                    height={46}
                    className={`h-11 w-11 object-contain ${isWin ? 'animate-float-idle' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="mt-1 w-full truncate text-[11px] font-extrabold text-white">{cand.name}</span>
                  <span
                    className={`mt-1 rounded-full px-2 py-0.5 text-[10px] font-black ${
                      isWin ? 'bg-[#C93524] text-white' : 'bg-black/40 text-[#C9DCD2]'
                    }`}
                  >
                    {isWin ? '단독 합격' : '탈락'}
                  </span>
                </div>
              ))}
            </div>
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
        </div>
      </div>

      {/* 채용 전형 3단계 미니 스텝 바 */}
      {rounds.length > 0 && (
        <div className="flex items-center justify-between gap-2 border-b border-[#C8CEBC] bg-[#FAFBF7] px-4 py-2 text-[11px] font-extrabold text-[#525C4D]">
          <span className="text-[#162920]">1 서류 {total}곳</span>
          <span className="h-[1.5px] flex-1 bg-[#C8CEBC]" aria-hidden="true" />
          <span className="text-[#162920]">2 면접 {rounds[0].kept.length}곳</span>
          <span className="h-[1.5px] flex-1 bg-[#C8CEBC]" aria-hidden="true" />
          <span className="text-[#C93524]">3 {winner ? '합격 1곳' : `남음 ${left}곳`}</span>
        </div>
      )}

      <ol className="divide-y divide-[#D5DACB] px-4">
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
                <span className="mt-px shrink-0 rounded border border-[#C93524] px-1 text-[10px] font-black leading-tight text-[#B8361F]">
                  근거 부족 {r.dropped.length}
                </span>
                <span className="line-through decoration-[#C93524]/50">{cut(r.dropped.map((d) => d.name).join(', '), 70)}</span>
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
        <div className="mx-4 mb-4 rounded-xl border-2 border-[#162920] p-3">
          <div className="flex items-center gap-3">
            <img src={candidateAvatarSrc(winner, payload.candidates)} alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl bg-[#E2E6DA] object-contain" />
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
          {silent.length > 0 && (
            <div className="mt-3 rounded-lg bg-[#EEF1E8] px-3 py-2.5">
              <p className="text-[12px] font-extrabold text-[#1B1C20]">
                AI 답 {winner.recommendedBy.length}개가 말하지 않은 것: {silent.map((t) => t.label).join(' · ')}
              </p>
              <p className="mt-1 text-[12px] font-bold text-[#5C5F66]">가기 전에 물어볼 것</p>
              <ul className="mt-0.5 flex flex-col gap-0.5">
                {silent.map((t) => (
                  <li key={t.label} className="text-[13px] leading-snug text-[#1B1C20]">· {t.ask}</li>
                ))}
              </ul>
              <div className="mt-1 flex flex-wrap gap-x-4">
                {payload.position.kind === 'restaurant' && (
                  <a
                    href={`https://map.naver.com/p/search/${encodeURIComponent(`${payload.position.groupLabel} ${winner.name}`)}`}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex min-h-[44px] items-center gap-1 text-[13px] font-extrabold text-[#1F6E54] underline underline-offset-2"
                  >
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />지도에서 전화번호 보기
                  </a>
                )}
                <button type="button" onClick={sendAsks} className="inline-flex min-h-[44px] items-center gap-1 text-[13px] font-extrabold text-[#1F6E54]">
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  {askSent ? '보냈어요' : '단톡방에 보내기'}
                </button>
              </div>
            </div>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onOpenResume(winner)}
              className="btn-stamp min-h-[44px] rounded-xl bg-[#C93524] text-sm font-extrabold text-white hover:bg-[#B02B1C]"
            >
              이력서 보고 합격
            </button>
            <button
              type="button"
              onClick={() => onInterview([winner], questions[0])}
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-[#BCC4AE] text-sm font-extrabold text-[#1B1C20]"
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
              className="mt-2 min-h-[44px] w-full rounded-xl bg-[#C93524] text-sm font-extrabold text-white"
            >
              남은 {Math.min(3, left)}곳과 면접 보기
            </button>
          </div>
        )
      )}

      {!winner && choices.length > 0 && (
        <div className={`px-4 py-3 ${rounds.length > 0 ? 'border-t border-[#D5DACB]' : ''}`}>
          <p className="text-[12px] font-bold text-[#5C5F66]">
            {rounds.length === 0 ? `조건을 하나 고르세요 (지금 ${left}곳)` : `다음 조건을 고르세요 (${left}곳 남음)`}
          </p>
          <div className="mt-2 flex flex-col gap-1.5">
            {choices.slice(0, 4).map((c) => (
              <button
                key={c.question}
                type="button"
                onClick={() => ask(c.question)}
                className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-[#BCC4AE] px-3 text-left text-sm font-bold text-[#1B1C20] hover:bg-[#E2E6DA]"
              >
                <span className="min-w-0">{c.question}</span>
                <span className="shrink-0 text-[12px] font-extrabold text-[#1F6E54]">→ {c.hits.length}곳 남음</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-4 border-t border-[#D5DACB] px-4">
        {rounds.length > 0 && (
          <button
            type="button"
            onClick={() => change(manualQs.filter((q) => q !== questions.at(-1)))}
            className="flex min-h-[44px] items-center gap-1 text-[13px] font-extrabold text-[#1F6E54]"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            마지막 조건 빼기
          </button>
        )}
        {rounds.length > 0 ? (
          <button
            type="button"
            onClick={() => change([])}
            className="flex min-h-[44px] items-center gap-1 text-[13px] font-extrabold text-[#1F6E54]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            처음부터 다시
          </button>
        ) : (
          auto.length > 0 && (
            <button
              type="button"
              onClick={() => change(auto.map((r) => r.question))}
              className="flex min-h-[44px] items-center gap-1 text-[13px] font-extrabold text-[#1F6E54]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              고르기 어렵다면: 추천 질문 {auto.length}개로 바로 보기
            </button>
          )
        )}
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

      {rounds.length === 0 && auto.length > 0 && (
        <details className="group mt-2 rounded-xl border border-[#C8CEBC] bg-white/70 px-3">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 text-[13px] font-extrabold text-[#3F424A]">
            <span>미리 보기: 추천 질문 {auto.length}개로 본 결과 (고른 뒤에 보세요)</span>
            <span className="text-[#6B6E76] transition-transform group-open:rotate-45" aria-hidden="true">+</span>
          </summary>
          <ol className="flex flex-col gap-2 pb-3">
            {auto.map((r, i) => (
              <li key={r.question} className="text-[12px] leading-snug text-[#3F424A]">
                <p className="font-extrabold text-[#1B1C20]">
                  Q{i + 1}. {r.question} <span className="text-[#1F6E54]">{r.before}곳 → {r.kept.length}곳</span>
                </p>
                <p>남음: {r.kept.map((k) => k.name).join(', ')}</p>
                {r.dropped.length > 0 && <p className="text-[#6B6E76]">근거 부족 {r.dropped.length}곳: {cut(r.dropped.map((d) => d.name).join(', '), 70)}</p>}
              </li>
            ))}
            {autoWinner && (
              <li className="text-[12px] leading-snug text-[#3F424A]">
                <p className="font-extrabold text-[#B83220]">
                  남은 곳: {autoWinner.name} (종합 {autoWinner.rank}위)
                </p>
                {auto.map((r) => {
                  const ev = r.kept.find((k) => k.id === autoWinner.id);
                  return ev ? (
                    <p key={r.question}>
                      “{cut(ev.sentence, 70)}” <span className="text-[#6B6E76]">{ev.model}</span>
                    </p>
                  ) : null;
                })}
                {autoSilent.length > 0 && (
                  <p>
                    AI 답 {autoWinner.recommendedBy.length}개가 말하지 않은 것: {autoSilent.map((t) => t.label).join(', ')} → 가기 전에 물어볼 것: {autoSilent.map((t) => t.ask).join(' / ')}
                  </p>
                )}
                {autoLeader && autoLeader.name !== autoWinner.name && (
                  <p className="text-[#6B6E76]">종합 1위 {autoLeader.name}: Q{autoLeader.index + 1}에서 AI 원문에 근거가 없어 탈락</p>
                )}
              </li>
            )}
          </ol>
        </details>
      )}
    </section>
  );
}
