export function GET() {
  return Response.json(
    { status: "ok", scope: "backend" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
