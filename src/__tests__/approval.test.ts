import { describe, expect, it } from 'vitest';
import {
  decodeApprovalDecision,
  decodeApprovalRequest,
  encodeApprovalPayload,
} from '@/lib/approval';
import type { ApprovalDecisionPayload, ApprovalRequestPayload } from '@/types/hr';

describe('approval.ts - 결재 링크 인코딩/디코딩 및 검증', () => {
  const validReq: ApprovalRequestPayload = {
    v: 1,
    type: 'request',
    positionSlug: 'dinner-for-two--seongsu',
    kind: 'restaurant',
    groupLabel: '성수동',
    situationLabel: '둘이 먹을 저녁',
    weekStart: '2026-12-20',
    mode: 'demo',
    candidateId: 'ent-ss-1',
    candidateName: '파스타 하우스 B',
    rank: 1,
    aiCount: 6,
    totalAiCount: 6,
    recommendedModels: ['ChatGPT', 'Gemini', 'Claude'],
    summaryReason: '트러플 크림 생면 파스타와 조용한 2인 테이블이 강점입니다.',
    traits: ['가장 많은 AI가 추천'],
  };

  it('결재 요청 링크를 정상적으로 인코딩·디코딩한다', () => {
    const token = encodeApprovalPayload(validReq);
    const decoded = decodeApprovalRequest(token);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.data.candidateName).toBe('파스타 하우스 B');
      expect(decoded.data.rank).toBe(1);
    }
  });

  it('손상되거나 변조된 결재 요청 토큰을 거부한다', () => {
    expect(decodeApprovalRequest('not-valid-base64!!!').ok).toBe(false);
    const badRank = encodeApprovalPayload({ ...validReq, rank: -3 });
    expect(decodeApprovalRequest(badRank).ok).toBe(false);
  });

  it('결재 승인·반려 회신 링크를 검증한다', () => {
    const approved: ApprovalDecisionPayload = {
      v: 1,
      type: 'decision',
      positionSlug: 'dinner-for-two--seongsu',
      candidateId: 'ent-ss-1',
      candidateName: '파스타 하우스 B',
      approved: true,
    };
    const dec1 = decodeApprovalDecision(encodeApprovalPayload(approved));
    expect(dec1.ok).toBe(true);
    if (dec1.ok) expect(dec1.data.approved).toBe(true);

    const rejected: ApprovalDecisionPayload = {
      v: 1,
      type: 'decision',
      positionSlug: 'dinner-for-two--seongsu',
      candidateId: 'ent-ss-1',
      candidateName: '파스타 하우스 B',
      approved: false,
      reason: '예산이 조금 부담돼요',
    };
    const dec2 = decodeApprovalDecision(encodeApprovalPayload(rejected));
    expect(dec2.ok).toBe(true);
    if (dec2.ok) {
      expect(dec2.data.approved).toBe(false);
      expect(dec2.data.reason).toBe('예산이 조금 부담돼요');
    }

    // 허용되지 않은 임의 반려 사유는 거부
    const badReject = encodeApprovalPayload({
      ...rejected,
      reason: '임의로 넣은 검증 안 된 사유' as ApprovalDecisionPayload['reason'],
    });
    expect(decodeApprovalDecision(badReject).ok).toBe(false);
  });
});
