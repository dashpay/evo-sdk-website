import { describe, expect, it } from 'vitest';
import { getIdentityKey } from '../../public/src/transition-auth.js';

// Mimics wasm-bindgen's u32 coercion in Identity.getPublicKeyById: out-of-range
// numbers wrap modulo 2^32 and fractions truncate, returning a different key.
function wrappingIdentity(keys) {
  return {
    publicKeys: keys,
    getPublicKeyById(id) {
      const wrapped = Number(BigInt.asUintN(32, BigInt(Math.trunc(Number.isFinite(id) ? id : 0))));
      return keys.find(key => key.keyId === wrapped);
    },
  };
}

describe('getIdentityKey', () => {
  const identity = wrappingIdentity([
    { keyId: 0, securityLevel: 'MASTER' },
    { keyId: 1, securityLevel: 'HIGH' },
  ]);

  it('returns the key with exactly the requested ID', () => {
    expect(getIdentityKey(identity, 1).keyId).toBe(1);
  });

  it('rejects IDs that would wrap or truncate to another key', () => {
    for (const keyId of [4294967296, 4294967297, -4294967295, 1.9, NaN, Infinity, 2 ** 53]) {
      expect(() => getIdentityKey(identity, keyId)).toThrow('Identity key ID must be an integer from 0 to 4294967295');
    }
  });

  it('reports a missing in-range key', () => {
    expect(() => getIdentityKey(identity, 7)).toThrow('Identity key not found: 7');
  });

  it('falls back to the first key at an allowed security level when no ID is given', () => {
    expect(getIdentityKey(identity, undefined).keyId).toBe(1);
  });
});
