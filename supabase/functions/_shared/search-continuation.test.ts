import {
  buildSearchContinuationToken,
  parseSearchContinuation,
  safeOpenContinuationToken,
} from "./search-continuation.ts";

function assert(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}

Deno.test("single-source continuation tokens retain their existing format", () => {
  assert(buildSearchContinuationToken({ overtureOffset: 20 }) === "overture:20",
    "Expected legacy Overture token");
  assert(buildSearchContinuationToken({ geoapifyOffset: 40 }) === "geoapify:40",
    "Expected legacy Geoapify token");
  assert(buildSearchContinuationToken({ googleValue: "opaque-token" }) === "google:opaque-token",
    "Expected namespaced Google cursor");
});

Deno.test("combined continuation preserves independent Overture, Geoapify and Google cursors", () => {
  const token = buildSearchContinuationToken({
    overtureOffset: 20, geoapifyOffset: 40, googleValue: "google-page-token",
  });
  assert(token?.startsWith("multi:"), "Multiple cursors must be combined");
  const parsed = parseSearchContinuation(token);
  assert(parsed.kind === "combined", "Expected combined continuation");
  if (parsed.kind !== "combined") return;
  assert(parsed.overtureOffset === 20, "Overture offset must survive");
  assert(parsed.geoapifyOffset === 40, "Geoapify offset must survive");
  assert(parsed.googleValue === "google-page-token", "Google token must survive");
  assert(safeOpenContinuationToken(token) === null,
    "Cache refresh must not replay a cursor that can spend Google quota");
});

Deno.test("combined open-data cursors can be safely cached without paid Google", () => {
  const token = buildSearchContinuationToken({ overtureOffset: 20, geoapifyOffset: 60 });
  assert(token !== null, "Expected a combined open cursor");
  assert(safeOpenContinuationToken(token) === token,
    "Open-only combined cursor should remain safe for cache paging");
});

Deno.test("combined tokens reject malformed, duplicated, unknown and excessive cursors", () => {
  for (const token of [
    "multi:", "multi:o=10", "multi:g=100", "multi:o=20&o=40",
    "multi:o=20&unknown=1", "multi:p=", "multi:p=bad%0Atoken",
  ]) {
    assert(parseSearchContinuation(token).kind === "invalid",
      "Malformed cursor should be rejected: " + token);
  }
});
