import { describe, expect, it, vi } from "vitest";
import {
  readBoundedJson,
  REDEEM_RESPONSE_BYTES,
  RPC_RESPONSE_BYTES,
} from "../src/server/mcp/bounded-json";
function streamed(chunks: Uint8Array[], length?: string) {
  const cancel = vi.fn();
  let index = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (index < chunks.length) controller.enqueue(chunks[index++]!);
      else controller.close();
    },
    cancel,
  });
  return {
    response: new Response(body, {
      headers: length === undefined ? {} : { "Content-Length": length },
    }),
    body,
    cancel,
  };
}
const bytes = (s: string) => new TextEncoder().encode(s);
describe("bounded JSON response reader before parsing", () => {
  it.each([REDEEM_RESPONSE_BYTES, RPC_RESPONSE_BYTES])(
    "accepts under and exactly %i UTF-8 bytes and releases reader",
    async (limit) => {
      for (const padding of [0, limit - 2]) {
        const raw = '"' + "x".repeat(padding) + '"';
        const f = streamed([bytes(raw)]);
        expect(await readBoundedJson(f.response, limit)).toBe("x".repeat(padding));
        expect(f.body.locked).toBe(false);
        expect(f.cancel).not.toHaveBeenCalled();
      }
    },
  );
  it("rejects oversized Content-Length without reading and cancels the body", async () => {
    const f = streamed(
      [bytes('{"data":"synthetic-sensitive"}')],
      String(REDEEM_RESPONSE_BYTES + 1),
    );
    await expect(readBoundedJson(f.response, REDEEM_RESPONSE_BYTES)).rejects.toThrow(
      "Response body exceeds limit",
    );
    expect(f.cancel).toHaveBeenCalledOnce();
    expect(f.body.locked).toBe(false);
    expect(f.response.bodyUsed).toBe(true);
  });
  it.each([undefined, "1"])(
    "enforces actual chunked bytes with declared length %s",
    async (length) => {
      const f = streamed(
        [bytes('"' + "x".repeat(REDEEM_RESPONSE_BYTES - 1)), bytes("overflow"), bytes('"')],
        length,
      );
      await expect(readBoundedJson(f.response, REDEEM_RESPONSE_BYTES)).rejects.toThrow(
        "Response body exceeds limit",
      );
      expect(f.cancel).toHaveBeenCalledOnce();
      expect(f.body.locked).toBe(false);
    },
  );
  it("counts UTF-8 bytes rather than characters", async () => {
    const f = streamed([bytes('"ééé"')]);
    await expect(readBoundedJson(f.response, 7)).rejects.toThrow("Response body exceeds limit");
  });
  it("sanitizes invalid JSON and cleans the reader without leaking response contents", async () => {
    const f = streamed([bytes("synthetic-private-invalid-json")]);
    await expect(readBoundedJson(f.response, 100)).rejects.toThrow("Invalid JSON response");
    expect(f.body.locked).toBe(false);
  });
  it("sanitizes stream errors and releases the failed reader", async () => {
    const body = new ReadableStream<Uint8Array>({
      pull() {
        throw Error("synthetic-private-transport-error");
      },
    });
    await expect(readBoundedJson(new Response(body), 100)).rejects.toThrow(
      "Response body unavailable",
    );
    expect(body.locked).toBe(false);
  });
  it("releases an aborted pending read without exposing the abort reason", async () => {
    let controller: ReadableStreamDefaultController<Uint8Array>;
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        controller = c;
      },
    });
    const result = readBoundedJson(new Response(body), 100);
    controller!.error(new DOMException("synthetic-private-abort", "AbortError"));
    await expect(result).rejects.toThrow("Response body unavailable");
    expect(body.locked).toBe(false);
  });
});
