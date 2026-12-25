// Forgejo-API (nur lesen): Dateien vom Hauptbranch, z. B. zugriff.json für das Modul meetling-theme.

/**
 * @param {{ url: string, repo: string, token: string, baseBranch: string, timeoutMs: number }} cfg
 * @param {typeof fetch} fetchFn
 */
export function createForgejo(cfg, fetchFn) {
  const api = `${cfg.url}/api/v1/repos/${cfg.repo}`;
  /** @param {string} path @param {RequestInit} [init] */
  async function call(path, init = {}) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), cfg.timeoutMs);
    try {
      return await fetchFn(`${api}${path}`, {
        ...init,
        headers: {
          authorization: `token ${cfg.token}`,
          accept: "application/json",
          "content-type": "application/json",
        },
        signal: ctl.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }
  /** @param {string} p */
  const enc = (p) => p.split("/").map(encodeURIComponent).join("/");

  return {
    /**
     * Datei vom Hauptbranch lesen.
     * @param {string} path
     * @returns {Promise<{ content: Buffer, sha: string } | null>}
     */
    async getFile(path) {
      const res = await call(`/contents/${enc(path)}?ref=${encodeURIComponent(cfg.baseBranch)}`);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`Forgejo: Lesen von ${path} fehlgeschlagen (${res.status})`);
      const data = /** @type {any} */ (await res.json());
      if (data?.type !== "file" || typeof data.content !== "string") return null;
      return { content: Buffer.from(data.content, "base64"), sha: String(data.sha) };
    },
  };
}
