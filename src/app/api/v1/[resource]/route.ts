import { handle, queryInput, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { resource } from "@/server/http/resources";
export const runtime = "nodejs";
type Context = { params: Promise<{ resource: string }> };
export async function GET(request: Request, context: Context) {
  return handle(request, async (userId) =>
    json(await resource((await context.params).resource).list(userId, queryInput(request))),
  );
}
export async function POST(request: Request, context: Context) {
  return handle(request, async (userId) =>
    json(
      await resource((await context.params).resource).create(userId, await readBody(request)),
      201,
    ),
  );
}
