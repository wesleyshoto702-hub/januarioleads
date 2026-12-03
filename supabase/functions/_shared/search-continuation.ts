/** Offline-testable Buscar Leads continuation token gate.
 *
 * Never treat an unknown or malformed token as an external-provider request:
 * doing that could spend a paid Google API quota on a typo/stale cache value.
 * Google tokens MUST be namespaced.
 */
export type SearchContinuation =
  | { kind: "first" }
  | { kind: "overture" | "geoapify"; offset: number }
  | { kind: "google"; value: string }
  | {
      kind: "combined";
      overtureOffset: number | null;
      geoapifyOffset: number | null;
      googleValue: string | null;
    }
  | { kind: "invalid" };

const OFFSETS = new Set([20, 40, 60, 80]);
const MAX_TOKEN_LENGTH = 4096;

export function parseSearchContinuation(value: unknown): SearchContinuation {
  if (value === undefined || value === null || value === "") return { kind: "first" };
  if (typeof value !== "string" || !value.trim() ||
      value.length > MAX_TOKEN_LENGTH || value !== value.trim()) {
    return { kind: "invalid" };
  }
  const open = /^(overture|geoapify):(20|40|60|80)$/.exec(value);
  if (open) {
    const kind = open[1] as "overture" | "geoapify";
    const offset = Number(open[2]);
    if (!OFFSETS.has(offset)) return { kind: "invalid" };
    return { kind, offset };
  }
  if (value.startsWith("google:")) {
    const token = value.slice("google:".length);
    if (!token || /[\x00-\x1f\x7f]/.test(token)) return { kind: "invalid" };
    return { kind: "google", value: token };
  }
  if (value.startsWith("multi:")) {
    const params = new URLSearchParams(value.slice("multi:".length));
    const keys = Array.from(params.keys());
    if (!keys.length || keys.some(key => !["o", "g", "p"].includes(key)) ||
        keys.some(key => params.getAll(key).length !== 1)) {
      return { kind: "invalid" };
    }
    const parseOffset = (key: string): number | null | false => {
      if (!params.has(key)) return null;
      const raw = params.get(key) ?? "";
      if (!/^(20|40|60|80)$/.test(raw)) return false;
      return Number(raw);
    };
    const overtureOffset = parseOffset("o");
    const geoapifyOffset = parseOffset("g");
    const googleValue = params.has("p") ? params.get("p") : null;
    if (overtureOffset === false || geoapifyOffset === false ||
        (googleValue !== null && (!googleValue || googleValue.length > MAX_TOKEN_LENGTH ||
          /[\x00-\x1f\x7f]/.test(googleValue)))) {
      return { kind: "invalid" };
    }
    return { kind: "combined", overtureOffset, geoapifyOffset, googleValue };
  }
  return { kind: "invalid" };
}

export function buildSearchContinuationToken(input: {
  overtureOffset?: number | null;
  geoapifyOffset?: number | null;
  googleValue?: string | null;
}): string | null {
  const params = new URLSearchParams();
  if (input.overtureOffset != null) {
    if (!OFFSETS.has(input.overtureOffset)) throw new Error("Invalid Overture offset");
    params.set("o", String(input.overtureOffset));
  }
  if (input.geoapifyOffset != null) {
    if (!OFFSETS.has(input.geoapifyOffset)) throw new Error("Invalid Geoapify offset");
    params.set("g", String(input.geoapifyOffset));
  }
  if (input.googleValue != null) {
    if (!input.googleValue || input.googleValue.length > MAX_TOKEN_LENGTH ||
        /[\x00-\x1f\x7f]/.test(input.googleValue)) {
      throw new Error("Invalid Google continuation token");
    }
    params.set("p", input.googleValue);
  }
  if (!params.size) return null;
  if (params.size === 1) {
    if (params.has("o")) return "overture:" + params.get("o");
    if (params.has("g")) return "geoapify:" + params.get("g");
    return "google:" + (input.googleValue ?? "");
  }
  return "multi:" + params.toString();
}

/** Stored/replayed cache should never continue to paid Google Places. */
export function safeOpenContinuationToken(value: unknown): string | null {
  const parsed = parseSearchContinuation(value);
  if (parsed.kind === "overture" || parsed.kind === "geoapify") {
    return parsed.kind + ":" + parsed.offset;
  }
  if (parsed.kind === "combined" && parsed.googleValue === null) {
    return buildSearchContinuationToken({
      overtureOffset: parsed.overtureOffset,
      geoapifyOffset: parsed.geoapifyOffset,
    });
  }
  return null;
}
