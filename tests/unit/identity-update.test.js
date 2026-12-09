import fs from 'node:fs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  ensureInitialized, Identity, IdentityPublicKey, IdentityPublicKeyInCreation,
  IdentitySigner, KeyType, PrivateKey, Purpose, SecurityLevel,
} from '@dashevo/evo-sdk';
import { transitionOperations } from '../../public/src/transitions/registry.js';

vi.mock('../../public/src/sdk-types.js', () => import('@dashevo/evo-sdk'));

const catalog = JSON.parse(fs.readFileSync(new URL('../../public/sdk-operation-catalog.json', import.meta.url), 'utf8'));
const definitions = JSON.parse(fs.readFileSync(new URL('../../public/api-definitions.json', import.meta.url), 'utf8'));
const ownerId = '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk';
const dpnsContractId = 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec';
let privateKeyWif;
let ownerIdentity;
let callEvo;

beforeAll(async () => {
  vi.stubGlobal('document', { getElementById: () => null, querySelectorAll: () => [] });
  ({ callEvo } = await import('../../public/src/operations.js'));
  await ensureInitialized();
  const key = PrivateKey.fromBytes(new Uint8Array(32).fill(1), 'testnet');
  privateKeyWif = key.toWIF();
  ownerIdentity = new Identity(ownerId);
  ownerIdentity.addPublicKey(new IdentityPublicKey({
    keyId: 7, purpose: Purpose.AUTHENTICATION, securityLevel: SecurityLevel.CRITICAL,
    keyType: KeyType.ECDSA_SECP256K1, data: key.getPublicKey().toBytes(),
  }));
});

afterAll(() => vi.unstubAllGlobals());

function mockIdentity() {
  return { fetch: vi.fn(async () => ownerIdentity) };
}

function registeredCall(key, values, sdk) {
  const { category } = catalog.operations.find(operation => operation.key === key);
  const { inputs } = definitions.transitions[category].transitions[key];
  const extra = Object.fromEntries(Object.entries(values).filter(([name]) => !inputs.some(input => input.name === name)));
  return callEvo(sdk, category, key, inputs, inputs.map(input => values[input.name]), false, extra);
}

function expectCodeParity(key, values, options) {
  const operation = transitionOperations[key];
  const { parameters } = catalog.operations.find(item => item.key === key);
  const declared = parameters[0].properties.map(property => property.name);
  expect(declared).toEqual(expect.arrayContaining(Object.keys(options)));
  const code = operation.renderCode(values);
  const sdkCall = code.split(`sdk.${operation.sdkMethod}({`)[1];
  expect(sdkCall).toBeDefined();
  for (const name of Object.keys(options)) expect(sdkCall).toMatch(new RegExp(`\\b${name}\\b`));
  expect(code).not.toContain(privateKeyWif);
  expect(() => new Function(`return async () => { ${code.replace(/^import .*;\n/m, '')} }`)).not.toThrow();
  return code;
}

