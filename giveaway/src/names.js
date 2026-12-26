export const MAX_NAME = 40;

// Drops control and bidi-override characters but keeps the joiners emoji need.
export function cleanName(raw) {
  const text = String(raw ?? "")
    .normalize("NFC")
    .replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return [...text].slice(0, MAX_NAME).join("").trim();
}

// "@Somchai" and "somchai" are the same person.
export function nameKey(name) {
  return cleanName(name).replace(/^@+/, "").trim().toLowerCase();
}
