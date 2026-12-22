import * as WebBrowser from "expo-web-browser";

import { answer } from "./answer";
import { getLinks, type GetLinksOutput } from "./api.gen";
import { apiBaseUrl } from "./lovable-api";

// The legal pages live at fixed addresses, so the app carries them: a tap must open them even when the
// website cannot be asked (offline, or a published site older than this build). The website's answer wins when it comes.
const BUILT_IN = {
  privacyUrl: "https://formandolideres.org/privacidade",
  termsUrl: "https://formandolideres.org/termos",
} as const;

let cached: Promise<GetLinksOutput> | undefined;

/** The addresses the website gives for the pages the app links to; asked once and kept while the app is open. */
function asked(): Promise<GetLinksOutput> {
  cached ??= getLinks().then(answer).catch((error: unknown) => {
    cached = undefined;
    throw error;
  });
  return cached;
}

/** The addresses of the pages the app links to: the website's when it answers, the built-in ones otherwise. */
export async function links(): Promise<GetLinksOutput> {
  try {
    return await asked();
  } catch {
    return { ...BUILT_IN, resetPasswordUrl: `${apiBaseUrl()}/reset-password` };
  }
}

/** Opens one of the website's pages over the app, in the system's in-app browser. */
export async function openSitePage(page: "privacyUrl" | "termsUrl"): Promise<boolean> {
  try {
    await WebBrowser.openBrowserAsync((await links())[page]);
    return true;
  } catch {
    return false;
  }
}
