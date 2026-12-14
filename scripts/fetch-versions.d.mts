// Typen für fetch-versions.mjs (für Tests in TypeScript)
export type FoundVersion = { version: string; date?: string };
type Env = Record<string, string | undefined>;
export declare const PRODUCTS: Record<string, string>;
export declare function repos(env?: Env): Record<string, string>;
export declare function parseTag(tag: unknown): [number, number, number] | undefined;
export declare function pickVersion(items: unknown): FoundVersion | undefined;
export declare function fetchVersion(
  repo: string,
  env?: Env,
  fetchImpl?: typeof fetch,
): Promise<FoundVersion | undefined>;
export declare function main(env?: Env, fetchImpl?: typeof fetch, root?: string): Promise<Record<string, FoundVersion>>;
