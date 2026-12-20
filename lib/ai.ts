import 'server-only';

export type AiResult<T> =
  | { ok: true; data: T; model: string }
  | { ok: false; code: 'AI_NOT_CONFIGURED' | 'AI_ERROR'; error: string };

export function isAiConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

interface CallOptions {
  system: string;
  user: string;
  images?: string[];
  temperature?: number;
  maxTokens?: number;
}

type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: unknown };

function extractJson(text: string): unknown | null {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Wywołanie modelu przez API kompatybilne z OpenAI (Chat Completions).
 * Klucz API pozostaje wyłącznie na serwerze.
 */
export async function callAiJson<T>(opts: CallOptions): Promise<AiResult<T>> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      code: 'AI_NOT_CONFIGURED',
      error: 'Model AI nie jest skonfigurowany. Administrator musi dodać OPENAI_API_KEY po stronie serwera.',
    };
  }
  const baseUrl = (process.env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4.1-mini';

  const userContent = opts.images?.length
    ? [
        { type: 'text', text: opts.user },
        ...opts.images.map((url) => ({ type: 'image_url', image_url: { url, detail: 'high' } })),
      ]
    : opts.user;

  const messages: ChatMessage[] = [
    { role: 'system', content: opts.system },
    { role: 'user', content: userContent },
  ];

  async function request(useJsonMode: boolean): Promise<Response> {
    return fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: opts.temperature ?? 0.2,
        max_tokens: opts.maxTokens ?? 1800,
        ...(useJsonMode ? { response_format: { type: 'json_object' } } : {}),
      }),
      signal: AbortSignal.timeout(70_000),
      cache: 'no-store',
    });
  }

  try {
    let res = await request(true);
    if (res.status === 400) {
      const firstBody = await res.text();
      if (/response_format|json_object/i.test(firstBody)) {
        res = await request(false);
      } else {
        console.error('AI request 400:', firstBody.slice(0, 300));
        return { ok: false, code: 'AI_ERROR', error: 'Model AI odrzucił zapytanie. Spróbuj ponownie za chwilę. Kredyt nie został pobrany.' };
      }
    }
    if (!res.ok) {
      const body = await res.text();
      console.error('AI request error:', res.status, body.slice(0, 300));
      if (res.status === 401 || res.status === 403) {
        return { ok: false, code: 'AI_ERROR', error: 'Klucz API modelu AI jest nieprawidłowy lub wygasł. Administrator powinien go zaktualizować. Kredyt nie został pobrany.' };
      }
      if (res.status === 429) {
        return { ok: false, code: 'AI_ERROR', error: 'Model AI jest chwilowo przeciążony lub wykorzystano dzienny limit zapytań. Odczekaj chwilę i spróbuj ponownie. Kredyt nie został pobrany.' };
      }
      return { ok: false, code: 'AI_ERROR', error: 'Model AI jest chwilowo niedostępny. Spróbuj ponownie za chwilę. Kredyt nie został pobrany.' };
    }
    const json = (await res.json()) as { choices?: { message?: { content?: string | { type?: string; text?: string }[] } }[] };
    const content = json.choices?.[0]?.message?.content;
    const text = typeof content === 'string' ? content : Array.isArray(content) ? content.map((c) => c.text || '').join('') : '';
    const parsed = extractJson(text);
    if (!parsed || typeof parsed !== 'object') {
      console.error('AI returned non-JSON content');
      return { ok: false, code: 'AI_ERROR', error: 'Model AI zwrócił odpowiedź w nieprawidłowym formacie. Spróbuj ponownie. Kredyt nie został pobrany.' };
    }
    return { ok: true, data: parsed as T, model };
  } catch (error) {
    console.error('AI fetch error:', error instanceof Error ? error.message : 'unknown');
    return { ok: false, code: 'AI_ERROR', error: 'Nie udało się połączyć z modelem AI. Sprawdź połączenie i spróbuj ponownie. Kredyt nie został pobrany.' };
  }
}

export function aiModeLabel(mode: string): string {
  return mode === 'ai' ? 'AI' : 'Tryb szablonowy';
}
