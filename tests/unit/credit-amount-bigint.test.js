import { beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';

vi.mock('../../public/src/sdk-types.js', () => {
  class IdentitySigner {
    addKeyFromWif(value) { this.privateKeyWif = value; }
  }
  class Document {
    constructor(options) { Object.assign(this, options); }
  }
  return {
    Document,
    IdentitySigner,
    Identifier: { fromBase58: value => ({ kind: 'Identifier', value }) },
  };
});

const definitions = JSON.parse(readFileSync(new URL('../../public/api-definitions.json', import.meta.url), 'utf8'));

// Above Number.MAX_SAFE_INTEGER (2^53 - 1): Number('9007199254740993') === 9007199254740992.
const BEYOND_SAFE = '9007199254740993';
const MAX_U64 = '18446744073709551615';

let documentTransitionOperations;
let identityTransitionOperations;

beforeAll(async () => {
  ({ documentTransitionOperations } = await import('../../public/src/transitions/document-operations.js'));
  ({ identityTransitionOperations } = await import('../../public/src/transitions/identity-operations.js'));
});

function identitySdk(overrides = {}) {
  const identityKey = { id: 3, securityLevel: 'HIGH' };
  const identity = { id: 'identity-id', publicKeys: [identityKey], getPublicKeyById: () => identityKey };
  return {
    identities: {
      fetch: vi.fn(async () => identity),
      nonce: vi.fn(async () => 4n),
      creditTransfer: vi.fn(async () => ({ senderBalance: 1n, recipientBalance: 2n })),
      creditWithdrawal: vi.fn(async () => 3n),
      ...overrides,
    },
    documents: {
      get: vi.fn(async () => ({ id: 'document-id', revision: 4n })),
      purchase: vi.fn(async () => undefined),
      setPrice: vi.fn(async () => undefined),
    },
  };
}

function findOperation(key) {
  for (const group of Object.values(definitions.transitions)) {
    if (group.transitions?.[key]) return group.transitions[key];
  }
  throw new Error(`Missing definition ${key}`);
}

const CREDIT_FIELDS = [
  ['identityCreditTransfer', 'amount'],
  ['identityCreditWithdrawal', 'amount'],
  ['documentPurchase', 'price'],
  ['documentSetPrice', 'price'],
];

describe('credit amount inputs are not typed as JS numbers', () => {
  it.each(CREDIT_FIELDS)('%s.%s is a text input so the raw digits reach the operation', (key, field) => {
    const input = findOperation(key).inputs.find(item => item.name === field);
    expect(input.type).toBe('text');
  });
});

describe('credit amounts keep full 64-bit precision', () => {
  const documentValues = {
    contractId: 'contract-id',
    documentType: 'card',
    documentId: 'document-id',
    ownerId: 'owner-id',
    buyerId: 'buyer-id',
    privateKeyWif: 'wif',
  };

  it('passes a beyond-2^53 identity credit transfer amount to the SDK as a BigInt', async () => {
    const sdk = identitySdk();
    const operation = identityTransitionOperations.identityCreditTransfer;
    const prepared = await operation.prepare({
      identityId: 'identity-id', recipientId: 'recipient-id', amount: BEYOND_SAFE, privateKeyWif: 'wif',
    }, sdk);
    await operation.execute(prepared, sdk);
    expect(sdk.identities.creditTransfer).toHaveBeenCalledTimes(1);
    expect(sdk.identities.creditTransfer.mock.calls[0][0].amount).toBe(9007199254740993n);
  });

  it('passes a beyond-2^53 withdrawal amount to the SDK as a BigInt', async () => {
    const sdk = identitySdk();
    const operation = identityTransitionOperations.identityCreditWithdrawal;
    const prepared = await operation.prepare({
      identityId: 'identity-id', amount: MAX_U64, privateKeyWif: 'wif',
    }, sdk);
    const result = await operation.execute(prepared, sdk);
    expect(sdk.identities.creditWithdrawal.mock.calls[0][0].amount).toBe(18446744073709551615n);
    expect(result.withdrawnAmount).toBe(MAX_U64);
  });

  it.each([
    ['documentPurchase', 'purchase'],
    ['documentSetPrice', 'setPrice'],
  ])('passes a beyond-2^53 %s price to the SDK as a BigInt', async (key, method) => {
    const sdk = identitySdk();
    const operation = documentTransitionOperations[key];
    const prepared = await operation.prepare({ ...documentValues, price: BEYOND_SAFE }, sdk);
    await operation.execute(prepared, sdk);
    expect(sdk.documents[method].mock.calls[0][0].price).toBe(9007199254740993n);
  });

  it.each([
    ['identityCreditTransfer', 'identity', 'amount', { identityId: 'identity-id', recipientId: 'r' }],
    ['identityCreditWithdrawal', 'identity', 'amount', { identityId: 'identity-id' }],
    ['documentPurchase', 'document', 'price', documentValues],
    ['documentSetPrice', 'document', 'price', documentValues],
  ])('%s code preview passes the exact digits through BigInt()', (key, registryName, field, rest) => {
    const registry = registryName === 'identity' ? identityTransitionOperations : documentTransitionOperations;
    const code = registry[key].renderCode({ ...rest, [field]: BEYOND_SAFE });
    // The preview builds the BigInt from the exact decimal string, never from a lossy Number literal.
    expect(code).toContain('BigInt("' + BEYOND_SAFE + '")');
    expect(code).not.toContain('9007199254740992');
    expect(code).not.toMatch(/Number\(/);
  });

  it.each([
    ['not a number', 'abc'],
    ['negative', '-1'],
    ['decimal', '1.5'],
    ['exponent', '1e3'],
    ['above 2^64 - 1', '18446744073709551616'],
  ])('rejects %s credit amounts before building the transition', async (_label, bad) => {
    const sdk = identitySdk();
    await expect(identityTransitionOperations.identityCreditTransfer.prepare({
      identityId: 'identity-id', recipientId: 'recipient-id', amount: bad, privateKeyWif: 'wif',
    }, sdk)).rejects.toThrow('Amount must be an unsigned 64-bit integer');
    await expect(documentTransitionOperations.documentSetPrice.prepare({
      ...documentValues, price: bad,
    }, sdk)).rejects.toThrow('Price must be an unsigned 64-bit integer');
  });

  it('accepts zero, which is a valid document price', async () => {
    const sdk = identitySdk();
    const prepared = await documentTransitionOperations.documentSetPrice.prepare({ ...documentValues, price: '0' }, sdk);
    expect(prepared.options.price).toBe(0n);
  });

  it('requires an amount', async () => {
    await expect(identityTransitionOperations.identityCreditTransfer.prepare({
      identityId: 'identity-id', recipientId: 'recipient-id', privateKeyWif: 'wif',
    }, identitySdk())).rejects.toThrow('Amount is required');
  });
});
