export class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "RequestError";
  }
}

export async function requestJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(path, {
      ...options,
      credentials: "same-origin",
      cache: "no-store",
      signal: options.signal
        ? AbortSignal.any([options.signal, controller.signal])
        : controller.signal,
      headers: { "Content-Type": "application/json", ...options.headers },
    });
    const body = (await response.json().catch(() => null)) as {
      data?: T;
      error?: { message?: string };
    } | null;
    if (!response.ok)
      throw new RequestError(
        response.status,
        response.status === 401
          ? "Your session has expired. Sign in again to save."
          : (body?.error?.message ?? "Unable to save. Please try again."),
      );
    if (!body || !("data" in body)) throw new RequestError(500, "The response could not be read.");
    return body.data as T;
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw new RequestError(
      0,
      "We couldn't connect. Your changes are still here; try again when you're online.",
    );
  } finally {
    clearTimeout(timeout);
  }
}
