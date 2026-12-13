import { getAll } from "@/lib/content";
import { llmsTxt } from "@/lib/llms";

export const dynamic = "force-static";

export async function GET() {
  return new Response(llmsTxt(await getAll()), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
