export class UpstreamHttpError extends Error {
  statusCode: number;
  constructor(statusCode: number, message?: string) {
    super(message || `HTTP ${statusCode}`);
    this.name = 'UpstreamHttpError';
    this.statusCode = statusCode;
  }
}

export type CloudCaller = (
  key: string,
  route: string,
  payload: Record<string, unknown>,
  options?: { baseUrl?: string; bankId?: string }
) => Promise<Record<string, unknown>>;

export interface HindsightConfig {
  apiKey: string;
  baseUrl: string;
  workspaceBankId: string;
  demoBankId: string;
}

export function getHindsightConfig(): HindsightConfig {
  return {
    apiKey: (process.env.HINDSIGHT_API_KEY ?? '').trim(),
    baseUrl: (process.env.HINDSIGHT_BASE_URL ?? 'https://api.hindsight.ai').trim().replace(/\/+$/, ''),
    workspaceBankId: (process.env.HINDSIGHT_BANK_ID ?? 'opsmemory-staging-demo').trim(),
    demoBankId: (process.env.HINDSIGHT_DEMO_BANK_ID ?? 'opsmemory-hackathon-demo').trim(),
  };
}

export function resolveBankId(scope: 'workspace' | 'demo', config: HindsightConfig = getHindsightConfig()): string {
  return scope === 'demo' ? config.demoBankId : config.workspaceBankId;
}

export async function defaultCloudCall(
  key: string,
  route: string,
  payload: Record<string, unknown>,
  options?: { baseUrl?: string; bankId?: string }
): Promise<Record<string, unknown>> {
  const cfg = getHindsightConfig();
  const baseUrl = (options?.baseUrl || cfg.baseUrl).replace(/\/+$/, '');
  const bankId = options?.bankId || cfg.workspaceBankId;
  const cleanRoute = route.replace(/^\/+/, '');
  const url = `${baseUrl}/v1/default/banks/${encodeURIComponent(bankId)}/${cleanRoute}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(45_000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new UpstreamHttpError(
      response.status,
      errText ? `Hindsight HTTP ${response.status}: ${errText.slice(0, 200)}` : `Hindsight HTTP ${response.status}`
    );
  }

  return (await response.json()) as Record<string, unknown>;
}

export async function testHindsightConnection(
  cloudCall: CloudCaller = defaultCloudCall,
  scope: 'workspace' | 'demo' = 'workspace'
): Promise<{ ok: boolean; mode: 'hindsight-cloud' | 'offline-rehearsal'; bankId: string; message: string; resultCount?: number }> {
  const cfg = getHindsightConfig();
  const bankId = resolveBankId(scope, cfg);
  if (!cfg.apiKey) {
    return {
      ok: false,
      mode: 'offline-rehearsal',
      bankId,
      message: 'HINDSIGHT_API_KEY is not configured on the server. Running in clearly labelled Offline Rehearsal Mode.',
    };
  }

  try {
    const res = await cloudCall(
      cfg.apiKey,
      'memories/recall',
      { query: 'incident response connectivity check' },
      { baseUrl: cfg.baseUrl, bankId }
    );
    const results = Array.isArray(res.results) ? res.results : [];
    return {
      ok: true,
      mode: 'hindsight-cloud',
      bankId,
      resultCount: results.length,
      message: `Connected to Hindsight Cloud bank "${bankId}". Recall endpoint responded cleanly.`,
    };
  } catch (err) {
    const msg =
      err instanceof UpstreamHttpError
        ? `Hindsight Cloud returned HTTP ${err.statusCode}. Verify HINDSIGHT_API_KEY permissions, bank ID "${bankId}", and credits.`
        : 'Unable to reach Hindsight Cloud endpoint. Verify network connectivity and HINDSIGHT_BASE_URL.';
    return {
      ok: false,
      mode: 'hindsight-cloud',
      bankId,
      message: msg,
    };
  }
}

export interface GroqReasoningInput {
  systemPrompt: string;
  userPrompt: string;
}

export async function callOptionalGroqReasoning(
  input: GroqReasoningInput
): Promise<{ text: string; model: string } | null> {
  const apiKey = (process.env.GROQ_API_KEY ?? '').trim();
  if (!apiKey) return null;

  const model = (process.env.GROQ_MODEL ?? 'openai/gpt-oss-120b').trim();
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 900,
        messages: [
          { role: 'system', content: input.systemPrompt },
          { role: 'user', content: input.userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(25_000),
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) return null;
    return { text: content, model: `groq/${model}` };
  } catch {
    // Resiliently recover from timeouts, rate limits, or function-calling/provider errors
    return null;
  }
}
