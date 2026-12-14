import { ContractBounds, IdentityPublicKeyInCreation, PrivateKey, Purpose, SecurityLevel } from '../sdk-types.js';
import { createSigner } from '../transition-auth.js';
import { hasValue, required, unsignedBigInt, unsignedInteger } from './inputs.js';

const IDENTITY_FIELDS = [
  { name: 'addPublicKeys', group: 'Identity', produces: 'addPublicKeys' },
  { name: 'addPublicKeyWifs', group: 'Identity', produces: 'addPublicKeys' },
  { name: 'disablePublicKeys', group: 'Identity', produces: 'disablePublicKeys' },
  { name: 'recipientId', group: 'SDK Options', produces: 'recipientId' },
  { name: 'amount', group: 'SDK Options', produces: 'amount' },
  { name: 'toAddress', group: 'SDK Options', produces: 'toAddress' },
  { name: 'coreFeePerByte', group: 'SDK Options', produces: 'coreFeePerByte' },
];

export function parseDisablePublicKeyIds(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const entries = Array.isArray(value) ? value : String(value).split(',');
  return entries.map(entry => {
    const text = String(entry).trim();
    if (!/^\d+$/.test(text)) {
      throw new Error('Public key IDs to disable must be comma-separated non-negative integers');
    }
    const keyId = Number(text);
    if (!Number.isSafeInteger(keyId)) {
      throw new Error('Public key IDs to disable must be comma-separated non-negative integers');
    }
    return keyId;
  });
}

function parseAddedKeyEntries(value) {
  if (!hasValue(value)) return undefined;
  let entries;
  try {
    entries = typeof value === 'string' ? JSON.parse(value) : value;
  } catch {
    throw new Error('Keys to add must be a valid JSON array');
  }
  if (!Array.isArray(entries)) throw new Error('Keys to add must be a JSON array');
  return entries;
}

// Splits the comma-separated WIFs for the keys to add. The WIFs stay out of every error message.
function parseAddedKeyWifs(value) {
  if (!hasValue(value) || !String(value).trim()) return undefined;
  return String(value).split(',').map(wif => wif.trim());
}

// Validates one key to add. The private key stays out of every error message.
// The key ID is checked against the identity later, once it has been fetched.
function prepareAddedKey(entry, index, privateKeyWif) {
  const label = `Key to add #${index + 1}`;
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    throw new Error(`${label} must be an object`);
  }
  if (Object.hasOwn(entry, 'privateKeyWif')) {
    throw new Error(`${label} must not include privateKeyWif; enter it in Private Keys for Keys to Add`);
  }

  const { purpose, securityLevel, keyType, isReadOnly } = entry;
  const keyId = hasValue(entry.keyId) ? unsignedInteger(entry.keyId, `${label} keyId`, 0xffffffff) : undefined;
  if (typeof purpose !== 'string' || typeof Purpose[purpose] !== 'number') {
    throw new Error(`${label} purpose must be a named SDK key purpose`);
  }
  if (typeof securityLevel !== 'string' || typeof SecurityLevel[securityLevel] !== 'number') {
    throw new Error(`${label} securityLevel must be MASTER, CRITICAL, HIGH, or MEDIUM`);
  }
  if (keyType !== 'ECDSA_SECP256K1' && keyType !== 'ECDSA_HASH160') {
    throw new Error(`${label} keyType must be ECDSA_SECP256K1 or ECDSA_HASH160`);
  }
  if (isReadOnly !== undefined && typeof isReadOnly !== 'boolean') {
    throw new Error(`${label} isReadOnly must be a boolean`);
  }

  const options = { purpose, securityLevel, keyType, isReadOnly: isReadOnly ?? false };
  if (hasValue(entry.totalBudget)) options.totalBudget = unsignedBigInt(entry.totalBudget, `${label} totalBudget`);
  if (hasValue(entry.expiresAt)) options.expiresAt = unsignedBigInt(entry.expiresAt, `${label} expiresAt`);
  if ((options.totalBudget !== undefined || options.expiresAt !== undefined)
    && (purpose !== 'AUTHENTICATION' || securityLevel === 'MASTER')) {
    throw new Error(`${label} limits require an AUTHENTICATION key below MASTER`);
  }
  if (hasValue(entry.contractBounds)) {
    try {
      options.contractBounds = ContractBounds.fromJSON(entry.contractBounds);
    } catch {
      throw new Error(`${label} contractBounds must contain a valid bound type and Base58 ID`);
    }
  }

  if (!privateKeyWif) {
    throw new Error(`${label} private key is required`);
  }
  let privateKey;
  try {
    privateKey = PrivateKey.fromWIF(privateKeyWif);
  } catch {
    throw new Error(`${label} private key must be a valid WIF`);
  }
  const publicKeyBytes = privateKey.getPublicKey().toBytes();
  if (publicKeyBytes.length !== 33) {
    throw new Error(`${label} private key must be a compressed WIF`);
  }
  options.data = keyType === 'ECDSA_HASH160'
    ? Uint8Array.from(privateKey.getPublicKeyHash().match(/../g), byte => parseInt(byte, 16))
    : publicKeyBytes;

  return { label, keyId, options, privateKey };
}

