const UUID_BYTES = 16;
const VERSION_BYTE = 6;
const VARIANT_BYTE = 8;

/**
 * Id of the transaction created by an occurrence of a rule. It is always the same for the same
 * occurrence, so two devices that create it while offline do not duplicate it when they sync.
 * It has the format of a UUID version 8 (custom content).
 */
export async function occurrenceId(ruleId: string, index: number): Promise<string> {
  const name = new TextEncoder().encode(`${ruleId}/${index}`);
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', name)).slice(0, UUID_BYTES);
  bytes[VERSION_BYTE] = (bytes[VERSION_BYTE] & 0x0f) | 0x80;
  bytes[VARIANT_BYTE] = (bytes[VARIANT_BYTE] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}
