import { MAX_KEY_ID } from './auth-preview.js';
import { IdentitySigner, PrivateKey } from './sdk-types.js';

export const DEFAULT_SECURITY_LEVELS = ['CRITICAL', 'HIGH', 'MEDIUM'];
export const CONTRACT_SECURITY_LEVELS = ['CRITICAL', 'HIGH'];

// Identity key IDs are u32. wasm-bindgen wraps out-of-range numbers (and
// truncates fractions) instead of rejecting them, so getPublicKeyById(2 ** 32 + 1)
// would silently return key 1. Validate before, and confirm after, every lookup.

function lookupKeyById(identity, keyId) {
  if (!Number.isInteger(keyId) || keyId < 0 || keyId > MAX_KEY_ID) {
    throw new Error(`Identity key ID must be an integer from 0 to ${MAX_KEY_ID}`);
  }
  const key = identity.getPublicKeyById(keyId);
  return key && key.keyId === keyId ? key : undefined;
}

export function getIdentityKey(identity, keyId, securityLevels = DEFAULT_SECURITY_LEVELS) {
  if (keyId !== undefined) {
    const key = lookupKeyById(identity, keyId);
    if (!key) throw new Error(`Identity key not found: ${keyId}`);
    return key;
  }
  const key = identity.publicKeys.find(candidate => securityLevels.includes(candidate.securityLevel));
  if (!key) throw new Error('No suitable identity key found for signing');
  return key;
}

export function createSigner(privateKeyWif) {
  if (!privateKeyWif) throw new Error('Private key is required');
  const signer = new IdentitySigner();
  signer.addKeyFromWif(privateKeyWif);
  return signer;
}

export async function prepareTransition(client, identityId, privateKeyWif, keyId, securityLevels = DEFAULT_SECURITY_LEVELS) {
  const identity = await client.identities.fetch(identityId);
  if (!identity) throw new Error(`Identity not found: ${identityId}`);
  const identityKey = getIdentityKey(identity, keyId, securityLevels);
  const signer = createSigner(privateKeyWif);
  return { identity, identityKey, signer };
}

export async function prepareAuthenticationSigning(sdk, identityId, privateKeyWif, keyId, securityLevels = DEFAULT_SECURITY_LEVELS) {
  if (!privateKeyWif) throw new Error('Private key is required');
  const privateKey = PrivateKey.fromWIF(privateKeyWif);
  const identity = await sdk.identities.fetch(identityId);
  if (!identity) throw new Error(`Identity not found: ${identityId}`);
  const candidates = keyId == null ? identity.publicKeys : [lookupKeyById(identity, keyId)];
  const hash = privateKey.getPublicKeyHash();
  const identityKey = candidates.find(key => key
    && key.purpose === 'AUTHENTICATION'
    && key.disabledAt == null
    && securityLevels.includes(key.securityLevel)
    && key.getPublicKeyHash() === hash);
  if (!identityKey) throw new Error('No enabled authentication key at the required security level matches the WIF');
  const signer = new IdentitySigner();
  signer.addKey(privateKey);
  return { identity, identityKey, signer };
}

export function renderAuthenticationSigning(identityIdExpression, keyId, securityLevels = DEFAULT_SECURITY_LEVELS) {
  return [
    `const identity = await sdk.identities.fetch(${identityIdExpression});`,
    "if (!identity) throw new Error('Identity not found');",
    'const privateKey = PrivateKey.fromWIF(privateKeyWif);',
    keyId == null
      ? 'const candidates = identity.publicKeys;'
      : `const candidates = [identity.getPublicKeyById(${JSON.stringify(keyId)})];`,
    "const identityKey = candidates.find(key => key?.purpose === 'AUTHENTICATION'",
    `  && key.disabledAt == null && ${JSON.stringify(securityLevels)}.includes(key.securityLevel)`,
    '  && key.getPublicKeyHash() === privateKey.getPublicKeyHash());',
    "if (!identityKey) throw new Error('No matching authentication key');",
    'const signer = new IdentitySigner();',
    'signer.addKey(privateKey);',
  ];
}
