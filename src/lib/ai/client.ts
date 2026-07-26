export type Provider = "anthropic" | "openai";

export interface AISettings {
  provider: Provider;
  apiKey: string;
  model: string;
}

export const DEFAULT_MODELS: Record<Provider, string[]> = {
  anthropic: ["claude-haiku-4-5", "claude-sonnet-5", "claude-opus-4-8"],
  openai: ["gpt-4o-mini", "gpt-4o"],
};

export const PROVIDER_LABEL: Record<Provider, string> = {
  anthropic: "Anthropic (Claude)",
  openai: "OpenAI (GPT)",
};

/** Read a Server-Sent-Events body and yield each `data:` JSON payload. */
async function* readSSE(
  res: Response,
  signal?: AbortSignal
): AsyncGenerator<any> {
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  while (true) {
    if (signal?.aborted) {
      reader.cancel();
      return;
    }
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const parts = buf.split("\n");
    buf = parts.pop() ?? "";
    for (const line of parts) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        yield JSON.parse(payload);
      } catch {
        /* ignore keep-alive / partial */
      }
    }
  }
}

async function raiseForStatus(res: Response): Promise<void> {
  if (res.ok) return;
  let detail = "";
  try {
    const j = await res.json();
    detail = j?.error?.message ?? JSON.stringify(j);
  } catch {
    detail = await res.text().catch(() => "");
  }
  const map: Record<number, string> = {
    401: "API 키가 올바르지 않습니다 (401).",
    403: "이 키로는 접근 권한이 없습니다 (403).",
    404: "모델을 찾을 수 없습니다. 모델명을 확인하세요 (404).",
    429: "요청 한도를 초과했습니다. 잠시 후 다시 시도하세요 (429).",
  };
  throw new Error(map[res.status] ?? `요청 실패 (${res.status}) ${detail}`.trim());
}

/** Stream a chat completion as text chunks. Provider-agnostic. */
export async function* streamChat(
  s: AISettings,
  system: string,
  user: string,
  signal?: AbortSignal
): AsyncGenerator<string> {
  if (s.provider === "anthropic") {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal,
      headers: {
        "content-type": "application/json",
        "x-api-key": s.apiKey,
        "anthropic-version": "2023-06-01",
        // Required for direct browser (CORS) access with a user-supplied key.
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: s.model,
        max_tokens: 1800,
        stream: true,
        system,
        messages: [{ role: "user", content: user }],
      }),
    });
    await raiseForStatus(res);
    for await (const ev of readSSE(res, signal)) {
      if (ev.type === "content_block_delta" && ev.delta?.type === "text_delta") {
        yield ev.delta.text as string;
      }
      if (ev.type === "error") throw new Error(ev.error?.message ?? "스트림 오류");
    }
  } else {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${s.apiKey}`,
      },
      body: JSON.stringify({
        model: s.model,
        stream: true,
        max_tokens: 1800,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
    await raiseForStatus(res);
    for await (const ev of readSSE(res, signal)) {
      const t = ev.choices?.[0]?.delta?.content;
      if (t) yield t as string;
    }
  }
}

const KEY = "alphadesk.ai";

export function loadSettings(): AISettings | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (p?.apiKey && p?.provider && p?.model) return p as AISettings;
  } catch {
    /* ignore */
  }
  return null;
}

export function saveSettings(s: AISettings): void {
  localStorage.setItem(KEY, JSON.stringify(s));
}

export function clearSettings(): void {
  localStorage.removeItem(KEY);
}
