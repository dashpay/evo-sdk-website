import fs from 'node:fs';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LOCAL_QUERIES,
  PROOF_CAPABLE,
  SUPPORTED_QUERIES,
  WALLET_CATEGORY_DEFINITIONS,
} from '../../public/src/definitions-data.js';

// Dispatch coverage for the SDK utilities and document builders in
// utility-operations.js (reached through callEvo): argument conversion into
// SDK objects, validation before the SDK is called, explicit serialization of
// getter-only results, and that secrets never reach results or errors.

const sdkTypes = vi.hoisted(() => {
  const record = kind => (...args) => ({ kind, args });
  class Document {
    constructor(options) { this.kind = 'Document'; this.options = options; }
    static fromJSON(json, pv) { return { kind: 'DocumentFromJSON', json, pv }; }
  }
  class IdentitySigner {
    constructor() { this.keys = []; }
    addKeyFromWif(wif) {
      if (wif === 'bad-wif') throw new Error('key base58 error');
      this.keys.push(wif);
    }
  }
  return {
    DataContract: {
      fromJSON: vi.fn((json, fullValidation, pv) => {
        if (!json.$formatVersion) throw new Error('$formatVersion not found in map');
        return { kind: 'DataContract', json, fullValidation, pv };
      }),
    },
    Document,
    ensureInitialized: vi.fn(async () => {}),
    Identity: { fromJSON: vi.fn(record('Identity')) },
    IdentityPublicKey: { fromJSON: vi.fn((json, pv) => ({ kind: 'IdentityPublicKey', json, pv })) },
    IdentitySigner,
    PlatformVersion: { latest: () => 'PV_LATEST' },
    PrivateKey: {
      fromWIF: vi.fn(wif => {
        if (wif === 'bad-wif') throw new Error('key base58 error');
        return { kind: 'PrivateKey', wif };
      }),
    },
  };
});

vi.mock('../../public/src/sdk-types.js', () => sdkTypes);

let callEvo;
let decodeBytes;

beforeAll(async () => {
  // operations.js transitively imports state.js, which touches `document` at
  // import time (same shim as operations-dispatch.test.js).
  vi.stubGlobal('document', {
    getElementById: () => null,
    querySelectorAll: () => [],
  });
  ({ callEvo } = await import('../../public/src/operations.js'));
  ({ decodeBytes } = await import('../../public/src/utility-operations.js'));
});

beforeEach(() => {
  vi.clearAllMocks();
});

function run(client, itemKey, values = {}) {
  return callEvo(client, 'queries', itemKey, [], [], false, values);
}

const CONTRACT_JSON = { $formatVersion: '1', id: 'contract-id', ownerId: 'owner', version: 1, documentSchemas: {} };
const KEY_JSON = { id: 3, purpose: 1, securityLevel: 2, type: 0, data: 'AjxyrdtP3wmvlPDJTX/pKjhqfnDPih2FkWOGuyU1x7Gx' };
const SECRET_WIF = 'cSecretWifThatMustNeverBeEchoed';

describe('calculateTokenId', () => {
  it('passes the trimmed contract ID and integer position to tokens.calculateId', async () => {
    const c = { tokens: { calculateId: vi.fn().mockResolvedValue('token-id') } };
    await expect(run(c, 'calculateTokenId', { contractId: ' contract ', tokenPosition: 0 })).resolves.toBe('token-id');
    expect(c.tokens.calculateId).toHaveBeenCalledWith('contract', 0);
    await run(c, 'calculateTokenId', { contractId: 'contract', tokenPosition: '65535' });
    expect(c.tokens.calculateId).toHaveBeenLastCalledWith('contract', 65535);
  });

  it('rejects positions the wasm boundary would silently wrap', async () => {
    const c = { tokens: { calculateId: vi.fn() } };
    for (const tokenPosition of [-1, 65536, 1.5, null, '', 'x']) {
      await expect(run(c, 'calculateTokenId', { contractId: 'contract', tokenPosition }))
        .rejects.toThrow('Token position must be an integer from 0 to 65535');
    }
    await expect(run(c, 'calculateTokenId', { tokenPosition: 0 })).rejects.toThrow('Contract ID is required');
    expect(c.tokens.calculateId).not.toHaveBeenCalled();
  });
});

