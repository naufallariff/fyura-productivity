import { handle, readBody } from "@/server/http/handler";
import { json } from "@/server/http/response";
import {
  configureJobSheets,
  getJobSheetStatus,
  syncJobSheets,
} from "@/server/modules/job-tracker/sheets-service";
export const runtime = "nodejs";
export const maxDuration = 90;
export async function GET(request: Request) {
  return handle(request, async (userId) => json(await getJobSheetStatus(userId)));
}
export async function PATCH(request: Request) {
  return handle(request, async (userId) =>
    json(await configureJobSheets(userId, await readBody(request))),
  );
}
export async function POST(request: Request) {
  return handle(request, async (userId) =>
    json(await syncJobSheets(userId, await readBody(request))),
  );
}
