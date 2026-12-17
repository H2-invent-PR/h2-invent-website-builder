/**
 * Hintergrund nur für Sprachmodelle: wird als <template data-llm-context> ausgegeben und vom Browser
 * nicht angezeigt. scripts/llm-export.mjs hängt den Inhalt als „Hintergrund“ an index.md und llms-full.txt an.
 */
export function LlmContext({ items }: { items?: readonly string[] }) {
  if (!items?.length) return null;
  return (
    <template
      data-llm-context=""
      dangerouslySetInnerHTML={{ __html: items.map((t) => `<p>${escapeHtml(t)}</p>`).join("") }}
    />
  );
}

function escapeHtml(t: string): string {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