describe('getTokenPriceByContract', () => {
  it('rejects an overflowing position and accepts the largest u16 position', async () => {
    const c = { tokens: { priceByContract: vi.fn() } };
    await expect(run(c, 'getTokenPriceByContract', { contractId: 'contract', tokenPosition: 65536 }))
      .rejects.toThrow('Token position must be an integer from 0 to 65535');
    expect(c.tokens.priceByContract).not.toHaveBeenCalled();

    await run(c, 'getTokenPriceByContract', { contractId: 'contract', tokenPosition: '65535' });
    expect(c.tokens.priceByContract).toHaveBeenCalledWith('contract', 65535);
  });
});

describe('documents', () => {
  it('getDocumentContestFundToJoin builds a prospective document and serializes the getter-only result', async () => {
    const fund = Object.create({
      get indexName() { return 'parentNameAndLabel'; },
      get credits() { return 10000000000n; },
    });
    const c = { documents: { contestFundToJoin: vi.fn().mockResolvedValue(fund) } };
    const result = await run(c, 'getDocumentContestFundToJoin', {
      dataContractId: 'dpns', documentTypeName: 'domain', ownerId: 'owner',
      properties: '{"label":"fixturecoverage","parentDomainName":"dash"}',
    });
    expect(result).toEqual({ indexName: 'parentNameAndLabel', credits: '10000000000' });
    const [document] = c.documents.contestFundToJoin.mock.calls[0];
    expect(document.options).toEqual({
      properties: { label: 'fixturecoverage', parentDomainName: 'dash' },
      documentTypeName: 'domain',
      dataContractId: 'dpns',
      ownerId: 'owner',
    });
  });

  it('getDocumentContestFundToJoin returns null when the document is not contested', async () => {
    const c = { documents: { contestFundToJoin: vi.fn().mockResolvedValue(undefined) } };
    await expect(run(c, 'getDocumentContestFundToJoin', {
      dataContractId: 'dpns', documentTypeName: 'domain', ownerId: 'owner', properties: { label: 'long' },
    })).resolves.toBeNull();
    await expect(run(c, 'getDocumentContestFundToJoin', { dataContractId: 'dpns', documentTypeName: 'domain', properties: {} }))
      .rejects.toThrow('Owner ID is required');
  });
});

