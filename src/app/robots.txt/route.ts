import { robotsTxt } from "@/lib/robots";
import { SEO } from "@/site.config";

export const dynamic = "force-static";

// Auf Testsystemen ersetzt nginx diese Datei durch "Disallow: /" (ROBOTS_NOINDEX=true, siehe docs/betrieb.md).
export function GET() {
  return new Response(robotsTxt({ allowTraining: SEO.allowAiTraining }), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
