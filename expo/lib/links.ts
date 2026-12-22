import * as WebBrowser from "expo-web-browser";

import { answer } from "./answer";
import { getLinks, type GetLinksOutput } from "./api.gen";

let cached: Promise<GetLinksOutput> | undefined;

/** The website's addresses for the pages the app links to; asked once and kept while the app is open. */
export function links(): Promise<GetLinksOutput> {
  cached ??= getLinks().then(answer).catch((error: unknown) => {
    cached = undefined;
    throw error;
  });
  return cached;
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