describe('encryptedFor', () => {
  function encryptedForClient() {
    const envelope = Object.create({
      get recipientId() { return { toString: () => 'recipient-base58' }; },
      get recipientKeyId() { return 4; },
      get senderId() { return { toString: () => 'sender-base58' }; },
      get senderKeyId() { return 3; },
    });
    return {
      encryptedFor: {
        encrypt: vi.fn().mockResolvedValue({ message: new Uint8Array([1, 2]), recipientKeyIndex: 4, senderKeyIndex: 3 }),
        decrypt: vi.fn().mockResolvedValue(new TextEncoder().encode('hello')),
        envelope: vi.fn().mockResolvedValue(envelope),
      },
    };
  }

  it('encryptDocumentProperty builds every SDK object and keeps plaintext whitespace', async () => {
    const c = encryptedForClient();
    await run(c, 'encryptDocumentProperty', {
      dataContract: JSON.stringify(CONTRACT_JSON), documentTypeName: 'note', property: 'message',
      plaintext: '  padded  ', senderKey: JSON.stringify(KEY_JSON), senderPrivateKeyWif: SECRET_WIF,
      recipientKey: { ...KEY_JSON, id: 4, purpose: 2, readOnly: true },
    });
    expect(c.encryptedFor.encrypt).toHaveBeenCalledWith({
      dataContract: { kind: 'DataContract', json: CONTRACT_JSON, fullValidation: true, pv: 'PV_LATEST' },
      documentTypeName: 'note',
      property: 'message',
      plaintext: '  padded  ',
      senderKey: { kind: 'IdentityPublicKey', json: { $formatVersion: '0', readOnly: false, ...KEY_JSON }, pv: 'PV_LATEST' },
      senderPrivateKey: { kind: 'PrivateKey', wif: SECRET_WIF },
      recipientKey: { kind: 'IdentityPublicKey', json: { $formatVersion: '0', ...KEY_JSON, id: 4, purpose: 2, readOnly: true }, pv: 'PV_LATEST' },
    });
  });

  it('accepts a full Get Data Contract proof result', async () => {
    const c = encryptedForClient();
    await run(c, 'encryptDocumentProperty', {
      dataContract: JSON.stringify({ data: CONTRACT_JSON, metadata: {}, proof: {} }),
      documentTypeName: 'note', property: 'message', plaintext: 'hello',
      senderKey: KEY_JSON, senderPrivateKeyWif: SECRET_WIF, recipientKey: KEY_JSON,
    });
    expect(sdkTypes.DataContract.fromJSON).toHaveBeenCalledWith(CONTRACT_JSON, true, 'PV_LATEST');
  });

  it('decryptDocumentProperty returns UTF-8 and base64 views of the plaintext', async () => {
    const c = encryptedForClient();
    const result = await run(c, 'decryptDocumentProperty', {
      dataContract: CONTRACT_JSON, document: '{"$id":"d","message":[1,2]}', property: 'message',
      recipientPrivateKeyWif: SECRET_WIF, senderKey: KEY_JSON,
    });
    expect(result).toEqual({ utf8: 'hello', base64: 'aGVsbG8=', size: 5 });
    const [options] = c.encryptedFor.decrypt.mock.calls[0];
    expect(options.document).toEqual({ kind: 'DocumentFromJSON', json: { $formatVersion: '0', $id: 'd', message: [1, 2] }, pv: 'PV_LATEST' });
    expect(options.recipientPrivateKey).toEqual({ kind: 'PrivateKey', wif: SECRET_WIF });
  });

  it('decryptDocumentProperty reports bytes that are not UTF-8 as utf8: null', async () => {
    const c = encryptedForClient();
    c.encryptedFor.decrypt.mockResolvedValue(new Uint8Array([0xff, 0xfe]));
    const result = await run(c, 'decryptDocumentProperty', {
      dataContract: CONTRACT_JSON, document: { $id: 'd' }, property: 'message', recipientPrivateKeyWif: SECRET_WIF, senderKey: KEY_JSON,
    });
    expect(result).toEqual({ utf8: null, base64: '//4=', size: 2 });
  });

  it('getEncryptedPropertyEnvelope serializes the prototype getters explicitly', async () => {
    const c = encryptedForClient();
    const result = await run(c, 'getEncryptedPropertyEnvelope', {
      dataContract: CONTRACT_JSON, document: { $id: 'd' }, property: 'message',
    });
    expect(result).toEqual({ recipientId: 'recipient-base58', recipientKeyId: 4, senderId: 'sender-base58', senderKeyId: 3 });
  });

  it('rejects empty plaintext and invalid keys without echoing the WIF', async () => {
    const c = encryptedForClient();
    const base = {
      dataContract: CONTRACT_JSON, documentTypeName: 'note', property: 'message', plaintext: 'x',
      senderKey: KEY_JSON, senderPrivateKeyWif: SECRET_WIF, recipientKey: KEY_JSON,
    };
    await expect(run(c, 'encryptDocumentProperty', { ...base, plaintext: '' })).rejects.toThrow('Plaintext is required');
    const error = await run(c, 'encryptDocumentProperty', { ...base, senderPrivateKeyWif: 'bad-wif' }).catch(e => e);
    expect(error.message).toBe('Invalid Sender private key: key base58 error');
    await expect(run(c, 'encryptDocumentProperty', { ...base, recipientKey: '' })).rejects.toThrow('Recipient public key JSON is required');
    expect(c.encryptedFor.encrypt).not.toHaveBeenCalled();
  });

  it('reports invalid data contract JSON and snapshots before calling the SDK', async () => {
    const c = encryptedForClient();
    const base = {
      documentTypeName: 'note', property: 'message', plaintext: 'x',
      senderKey: KEY_JSON, senderPrivateKeyWif: SECRET_WIF, recipientKey: KEY_JSON,
    };
    await expect(run(c, 'encryptDocumentProperty', { ...base, dataContract: '{nope' })).rejects.toThrow('Invalid JSON in Data contract JSON');
    await expect(run(c, 'encryptDocumentProperty', { ...base, dataContract: '[1]' })).rejects.toThrow('Data contract JSON must be a JSON object');
    await expect(run(c, 'encryptDocumentProperty', { ...base, dataContract: '{"id":"x"}' }))
      .rejects.toThrow('Invalid Data contract JSON: $formatVersion not found in map');
    await expect(run(c, 'encryptDocumentProperty', base)).rejects.toThrow('Data contract JSON is required');
    expect(c.encryptedFor.encrypt).not.toHaveBeenCalled();
  });

  it('runs on a disconnected client: only the encryptedFor facade is touched', async () => {
    const c = encryptedForClient();
    const client = new Proxy(c, {
      get(target, prop) {
        if (typeof prop === 'symbol' || prop === 'then') return undefined;
        if (prop !== 'encryptedFor') throw new Error(`local operation touched client.${String(prop)}`);
        return target[prop];
      },
    });
    await run(client, 'getEncryptedPropertyEnvelope', { dataContract: CONTRACT_JSON, document: { $id: 'd' }, property: 'message' });
    expect(c.encryptedFor.envelope).toHaveBeenCalled();
  });
});

