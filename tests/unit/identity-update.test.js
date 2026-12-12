import crypto from 'node:crypto';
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
let collectAuthArgs;
let computeAuthRequirements;
let updateAuthInputsVisibility;
let elements;
let newKeyWif;

beforeAll(async () => {
  vi.stubGlobal('document', { getElementById: () => null, querySelectorAll: () => [] });
  ({ callEvo } = await import('../../public/src/operations.js'));
  ({ collectAuthArgs, computeAuthRequirements, updateAuthInputsVisibility } = await import('../../public/src/auth.js'));
  ({ elements } = await import('../../public/src/state.js'));
  await ensureInitialized();
  const key = PrivateKey.fromBytes(new Uint8Array(32).fill(1), 'testnet');
  privateKeyWif = key.toWIF();
  newKeyWif = PrivateKey.fromBytes(new Uint8Array(32).fill(4), 'testnet').toWIF();
  ownerIdentity = new Identity(ownerId);
  ownerIdentity.addPublicKey(new IdentityPublicKey({
    keyId: 7, purpose: Purpose.AUTHENTICATION, securityLevel: SecurityLevel.CRITICAL,
    keyType: KeyType.ECDSA_SECP256K1, data: key.getPublicKey().toBytes(),
  }));
});

afterAll(() => vi.unstubAllGlobals());

