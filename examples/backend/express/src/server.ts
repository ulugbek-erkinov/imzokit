import { imzokit } from '@imzokit/server/express';
import express from 'express';
import { rateLimit } from 'express-rate-limit';

const IMZO_SERVER_URL = process.env.IMZO_SERVER_URL ?? 'http://127.0.0.1:8080';
const IMZO_HOST = process.env.IMZO_HOST ?? 'localhost';
const PORT = Number(process.env.PORT ?? 3000);
const RATE_LIMIT = Number(process.env.RATE_LIMIT_PER_MINUTE ?? 30);

const app = express();
// Behind nginx/Caddy, req.ip comes from X-Forwarded-For. Trust only your own proxy:
// 'loopback' on one machine, 'uniquelocal' when the proxy is another container.
app.set('trust proxy', process.env.TRUST_PROXY ?? 'loopback');

// Login and verification call e-imzo-server: limit them per client IP. The mobile status
// polling under /frontend is left out on purpose (a phone session polls every 1-3 s).
app.use(
  '/api',
  rateLimit({
    windowMs: 60_000,
    limit: RATE_LIMIT,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
  }),
);

// Every E-IMZO route: /frontend/* proxy, /api/auth/login, /api/auth/mobile,
// /api/documents/verify, /api/health.
app.use(
  imzokit({
    server: IMZO_SERVER_URL,
    host: IMZO_HOST,
    onLogin: (user) => {
      // Create your session here, e.g. req.session.user = user (express-session).
      console.log(`Signed in: ${user.name} (${user.pinfl})`);
      return undefined;
    },
  }),
);

app.listen(PORT, () => {
  console.log(`Express example on http://localhost:${PORT} → e-imzo-server ${IMZO_SERVER_URL}`);
});
