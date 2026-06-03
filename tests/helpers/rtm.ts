import { test, type TestInfo } from '@playwright/test';
import type { ImplStatus, RtmDimension } from './rtm-manifest';
import { getRequirement } from './rtm-manifest';

export const PASSWORD_VALID = 'SecurePass1!';

export function annotateRtm(testInfo: TestInfo, reqId: string, dimension: RtmDimension): void {
  testInfo.annotations.push({ type: 'rtm-id', description: reqId });
  testInfo.annotations.push({ type: 'rtm-dimension', description: dimension });
  const req = getRequirement(reqId);
  if (req) {
    testInfo.annotations.push({ type: 'rtm-title', description: req.title });
  }
}

/** Skip test when implementation status for this dimension is not testable. */
export function skipIfMissing(
  testInfo: TestInfo,
  reqId: string,
  dimension: RtmDimension,
  status: ImplStatus,
  reason: string,
): boolean {
  annotateRtm(testInfo, reqId, dimension);
  if (status === 'missing') {
    test.skip(true, `[${reqId}/${dimension}] ${reason}`);
    return true;
  }
  return false;
}

export function uniqueEmail(prefix: string): string {
  return `${prefix}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}@rtm-e2e.test`;
}
