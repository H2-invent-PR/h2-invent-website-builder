// Typen für handler.mjs (für Tests in TypeScript)
export type Role = "user" | "assistant";
export type Message = { role: Role; content: string };
export type Source = { title: string; href: string };
export type Ref = { title: string; url: string };
export type Config = {
  apiKey: string;
  agentId: string;
  model: string;
  instructions: string;
  libraryIds: string[];
  temperature: number;
  apiUrl: string;
  port: number;
  perMinute: number;
  perDay: number;
  timeoutMs: number;
  siteOrigin: string;
  siteIndexUrl: string;
};
export type ChatRequest = { method: string; client: string; origin?: string; contentType?: string; body: string };
export type ChatResponse = { status: number; body: Record<string, unknown> };

export declare const DEFAULT_MODEL: string;
export declare const DEFAULT_INSTRUCTIONS: string;
export declare const FOLLOW_UP_MARKER: string;
export declare const FOLLOW_UP_RULE: string;
export declare const FOLLOW_UP_LIMITS: Readonly<{ max: number; maxChars: number }>;
export declare function splitFollowUps(text: string): { answer: string; followUps: string[] };
export declare function conversationBody(
  cfg: Pick<Config, "agentId" | "model" | "instructions" | "libraryIds" | "temperature">,
  messages: Message[],
): Record<string, unknown>;
export declare const LIMITS: Readonly<{ maxMessages: number; maxChars: number; maxBody: number }>;
export declare function describeError(m: unknown): string;
export declare function cleanSecret(v: string | undefined): string;
export declare function readApiKey(env: Record<string, string | undefined>, readFile: (path: string) => string): string;
export declare function loadConfig(
  env: Record<string, string | undefined>,
  readFile?: (path: string) => string,
): Config;
export declare function validate(body: unknown): { ok: true; messages: Message[] } | { ok: false; error: string };
export declare function createRateLimiter(
  opts: { perMinute: number; perDay: number },
  now?: () => number,
): { allow(key: string): boolean };
export declare function parseResponse(data: unknown): { text: string; refs: Ref[] };
export declare function mapSources(refs: Ref[], siteOrigin: string, index: { href: string; title: string }[]): Source[];
export declare function askAgent(
  cfg: Config,
  messages: Message[],
  fetchImpl: typeof fetch,
): Promise<{ text: string; refs: Ref[] }>;
export declare function createChatHandler(
  cfg: Config,
  deps: { fetch: typeof fetch; log?: (msg: string) => void; now?: () => number },
): (req: ChatRequest) => Promise<ChatResponse>;
