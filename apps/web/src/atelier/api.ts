export type RequestError = Error & { status?: number };

export async function deskGet<T>(desk: string, path: string, signal?: AbortSignal): Promise<T> {
  const url = desk + path;
  const timeout = AbortSignal.timeout(15000);
  const request = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let response: Response;
  try {
    response = await fetch(url, {
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      signal: request,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    const reason = timeout.aborted
      ? "timed out after 15 seconds"
      : String(error) +
        ". Check connectivity and the Desk's read_origins for " +
        window.location.origin;
    throw new Error("GET " + url + " " + reason, { cause: error });
  }
  if (!response.ok) {
    const detail = await response.json().catch(() => null);
    throw Object.assign(
      new Error(
        `GET ${url} returned HTTP ${response.status} ${detail?.error ?? response.statusText}`,
      ),
      { status: response.status },
    );
  }
  try {
    return await response.json();
  } catch (error) {
    throw new Error("GET " + url + " returned invalid JSON. " + String(error), { cause: error });
  }
}
