import express from 'express';
import { imzokit } from '@imzokit/server/express';

const app = express();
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
