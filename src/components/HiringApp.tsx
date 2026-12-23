'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CandidateList } from '@/components/CandidateList';
import { HeaderStamp } from '@/components/HeaderStamp';
import { HireComplete } from '@/components/HireComplete';
import { WhyInterview } from '@/components/HomeNotes';
import { InterviewRoom } from '@/components/InterviewRoom';
import { LoadingPanel } from '@/components/LoadingPanel';
import { PositionPicker } from '@/components/PositionPicker';
import { ResumeSheet } from '@/components/ResumeSheet';
import { ReturningBanner } from '@/components/ReturningBanner';
import { UnavailableNotice } from '@/components/UnavailableNotice';
import { decodeApprovalDecision } from '@/lib/approval';
import type { PositionsData } from '@/lib/page-data';
import { candidatePath, positionPath } from '@/lib/paths';
import { loadHireRecords, saveHireRecord } from '@/lib/storage';
import type { WeeklyFindings } from '@/lib/weekly-findings';
import type {
  CandidateListPayload,
  CandidateProfile,
  HireRecord,
} from '@/types/hr';

type Step = 'position' | 'candidates' | 'interview' | 'resume' | 'complete';

/** 뒤로 가기로 돌아올 수 있게 방문 기록에 남기는 단계 */
interface View {
  step: Step;
  candidate: CandidateProfile | null;
}

interface HiringAppProps {
  /** 첫 화면으로 열 때 */
  home?: PositionsData;
  featured?: CandidateListPayload | null;
  /** 이번 주 여러 자리의 탈락 면접 결과 */
  findings?: WeeklyFindings | null;
  /** 자리 주소로 열 때. initialCandidate가 있으면 이력서부터 보여 줍니다. */
  payload?: CandidateListPayload;
  initialCandidate?: CandidateProfile;
  /** 주소로 받은 탈락 면접 조건 */
  conditions?: { questions: string[]; excluded: string[]; week?: string; winner?: string };
}

