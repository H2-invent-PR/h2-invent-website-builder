// Typen für die Tests (tests/unit/theme-service.test.ts). Die Implementierung ist JavaScript mit JSDoc.
export declare const LIMITS: Readonly<{ maxMessages: number; maxChars: number; chatBody: number; submitBody: number }>;
export type Field = {
  key: string;
  label: string;
  type: string;
  required?: boolean;
  ui?: boolean;
  fixed?: boolean;
  max?: number;
  help?: string;
  question?: string;
  target?: string;
  group?: string;
};
export type Questions = { version: 1; notes: string[]; fields: Field[] };
export declare const FIELDS: readonly Field[];
export declare function parseQuestions(input: unknown): Questions;
export declare function createSchema(q: Questions): {
  fields: readonly Field[];
  notes: string[];
  validateField: typeof validateField;
  applyPatch: typeof applyPatch;
  cleanDraft: typeof cleanDraft;
  missingFields: typeof missingFields;
  labelOf: (key: string) => string;
  buildTheme: typeof buildTheme;
  summary: (d: Record<string, string | boolean>) => string;
  publicFields: () => { key: string; label: string; required?: true }[];
};
export declare function createQuestionsCache(
  forgejo: { getFile: (path: string) => Promise<{ content: Buffer } | null> },
  path: string,
  ttlMs: number,
  now?: () => number,
  log?: (m: string) => void,
): () => Promise<ReturnType<typeof createSchema>>;
export declare function loadConfig(env: Record<string, string | undefined>, readFile?: (p: string) => string): any;
export declare function createThemeHandler(
  cfg: any,
  deps: {
    fetch: typeof fetch;
    forgejo: any;
    mailer: any;
    now?: () => number;
    log?: (m: string) => void;
    id?: () => string;
  },
): (req: {
  method: string;
  path: string;
  headers: Record<string, string | string[] | undefined>;
  body: string;
}) => Promise<{ status: number; body: any }>;
export declare function validateField(
  key: string,
  value: unknown,
): { ok: true; value: string | boolean } | { ok: false; error: string };
export declare function applyPatch(
  draft: Record<string, string | boolean>,
  patch: unknown,
  opts?: { fromUi?: boolean },
): { draft: Record<string, string | boolean>; accepted: string[]; errors: Record<string, string> };
export declare function cleanDraft(input: unknown): Record<string, string | boolean>;
export declare function missingFields(
  draft: Record<string, string | boolean>,
  opts?: { needsThemeKey?: boolean },
): string[];
export declare function buildTheme(
  existing: Record<string, unknown> | null,
  d: Record<string, string | boolean>,
  assets: Record<string, string>,
  now: string,
): any;
export declare function controlContext(
  s: {
    email: string;
    permission: "ok" | "needs-key" | "denied";
    draft: Record<string, string | boolean>;
    missing: string[];
    errors: Record<string, string>;
  },
  schema?: { fields: readonly Field[]; notes: string[]; labelOf: (key: string) => string },
): string;
export declare function parseAgentReply(text: string): { answer: string; patch: Record<string, unknown> | null };
export declare function parseAccess(data: unknown): { themes: Record<string, { emails: string[]; domains: string[] }> };
export declare function allowedThemes(
  access: { themes: Record<string, { emails: string[]; domains: string[] }> },
  email: string,
): string[];
export declare function resolveTheme(
  slugs: string[],
  requested?: string,
): { permission: "ok" | "needs-key" | "denied"; slug?: string };
export declare function checkImage(
  kind: "logo" | "favicon" | "favoriteLogo",
  data: unknown,
): { ok: true; buf: Buffer; ext: "png" | "jpg" } | { ok: false; error: string };
export declare function sniffImage(buf: Buffer): { type: "png" | "jpeg"; width: number; height: number } | null;

export declare function createZip(files: { name: string; content: Buffer }[], at?: Date): Buffer;
