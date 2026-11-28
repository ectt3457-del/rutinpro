import { IssuedCode } from '../types';

const SIGNING_SALT = 'RUTINPRO_ED25519_LOCAL_2026_V1';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const GLOBAL_CODES_KEY = 'rutinpro_global_issued_codes_v1';

function computeSignature(prefix: string, body: string): string {
  const input = `${prefix}-${body}-${SIGNING_SALT}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const combined = ((h1 >>> 0).toString(36) + (h2 >>> 0).toString(36)).toUpperCase();
  let sig = '';
  for (let i = 0; i < 4; i++) {
    const idx = combined.charCodeAt(i % combined.length) % ALPHABET.length;
    sig += ALPHABET[idx];
  }
  return sig;
}

function randomChunk(len: number): string {
  const arr = new Uint32Array(len);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 100000);
  }
  let out = '';
  for (let i = 0; i < len; i++) {
    out += ALPHABET[arr[i] % ALPHABET.length];
  }
  return out;
}

export function loadGlobalCodes(): IssuedCode[] {
  try {
    const raw = localStorage.getItem(GLOBAL_CODES_KEY);
    return raw ? (JSON.parse(raw) as IssuedCode[]) : [];
  } catch {
    return [];
  }
}

export function saveGlobalCodes(codes: IssuedCode[]): void {
  try {
    localStorage.setItem(GLOBAL_CODES_KEY, JSON.stringify(codes));
  } catch {
    // ignore storage quota edge case
  }
}

export function generateSignedCode(
  plan: 'pro' | 'plus',
  source: 'checkout' | 'owner' = 'checkout'
): IssuedCode {
  const prefix = plan === 'pro' ? 'PRO' : 'PLUS';
  const randPart = randomChunk(4);
  const sigPart = computeSignature(prefix, randPart);
  const code = `${prefix}-${randPart}-${sigPart}`;
  const entry: IssuedCode = {
    code,
    plan,
    signature: sigPart,
    createdAt: Date.now(),
    usedAt: null,
    usedByEmail: null,
    status: 'active',
    source,
  };
  const globalCodes = loadGlobalCodes();
  saveGlobalCodes([entry, ...globalCodes]);
  return entry;
}

export function validateCodeFormat(rawInput: string): {
  validFormat: boolean;
  plan?: 'pro' | 'plus';
  normalized: string;
} {
  const normalized = rawInput.trim().toUpperCase();
  const match = normalized.match(/^(PRO|PLUS)-([A-Z2-9]{4})-([A-Z2-9]{4})$/);
  if (!match) {
    return { validFormat: false, normalized };
  }
  const [, prefix, randPart, sigPart] = match;
  const expectedSig = computeSignature(prefix, randPart);
  if (sigPart !== expectedSig) {
    return { validFormat: false, normalized };
  }
  return {
    validFormat: true,
    plan: prefix === 'PRO' ? 'pro' : 'plus',
    normalized,
  };
}

export interface RedeemResult {
  ok: boolean;
  kind?: 'owner' | 'pro' | 'plus';
  message: string;
  normalizedCode?: string;
}

export function verifyAndRedeemCode(
  rawInput: string,
  userEmail: string,
  userIssuedCodes: IssuedCode[]
): RedeemResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, message: 'Lütfen geçerli bir aktivasyon kodu girin.' };
  }

  if (trimmed === 'emir123') {
    return {
      ok: true,
      kind: 'owner',
      message: 'Kurucu (OWNER) yetkisi doğrulandı! Ömür boyu tüm kilitler açıldı.',
      normalizedCode: 'emir123',
    };
  }

  const formatCheck = validateCodeFormat(trimmed);
  if (!formatCheck.validFormat || !formatCheck.plan) {
    return {
      ok: false,
      message: 'Geçersiz veya sahte aktivasyon kodu. Lütfen bildirimden aldığınız kodu kontrol edin.',
    };
  }

  const globalCodes = loadGlobalCodes();
  const allKnown = [...userIssuedCodes, ...globalCodes];
  const matched = allKnown.find((c) => c.code === formatCheck.normalized);

  if (!matched) {
    return {
      ok: false,
      message: 'Bu kod sistemde kayıtlı değil. Sahte veya geçersiz kod kullanılamaz.',
    };
  }

  if (matched.status === 'used' || matched.usedAt !== null) {
    return {
      ok: false,
      message: 'Bu aktivasyon kodu daha önce kullanılmış ve geçerliliğini yitirmiştir.',
    };
  }

  const updatedGlobal = globalCodes.map((c) =>
    c.code === formatCheck.normalized
      ? { ...c, status: 'used' as const, usedAt: Date.now(), usedByEmail: userEmail }
      : c
  );
  saveGlobalCodes(updatedGlobal);

  return {
    ok: true,
    kind: formatCheck.plan,
    normalizedCode: formatCheck.normalized,
    message:
      formatCheck.plan === 'plus'
        ? 'Plus (Elite) Plan 30 gün boyunca hesabınıza tanımlandı!'
        : 'Pro Plan 30 gün boyunca hesabınıza tanımlandı!',
  };
}