// Mirrors the SDK, which ignores each added key's keyId and assigns IDs in
// order after the identity's highest existing key ID (or 0 if it has none).
function assignAddedKeyIds(identity, keysToAdd) {
  const existingKeyIds = identity.publicKeys.map(key => key.keyId);
  let nextKeyId = Math.max(0, ...existingKeyIds) + 1;
  return keysToAdd.map(({ label, keyId, options }) => {
    // The SDK also rejects a key that would leave no ID after it.
    if (nextKeyId >= 0xffffffff) throw new Error('Key ID overflow: too many keys to add');
    if (keyId !== undefined && keyId !== nextKeyId) {
      throw new Error(`${label} keyId must be ${nextKeyId}: Platform assigns new key IDs in order after the identity's highest key ID`);
    }
    return new IdentityPublicKeyInCreation({ ...options, keyId: nextKeyId++ });
  });
}

async function identityContext(values, sdk) {
  const identityId = required(values.identityId, 'Identity ID');
  const identity = await sdk.identities.fetch(identityId);
  if (!identity) throw new Error(`Identity not found: ${identityId}`);
  return { identity, signer: createSigner(values.privateKeyWif), identityId };
}

function renderContext(values, imports = 'IdentitySigner') {
  return [
    `import { ${imports} } from '@dashevo/evo-sdk';`,
    '',
    `const identity = await sdk.identities.fetch(${JSON.stringify(values.identityId || '<identityId>')});`,
    "if (!identity) throw new Error('Identity not found');",
    'const signer = new IdentitySigner();',
    'signer.addKeyFromWif(privateKeyWif);',
  ];
}

