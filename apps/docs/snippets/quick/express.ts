import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { imzokit } from '@imzokit/server/express';

const app = express();
// Login calls e-imzo-server: limit it per client IP.
app.use('/api', rateLimit({ windowMs: 60_000, limit: 30 }));
// /frontend/* proxy, /api/auth/login, /api/auth/mobile, /api/documents/verify, /api/health
app.use(
  imzokit({
    server: 'http://e-imzo-server:8080',
    host: 'example.uz',
    onLogin: (user, req: express.Request) => {
      req.session.user = user; // { name, pinfl, tin, organization, organizationTin, title }
    },
  }),
);
