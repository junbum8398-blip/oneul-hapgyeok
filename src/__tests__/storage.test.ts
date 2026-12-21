import { afterEach, expect, it, vi } from 'vitest';
import { loadHireRecords, SAMPLE_DEMO_HIRE_RECORD } from '@/lib/storage';

afterEach(() => vi.unstubAllGlobals());

function stubStorage(initial: Record<string, string>) {
  const data = new Map(Object.entries(initial));
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    },
  });
  return data;
}

const saved = (id: string) => JSON.stringify([{ ...SAMPLE_DEMO_HIRE_RECORD, id, isDemoSample: false }]);

it('예전 이름으로 저장된 채용 기록을 새 이름으로 옮긴다', () => {
  const data = stubStorage({ urijip_hr_records_v1: saved('old') });
  expect(loadHireRecords()[0].id).toBe('old');
  expect([...data.keys()]).toEqual(['oneul_hapgyeok_records_v1']);
});

it('새 이름의 기록이 이미 있으면 덮어쓰지 않는다', () => {
  stubStorage({ urijip_hr_records_v1: saved('old'), oneul_hapgyeok_records_v1: saved('new') });
  expect(loadHireRecords()[0].id).toBe('new');
});
