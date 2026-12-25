import { readForms } from "@/lib/content";
import { FORM_PLACEHOLDER } from "@/lib/markdown";
import { Form } from "./Form";

/**
 * HTML einer Content-Seite; eingebundene Formulare (```form im Markdown) werden an ihrer Stelle als
 * Formular-Komponente gerendert. Text davor und danach bleibt im Fließtext (className, z. B. prose-h2).
 */
export function ContentBody({ html, className }: { html: string; className: string }) {
  const forms = readForms();
  const parts: ({ html: string } | { form: string })[] = [];
  let last = 0;
  for (const m of html.matchAll(FORM_PLACEHOLDER)) {
    if (m.index > last) parts.push({ html: html.slice(last, m.index) });
    parts.push({ form: m[1]! });
    last = m.index + m[0].length;
  }
  if (last < html.length) parts.push({ html: html.slice(last) });
  if (!parts.some((p) => "form" in p)) return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
  return (
    <div>
      {parts.map((p, i) =>
        "html" in p ? (
          p.html.trim() ? (
            <div key={i} className={className} dangerouslySetInnerHTML={{ __html: p.html }} />
          ) : null
        ) : forms[p.form] ? (
          <div key={i} className="my-10" data-form-id={p.form}>
            <Form def={forms[p.form]!} />
          </div>
        ) : null,
      )}
    </div>
  );
}
