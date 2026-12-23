import { defineConfig } from 'vitest/config';
import path from 'node:path';

// 집계 스크립트(scripts/*.run.ts)를 앱과 같은 TypeScript 규칙(src/lib)으로 돌리기 위한 설정입니다. 테스트가 아닙니다.
export default defineConfig({
  test: { environment: 'node', include: ['scripts/*.run.ts'], testTimeout: 60 * 60 * 1000 },
  resolve: { alias: { '@': path.resolve(__dirname, '..', 'src') } },
});
