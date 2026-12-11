/** Kenyan mobile number in any common form (07…, 01…, 254…, +254…) → E.164, or null if it isn't one. */
export function toKenyanE164(input: string): string | null {
  const digits = input.replace(/[\s()-]/g, "");
  const m = /^(?:\+?254|0)?([17]\d{8})$/.exec(digits);
  return m ? `+254${m[1]}` : null;
}
