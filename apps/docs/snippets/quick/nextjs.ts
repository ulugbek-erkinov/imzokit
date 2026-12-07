// lib/imzo.ts
import { createImzoApp } from '@imzokit/server';

export const imzo = createImzoApp({
  server: process.env.IMZO_SERVER_URL!,
  host: process.env.IMZO_HOST!,
});

// app/frontend/[...path]/route.ts and app/api/[...path]/route.ts
const handle = async (request: Request) =>
  (await imzo.fetch(request)) ?? new Response(null, { status: 404 });
export { handle as GET, handle as POST };
