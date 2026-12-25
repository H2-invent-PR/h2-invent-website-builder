// Typen für die Tests (der Dienst selbst ist JavaScript mit JSDoc).
export type FieldType =
  "text" | "textarea" | "email" | "url" | "href" | "color" | "bool" | "phone" | "select" | "number" | "serverId";
export type Field = {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  max?: number;
  min?: number;
  help?: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  group?: string;
  target?: string;
  width?: "full" | "half";
};
export type FormDefinition = {
  id: string;
  title: string;
  description?: string;
  login: true;
  submitLabel: string;
  successText?: string;
  module?: "meetling-theme";
  delivery: { mail?: string; webhook?: string; attachment: "zip" | "none"; confirmation: boolean };
  sections: { title: string; fields: Field[] }[];
  uploads: { key: string; label: string; types: ("png" | "jpeg" | "pdf")[]; maxMb: number; required?: boolean }[];
  consents: { key: string; label: string; required?: boolean }[];
};
type Req = { method: string; path: string; headers: Record<string, string | string[] | undefined>; body: string };
type Res = { status: number; body: any };
export declare function loadConfig(env: Record<string, string | undefined>, readFile?: (p: string) => string): any;
export declare function createFormHandler(cfg: any, deps: any): (req: Req) => Promise<Res>;
export declare function parseFormDefinition(input: unknown, id: string, file?: string): FormDefinition;
export declare function validateValue(
  f: Field,
  value: unknown,
): { ok: true; value: string | number | boolean } | { ok: false; error: string };
export declare function validateValues(
  def: FormDefinition,
  input: unknown,
): { values: Record<string, string | number | boolean>; errors: Record<string, string>; missing: string[] };
export declare function summarize(
  def: FormDefinition,
  values: Record<string, string | number | boolean>,
  consents?: Record<string, boolean>,
): string;
export declare function buildTheme(
  def: FormDefinition,
  values: Record<string, unknown>,
  assets: Record<string, string>,
  now: string,
): any;
export declare function createZip(files: { name: string; content: Buffer }[], at?: Date): Buffer;
export declare function sendWebhook(
  target: { url: string; secret: string; timeoutMs: number },
  payload: object,
  fetchFn: typeof fetch,
  now?: () => number,
): Promise<{ status: number }>;
export declare function verifySignature(secret: string, timestamp: string, body: string, signature: string): boolean;
export declare function checkUpload(
  spec: { label: string; types: ("png" | "jpeg" | "pdf")[]; maxMb: number },
  data: unknown,
): { ok: true; buf: Buffer; ext: string; type: string; contentType: string } | { ok: false; error: string };
export declare function sniffImage(buf: Buffer): { type: "png" | "jpeg"; width: number; height: number } | null;
export declare function parseAccess(data: unknown): any;
export declare function allowedThemes(access: any, email: string): string[];
export declare function resolveTheme(slugs: string[], requested?: string): any;
export declare const envKey: (key: string) => string;
export declare const LIMITS: { sessionBody: number; submitBody: number };