describe('private contact requests', () => {
  const XPUB_HEX = '00'.repeat(69);

  function privateDocumentsClient() {
    return {
      identities: { fetch: vi.fn(async id => (id === 'missing' ? undefined : { kind: 'FetchedIdentity', id })) },
      privateDocuments: {
        sealContactRequest: vi.fn().mockResolvedValue(new Uint8Array([0xde, 0xad])),
        scanContactRequests: vi.fn().mockResolvedValue({ received: [], nextPosition: 9n }),
      },
    };
  }

  const sealBase = {
    senderIdentity: '{"id":"sender","publicKeys":[]}',
    senderEncryptionKeyId: 2,
    senderEncryptionPrivateKeyWif: 'cEnc',
    signingPrivateKeyWif: 'cAuth',
    recipientIdentity: 'recipient-id',
    recipientKeyId: 1,
    accountReference: 0,
    extendedPublicKey: XPUB_HEX,
  };

  it('sealPrivateContactRequest accepts identity JSON or IDs and returns the sealed entry', async () => {
    const c = privateDocumentsClient();
    const result = await run(c, 'sealPrivateContactRequest', { ...sealBase, accountLabel: ' Savings ' });
    expect(result).toEqual({ size: 2, base64: '3q0=', hex: 'dead' });
    expect(c.identities.fetch).toHaveBeenCalledWith('recipient-id');
    const [options] = c.privateDocuments.sealContactRequest.mock.calls[0];
    expect(options.senderIdentity).toEqual({
      kind: 'Identity', args: [{ $formatVersion: '0', balance: 0, revision: 0, id: 'sender', publicKeys: [] }],
    });
    expect(options.recipientIdentity).toEqual({ kind: 'FetchedIdentity', id: 'recipient-id' });
    expect(options.senderEncryptionKeyId).toBe(2);
    expect(options.senderEncryptionPrivateKey).toEqual({ kind: 'PrivateKey', wif: 'cEnc' });
    expect(options.signer.keys).toEqual(['cAuth']);
    expect(options.recipientKeyId).toBe(1);
    expect(options.request).toEqual({ accountReference: 0, extendedPublicKey: new Uint8Array(69), accountLabel: 'Savings' });
  });

  it('sealPrivateContactRequest decodes optional binary fields and validates their sizes', async () => {
    const c = privateDocumentsClient();
    await run(c, 'sealPrivateContactRequest', {
      ...sealBase, autoAcceptProof: '01'.repeat(38), shieldedAddress: btoa('\x02'.repeat(43)),
    });
    const [options] = c.privateDocuments.sealContactRequest.mock.calls[0];
    expect(options.request.autoAcceptProof).toEqual(new Uint8Array(38).fill(1));
    expect(options.request.shieldedAddress).toEqual(new Uint8Array(43).fill(2));
    await expect(run(c, 'sealPrivateContactRequest', { ...sealBase, extendedPublicKey: '00'.repeat(68) }))
      .rejects.toThrow('Extended public key must be 69 bytes (got 68)');
    await expect(run(c, 'sealPrivateContactRequest', { ...sealBase, shieldedAddress: '00' }))
      .rejects.toThrow('Shielded address must be 43 bytes (got 1)');
    await expect(run(c, 'sealPrivateContactRequest', { ...sealBase, recipientIdentity: 'missing' }))
      .rejects.toThrow('Recipient identity: identity not found: missing');
    await expect(run(c, 'sealPrivateContactRequest', { ...sealBase, signingPrivateKeyWif: 'bad-wif' }))
      .rejects.toThrow('Invalid Sender signing private key: key base58 error');
    expect(c.privateDocuments.sealContactRequest).toHaveBeenCalledTimes(1);
  });

  it('scanPrivateContactRequests converts the position to bigint and omits empty key bundles', async () => {
    const c = privateDocumentsClient();
    await run(c, 'scanPrivateContactRequests', { startPosition: '18446744073709551615', recipientKeyId: null });
    expect(c.privateDocuments.scanContactRequests).toHaveBeenCalledWith({ startPosition: 18446744073709551615n });
    await run(c, 'scanPrivateContactRequests', {});
    expect(c.privateDocuments.scanContactRequests).toHaveBeenLastCalledWith({ startPosition: 0n });
  });

  it('scanPrivateContactRequests builds recipient and sender key bundles', async () => {
    const c = privateDocumentsClient();
    await run(c, 'scanPrivateContactRequests', {
      startPosition: '5',
      recipientIdentityId: 'recipient', recipientKeyId: 1, recipientPrivateKeyWif: 'cDec',
      senderIdentityId: 'sender', senderKeyId: '2', senderPrivateKeyWif: 'cEnc',
    });
    expect(c.privateDocuments.scanContactRequests).toHaveBeenCalledWith({
      startPosition: 5n,
      recipients: [{ identityId: 'recipient', keys: [{ keyId: 1, privateKey: { kind: 'PrivateKey', wif: 'cDec' } }] }],
      senders: [{ identityId: 'sender', encryptionKeys: [{ keyId: 2, privateKey: { kind: 'PrivateKey', wif: 'cEnc' } }] }],
    });
  });

  it('scanPrivateContactRequests rejects partial bundles and invalid positions', async () => {
    const c = privateDocumentsClient();
    await expect(run(c, 'scanPrivateContactRequests', { startPosition: '0', recipientIdentityId: 'r' }))
      .rejects.toThrow('Recipient: provide the identity ID, key ID and private key together');
    await expect(run(c, 'scanPrivateContactRequests', { startPosition: '0', senderKeyId: 0 }))
      .rejects.toThrow('Sender: provide the identity ID, key ID and private key together');
    for (const startPosition of ['-1', '1.5', 'abc', '18446744073709551616']) {
      await expect(run(c, 'scanPrivateContactRequests', { startPosition })).rejects.toThrow('Start position must');
    }
    expect(c.privateDocuments.scanContactRequests).not.toHaveBeenCalled();
  });
});

