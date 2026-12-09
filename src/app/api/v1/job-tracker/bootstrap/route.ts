import { handle } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { getJobsBootstrap } from "@/server/modules/job-tracker/bootstrap";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return handle(request, async (userId) => json(await getJobsBootstrap(userId)));
}
