import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { getClientIp } from '../helpers';
import { assertRateLimit, CHECK_EMAIL_IP_RATE_LIMIT, CHECK_EMAIL_ACCOUNT_RATE_LIMIT } from '../rateLimit';

export const authRouter = Router();

// Public liveness probe.
authRouter.get('/healthz', (_req: Request, res: Response) => {
  res.set('Cache-Control', 'no-store');
  res.json({
    status: 'ok',
    service: 'actorology-api',
    region: 'asia-northeast3',
    revision: process.env.K_REVISION || 'local',
  });
});

async function handleCheckEmail(req: Request, res: Response, next: NextFunction) {
  const email = typeof req.body?.email === 'string' ? req.body.email : '';
  if (!email || !email.includes('@')) {
    res.status(400).json({ error_code: '400', message: 'Email is required' });
    return;
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    await assertRateLimit('check_email_ip', getClientIp(req), CHECK_EMAIL_IP_RATE_LIMIT);
    await assertRateLimit('check_email_account', normalizedEmail, CHECK_EMAIL_ACCOUNT_RATE_LIMIT);
    res.json({ accepted: true });
  } catch (error: unknown) {
    if ((error as Error & { status?: number }).status === 429) {
      next(error as Error);
      return;
    }

    console.error('Error checking email registration status:', error);
    next(error as Error);
  }
}

authRouter.post('/auth/check-email', handleCheckEmail);
authRouter.post('/api/auth/check-email', handleCheckEmail);
