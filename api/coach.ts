import { GoogleGenAI, Type } from '@google/genai';

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('400')) {
    return {
      status: 400,
      message:
        'Gemini API anahtarı geçersiz görünüyor. Lütfen AI Studio (Settings > Secrets) veya Vercel (Environment Variables) üzerinden GEMINI_API_KEY değerini kontrol edin.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message:
        'API anahtarının bu modele erişim izni yok (403). Lütfen Settings > Secrets veya Vercel Environment Variables üzerinden geçerli bir anahtar seçin.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'API kota sınırına ulaşıldı (429). Daha yüksek kota için ücretli API anahtarı bağlayabilir veya biraz bekleyebilirsiniz.',
    };
  }
  if (raw.includes('UNAVAILABLE') || raw.includes('503') || raw.includes('high demand')) {
    return {
      status: 503,
      message:
        'API anahtarı doğrulandı ancak Gemini sunucusu şu anda yoğun (503). Birkaç saniye sonra tekrar deneyin.',
    };
  }
  return {
    status: 500,
    message: `Gemini API hatası: ${raw}`,
  };
}

export async function handleCoachRequest(body: {
  action?: string;
  statsSummary?: Record<string, unknown>;
  question?: string;
  history?: Array<{ role: string; text: string }>;
}) {
  const ai = createGeminiClient();
  if (!ai) {
    return {
      status: 503,
      payload: {
        ok: false,
        configured: false,
        error:
          'GEMINI_API_KEY tanımlı değil. AI Studio’da Settings > Secrets veya Vercel’de Environment Variables bölümüne GEMINI_API_KEY ekledikten sonra tekrar deneyin.',
      },
    };
  }

  const action = body?.action ?? 'chat';

  try {
    if (action === 'verify') {
      const res = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: 'Bağlantı testi: yalnızca "Hazır" yaz.',
      });
      return {
        status: 200,
        payload: {
          ok: true,
          configured: true,
          model: 'gemini-4-hydrogen',
          reply: (res.text ?? 'Hazır').trim(),
        },
      };
    }

    const statsJson = JSON.stringify(body?.statsSummary ?? {}, null, 2);

    if (action === 'briefing') {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Kullanıcının canlı RutinPro istatistikleri aşağıdadır. Bu gerçek sayılara dayanarak bugünkü performans değerlendirmesini ve 3 somut öncelikli aksiyonu oluştur:\n\n${statsJson}`,
        config: {
          systemInstruction:
            'Sen RutinPro uygulamasının sert ama motive edici, gerçekçi Türkçe performans ve disiplin koçusun. Asla sahte sayı uydurma; yalnızca kullanıcının gönderilen istatistiklerindeki gerçek değerlere atıfta bulun. Kısa, net ve harekete geçirici cümleler kur.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: {
                type: Type.STRING,
                description: 'Tek cümlelik güçlü durum başlığı (Türkçe).',
              },
              verdict: {
                type: Type.STRING,
                description: 'Kullanıcının gerçek sayılarına dayalı 2-3 cümlelik koç yorumu.',
              },
              actions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    priority: {
                      type: Type.STRING,
                      description: 'Yalnızca: Kritik, Öncelikli veya Tavsiye',
                    },
                    title: { type: Type.STRING },
                    detail: { type: Type.STRING },
                    targetModule: {
                      type: Type.STRING,
                      description: 'Yalnızca: dashboard, nutrition, workout veya focus',
                    },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return {
        status: 200,
        payload: {
          ok: true,
          model: 'gemini-4-hydrogen',
          briefing: parsed,
        },
      };
    }

    const question = String(body?.question ?? '').trim();
    if (!question) {
      return {
        status: 400,
        payload: { ok: false, error: 'Lütfen bir soru yazın.' },
      };
    }

    const recentHistory = (body?.history ?? [])
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'Kullanıcı' : 'Koç'}: ${m.text}`)
      .join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Kullanıcının canlı RutinPro istatistikleri:\n${statsJson}\n\nSon konuşma:\n${recentHistory || 'Yok'}\n\nKullanıcının sorusu: ${question}`,
      config: {
        systemInstruction:
          'Sen RutinPro uygulamasının Türkçe AI Performans, Fitness, Beslenme ve Odaklanma Koçusun. Kullanıcının yukarıdaki gerçek istatistiklerini (alışkanlıklar, su, kalori/makro, antrenman, kilo değişimi, odak dakikası, XP, haftalık puan) dikkatle incele ve soruyu mutlaka bu gerçek sayılara dayanarak 3-5 net cümleyle yanıtla.',
      },
    });

    return {
      status: 200,
      payload: {
        ok: true,
        model: 'gemini-4-hydrogen',
        answer: (response.text ?? '').trim(),
      },
    };
  } catch (err) {
    const mapped = formatError(err);
    return {
      status: mapped.status,
      payload: { ok: false, configured: true, error: mapped.message },
    };
  }
}

interface VercelRequestLike {
  method?: string;
  body?: unknown;
}

interface VercelResponseLike {
  status: (code: number) => VercelResponseLike;
  json: (data: unknown) => void;
}

export default async function handler(req: VercelRequestLike, res: VercelResponseLike) {
  if (req.method === 'GET') {
    const configured = Boolean(process.env.GEMINI_API_KEY?.trim());
    return res.status(200).json({
      ok: true,
      configured,
      model: 'gemini-4-hydrogen',
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Yalnızca GET ve POST desteklenir.' });
  }

  const body =
    typeof req.body === 'string'
      ? (JSON.parse(req.body) as Record<string, unknown>)
      : ((req.body ?? {}) as Record<string, unknown>);

  const result = await handleCoachRequest(body);
  return res.status(result.status).json(result.payload);
}