describe('decodeBytes', () => {
  it('accepts hex (with or without 0x) and base64', () => {
    expect(decodeBytes('0xdead', 'x')).toEqual(new Uint8Array([0xde, 0xad]));
    expect(decodeBytes('DEAD', 'x')).toEqual(new Uint8Array([0xde, 0xad]));
    expect(decodeBytes('3q0=', 'x')).toEqual(new Uint8Array([0xde, 0xad]));
  });

  it('rejects other text and reports missing required values', () => {
    expect(() => decodeBytes('not bytes!', 'Field')).toThrow('Field must be hex or base64');
    expect(() => decodeBytes('Z', 'Field')).toThrow('Field must be hex or base64');
    expect(() => decodeBytes('0x', 'Field')).toThrow('Field must be hex or base64');
    expect(() => decodeBytes('', 'Field')).toThrow('Field is required');
    expect(decodeBytes('', 'Field', { required: false })).toBeUndefined();
  });

  it('uses the expected length to resolve ambiguous hex and base64', () => {
    const input = 'A'.repeat(92);
    expect(decodeBytes(input, 'Extended public key', { length: 69 })).toEqual(new Uint8Array(69));
    const hexBytes = new Uint8Array(46).fill(0xaa);
    expect(decodeBytes(input, 'Field', { length: 46 })).toEqual(hexBytes);
    expect(decodeBytes(input, 'Field')).toEqual(hexBytes);
  });

  it('treats a 0x prefix as hex and never falls back to base64', () => {
    // 56 hex digits are 28 bytes; as base64 the same string would decode to 43.
    const prefixed = `0x${'ab'.repeat(28)}`;
    expect(() => decodeBytes(prefixed, 'Shielded address', { length: 43 }))
      .toThrow('Shielded address must be 43 bytes (got 28)');
    expect(() => decodeBytes('0xzz', 'Field')).toThrow('Field must be hex or base64');
    expect(() => decodeBytes('0xabc', 'Field')).toThrow('Field must be hex or base64');
  });

  it('reports the length, not the encoding, for unprefixed hex of the wrong size', () => {
    // 'abcde0' is 3 hex bytes; it is also 4-byte base64, neither matching 5.
    expect(() => decodeBytes('abcde0', 'Field', { length: 5 })).toThrow('Field must be 5 bytes (got 3)');
  });
});

