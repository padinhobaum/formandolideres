/** The website answered with something that is not the data the app asked for, such as a web page. */
export class UnexpectedAnswerError extends Error {
  constructor() {
    super("The backend answered with something that is not the requested data.");
    this.name = "UnexpectedAnswerError";
  }
}

/**
 * Passes on what a read returned only when it is data. A website that does not have the app's addresses yet
 * answers them with its own page, and a screen that drew that page as data would close the app.
 */
export function answer<T>(value: T): T {
  if (value === null || typeof value !== "object") throw new UnexpectedAnswerError();
  return value;
}

/**
 * Whether a successful answer from the app's addresses carries data. The app's addresses always answer in JSON;
 * anything else that reports success is a page from a website that does not have them.
 */
export function carriesData(contentType: string | null): boolean {
  return contentType !== null && contentType.toLowerCase().includes("json");
}
