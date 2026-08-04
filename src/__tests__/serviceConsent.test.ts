import { describe, expect, it } from 'vitest';
import {
  REQUIRED_SERVICE_CONSENT_VERSION,
  validateRequiredServiceConsent,
} from '../../functions/src/serviceConsent';

const validConsent = {
  consentType: 'daily_check_privacy',
  consentVersion: REQUIRED_SERVICE_CONSENT_VERSION,
  accepted: true,
  acceptedAt: '2026-08-04T00:00:00.000Z',
};

describe('service consent validation', () => {
  it('requires a consent document', () => {
    expect(validateRequiredServiceConsent(null)).toBe('CONSENT_REQUIRED');
  });

  it('rejects the wrong consent version', () => {
    expect(validateRequiredServiceConsent({ ...validConsent, consentVersion: 'v0' }))
      .toBe('CONSENT_VERSION_MISMATCH');
  });

  it('rejects invalid or revoked consent', () => {
    expect(validateRequiredServiceConsent({ ...validConsent, acceptedAt: 'not-a-date' }))
      .toBe('CONSENT_INVALID');
    expect(validateRequiredServiceConsent({ ...validConsent, revoked: true }))
      .toBe('CONSENT_INVALID');
  });

  it('accepts the repository v1 consent shape', () => {
    expect(validateRequiredServiceConsent(validConsent)).toBeNull();
  });
});