describe('identity update', () => {
  const newKeyFields = { keyId: 8, purpose: 'AUTHENTICATION', securityLevel: 'HIGH', keyType: 'ECDSA_SECP256K1' };

  it('dispatches SDK key objects and adds each proof-of-possession key to the master signer', async () => {
    const firstKey = PrivateKey.fromBytes(new Uint8Array(32).fill(2), 'testnet');
    const secondKey = PrivateKey.fromBytes(new Uint8Array(32).fill(3), 'testnet');
    const firstWif = firstKey.toWIF();
    const secondWif = secondKey.toWIF();
    const contractBounds = { $type: 'documentType', id: dpnsContractId, documentTypeName: 'domain' };
    const values = {
      identityId: ownerId, privateKeyWif, disablePublicKeys: '9, 10',
      addPublicKeys: JSON.stringify([
        { ...newKeyFields, privateKeyWif: firstWif, isReadOnly: true, totalBudget: '9007199254740993', expiresAt: '1900000000000', contractBounds },
        { ...newKeyFields, keyId: 11, keyType: 'ECDSA_HASH160', privateKeyWif: secondWif },
      ]),
    };
    const update = vi.fn(async () => undefined);
    const sdk = { identities: { ...mockIdentity(), update } };
    const addMasterKey = vi.spyOn(IdentitySigner.prototype, 'addKeyFromWif');
    const addProofKey = vi.spyOn(IdentitySigner.prototype, 'addKey');
    let result;
    try {
      result = await registeredCall('identityUpdate', values, sdk);
      expect(addMasterKey).toHaveBeenCalledExactlyOnceWith(privateKeyWif);
      expect(addProofKey.mock.calls.map(([key]) => key.toWIF())).toEqual([firstWif, secondWif]);
    } finally {
      addMasterKey.mockRestore();
      addProofKey.mockRestore();
    }

    expect(sdk.identities.fetch).toHaveBeenCalledExactlyOnceWith(ownerId);
    expect(update).toHaveBeenCalledExactlyOnceWith({
      identity: ownerIdentity,
      signer: expect.any(IdentitySigner),
      addPublicKeys: [expect.any(IdentityPublicKeyInCreation), expect.any(IdentityPublicKeyInCreation)],
      disablePublicKeys: [9, 10],
    });
    const [options] = update.mock.calls[0];
    const [first, second] = options.addPublicKeys;
    expect(options.signer.keyCount).toBe(3);
    expect(first).toMatchObject({
      ...newKeyFields,
      data: firstKey.getPublicKey().toBytes(),
      isReadOnly: true,
      totalBudget: 9007199254740993n,
      expiresAt: 1900000000000n,
    });
    expect(first.contractBounds.toJSON()).toEqual(contractBounds);
    expect(second).toMatchObject({
      ...newKeyFields, keyId: 11, keyType: 'ECDSA_HASH160', isReadOnly: false,
      data: new Uint8Array(Buffer.from(secondKey.getPublicKeyHash(), 'hex')),
    });
    expect(second.totalBudget).toBeUndefined();
    expect(result).toEqual({ status: 'success', identityId: ownerId, message: 'Identity updated successfully' });
    const code = expectCodeParity('identityUpdate', values, options);
    expect(code).toContain('new IdentityPublicKeyInCreation');
    expect(code).toContain('signer.addKey(privateKey)');
    for (const wif of [firstWif, secondWif]) {
      expect(code).not.toContain(wif);
      expect(JSON.stringify(result)).not.toContain(wif);
    }
  });

  it('continues to accept disable-only updates', async () => {
    const update = vi.fn(async () => undefined);
    await registeredCall('identityUpdate', { identityId: ownerId, privateKeyWif, disablePublicKeys: '9' }, {
      identities: { ...mockIdentity(), update },
    });
    expect(update).toHaveBeenCalledExactlyOnceWith({
      identity: ownerIdentity, signer: expect.any(IdentitySigner), addPublicKeys: undefined, disablePublicKeys: [9],
    });
    expect(update.mock.calls[0][0].signer.keyCount).toBe(1);
  });

  it.each([
    ['a non-array', '{"keyId":8}', 'Keys to add must be a JSON array'],
    ['a non-object entry', [null], 'Key to add #1 must be an object'],
    ['a missing WIF', [newKeyFields], 'privateKeyWif is required'],
    ['a key ID outside the SDK range', [{ ...newKeyFields, keyId: 2 ** 32 }], 'keyId must be an integer'],
    ['an unknown purpose', [{ ...newKeyFields, purpose: 'UNKNOWN' }], 'purpose must be a named SDK key purpose'],
    ['an unknown security level', [{ ...newKeyFields, securityLevel: 'UNKNOWN' }], 'securityLevel must be MASTER, CRITICAL, HIGH, or MEDIUM'],
    ['a key type without WIF-based signing support', [{ ...newKeyFields, keyType: 'BLS12_381' }], 'keyType must be ECDSA_SECP256K1 or ECDSA_HASH160'],
    ['non-boolean read-only', [{ ...newKeyFields, isReadOnly: 'true' }], 'isReadOnly must be a boolean'],
    ['an imprecise budget', [{ ...newKeyFields, totalBudget: 2 ** 53 }], 'totalBudget must be an unsigned 64-bit integer'],
    ['a budget on a MASTER key', [{ ...newKeyFields, securityLevel: 'MASTER', totalBudget: '1000' }], 'limits require an AUTHENTICATION key below MASTER'],
    ['invalid contract bounds', [{ ...newKeyFields, contractBounds: { $type: 'singleContract', id: 'invalid' } }], 'contractBounds must contain a valid bound type and Base58 ID'],
  ])('rejects %s before fetching the identity', async (_description, addPublicKeys, message) => {
    const update = vi.fn();
    const sdk = { identities: { ...mockIdentity(), update } };
    await expect(registeredCall('identityUpdate', { identityId: ownerId, privateKeyWif, addPublicKeys }, sdk)).rejects.toThrow(message);
    expect(sdk.identities.fetch).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });

  it('redacts key material in JSON and WIF validation errors', async () => {
    const secret = 'never-output-this-new-key';
    const values = { identityId: ownerId, privateKeyWif };
    const sdk = { identities: mockIdentity() };
    await expect(registeredCall('identityUpdate', {
      ...values, addPublicKeys: `[{"privateKeyWif": "${secret}"`,
    }, sdk)).rejects.toThrow(/^Keys to add must be a valid JSON array$/);
    await expect(registeredCall('identityUpdate', {
      ...values, addPublicKeys: [{ ...newKeyFields, privateKeyWif: secret }],
    }, sdk)).rejects.toThrow(/^Key to add #1 privateKeyWif must be a valid WIF$/);
  });
});