describe('utility operation definitions', () => {
  const api = JSON.parse(fs.readFileSync(new URL('../../public/api-definitions.json', import.meta.url), 'utf8'));
  const apiQueries = Object.fromEntries(Object.values(api.queries)
    .flatMap(category => Object.entries(category.queries || {})));

  it('marks only connection-free operations as local, none of them proof-capable', () => {
    for (const key of LOCAL_QUERIES) {
      expect(SUPPORTED_QUERIES.has(key)).toBe(true);
      expect(PROOF_CAPABLE.has(key)).toBe(false);
    }
    expect([...LOCAL_QUERIES].map(key => apiQueries[key].sdk_method).sort()).toEqual([
      'encryptedFor.decrypt', 'encryptedFor.encrypt', 'encryptedFor.envelope', 'tokens.calculateId',
    ]);
  });

  it('keeps every wallet UI operation in sync with its api-definitions entry', () => {
    const walletApi = api.queries.wallet.queries;
    const uiOperations = Object.values(WALLET_CATEGORY_DEFINITIONS).flatMap(category => Object.entries(category.operations));
    expect(uiOperations.map(([key]) => key).sort()).toEqual(Object.keys(walletApi).sort());
    for (const [key, operation] of uiOperations) {
      expect(operation.label, key).toBe(walletApi[key].label);
      expect(operation.inputs.map(input => [input.name, input.type, Boolean(input.required)]), key)
        .toEqual(walletApi[key].inputs.map(input => [input.name, input.type, Boolean(input.required)]));
    }
  });

  it('renders secret inputs as password fields', () => {
    const secretNames = /wif|mnemonic|passphrase|xprv/i;
    for (const [key, definition] of Object.entries(apiQueries)) {
      for (const input of definition.inputs || []) {
        if (secretNames.test(input.name)) expect(input.type, `${key}.${input.name}`).toBe('password');
      }
    }
  });
});
