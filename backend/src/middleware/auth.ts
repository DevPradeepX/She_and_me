import { Request, Response, NextFunction } from 'express';

export function requireSecret(req: Request, res: Response, next: NextFunction): void {
  const expectedSecret = (process.env.ALBUM_SECRET || 'meripurnima').trim().toLowerCase();
  const headerSecret = (req.headers['x-album-secret'] as string || '').trim().toLowerCase();
  const querySecret = (req.query.secret as string || '').trim().toLowerCase();
  const headerExpiresAt = Number(req.headers['x-album-session-expires-at'] || 0);
  const queryExpiresAt = Number(req.query.expiresAt || 0);
  const expiresAt = headerExpiresAt || queryExpiresAt;

  if (
    (headerSecret === expectedSecret || querySecret === expectedSecret) &&
    expiresAt > 0 &&
    expiresAt > Date.now() &&
    expiresAt <= Date.now() + 65_000
  ) {
    next();
    return;
  }

  res.status(401).json({ error: 'Unauthorized: Login session has expired' });
}
