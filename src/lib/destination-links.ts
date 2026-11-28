/**
 * Package destinations are free text typed by the admin ("Kandy", "ella", "Yala National Park").
 * These helpers match that text to real Destination records so pages can link to them.
 */

export interface LinkableDestination {
  name: string;
  slug: string;
}

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Matches each package destination name to a destination record (by name or slug), keeping order. */
export function matchDestinations<T extends LinkableDestination>(names: string[], all: T[]): Map<string, T> {
  const byKey = new Map<string, T>();
  for (const d of all) {
    byKey.set(normalize(d.name), d);
    byKey.set(normalize(d.slug), d);
  }
  const result = new Map<string, T>();
  for (const name of names) {
    const match = byKey.get(normalize(name));
    if (match) result.set(name, match);
  }
  return result;
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Destinations whose name is mentioned (as a whole word) in the given text. */
export function destinationsMentionedIn<T extends LinkableDestination>(text: string, all: T[]): T[] {
  return all.filter((d) => d.name.trim().length > 2 && new RegExp(`\\b${escapeRegExp(d.name.trim())}\\b`, "i").test(text));
}
