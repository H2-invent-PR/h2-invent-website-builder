import { z } from "zod";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Datum im Format JJJJ-MM-TT");
// gray-matter liefert unquotierte Datumswerte als Date-Objekt: auf JJJJ-MM-TT normalisieren
const dateField = z.preprocess((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v), isoDate);
const relImage = z
  .string()
  .regex(/^\.\/[a-zA-Z0-9._-]+\.(jpe?g|png|webp|gif|svg)$/i, "Bild als ./datei.jpg im selben Ordner");

export const baseSchema = z
  .object({
    title: z.string().min(3).max(120),
    description: z.string().min(140, "description: 140 bis 160 Zeichen").max(160, "description: 140 bis 160 Zeichen"),
    date: dateField,
    updated: dateField.optional(),
    tags: z.array(z.string().regex(/^[a-z0-9-]+$/)).optional(),
    category: z.string().max(40).optional(),
    order: z.number().int().optional(),
    image: relImage.optional(),
    imageAlt: z.string().min(3).optional(),
    preview: relImage.optional(),
    previewAlt: z.string().min(3).optional(),
    author: z.string().optional(),
    related: z.array(z.string().regex(/^(blog|tutorials)\/[a-z0-9-]+$/)).optional(),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.image && !v.imageAlt)
      ctx.addIssue({ code: "custom", path: ["imageAlt"], message: "imageAlt ist Pflicht, wenn image gesetzt ist" });
    if (v.preview && !v.previewAlt)
      ctx.addIssue({
        code: "custom",
        path: ["previewAlt"],
        message: "previewAlt ist Pflicht, wenn preview gesetzt ist",
      });
  });

export const tempExtra = z
  .object({
    url: z.string().regex(/^\/[a-z0-9-]+(\/[a-z0-9-]+)*$/, "url beginnt mit / und enthält nur a-z, 0-9, -"),
    nav: z.boolean().optional(),
    footer: z.boolean().optional(),
    expires: dateField.optional(),
  })
  .strict();

export const protectExtra = z
  .object({ robots: z.literal("noindex", { error: "robots: noindex ist Pflicht im geschützten Bereich" }) })
  .strict();

// baseSchema ist strict: Zusatzfelder von temp/protect vor der Prüfung abtrennen
export function splitExtra<T extends Record<string, unknown>>(data: T, keys: string[]) {
  const base: Record<string, unknown> = {};
  const extra: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) (keys.includes(k) ? extra : base)[k] = v;
  return { base, extra };
}

export type BaseMeta = z.infer<typeof baseSchema>;
