import { carriesData } from "./answer";
import { apiBaseUrl } from "./lovable-api";

/**
 * Turns a "success" from the app's addresses that is not data into a failure, for every read and every action.
 * A website published without the app's addresses answers them with its own page and reports success; without
 * this, screens would draw that page as data and actions would claim they worked. Imported once, when the app opens.
 */
const send = globalThis.fetch;

const guarded: typeof fetch = async (input, init) => {
  const response = await send(input, init);
  try {
    const address = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (
      response.ok &&
      address.startsWith(apiBaseUrl() + "/api/") &&
      !carriesData(response.headers.get("content-type"))
    ) {
      return new Response(JSON.stringify({ error: "unexpected_answer" }), {
        status: 502,
        headers: { "Content-Type": "application/json" },
      });
    }
  } catch {
    // No backend address in this preview, or an address that cannot be read: the answer goes through untouched.
  }
  return response;
};

globalThis.fetch = guarded;
