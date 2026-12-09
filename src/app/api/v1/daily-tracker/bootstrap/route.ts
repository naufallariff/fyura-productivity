import { z } from "zod";
import { handle, queryInput } from "@/server/http/handler";
import { json } from "@/server/http/response";
import { parse } from "@/server/core/validation";
import { getDailyBootstrap } from "@/server/modules/daily-tracker/bootstrap";

export const runtime = "nodejs";

const querySchema = z
  .object({
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  })
  .strict();

export async function GET(request: Request) {
  return handle(request, async (userId) => {
    const { date } = parse(querySchema, queryInput(request));
    return json(await getDailyBootstrap(userId, undefined, date));
  });
}
