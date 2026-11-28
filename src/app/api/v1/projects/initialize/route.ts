import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { initializeProject } from "@/server/modules/project-tracker/board-operations";
export const runtime = "nodejs";
export async function POST(request: Request) {
  return handle(request, async (userId) =>
    json(await initializeProject(userId, await readBody(request)), 201),
  );
}