/** 채용 과정 전체. 첫 화면, 자리, 이력서 주소가 같은 화면을 서로 다른 단계에서 시작합니다. */
export function HiringApp({ home, featured, findings, payload, initialCandidate, conditions }: HiringAppProps) {
  const router = useRouter();
  const [opening, startOpening] = useTransition();
  const firstStep: Step = initialCandidate ? 'resume' : payload ? 'candidates' : 'position';
  const [step, setStep] = useState<Step>(firstStep);
  const [previousStep, setPreviousStep] = useState<Step>('candidates');

  const [candidatePayload, setCandidatePayload] = useState<CandidateListPayload | null>(payload ?? null);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [errorState, setErrorState] = useState<{ message: string; retrySlug?: string } | null>(null);

  const [interviewees, setInterviewees] = useState<CandidateProfile[]>([]);
  const [startBlind, setStartBlind] = useState(false);
  const [firstQuestion, setFirstQuestion] = useState<string | undefined>(undefined);
  const [chosenQuestions, setChosenQuestions] = useState<string[]>([]);
  const [activeResume, setActiveResume] = useState<CandidateProfile | null>(initialCandidate ?? null);
  const [hiredRecord, setHiredRecord] = useState<HireRecord | null>(null);

  const [rejectedIds, setRejectedIds] = useState<string[]>([]);
  const [rejectionNotice, setRejectionNotice] = useState<string | null>(null);

  const [savedRecords, setSavedRecords] = useState<HireRecord[]>([]);
  const [latestRankForSaved, setLatestRankForSaved] = useState<number | null>(null);

  /** 단계를 옮기고 방문 기록에 남깁니다. 주소를 주면 주소창도 바꿔, 그 화면을 그대로 공유할 수 있습니다. */
  function go(next: Step, candidate: CandidateProfile | null = null, path?: string) {
    setStep(next);
    if (candidate) setActiveResume(candidate);
    window.history.pushState({ view: { step: next, candidate } satisfies View }, '', path);
    window.scrollTo(0, 0);
  }

  // 휴대폰의 뒤로 가기로 앱이 닫히지 않고 바로 앞 단계로 돌아갑니다.
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const view = (e.state?.view ?? { step: firstStep, candidate: initialCandidate ?? null }) as View;
      setStep(view.step);
      if (view.candidate) setActiveResume(view.candidate);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [firstStep, initialCandidate]);

  // 1) 브라우저에 저장된 채용 기록
  useEffect(() => {
    if (home) setSavedRecords(loadHireRecords());
  }, [home]);

  // 실제 데이터 화면에는 지어낸 예시 채용 기록을 섞지 않습니다.
  const lastHire = home && savedRecords.find((r) => home.mode === 'demo' || r.mode === 'live');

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
    async (slug: string, simulateError?: string | null) => {
      setLoadingCandidates(true);
      setErrorState(null);
      try {
        const qs = new URLSearchParams({ slug });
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
        const loaded = data as CandidateListPayload;
        setCandidatePayload(loaded);
        setStep('candidates');
        return loaded;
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
    const decisionToken = new URLSearchParams(window.location.search).get('decision');
    if (!decisionToken) return;

    const decoded = decodeApprovalDecision(decisionToken);
    if (!decoded.ok) {
      setErrorState({ message: decoded.error });
      return;
    }

    const dec = decoded.data;
    loadCandidatesForSlug(dec.positionSlug).then((loaded) => {
      if (!loaded) return;
      const cand = loaded.candidates.find((c) => c.id === dec.candidateId);
      if (dec.approved && cand) {
        const record: HireRecord = {
          // 같은 결재 링크를 다시 열어도 같은 기록이 되도록 결재 내용으로 id를 만듭니다.
          id: `approval-${loaded.position.slug}-${cand.id}-${loaded.weekStart}`,
          hiredAt: new Date().toISOString(),
          weekStart: loaded.weekStart,
          positionSlug: loaded.position.slug,
          kind: loaded.position.kind,
          groupLabel: loaded.position.groupLabel,
          situationLabel: loaded.position.situationLabel,
          candidateId: cand.id,
          candidateName: cand.name,
          candidateSlug: cand.slug,
          rankAtHire: cand.rank,
          reason: `가족·친구 결재 승인으로 최종 확정! (${cand.summaryReason})`,
          mode: loaded.mode,
          categoryKey: loaded.position.categoryKey,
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
  }, [loadCandidatesForSlug]);

  // 막혔을 때 화면 확인용: /?simulateError=429 | 503 | empty | slow
  useEffect(() => {
    const sim = new URLSearchParams(window.location.search).get('simulateError');
    if (sim === '429' || sim === '503' || sim === 'empty' || sim === 'slow') {
      // 실제 데이터가 있으면 실제 자리로, 키가 없으면 예시 자리로 확인합니다.
      loadCandidatesForSlug(home?.mode === 'live' ? 'places-dining--seoul-seongdong' : 'dinner-for-two--seongsu', sim);
    }
  }, [loadCandidatesForSlug, home?.mode]);

  function openPosition(slug: string) {
    setErrorState(null);
    startOpening(() => router.push(positionPath(slug)));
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
      candidateSlug: candidate.slug,
      rankAtHire: candidate.rank,
      reason,
      mode: candidatePayload.mode,
      categoryKey: candidatePayload.position.categoryKey,
      ...(chosenQuestions.length ? { conditions: chosenQuestions } : {}),
    };
    setSavedRecords(saveHireRecord(record));
    setHiredRecord(record);
    go('complete');
  }

  function handleResetHome() {
    setErrorState(null);
    if (!home) startOpening(() => router.push('/'));
    else if (step !== 'position') go('position', null, '/');
  }

  const openResume = (from: Step) => (cand: CandidateProfile) => {
    if (!candidatePayload) return;
    setPreviousStep(from);
    go('resume', cand, candidatePath(candidatePayload.position.slug, cand));
  };
  const loading = opening || loadingCandidates;
  const shown = step === 'position' || !candidatePayload ? home : candidatePayload;

  return (
    <div className="paper-sheet mx-auto flex min-h-screen max-w-[520px] flex-col shadow-xl">
      <HeaderStamp
        mode={shown?.mode}
        weekStart={shown?.weekStart}
        stale={step !== 'position' && candidatePayload?.stale}
        questionSlug={step === 'position' ? featured?.position.slug : candidatePayload?.position.slug}
        onResetHome={handleResetHome}
      />

      <main className="flex-1 px-5 pt-6 pb-10">
        {/* 오류나 한도 초과: 이유와 다시 시도 (화면이 멈추지 않음) */}
        {errorState ? (
          <UnavailableNotice
            message={errorState.message}
            onRetry={errorState.retrySlug ? () => loadCandidatesForSlug(errorState.retrySlug as string) : undefined}
            onHome={handleResetHome}
          />
        ) : (
          home?.error &&
          step === 'position' && <UnavailableNotice message={`${home.error} 그동안은 지어낸 예시 자리를 보여 드려요.`} />
        )}

        {loading && <LoadingPanel message="지원자 이력서와 순위를 정리하고 있어요" />}

        {/* Step 1: 뽑을 자리 정하기 + 재방문 배너 */}
        {!loading && step === 'position' && home && (
          <>
            {lastHire && (
              <ReturningBanner
                record={lastHire}
                currentRank={latestRankForSaved}
                currentWeekStart={home.weekStart || lastHire.weekStart}
                onKeepUsing={(rec) => {
                  setHiredRecord(rec);
                  go('complete');
                }}
                onPickAgain={(rec) => openPosition(rec.positionSlug)}
              />
            )}
            <PositionPicker
              positions={home.positions}
              featured={featured}
              findings={findings}
              live={home.mode === 'live'}
              onSelectPosition={(pos) => openPosition(pos.slug)}
              onOpenFeatured={featured ? () => openPosition(featured.position.slug) : undefined}
            />
            <WhyInterview />
          </>
        )}

        {/* Step 2: 지원자 명단 */}
        {!loading && step === 'candidates' && candidatePayload && (
          <CandidateList
            payload={candidatePayload}
            rejectedIds={rejectedIds}
            rejectionNotice={rejectionNotice}
            conditions={conditions}
            onQuestionsChange={setChosenQuestions}
            onBack={handleResetHome}
            onStartInterview={(picked, question, blind) => {
              setInterviewees(picked);
              setFirstQuestion(question);
              setStartBlind(Boolean(blind));
              go('interview');
            }}
            onOpenResume={openResume('candidates')}
          />
        )}

        {/* Step 3: 합동 면접실 */}
        {!loading && step === 'interview' && candidatePayload && (
          <InterviewRoom
            payload={candidatePayload}
            candidates={interviewees}
            firstQuestion={firstQuestion}
            startBlind={startBlind}
            onFirstAsked={() => setFirstQuestion(undefined)}
            onBack={() => go('candidates')}
            onOpenResume={openResume('interview')}
          />
        )}

        {/* Step 4: 지원자 이력서 */}
        {!loading && step === 'resume' && candidatePayload && activeResume && (
          <ResumeSheet
            payload={candidatePayload}
            candidate={activeResume}
            onBack={() => go(previousStep, null, positionPath(candidatePayload.position.slug))}
            onConfirmHire={handleConfirmHire}
          />
        )}

        {/* Step 6: 채용 완료 임명장 */}
        {!loading && step === 'complete' && hiredRecord && (
          <HireComplete record={hiredRecord} onGoHome={handleResetHome} />
        )}
      </main>
    </div>
  );
}
