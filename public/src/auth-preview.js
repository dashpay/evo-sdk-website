// Identity key IDs are u32 at the WASM boundary, where larger values wrap.
export const MAX_KEY_ID = 0xFFFFFFFF;

export function getPreviewKeyId(rawPrivateKey, allowKeyId) {
  if (!allowKeyId || !rawPrivateKey) return undefined;
  const colonIndex = rawPrivateKey.lastIndexOf(':');
  if (colonIndex <= 0) return undefined;
  const suffix = rawPrivateKey.slice(colonIndex + 1).trim();
  if (!suffix) return undefined;
  if (!/^\d+$/.test(suffix)) return undefined;
  const keyId = Number(suffix);
  return keyId <= MAX_KEY_ID ? keyId : undefined;
}
