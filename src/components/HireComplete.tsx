'use client';

import { useState } from 'react';
import { CalendarPlus, Check, ExternalLink, Home, ImageDown, Share2 } from 'lucide-react';
import { BrandSourceLink, SourceNote } from '@/components/SourceNote';
import { buildIcs, downloadIcs, nextMondayNoonKst } from '@/lib/calendar';
import { saveHireCard } from '@/lib/hire-card';
import { dDay, nextWeekCountdown } from '@/lib/next-week';
import { buildExternalActionLinks } from '@/lib/links';
import { positionPath, regionOf, SITE_URL } from '@/lib/paths';
import { genRankUrl } from '@/lib/source-text';
import type { HireRecord } from '@/types/hr';

interface HireCompleteProps {
  record: HireRecord;
  onGoHome: () => void;
}

export function HireComplete({ record, onGoHome }: HireCompleteProps) {
  const [shared, setShared] = useState(false);
  const countdown = record.mode === 'live' ? nextWeekCountdown(record.weekStart) : null;
  const [card, setCard] = useState<'idle' | 'busy' | 'shared' | 'saved' | 'error'>('idle');

  async function handleCard() {
    setCard('busy');
    try {
      setCard(await saveHireCard(record));
    } catch {
      setCard('error');
    }
  }
  const links = buildExternalActionLinks(
    record.kind,
    record.candidateName,
    record.groupLabel,
    record
  );

  // 식당과 지역 가게(미용실, 병원 등)만 약속 시간을 넣습니다.
  const isPlace = record.kind === 'restaurant' || regionOf(record.positionSlug) !== null;
  const [when, setWhen] = useState(() => {
    const d = new Date();
    d.setHours(19, 0, 0, 0);
    if (d.getTime() < Date.now()) d.setDate(d.getDate() + 1);
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T19:00`;
  });
  const [saved, setSaved] = useState<string | null>(null);
  const pageUrl = `${SITE_URL}${positionPath(record.positionSlug)}`;

  function saveAppointment() {
    const start = new Date(when);
    if (Number.isNaN(start.getTime())) return;
    const ics = buildIcs({
      title: `${record.candidateName} (${record.situationLabel})`,
      start,
      minutes: 90,
      location: `${record.groupLabel} ${record.candidateName}`,
      description: `오늘의 합격에서 뽑은 곳\n이유: ${record.reason}\n데이터: GenRank.com ${record.weekStart} 주`,
      url: pageUrl,
    });
    downloadIcs('oneul-hapgyeok-appointment.ics', ics);
    setSaved('약속을 캘린더 파일로 저장했어요. 파일을 열면 캘린더에 들어가요.');
  }

  function saveRecheck() {
    const ics = buildIcs({
      title: `${record.groupLabel} ${record.situationLabel} 이번 주 AI 순위 확인`,
      start: nextMondayNoonKst(),
      minutes: 15,
      description: `지난번에 뽑은 곳: ${record.candidateName} (${record.rankAtHire}위)\n새 순위가 나왔어요. 열면 순위가 어떻게 바뀌었는지 보여 드려요.`,
      url: pageUrl,
    });
    downloadIcs('oneul-hapgyeok-recheck.ics', ics);
    setSaved('다음 주 월요일 낮 12시 알림을 캘린더 파일로 저장했어요.');
  }

  async function handleShare() {
    const at = isPlace && when ? new Date(when) : null;
    const timeLine =
      at && !Number.isNaN(at.getTime())
        ? `약속: ${at.toLocaleString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' })}\n`
        : '';
    const conditionLine = record.conditions?.length ? `조건: ${record.conditions.map((q) => q.replace(/\?$/, '')).join(', ')}\n` : '';
    const text = `[오늘의 합격]\n자리: ${record.groupLabel} ${record.situationLabel}\n최종 선정: ${record.candidateName} (${record.rankAtHire}위)\n${timeLine}${conditionLine}이유: ${record.reason}\n${
      record.mode === 'demo'
        ? '체험용으로 지어낸 예시입니다.'
        : `출처: GenRank.com (${record.weekStart} 주차 AI 답변으로 직접 계산한 순위) ${genRankUrl({ questionSlug: record.positionSlug, categoryKey: record.categoryKey })}`
    }`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: '오늘의 합격', text });
        setShared(true);
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setShared(true);
    } catch {
      // ignore
    }
  }

  return (
    <section className="pb-12 animate-fade-up">
      {/* 임명장 카드 */}
      <article className="relative overflow-hidden rounded-3xl border-2 border-[#1B1C20] bg-white p-6 shadow-lg">
        {/* 빨간 채용 확정 도장 */}
        <div
          aria-hidden="true"
          className="animate-stamp absolute right-4 top-5 flex h-20 w-20 flex-col items-center justify-center rounded-full border-4 border-[#D9432F] bg-[#D9432F]/10 text-[#D9432F]"
        >
          <span className="text-[12px] font-black tracking-tighter">오늘의합격</span>
          <span className="text-sm font-black">채용확정</span>
        </div>

        <span className="inline-block rounded-md bg-[#1F6E54] px-2.5 py-1 text-xs font-bold text-white">
          최종 임명장
        </span>

        <h1 className="font-editorial mt-3 pr-20 text-3xl font-black leading-tight text-[#1B1C20]">
          {record.candidateName}
        </h1>
        <p className="mt-1 text-sm font-bold text-[#5C5F66]">
          {record.groupLabel} · {record.situationLabel} (선정 당시 {record.rankAtHire}위)
        </p>
        <BrandSourceLink mode={record.mode} slug={record.candidateSlug} name={record.candidateName} weekStart={record.weekStart} />

        <div className="mt-5">
          <div className="text-xs font-extrabold text-[#1F6E54] mb-1">선정 이유</div>
          <p className="text-sm leading-relaxed text-[#1B1C20]">{record.reason}</p>
        </div>

        {/* 바로 갈 수 있는 외부 링크 */}
        <div className="mt-5">
          <div className="text-xs font-extrabold text-[#5C5F66] mb-2.5">
            바로 가기
          </div>
          <div className="divide-y divide-[#DFEAE4] overflow-hidden rounded-2xl border border-[#D2DFD8]">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener"
                className="flex min-h-[50px] items-center justify-between bg-white px-4 py-2 hover:bg-[#FFF5F3]"
              >
                <div>
                  <div className="text-sm font-extrabold text-[#1B1C20]">{link.label}</div>
                </div>
                <ExternalLink className="h-5 w-5 shrink-0 text-[#D9432F]" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        {/* 기기 캘린더에 넣기 */}
        <div className="mt-5">
          <div className="mb-2.5 text-xs font-extrabold text-[#5C5F66]">캘린더에 넣기</div>
          <div className="flex flex-col gap-2">
            {isPlace && (
              <div className="flex gap-2">
                <label className="sr-only" htmlFor="appointment-time">약속 날짜와 시간</label>
                <input
                  id="appointment-time"
                  type="datetime-local"
                  value={when}
                  onChange={(e) => setWhen(e.target.value)}
                  className="min-h-[48px] min-w-0 flex-1 rounded-xl border border-[#C4D5CC] bg-white px-2 text-[13px] text-[#1B1C20]"
                />
                <button
                  type="button"
                  onClick={saveAppointment}
                  className="flex min-h-[48px] shrink-0 items-center gap-1 rounded-xl bg-[#1F6E54] px-3 text-sm font-extrabold text-white hover:bg-[#185C46]"
                >
                  <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                  약속 넣기
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={saveRecheck}
              className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[#C0D2C8] bg-white px-4 text-sm font-extrabold text-[#1B1C20] hover:bg-[#EEF3F0]"
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              다음 주 순위 확인 알림{countdown ? ` (${dDay(countdown.days)})` : ''}
            </button>
            {saved && <p role="status" className="text-[12px] font-bold text-[#1F6E54]">{saved}</p>}
          </div>
        </div>

        <p className="mt-5 border-t border-[#DFEAE4] pt-3 text-[12px] text-[#5C5F66]">
          <SourceNote mode={record.mode} weekStart={record.weekStart} questionSlug={record.positionSlug} categoryKey={record.categoryKey} short />
        </p>
      </article>

      <button
        type="button"
        onClick={handleCard}
        disabled={card === 'busy'}
        className="mt-5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#D2402C] px-4 text-[15px] font-extrabold text-white hover:bg-[#BE3523] disabled:opacity-60"
      >
        {card === 'shared' || card === 'saved' ? <Check className="h-4 w-4" aria-hidden="true" /> : <ImageDown className="h-4 w-4" aria-hidden="true" />}
        {card === 'busy'
          ? '통지서 그리는 중…'
          : card === 'shared'
            ? '합격 통지서를 보냈어요'
            : card === 'saved'
              ? '합격 통지서 그림을 저장했어요'
              : card === 'error'
                ? '그리지 못했어요. 다시 눌러 주세요'
                : '합격 통지서 그림으로 저장·공유'}
      </button>
      <p className="mt-1.5 text-center text-[12px] text-[#5C5F66]">1080×1350 그림이라 단톡방·인스타에 그대로 올릴 수 있어요.</p>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleShare}
          className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-2xl bg-[#1B1C20] px-4 text-sm font-extrabold text-white hover:bg-[#32343C]"
        >
          {shared ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
          {shared ? '공지 복사됨!' : '단톡방 공지 보내기'}
        </button>

        <button
          type="button"
          onClick={onGoHome}
          className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-2xl border border-[#C0D2C8] bg-white px-4 text-sm font-extrabold text-[#1B1C20] hover:bg-[#EEF3F0]"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          처음으로
        </button>
      </div>
    </section>
  );
}
