import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";

/** Opens a web address over the app in the system's in-app browser; false when it could not be opened. */
export async function openInApp(url: string): Promise<boolean> {
  try {
    await WebBrowser.openBrowserAsync(url);
    return true;
  } catch {
    return false;
  }
}

/** Hands a link to the app that owns it (YouTube, Drive, the browser); false when nothing can open it. */
export async function openExternal(url: string): Promise<boolean> {
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}