export const identityTransitionOperations = {
  identityCreditTransfer: {
    sdkMethod: 'identities.creditTransfer', fields: IDENTITY_FIELDS,
    async prepare(values, sdk) {
      const { identity, signer } = await identityContext(values, sdk);
      return { options: { identity, recipientId: required(values.recipientId, 'Recipient identity ID'), amount: BigInt(required(values.amount, 'Amount')), signer }, context: { recipientId: values.recipientId } };
    },
    async execute(prepared, sdk) { const result = await sdk.identities.creditTransfer(prepared.options); return { status: 'success', senderBalance: result.senderBalance?.toString(), recipientBalance: result.recipientBalance?.toString(), message: `Transferred ${prepared.options.amount} credits to ${prepared.context.recipientId}` }; },
    renderCode(values) { return [...renderContext(values), '', 'await sdk.identities.creditTransfer({', '  identity,', `  recipientId: ${JSON.stringify(values.recipientId || '<recipientId>')},`, `  amount: BigInt(${JSON.stringify(values.amount || '<amount>')}),`, '  signer,', '});'].join('\n'); },
  },
  identityCreditWithdrawal: {
    sdkMethod: 'identities.creditWithdrawal', fields: IDENTITY_FIELDS,
    async prepare(values, sdk) {
      const { identity, signer } = await identityContext(values, sdk);
      return { options: { identity, amount: BigInt(required(values.amount, 'Amount')), toAddress: values.toAddress || undefined, coreFeePerByte: values.coreFeePerByte == null || values.coreFeePerByte === '' ? undefined : Number(values.coreFeePerByte), signer } };
    },
    async execute(prepared, sdk) { const remainingBalance = await sdk.identities.creditWithdrawal(prepared.options); return { status: 'success', remainingBalance: remainingBalance?.toString(), withdrawnAmount: prepared.options.amount.toString(), toAddress: prepared.options.toAddress, message: `Withdrew ${prepared.options.amount} credits. Remaining balance: ${remainingBalance}` }; },
    renderCode(values) { return [...renderContext(values), '', 'await sdk.identities.creditWithdrawal({', '  identity,', `  amount: BigInt(${JSON.stringify(values.amount || '<amount>')}),`, `  toAddress: ${JSON.stringify(values.toAddress || '<optionalCoreAddress>')},`, `  coreFeePerByte: ${values.coreFeePerByte || 'undefined'},`, '  signer,', '});'].join('\n'); },
  },
  identityUpdate: {
    sdkMethod: 'identities.update', fields: IDENTITY_FIELDS,
    async prepare(values, sdk) {
      const entries = parseAddedKeyEntries(values.addPublicKeys);
      const wifs = parseAddedKeyWifs(values.addPublicKeyWifs);
      if (wifs && !entries?.length) {
        throw new Error('Private keys for keys to add were given, but there are no keys to add');
      }
      if (entries?.length && wifs?.length !== entries.length) {
        throw new Error(`Private keys for keys to add must list one WIF per key to add (${entries.length} keys, ${wifs?.length ?? 0} WIFs)`);
      }
      const keysToAdd = entries?.map((entry, index) => prepareAddedKey(entry, index, wifs[index]));
      const disablePublicKeys = parseDisablePublicKeyIds(values.disablePublicKeys);
      const { identity, signer, identityId } = await identityContext(values, sdk);
      const addPublicKeys = keysToAdd && assignAddedKeyIds(identity, keysToAdd);
      // Only ECDSA_SECP256K1 keys sign their own registration, so only they join the signer.
      keysToAdd?.forEach(({ options, privateKey }) => {
        if (options.keyType === 'ECDSA_SECP256K1') signer.addKey(privateKey);
      });
      const addedKeyIds = addPublicKeys?.map(key => key.keyId) ?? [];
      return { options: { identity, addPublicKeys, disablePublicKeys, signer }, context: { identityId, addedKeyIds } };
    },
    async execute(prepared, sdk) {
      await sdk.identities.update(prepared.options);
      const { identityId, addedKeyIds } = prepared.context;
      if (!addedKeyIds.length) return { status: 'success', identityId, message: 'Identity updated successfully' };
      return { status: 'success', identityId, addedKeyIds, message: `Identity updated successfully. Added key IDs: ${addedKeyIds.join(', ')}` };
    },
    renderCode(values) {
      return [
        ...renderContext(values, 'ContractBounds, IdentityPublicKeyInCreation, IdentitySigner, PrivateKey'),
        '',
        '// Set addPublicKeysJson, addPublicKeyWifs and disablePublicKeys from the form inputs.',
        '// A JSON.parse error can quote the input, so replace it with a fixed message.',
        'let keyEntries = [];',
        "try { keyEntries = addPublicKeysJson?.trim() ? JSON.parse(addPublicKeysJson) : []; } catch { throw new Error('Keys to add must be a valid JSON array'); }",
        "if (keyEntries.some(key => key?.privateKeyWif !== undefined)) throw new Error('Put private keys in addPublicKeyWifs, not in the key JSON');",
        "const newKeyWifs = addPublicKeyWifs?.trim() ? addPublicKeyWifs.split(',').map(wif => wif.trim()) : [];",
        "if (newKeyWifs.length !== keyEntries.length) throw new Error('Give one private key WIF per key to add');",
        '// JSON.parse rounds unquoted integers above 2^53 - 1, so require quoted strings for those.',
        'const toBigInt = (value, name) => {',
        "  if (value == null || value === '') return undefined;",
        '  if (typeof value === \'number\' && !Number.isSafeInteger(value)) throw new Error(`Quote ${name} as a decimal string`);',
        '  return BigInt(value);',
        '};',
        "// Platform assigns new key IDs in order after the identity's highest key ID.",
        'let nextKeyId = Math.max(0, ...identity.publicKeys.map(key => key.keyId)) + 1;',
        'const addPublicKeys = keyEntries.length ? keyEntries.map((key, index) => {',
        '  const keyId = nextKeyId++;',
        "  if (key.keyId != null && key.keyId !== '' && Number(key.keyId) !== keyId) throw new Error(`keyId must be ${keyId}`);",
        '  const privateKey = PrivateKey.fromWIF(newKeyWifs[index]);',
        '  const publicKey = privateKey.getPublicKey().toBytes();',
        "  if (publicKey.length !== 33) throw new Error('Use a compressed WIF for each key to add');",
        '  const data = key.keyType === "ECDSA_HASH160"',
        '    ? Uint8Array.from(privateKey.getPublicKeyHash().match(/../g), byte => parseInt(byte, 16))',
        '    : publicKey;',
        '  // Only ECDSA_SECP256K1 keys sign their own registration.',
        '  if (key.keyType === "ECDSA_SECP256K1") signer.addKey(privateKey);',
        '  return new IdentityPublicKeyInCreation({',
        '    keyId, purpose: key.purpose, securityLevel: key.securityLevel,',
        '    keyType: key.keyType, data, isReadOnly: key.isReadOnly ?? false,',
        '    contractBounds: key.contractBounds ? ContractBounds.fromJSON(key.contractBounds) : undefined,',
        "    totalBudget: toBigInt(key.totalBudget, 'totalBudget'),",
        "    expiresAt: toBigInt(key.expiresAt, 'expiresAt'),",
        '  });',
        '}) : undefined;',
        "const disabledKeyIds = disablePublicKeys?.trim() ? disablePublicKeys.split(',').map(value => Number(value.trim())) : undefined;",
        'await sdk.identities.update({ identity, addPublicKeys, disablePublicKeys: disabledKeyIds, signer });',
      ].join('\n');
    },
  },
  identityUpdateKeyLimits: {
    sdkMethod: 'identities.updateKeyLimits',
    async prepare(values, sdk) {
      const keyId = unsignedInteger(values.keyId, 'Target key ID', 0xffffffff);
      const options = { keyId };
      if (hasValue(values.addBudget)) {
        options.addBudget = unsignedBigInt(values.addBudget, 'Added budget');
        if (options.addBudget === 0n) throw new Error('Added budget must be positive');
      }
      if (hasValue(values.expiresAt)) {
        options.expiresAt = BigInt(unsignedInteger(values.expiresAt, 'New expiry'));
        if (options.expiresAt === 0n) throw new Error('New expiry must be positive');
      }
      if (options.addBudget === undefined && options.expiresAt === undefined) {
        throw new Error('Provide an added budget or a new expiry');
      }
      const { identity, signer } = await identityContext(values, sdk);
      return { options: { ...options, identity, signer } };
    },
    async execute({ options }, sdk) {
      return sdk.identities.updateKeyLimits(options);
    },
    renderCode(values) {
      return [
        ...renderContext(values),
        '',
        'await sdk.identities.updateKeyLimits({',
        `  identity, keyId: Number(${JSON.stringify(values.keyId ?? '<keyId>')}), signer,`,
        '  addBudget: addBudget == null || addBudget === "" ? undefined : BigInt(addBudget),',
        '  expiresAt: expiresAt == null || expiresAt === "" ? undefined : BigInt(expiresAt),',
        '});',
      ].join('\n');
    },
  },
};
