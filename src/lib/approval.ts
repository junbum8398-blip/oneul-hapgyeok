/**
 * approval.ts
 * 데이터베이스 없이 URL 링크로 결재 요청서와 결재 결과(승인/반려)를 주고받기 위한
 * Base64url 인코딩/디코딩 및 엄격한 런타임 검증 모듈.
 * 개인정보를 포함하지 않으며, 링크에서 읽은 모든 값은 타입·길이·허용값을 검증합니다.
 */

import type {
  ApprovalDecisionPayload,
  ApprovalRequestPayload,
  CandidateTrait,
  RejectionReason,
} from '@/types/hr';

export const REJECTION_REASONS: RejectionReason[] = [
  '예산이 조금 부담돼요',
  '분위기나 조건이 안 맞아요',
  '다른 지원자도 보고 싶어요',
  '오늘은 다른 메뉴/종류가 끌려요',
];

const VALID_TRAITS = new Set<CandidateTrait>([
  '가장 많은 AI가 추천',
  '순위가 가장 안 흔들림',
  '이번 주에 새로 등장',
  '한 AI만 추천',
]);

const VALID_REASONS = new Set<string>(REJECTION_REASONS);
const MAX_TOKEN_LENGTH = 4000;

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  const b64 =
    typeof btoa === 'function' ? btoa(binary) : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(token: string): string {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (token.length % 4)) % 4);
  if (typeof atob === 'function') {
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(padded, 'base64').toString('utf-8');
}

function isSafeString(v: unknown, min = 1, max = 120): v is string {
  return typeof v === 'string' && v.trim().length >= min && v.length <= max;
}

export function encodeApprovalPayload(
  payload: ApprovalRequestPayload | ApprovalDecisionPayload
): string {
  return toBase64Url(JSON.stringify(payload));
}

export function decodeApprovalRequest(
  token: string | null | undefined
): { ok: true; data: ApprovalRequestPayload } | { ok: false; error: string } {
  if (!token || typeof token !== 'string' || token.length > MAX_TOKEN_LENGTH) {
    return { ok: false, error: '결재 링크가 비어 있거나 올바르지 않습니다.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(fromBase64Url(token));
  } catch {
    return { ok: false, error: '결재 링크 형식이 손상되었습니다.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: '결재 서류 데이터를 읽을 수 없습니다.' };
  }

  const p = parsed as Record<string, unknown>;
  if (p.v !== 1 || p.type !== 'request') {
    return { ok: false, error: '지원하지 않는 결재 서류 형식입니다.' };
  }
  if (p.kind !== 'restaurant' && p.kind !== 'product' && p.kind !== 'other') {
    return { ok: false, error: '채용 분야 정보가 올바르지 않습니다.' };
  }
  if (p.mode !== 'live' && p.mode !== 'demo') {
    return { ok: false, error: '데이터 모드 정보가 올바르지 않습니다.' };
  }
  if (
    !isSafeString(p.positionSlug, 1, 120) ||
    !isSafeString(p.groupLabel, 1, 60) ||
    !isSafeString(p.situationLabel, 1, 80) ||
    !isSafeString(p.weekStart, 8, 20) ||
    !isSafeString(p.candidateId, 1, 80) ||
    !isSafeString(p.candidateName, 1, 80) ||
    !isSafeString(p.summaryReason, 1, 220)
  ) {
    return { ok: false, error: '결재 서류의 필수 항목이 누락되었거나 길이가 초과되었습니다.' };
  }

  if (
    typeof p.rank !== 'number' ||
    !Number.isInteger(p.rank) ||
    p.rank < 1 ||
    p.rank > 50 ||
    typeof p.aiCount !== 'number' ||
    !Number.isInteger(p.aiCount) ||
    p.aiCount < 1 ||
    p.aiCount > 20 ||
    typeof p.totalAiCount !== 'number' ||
    !Number.isInteger(p.totalAiCount) ||
    p.totalAiCount < p.aiCount ||
    p.totalAiCount > 20
  ) {
    return { ok: false, error: '순위 또는 추천 AI 수 값이 유효하지 않습니다.' };
  }

  if (
    !Array.isArray(p.recommendedModels) ||
    p.recommendedModels.length === 0 ||
    p.recommendedModels.length > 20 ||
    !p.recommendedModels.every((m) => isSafeString(m, 1, 40))
  ) {
    return { ok: false, error: '추천 AI 목록이 올바르지 않습니다.' };
  }

  const traits: CandidateTrait[] = Array.isArray(p.traits)
    ? p.traits.filter((t): t is CandidateTrait => typeof t === 'string' && VALID_TRAITS.has(t as CandidateTrait))
    : [];

  return {
    ok: true,
    data: {
      v: 1,
      type: 'request',
      positionSlug: p.positionSlug.trim(),
      kind: p.kind,
      groupLabel: p.groupLabel.trim(),
      situationLabel: p.situationLabel.trim(),
      weekStart: p.weekStart.trim(),
      mode: p.mode,
      candidateId: p.candidateId.trim(),
      candidateName: p.candidateName.trim(),
      rank: p.rank,
      aiCount: p.aiCount,
      totalAiCount: p.totalAiCount,
      recommendedModels: (p.recommendedModels as string[]).map((m) => m.trim()),
      summaryReason: p.summaryReason.trim(),
      traits,
    },
  };
}

export function decodeApprovalDecision(
  token: string | null | undefined
): { ok: true; data: ApprovalDecisionPayload } | { ok: false; error: string } {
  if (!token || typeof token !== 'string' || token.length > MAX_TOKEN_LENGTH) {
    return { ok: false, error: '결재 회신 링크가 비어 있거나 올바르지 않습니다.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(fromBase64Url(token));
  } catch {
    return { ok: false, error: '결재 회신 링크 형식이 손상되었습니다.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: '결재 결과를 읽을 수 없습니다.' };
  }

  const p = parsed as Record<string, unknown>;
  if (p.v !== 1 || p.type !== 'decision') {
    return { ok: false, error: '지원하지 않는 결재 회신 형식입니다.' };
  }
  if (
    !isSafeString(p.positionSlug, 1, 120) ||
    !isSafeString(p.candidateId, 1, 80) ||
    !isSafeString(p.candidateName, 1, 80) ||
    typeof p.approved !== 'boolean'
  ) {
    return { ok: false, error: '결재 결과의 필수 값이 올바르지 않습니다.' };
  }

  if (!p.approved) {
    if (typeof p.reason !== 'string' || !VALID_REASONS.has(p.reason)) {
      return { ok: false, error: '반려 사유가 올바르지 않습니다.' };
    }
  }

  return {
    ok: true,
    data: {
      v: 1,
      type: 'decision',
      positionSlug: p.positionSlug.trim(),
      candidateId: p.candidateId.trim(),
      candidateName: p.candidateName.trim(),
      approved: p.approved,
      reason: !p.approved ? (p.reason as RejectionReason) : undefined,
    },
  };
}
