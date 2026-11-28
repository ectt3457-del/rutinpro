export interface StoredCodeRequest {
  id: string;
  requesterName: string;
  requesterEmail: string;
  plan: 'pro' | 'plus';
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
  resolvedAt: number | null;
  generatedCode: string | null;
}

const requestStore = new Map<string, StoredCodeRequest>();

export function handleCodeRequestsApi(
  method: string,
  body?: Record<string, unknown>
): { status: number; payload: Record<string, unknown> } {
  if (method === 'GET') {
    const requests = Array.from(requestStore.values()).sort((a, b) => b.createdAt - a.createdAt);
    return {
      status: 200,
      payload: { ok: true, requests },
    };
  }

  if (method !== 'POST') {
    return {
      status: 405,
      payload: { ok: false, error: 'Yalnızca GET ve POST desteklenir.' },
    };
  }

  const action = String(body?.action ?? '');

  if (action === 'create') {
    const reqObj = (body?.request ?? body) as Partial<StoredCodeRequest>;
    const id = String(reqObj.id || `req_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
    const entry: StoredCodeRequest = {
      id,
      requesterName: String(reqObj.requesterName || 'Kullanıcı'),
      requesterEmail: String(reqObj.requesterEmail || ''),
      plan: reqObj.plan === 'plus' ? 'plus' : 'pro',
      status: 'pending',
      createdAt: Number(reqObj.createdAt) || Date.now(),
      resolvedAt: null,
      generatedCode: null,
    };
    requestStore.set(id, entry);
    return { status: 200, payload: { ok: true, request: entry } };
  }

  if (action === 'approve') {
    const id = String(body?.id ?? '');
    const generatedCode = String(body?.generatedCode ?? '');
    if (!id || !generatedCode) {
      return { status: 400, payload: { ok: false, error: 'id ve generatedCode gerekli.' } };
    }
    const existing = requestStore.get(id);
    if (existing) {
      const updated: StoredCodeRequest = {
        ...existing,
        status: 'approved',
        resolvedAt: Date.now(),
        generatedCode,
      };
      requestStore.set(id, updated);
      return { status: 200, payload: { ok: true, request: updated } };
    }
    const fallback: StoredCodeRequest = {
      id,
      requesterName: String(body?.requesterName ?? 'Kullanıcı'),
      requesterEmail: String(body?.requesterEmail ?? ''),
      plan: body?.plan === 'plus' ? 'plus' : 'pro',
      status: 'approved',
      createdAt: Date.now(),
      resolvedAt: Date.now(),
      generatedCode,
    };
    requestStore.set(id, fallback);
    return { status: 200, payload: { ok: true, request: fallback } };
  }

  if (action === 'reject') {
    const id = String(body?.id ?? '');
    if (!id) {
      return { status: 400, payload: { ok: false, error: 'id gerekli.' } };
    }
    const existing = requestStore.get(id);
    if (existing) {
      const updated: StoredCodeRequest = {
        ...existing,
        status: 'rejected',
        resolvedAt: Date.now(),
        generatedCode: null,
      };
      requestStore.set(id, updated);
      return { status: 200, payload: { ok: true, request: updated } };
    }
    return { status: 200, payload: { ok: true } };
  }

  return { status: 400, payload: { ok: false, error: 'Geçersiz işlem.' } };
}

interface VercelReqLike {
  method?: string;
  body?: unknown;
}

interface VercelResLike {
  status: (code: number) => VercelResLike;
  json: (data: unknown) => void;
}

export default function handler(req: VercelReqLike, res: VercelResLike) {
  const parsedBody =
    typeof req.body === 'string'
      ? (JSON.parse(req.body) as Record<string, unknown>)
      : ((req.body ?? {}) as Record<string, unknown>);
  const result = handleCodeRequestsApi(req.method ?? 'GET', parsedBody);
  return res.status(result.status).json(result.payload);
}
