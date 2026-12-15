export const REDEEM_RESPONSE_BYTES = 8 * 1024;
export const RPC_RESPONSE_BYTES = 512 * 1024;
class ResponseBodyError extends Error {}
export async function readBoundedJson<T = unknown>(response: Response, limit: number): Promise<T> {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > RPC_RESPONSE_BYTES)
    throw new ResponseBodyError("Invalid response limit");
  const body = response.body;
  if (!body) throw new ResponseBodyError("Invalid JSON response");
  const reader = body.getReader();
  let completed = false;
  try {
    const length = response.headers.get("content-length");
    if (length !== null && /^\d+$/.test(length.trim()) && Number(length) > limit)
      throw new ResponseBodyError("Response body exceeds limit");
    const buffer = new Uint8Array(limit);
    let used = 0;
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) {
        completed = true;
        break;
      }
      if (chunk.value.byteLength > limit - used)
        throw new ResponseBodyError("Response body exceeds limit");
      buffer.set(chunk.value, used);
      used += chunk.value.byteLength;
    }
    try {
      return JSON.parse(new TextDecoder().decode(buffer.subarray(0, used))) as T;
    } catch {
      throw new ResponseBodyError("Invalid JSON response");
    }
  } catch (error) {
    if (error instanceof ResponseBodyError) throw error;
    throw new ResponseBodyError("Response body unavailable");
  } finally {
    try {
      if (!completed) await reader.cancel();
    } catch {
      /* Never surface raw stream errors. */
    } finally {
      reader.releaseLock();
    }
  }
}
