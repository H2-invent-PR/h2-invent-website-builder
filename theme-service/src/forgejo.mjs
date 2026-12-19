// Forgejo-Anbindung über die REST-API (/api/v1). Liest Dateien vom geschützten Hauptbranch,
// schreibt nur auf neue Branches und öffnet Pull Requests. Inhalte gehen nie an den Chat.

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

    /**
     * Mehrere Dateien in einem Commit auf einen neuen Branch schreiben (vom Hauptbranch abgezweigt).
     * @param {{ branch: string, message: string, author: { name: string, email: string }, files: { path: string, content: Buffer }[] }} opts
     */
    async commitToNewBranch(opts) {
      const files = [];
      for (const f of opts.files) {
        const res = await call(`/contents/${enc(f.path)}?ref=${encodeURIComponent(cfg.baseBranch)}`);
        const sha = res.ok ? String(/** @type {any} */ (await res.json()).sha) : undefined;
        if (!res.ok && res.status !== 404)
          throw new Error(`Forgejo: Prüfen von ${f.path} fehlgeschlagen (${res.status})`);
        files.push({
          operation: sha ? "update" : "create",
          path: f.path,
          content: f.content.toString("base64"),
          ...(sha ? { sha } : {}),
        });
      }
      const res = await call("/contents", {
        method: "POST",
        body: JSON.stringify({
          branch: cfg.baseBranch,
          new_branch: opts.branch,
          message: opts.message,
          author: opts.author,
          committer: opts.author,
          files,
        }),
      });
      if (!res.ok) throw new Error(`Forgejo: Commit fehlgeschlagen (${res.status})`);
    },

    /**
     * Pull Request vom neuen Branch auf den Hauptbranch.
     * @param {{ head: string, title: string, body: string }} opts
     * @returns {Promise<{ number: number, url: string }>}
     */
    async createPull(opts) {
      const res = await call("/pulls", {
        method: "POST",
        body: JSON.stringify({ base: cfg.baseBranch, head: opts.head, title: opts.title, body: opts.body }),
      });
      if (!res.ok) throw new Error(`Forgejo: Pull Request fehlgeschlagen (${res.status})`);
      const data = /** @type {any} */ (await res.json());
      return { number: Number(data.number), url: String(data.html_url) };
    },
  };
}
