/**
 * storage.ts
 * 브라우저 localStorage에 채용 기록을 저장/조회합니다 (로그인 없음).
 * 저장된 기록이 없으면 '체험용 예시 기록' 1건을 돌려주며, 이 기록은 예시 데이터 모드에서만 보여 줍니다.
 */

import type { HireRecord } from '@/types/hr';

const STORAGE_KEY = 'oneul_hapgyeok_records_v1';
/** 앱 이름을 바꾸기 전에 쓰던 저장 이름. 남아 있으면 새 이름으로 한 번만 옮깁니다. */
const OLD_STORAGE_KEY = 'urijip_hr_records_v1';

function moveOldRecords() {
  const old = window.localStorage.getItem(OLD_STORAGE_KEY);
  if (old === null) return;
  if (window.localStorage.getItem(STORAGE_KEY) === null) window.localStorage.setItem(STORAGE_KEY, old);
  window.localStorage.removeItem(OLD_STORAGE_KEY);
}

export const SAMPLE_DEMO_HIRE_RECORD: HireRecord = {
  id: 'sample-demo-record-1',
  isDemoSample: true,
  hiredAt: '2026-12-13T18:30:00+09:00',
  weekStart: '2026-12-13',
  positionSlug: 'dinner-for-two--seongsu',
  kind: 'restaurant',
  groupLabel: '성수동',
  situationLabel: '둘이 먹을 저녁',
  candidateId: 'ent-ss-3',
  candidateName: '숙성 그릴 D',
  rankAtHire: 2,
  reason: '체험용 예시 기록: 지난주 2위로 뽑아 둔 식당입니다. 이번 주 순위 변동을 확인해 보세요.',
  mode: 'demo',
};

export function loadHireRecords(): HireRecord[] {
  if (typeof window === 'undefined') return [SAMPLE_DEMO_HIRE_RECORD];
  try {
    moveOldRecords();
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [SAMPLE_DEMO_HIRE_RECORD];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [SAMPLE_DEMO_HIRE_RECORD];
    }
    return parsed as HireRecord[];
  } catch {
    return [SAMPLE_DEMO_HIRE_RECORD];
  }
}

export function saveHireRecord(record: HireRecord): HireRecord[] {
  const existing = loadHireRecords().filter((r) => !r.isDemoSample && r.id !== record.id);
  const next = [record, ...existing].slice(0, 10);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota error
    }
  }
  return next;
}

export function removeHireRecord(id: string): HireRecord[] {
  const next = loadHireRecords().filter((r) => r.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}