// Base58Check of the testnet prefix and a fixed fake secret without the
// compression flag, which makes PrivateKey.fromWIF derive a 65-byte public key.
function uncompressedTestnetWif(secret) {
  const payload = Buffer.concat([Buffer.from([0xef]), Buffer.from(secret)]);
  const checksum = crypto.createHash('sha256').update(crypto.createHash('sha256').update(payload).digest()).digest();
  const bytes = Buffer.concat([payload, checksum.subarray(0, 4)]);
  const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let number = BigInt(`0x${bytes.toString('hex')}`);
  let text = '';
  while (number > 0n) {
    text = alphabet[Number(number % 58n)] + text;
    number /= 58n;
  }
  return '1'.repeat(bytes.findIndex(byte => byte !== 0)) + text;
}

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
  const newKeyFields = { purpose: 'AUTHENTICATION', securityLevel: 'HIGH', keyType: 'ECDSA_SECP256K1' };

  it('dispatches SDK key objects with the assigned key IDs and signs with the SECP256K1 key', async () => {
    const firstKey = PrivateKey.fromBytes(new Uint8Array(32).fill(2), 'testnet');
    const secondKey = PrivateKey.fromBytes(new Uint8Array(32).fill(3), 'testnet');
    const firstWif = firstKey.toWIF();
    const secondWif = secondKey.toWIF();
    const contractBounds = { $type: 'documentType', id: dpnsContractId, documentTypeName: 'domain' };
    const values = {
      identityId: ownerId, privateKeyWif, disablePublicKeys: '9, 10',
      addPublicKeys: JSON.stringify([
        { ...newKeyFields, keyId: 8, isReadOnly: true, totalBudget: '9007199254740993', expiresAt: '1900000000000', contractBounds },
        { ...newKeyFields, keyType: 'ECDSA_HASH160' },
      ]),
      addPublicKeyWifs: ` ${firstWif} , ${secondWif} `,
    };
    const update = vi.fn(async () => undefined);
    const sdk = { identities: { ...mockIdentity(), update } };
    const addMasterKey = vi.spyOn(IdentitySigner.prototype, 'addKeyFromWif');
    const addProofKey = vi.spyOn(IdentitySigner.prototype, 'addKey');
    let result;
    try {
      result = await registeredCall('identityUpdate', values, sdk);
      expect(addMasterKey).toHaveBeenCalledExactlyOnceWith(privateKeyWif);
      // The HASH160 key does not sign its own registration.
      expect(addProofKey.mock.calls.map(([key]) => key.toWIF())).toEqual([firstWif]);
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
    expect(options.signer.keyCount).toBe(2);
    expect(first).toMatchObject({
      ...newKeyFields,
      keyId: 8,
      data: firstKey.getPublicKey().toBytes(),
      isReadOnly: true,
      totalBudget: 9007199254740993n,
      expiresAt: 1900000000000n,
    });
    expect(first.contractBounds.toJSON()).toEqual(contractBounds);
    expect(second).toMatchObject({
      ...newKeyFields, keyId: 9, keyType: 'ECDSA_HASH160', isReadOnly: false,
      data: new Uint8Array(Buffer.from(secondKey.getPublicKeyHash(), 'hex')),
    });
    expect(second.totalBudget).toBeUndefined();
    expect(result).toEqual({
      status: 'success', identityId: ownerId, addedKeyIds: [8, 9], message: 'Identity updated successfully. Added key IDs: 8, 9',
    });
    const code = expectCodeParity('identityUpdate', values, options);
    expect(code).toContain('new IdentityPublicKeyInCreation');
    expect(code).toContain('if (key.keyType === "ECDSA_SECP256K1") signer.addKey(privateKey);');
    expect(code).toContain('PrivateKey.fromWIF(newKeyWifs[index])');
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
    ['a WIF inside the JSON', [{ ...newKeyFields, privateKeyWif: 'x' }], 'Key to add #1 must not include privateKeyWif'],
    ['an empty WIF', [newKeyFields, newKeyFields], 'Key to add #2 private key is required', () => `${newKeyWif},`],
    ['too few WIFs', [newKeyFields, newKeyFields], 'one WIF per key to add (2 keys, 1 WIFs)'],
    ['a missing WIF field', [newKeyFields], 'one WIF per key to add (1 keys, 0 WIFs)', () => ''],
    ['WIFs without keys to add', undefined, 'Private keys for keys to add were given, but there are no keys to add'],
    ['a key ID outside the SDK range', [{ ...newKeyFields, keyId: 2 ** 32 }], 'keyId must be an integer'],
    ['an unknown purpose', [{ ...newKeyFields, purpose: 'UNKNOWN' }], 'purpose must be a named SDK key purpose'],
    ['an unknown security level', [{ ...newKeyFields, securityLevel: 'UNKNOWN' }], 'securityLevel must be MASTER, CRITICAL, HIGH, or MEDIUM'],
    ['a key type without WIF-based signing support', [{ ...newKeyFields, keyType: 'BLS12_381' }], 'keyType must be ECDSA_SECP256K1 or ECDSA_HASH160'],
    ['non-boolean read-only', [{ ...newKeyFields, isReadOnly: 'true' }], 'isReadOnly must be a boolean'],
    ['an imprecise budget', [{ ...newKeyFields, totalBudget: 2 ** 53 }], 'totalBudget must be an unsigned 64-bit integer'],
    ['a budget on a MASTER key', [{ ...newKeyFields, securityLevel: 'MASTER', totalBudget: '1000' }], 'limits require an AUTHENTICATION key below MASTER'],
    ['invalid contract bounds', [{ ...newKeyFields, contractBounds: { $type: 'singleContract', id: 'invalid' } }], 'contractBounds must contain a valid bound type and Base58 ID'],
    ['an uncompressed WIF', [newKeyFields], 'Key to add #1 private key must be a compressed WIF', () => uncompressedTestnetWif(new Uint8Array(32).fill(5))],
  ])('rejects %s before fetching the identity', async (_description, addPublicKeys, message, wifs = () => newKeyWif) => {
    const addPublicKeyWifs = wifs();
    const update = vi.fn();
    const sdk = { identities: { ...mockIdentity(), update } };
    await expect(registeredCall('identityUpdate', {
      identityId: ownerId, privateKeyWif, addPublicKeys, addPublicKeyWifs,
    }, sdk)).rejects.toThrow(message);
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
      ...values, addPublicKeys: [{ ...newKeyFields, privateKeyWif: secret }], addPublicKeyWifs: newKeyWif,
    }, sdk)).rejects.toThrow(/^Key to add #1 must not include privateKeyWif; enter it in Private Keys for Keys to Add$/);
    await expect(registeredCall('identityUpdate', {
      ...values, addPublicKeys: [newKeyFields], addPublicKeyWifs: secret,
    }, sdk)).rejects.toThrow(/^Key to add #1 private key must be a valid WIF$/);
    await expect(registeredCall('identityUpdate', {
      ...values, addPublicKeys: [newKeyFields], addPublicKeyWifs: `${secret},${secret}`,
    }, sdk)).rejects.toThrow(/^Private keys for keys to add must list one WIF per key to add \(1 keys, 2 WIFs\)$/);
  });

  describe('key IDs', () => {
    async function addKeys(addPublicKeys, addPublicKeyWifs) {
      const update = vi.fn(async () => undefined);
      const sdk = { identities: { ...mockIdentity(), update } };
      const result = await registeredCall('identityUpdate', { identityId: ownerId, privateKeyWif, addPublicKeys, addPublicKeyWifs }, sdk);
      return { update, result };
    }

    it('assigns the next IDs after the highest existing key ID when keyId is omitted', async () => {
      const secondWif = PrivateKey.fromBytes(new Uint8Array(32).fill(6), 'testnet').toWIF();
      const { update, result } = await addKeys([newKeyFields, newKeyFields], `${newKeyWif},${secondWif}`);
      expect(update.mock.calls[0][0].addPublicKeys.map(key => key.keyId)).toEqual([8, 9]);
      expect(result.addedKeyIds).toEqual([8, 9]);
    });

    it('accepts keyIds that match the assigned IDs', async () => {
      const { update } = await addKeys([{ ...newKeyFields, keyId: '8' }], newKeyWif);
      expect(update.mock.calls[0][0].addPublicKeys[0].keyId).toBe(8);
    });

    it('rejects a keyId that Platform would replace, naming the assigned ID', async () => {
      await expect(addKeys([{ ...newKeyFields, keyId: 11 }], newKeyWif)).rejects.toThrow(
        "Key to add #1 keyId must be 8: Platform assigns new key IDs in order after the identity's highest key ID",
      );
      const secondWif = PrivateKey.fromBytes(new Uint8Array(32).fill(6), 'testnet').toWIF();
      await expect(addKeys([newKeyFields, { ...newKeyFields, keyId: 8 }], `${newKeyWif},${secondWif}`)).rejects.toThrow(
        'Key to add #2 keyId must be 9',
      );
    });
  });

  it('rejects unquoted unsafe integer limits in the generated snippet', async () => {
    const code = transitionOperations.identityUpdate.renderCode({ identityId: ownerId });
    const run = new Function('sdk', 'IdentitySigner', 'PrivateKey', 'IdentityPublicKeyInCreation', 'ContractBounds',
      'privateKeyWif', 'addPublicKeysJson', 'addPublicKeyWifs', 'disablePublicKeys',
      `return (async () => { ${code.replace(/^import .*;\n/m, '')} })();`);
    const update = vi.fn(async () => undefined);
    const sdk = { identities: { fetch: async () => ownerIdentity, update } };
    const args = [sdk, IdentitySigner, PrivateKey, IdentityPublicKeyInCreation, (await import('@dashevo/evo-sdk')).ContractBounds, privateKeyWif];
    const json = limit => `[{"purpose":"AUTHENTICATION","securityLevel":"HIGH","keyType":"ECDSA_SECP256K1","totalBudget":${limit}}]`;
    await expect(run(...args, json('9007199254740993'), newKeyWif, '')).rejects.toThrow('Quote totalBudget as a decimal string');
    await expect(run(...args, json('"9007199254740993"'), newKeyWif, '')).resolves.toBeUndefined();
    const [key] = update.mock.calls[0][0].addPublicKeys;
    expect(key.keyId).toBe(8);
    expect(key.totalBudget).toBe(9007199254740993n);
    const uncompressed = uncompressedTestnetWif(new Uint8Array(32).fill(5));
    await expect(run(...args, json('"1"'), uncompressed, '')).rejects.toThrow('Use a compressed WIF for each key to add');
    await expect(run(...args, `[${JSON.stringify({ ...newKeyFields, keyId: 11 })}]`, newKeyWif, '')).rejects.toThrow('keyId must be 8');

    // A WIF pasted unquoted into the old privateKeyWif property must not reach the parse error.
    const parseError = await run(...args, `[{"privateKeyWif":${newKeyWif}}]`, newKeyWif, '').catch(error => error);
    expect(parseError.message).toBe('Keys to add must be a valid JSON array');
    expect(parseError.message).not.toContain(newKeyWif.slice(0, 4));
    await expect(run(...args, `[{"privateKeyWif":"${newKeyWif}"}]`, newKeyWif, '')).rejects.toThrow('Put private keys in addPublicKeyWifs');
  });

  it('rejects a key ID suffix on the signing key', () => {
    const auth = computeAuthRequirements('identityUpdate', definitions.transitions.identity.transitions.identityUpdate);
    expect(auth.privateKey.allowKeyId).toBe(false);
    const { identityIdInput, privateKeyInput } = elements;
    Object.assign(elements, { identityIdInput: { value: ownerId }, privateKeyInput: { value: `${privateKeyWif}:7` } });
    try {
      expect(() => collectAuthArgs(auth)).toThrow('Key ID suffix is not supported for this operation.');
    } finally {
      Object.assign(elements, { identityIdInput, privateKeyInput });
    }
  });

  it('only shows the key ID suffix hint for operations that accept it', () => {
    const { privateKeyLabel } = elements;
    elements.privateKeyLabel = { textContent: '' };
    try {
      updateAuthInputsVisibility(computeAuthRequirements('identityUpdate', definitions.transitions.identity.transitions.identityUpdate));
      expect(elements.privateKeyLabel.textContent).toBe('Private Key (WIF or hex)');
      updateAuthInputsVisibility(computeAuthRequirements('identityCreditTransfer', definitions.transitions.identity.transitions.identityCreditTransfer));
      expect(elements.privateKeyLabel.textContent).toBe('Private Key (WIF or hex, optionally with :keyId)');
    } finally {
      elements.privateKeyLabel = privateKeyLabel;
    }
  });
});
