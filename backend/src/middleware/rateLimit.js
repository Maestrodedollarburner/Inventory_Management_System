import rateLimit from 'express-rate-limit';

const isDev = process.env.NODE_ENV !== 'production';

/** Stricter limit only for login/register — not the whole API */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 100 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please wait a few minutes and try again.' },
  skipSuccessfulRequests: true,
});

/** General API limit — generous in development */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 10000 : 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please try again shortly.' },
  skip: (req) =>
    isDev &&
    (req.ip === '::1' || req.ip === '127.0.0.1' || req.ip === '::ffff:127.0.0.1'),
});
