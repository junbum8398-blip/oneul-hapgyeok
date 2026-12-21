'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import { CandidateList } from '@/components/CandidateList';
import { HeaderStamp } from '@/components/HeaderStamp';
import { HireComplete } from '@/components/HireComplete';
import { InterviewRoom } from '@/components/InterviewRoom';
import { PositionPicker } from '@/components/PositionPicker';
import { ResumeSheet } from '@/components/ResumeSheet';
import { ReturningBanner } from '@/components/ReturningBanner';
import { decodeApprovalDecision } from '@/lib/approval';
import { loadHireRecords, saveHireRecord } from '@/lib/storage';
import type {
  CandidateListPayload,
  CandidateProfile,
  HireRecord,
  PositionOption,
} from '@/types/hr';

type Step = 'position' | 'candidates' | 'interview' | 'resume' | 'complete';

function MainApp() {
  const searchParams = useSearchParams();
  const [step, setStep] = useState<Step>('position');
  const [previousStep, setPreviousStep] = useState<Step>('candidates');

  const [mode, setMode] = useState<'live' | 'demo'>('demo');
  const [weekStart, setWeekStart] = useState<string>('');
  /** 첫 화면의 자료 종류. 예시 결재 링크를 열었다 돌아와도 원래대로 보여 줍니다. */
  const [home, setHome] = useState<{ mode: 'live' | 'demo'; weekStart: string }>({ mode: 'demo', weekStart: '' });
  const [positions, setPositions] = useState<PositionOption[]>([]);
  const [loadingPositions, setLoadingPositions] = useState(true);

  const [candidatePayload, setCandidatePayload] = useState<CandidateListPayload | null>(null);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [errorState, setErrorState] = useState<{ message: string; retrySlug?: string } | null>(null);

  const [interviewees, setInterviewees] = useState<CandidateProfile[]>([]);
  const [activeResume, setActiveResume] = useState<CandidateProfile | null>(null);
  const [hiredRecord, setHiredRecord] = useState<HireRecord | null>(null);

  const [rejectedIds, setRejectedIds] = useState<string[]>([]);
  const [rejectionNotice, setRejectionNotice] = useState<string | null>(null);

  const [savedRecords, setSavedRecords] = useState<HireRecord[]>([]);
  const [latestRankForSaved, setLatestRankForSaved] = useState<number | null>(null);

  // 1) 초기 자리 목록 & 브라우저 저장 기록 로드
  const fetchPositions = useCallback(async () => {
    setLoadingPositions(true);
    setErrorState(null);
    try {
      const res = await fetch('/api/positions');
      const data = await res.json();
      if (!res.ok) {
        if (Array.isArray(data.fallbackPositions)) {
          setPositions(data.fallbackPositions);
          setMode('demo');
          setWeekStart(data.weekStart ?? '');
          setHome({ mode: 'demo', weekStart: data.weekStart ?? '' });
        }
        setErrorState({ message: data.error ?? '자리 목록을 불러오지 못했습니다.' });
        return;
      }
      setPositions(data.positions ?? []);
      setMode(data.mode ?? 'demo');
      setWeekStart(data.weekStart ?? '');
      setHome({ mode: data.mode ?? 'demo', weekStart: data.weekStart ?? '' });
    } catch {
      setErrorState({ message: '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.' });
    } finally {
      setLoadingPositions(false);
    }
  }, []);

  useEffect(() => {
    fetchPositions();
    const records = loadHireRecords();
    setSavedRecords(records);
  }, [fetchPositions]);

  // 실제 데이터 화면에는 지어낸 예시 채용 기록을 섞지 않습니다.
  const lastHire = loadingPositions
    ? undefined
    : savedRecords.find((r) => home.mode === 'demo' || r.mode === 'live');

  // 2) 이전 채용 기록의 현재 순위 변동 체크
  useEffect(() => {
    const first = lastHire;
    if (!first) return;
    let active = true;
    setLatestRankForSaved(null);
    fetch(`/api/candidates?slug=${encodeURIComponent(first.positionSlug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: CandidateListPayload | null) => {
        if (!active || !data) return;
        const found = data.candidates.find(
          (c) => c.id === first.candidateId || c.name === first.candidateName
        );
        setLatestRankForSaved(found ? found.rank : null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [lastHire]);

  // 3) 지원자 명단 로드
  const loadCandidatesForSlug = useCallback(
    async (slug: string, regionId?: string | null, simulateError?: string | null) => {
      setLoadingCandidates(true);
      setErrorState(null);
      try {
        const qs = new URLSearchParams({ slug });
        if (regionId) qs.set('region_id', regionId);
        if (simulateError) qs.set('simulateError', simulateError);

        const res = await fetch(`/api/candidates?${qs.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          setErrorState({
            message: data.error ?? '지원자 명단을 불러오지 못했습니다.',
            retrySlug: slug,
          });
          return null;
        }
        const payload = data as CandidateListPayload;
        setCandidatePayload(payload);
        setMode(payload.mode);
        setWeekStart(payload.weekStart);
        setStep('candidates');
        return payload;
      } catch {
        setErrorState({
          message: '네트워크 오류로 지원자 명단을 불러오지 못했습니다.',
          retrySlug: slug,
        });
        return null;
      } finally {
        setLoadingCandidates(false);
      }
    },
    []
  );

  // 4) 결재 회신 링크(?decision=...) 자동 처리
  useEffect(() => {
    const decisionToken = searchParams.get('decision');
    if (!decisionToken) return;

    const decoded = decodeApprovalDecision(decisionToken);
    if (!decoded.ok) {
      setErrorState({ message: decoded.error });
      return;
    }

    const dec = decoded.data;
    loadCandidatesForSlug(dec.positionSlug).then((payload) => {
      if (!payload) return;
      const cand = payload.candidates.find((c) => c.id === dec.candidateId);
      if (dec.approved && cand) {
        const record: HireRecord = {
          // 같은 결재 링크를 다시 열어도 같은 기록이 되도록 결재 내용으로 id를 만듭니다.
          id: `approval-${payload.position.slug}-${cand.id}-${payload.weekStart}`,
          hiredAt: new Date().toISOString(),
          weekStart: payload.weekStart,
          positionSlug: payload.position.slug,
          kind: payload.position.kind,
          groupLabel: payload.position.groupLabel,
          situationLabel: payload.position.situationLabel,
          candidateId: cand.id,
          candidateName: cand.name,
          rankAtHire: cand.rank,
          reason: `가족·친구 결재 승인으로 최종 확정! (${cand.summaryReason})`,
          mode: payload.mode,
          categoryKey: payload.position.categoryKey,
        };
        setSavedRecords(saveHireRecord(record));
        setHiredRecord(record);
        setStep('complete');
      } else if (dec.approved) {
        setRejectionNotice(
          `'${dec.candidateName}' 지원자는 승인받았지만 이번 주 명단에 없어요. 지금 명단에서 다시 골라 보세요.`
        );
        setStep('candidates');
      } else {
        setRejectedIds((prev) => (prev.includes(dec.candidateId) ? prev : [...prev, dec.candidateId]));
        setRejectionNotice(
          `'${dec.candidateName}' 지원자가 반려되었습니다. (사유: ${dec.reason ?? '재검토 요청'}) 남은 지원자 중에서 다시 골라 보세요.`
        );
        setStep('candidates');
      }
      // 처리한 결재 결과는 주소에서 지워, 새로고침해도 다시 적용되지 않게 합니다.
      window.history.replaceState(null, '', window.location.pathname);
    });
  }, [searchParams, loadCandidatesForSlug]);

  // simulateError 쿼리 파라미터 테스트 지원 (예: /?simulateError=429)
  useEffect(() => {
    const sim = searchParams.get('simulateError');
    if (sim === '429' || sim === '503') {
      loadCandidatesForSlug('dinner-for-two--seongsu', null, sim);
    }
  }, [searchParams, loadCandidatesForSlug]);

  function handleSelectPosition(pos: PositionOption) {
    setRejectedIds([]);
    setRejectionNotice(null);
    loadCandidatesForSlug(pos.slug, pos.kind === 'restaurant' ? pos.groupId : null);
  }

  function handleConfirmHire(candidate: CandidateProfile, reason: string) {
    if (!candidatePayload) return;
    const record: HireRecord = {
      id: `${Date.now()}`,
      hiredAt: new Date().toISOString(),
      weekStart: candidatePayload.weekStart,
      positionSlug: candidatePayload.position.slug,
      kind: candidatePayload.position.kind,
      groupLabel: candidatePayload.position.groupLabel,
      situationLabel: candidatePayload.position.situationLabel,
      candidateId: candidate.id,
      candidateName: candidate.name,
      rankAtHire: candidate.rank,
      reason,
      mode: candidatePayload.mode,
      categoryKey: candidatePayload.position.categoryKey,
    };
    setSavedRecords(saveHireRecord(record));
    setHiredRecord(record);
    setStep('complete');
  }

  function handleResetHome() {
    setErrorState(null);
    setMode(home.mode);
    setWeekStart(home.weekStart);
    setStep('position');
  }

  return (
    <div className="paper-sheet mx-auto min-h-screen max-w-[520px] shadow-xl flex flex-col">
      <HeaderStamp
        mode={mode}
        weekStart={weekStart}
        stale={step !== 'position' && candidatePayload?.stale}
        onResetHome={handleResetHome}
      />

      <main className="flex-1 px-4 py-5">
        {/* 오류 / 429 한도 초과 복구 배너 (화면이 멈추지 않음) */}
        {errorState && (
          <div
            role="alert"
            className="mb-5 rounded-2xl border-2 border-[#D9432F] bg-[#FFF5F3] p-4 animate-fade-up"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-5 w-5 shrink-0 text-[#D9432F] mt-0.5" aria-hidden="true" />
              <div className="flex-1">
                <div className="text-sm font-extrabold text-[#A52B1B]">
                  잠시 문제가 생겼어요
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#1B1C20]">
                  {errorState.message}
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (errorState.retrySlug) {
                        loadCandidatesForSlug(errorState.retrySlug);
                      } else {
                        fetchPositions();
                      }
                    }}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#D9432F] px-3.5 text-xs font-bold text-white hover:bg-[#BE3523]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    다시 시도
                  </button>
                  <button
                    type="button"
                    onClick={handleResetHome}
                    className="inline-flex min-h-[42px] items-center rounded-xl border border-[#D4C8B4] bg-white px-3.5 text-xs font-bold text-[#1B1C20]"
                  >
                    처음으로
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 불러오는 중 상태 */}
        {(loadingPositions || loadingCandidates) && (
          <div
            role="status"
            className="flex flex-col items-center justify-center rounded-2xl border border-[#E4DBC9] bg-white py-14 text-center"
          >
            <Loader2 className="h-8 w-8 animate-spin text-[#D9432F] mb-3" aria-hidden="true" />
            <p className="text-sm font-extrabold text-[#1B1C20]">
              {loadingCandidates
                ? '지원자 이력서와 순위를 정리하고 있어요...'
                : '채용 가능한 자리를 확인하고 있어요...'}
            </p>
          </div>
        )}

        {/* Step 1: 뽑을 자리 정하기 + 재방문 배너 */}
        {!loadingPositions && !loadingCandidates && step === 'position' && (
          <>
            {lastHire && (
              <ReturningBanner
                record={lastHire}
                currentRank={latestRankForSaved}
                currentWeekStart={weekStart || lastHire.weekStart}
                onKeepUsing={(rec) => {
                  setHiredRecord(rec);
                  setStep('complete');
                }}
                onPickAgain={(rec) => {
                  setRejectedIds([]);
                  setRejectionNotice(null);
                  loadCandidatesForSlug(rec.positionSlug);
                }}
              />
            )}
            <PositionPicker positions={positions} onSelectPosition={handleSelectPosition} />
          </>
        )}

        {/* Step 2: 지원자 명단 */}
        {!loadingCandidates && step === 'candidates' && candidatePayload && (
          <CandidateList
            payload={candidatePayload}
            rejectedIds={rejectedIds}
            rejectionNotice={rejectionNotice}
            onBack={handleResetHome}
            onStartInterview={(picked) => {
              setInterviewees(picked);
              setStep('interview');
            }}
            onOpenResume={(cand) => {
              setActiveResume(cand);
              setPreviousStep('candidates');
              setStep('resume');
            }}
          />
        )}

        {/* Step 3: 합동 면접실 */}
        {step === 'interview' && candidatePayload && (
          <InterviewRoom
            payload={candidatePayload}
            candidates={interviewees}
            onBack={() => setStep('candidates')}
            onOpenResume={(cand) => {
              setActiveResume(cand);
              setPreviousStep('interview');
              setStep('resume');
            }}
          />
        )}

        {/* Step 4: 지원자 이력서 */}
        {step === 'resume' && candidatePayload && activeResume && (
          <ResumeSheet
            payload={candidatePayload}
            candidate={activeResume}
            onBack={() => setStep(previousStep)}
            onConfirmHire={handleConfirmHire}
          />
        )}

        {/* Step 6: 채용 완료 임명장 */}
        {step === 'complete' && hiredRecord && (
          <HireComplete record={hiredRecord} onGoHome={handleResetHome} />
        )}
      </main>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="paper-sheet mx-auto min-h-screen max-w-[520px] p-10 text-center text-sm text-[#5C5F66]">
          오늘의 합격을 여는 중입니다...
        </div>
      }
    >
      <MainApp />
    </Suspense>
  );
}
