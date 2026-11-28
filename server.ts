import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { handleCoachRequest } from './api/coach.ts';
import { handleCodeRequestsApi } from './api/code-requests.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/coach', (_req, res) => {
    const configured = Boolean(process.env.GEMINI_API_KEY?.trim());
    res.json({
      ok: true,
      configured,
      model: 'gemini-4-hydrogen',
    });
  });

  app.post('/api/coach', async (req, res) => {
    const result = await handleCoachRequest(req.body ?? {});
    res.status(result.status).json(result.payload);
  });

  app.get('/api/code-requests', (_req, res) => {
    const result = handleCodeRequestsApi('GET');
    res.status(result.status).json(result.payload);
  });

  app.post('/api/code-requests', (req, res) => {
    const result = handleCodeRequestsApi('POST', req.body ?? {});
    res.status(result.status).json(result.payload);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RutinPro server running on http://localhost:${PORT}`);
  });
}

startServer();
