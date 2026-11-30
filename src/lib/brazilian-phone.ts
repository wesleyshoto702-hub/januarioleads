/** Format-only Brazilian contact helpers; they do not verify that a number is active. */
export function normalizeBrazilianPhone(value: string | null | undefined) {
  let digits = (value ?? "").replace(/\D/g, "").replace(/^0+/, "");
  if (!digits) return "";
  // A local number in DDD 55 also starts with 55.
  if (digits.length === 10 || digits.length === 11) digits = "55" + digits;
  else if (!digits.startsWith("55")) digits = "55" + digits;
  return digits;
}
export function hasPlausibleBrazilianPhone(value: string | null | undefined): boolean {
  if(typeof value!=="string" || !value.trim())return false;
  // Reject placeholders, text, explicit foreign country codes and multiple phone numbers.
  if(!/^[+0-9\s().-]+$/.test(value))return false;
  if(/^\s*\+/.test(value)&&!/^\s*\+55/.test(value))return false;
  return /^55[1-9]\d{9,10}$/.test(normalizeBrazilianPhone(value));
}
