import {
  DataContract,
  Document,
  ensureInitialized,
  Identity,
  IdentityPublicKey,
  IdentitySigner,
  PlatformVersion,
  PrivateKey,
} from './sdk-types.js';

// SDK utilities that never broadcast: local wasm helpers (encryptedFor.*),
// DashPay private contact request sealing and scanning, and the contest fund
// lookup. Each handler receives the named form values and the SDK client and
// returns a displayable result. Secrets (WIFs, plaintext) are
// used only to build SDK objects; they are never echoed into results or
// error messages.

const MAX_U32 = 0xffffffff;

function isBlank(value) {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
}

function requireText(value, label) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) throw new Error(`${label} is required`);
  return trimmed;
}

function optionalText(value) {
  return isBlank(value) ? undefined : String(value).trim();
}

// Free text whose whitespace is part of the data (plaintext, messages): only a
// fully empty value counts as missing, and nothing is trimmed.
function requireRawText(value, label) {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`${label} is required`);
  return value;
}

function requireInteger(value, label, { min = 0, max = MAX_U32 } = {}) {
  const num = typeof value === 'number' ? value : (isBlank(value) ? NaN : Number(value));
  if (!Number.isInteger(num) || num < min || num > max) {
    throw new Error(`${label} must be an integer from ${min} to ${max}`);
  }
  return num;
}

function requireU64(value, label) {
  const raw = isBlank(value) ? '' : String(value).trim();
  if (!/^\d+$/.test(raw)) throw new Error(`${label} must be a non-negative integer`);
  const result = BigInt(raw);
  if (result > 0xffffffffffffffffn) throw new Error(`${label} must fit in 64 bits`);
  return result;
}

function parseJsonObject(value, label, { required = true } = {}) {
  if (isBlank(value)) {
    if (required) throw new Error(`${label} is required`);
    return undefined;
  }
  let parsed = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch (error) {
      throw new Error(`Invalid JSON in ${label}: ${error.message}`);
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`${label} must be a JSON object`);
  }
  return parsed;
}

// Binary fields accept hex (optionally 0x-prefixed) or base64. A 0x prefix
// marks the value as hex. Unprefixed input that is valid as both encodings is
// read as hex unless a required byte length says it is base64.
export function decodeBytes(value, label, { required = true, length } = {}) {
  if (isBlank(value)) {
    if (required) throw new Error(`${label} is required`);
    return undefined;
  }
  const raw = String(value).trim();
  const prefixed = /^0x/i.test(raw);
  const hex = prefixed ? raw.slice(2) : raw;
  const isHex = hex.length > 0 && hex.length % 2 === 0 && /^[0-9a-f]+$/i.test(hex);
  const fromHex = () => {
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i += 1) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    return out;
  };
  let bytes;
  if (prefixed) {
    if (!isHex) throw new Error(`${label} must be hex or base64`);
    bytes = fromHex();
  } else if (isHex && (length === undefined || hex.length === length * 2)) {
    bytes = fromHex();
  } else {
    let decoded;
    if (/^[A-Za-z0-9+/]+={0,2}$/.test(raw)) {
      try {
        decoded = Uint8Array.from(atob(raw), char => char.charCodeAt(0));
      } catch (_) {
        decoded = undefined;
      }
    }
    if (decoded && (!isHex || decoded.length === length)) bytes = decoded;
    else if (isHex) bytes = fromHex();
    else throw new Error(`${label} must be hex or base64`);
  }
  if (length !== undefined && bytes.length !== length) {
    throw new Error(`${label} must be ${length} bytes (got ${bytes.length})`);
  }
  return bytes;
}

export function bytesToBase64(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function bytesToHex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

function decodeUtf8(bytes) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch (_) {
    return null;
  }
}

// JSON parsing of SDK objects needs an initialized wasm runtime and a platform
// version; the latest version decodes every snapshot format the SDK knows.
async function platformVersion() {
  await ensureInitialized();
  return PlatformVersion.latest();
}

function wrapParse(label, parse) {
  try {
    return parse();
  } catch (error) {
    throw new Error(`Invalid ${label}: ${error?.message || error}`);
  }
}

function toDataContract(value, pv, label = 'Data contract JSON') {
  const json = parseJsonObject(value, label);
  const { data } = json;
  const isProofResult = Object.hasOwn(json, 'data') && Object.hasOwn(json, 'metadata')
    && Object.hasOwn(json, 'proof') && data !== null && typeof data === 'object'
    && [Object.prototype, null].includes(Object.getPrototypeOf(data));
  return wrapParse(label, () => DataContract.fromJSON(isProofResult ? data : json, true, pv));
}

function toDocument(value, pv, label = 'Document JSON') {
  const json = parseJsonObject(value, label);
  return wrapParse(label, () => Document.fromJSON({ $formatVersion: '0', ...json }, pv));
}

function toPublicKey(value, pv, label) {
  const json = parseJsonObject(value, label);
  return wrapParse(label, () => IdentityPublicKey.fromJSON({ $formatVersion: '0', readOnly: false, ...json }, pv));
}

function toPrivateKey(value, label) {
  const wif = requireText(value, label);
  return wrapParse(label, () => PrivateKey.fromWIF(wif));
}

// An identity field accepts an identity ID (fetched from Platform) or an
// Identity JSON snapshot (used as is, e.g. for an unregistered test identity).
async function resolveIdentity(value, label, client) {
  const raw = requireText(value, label);
  if (raw.startsWith('{')) {
    const json = parseJsonObject(raw, label);
    return wrapParse(label, () => Identity.fromJSON({ $formatVersion: '0', balance: 0, revision: 0, ...json }));
  }
  const identity = await client.identities.fetch(raw);
  if (!identity) throw new Error(`${label}: identity not found: ${raw}`);
  return identity;
}

function identifierString(value) {
  if (value === undefined || value === null) return value;
  return typeof value.toString === 'function' ? value.toString() : String(value);
}

// One key bundle of a contact-request scan: all three fields or none.
function scanKeyBundle(n, prefix, labelPrefix, keyField) {
  const identityId = optionalText(n[`${prefix}IdentityId`]);
  const keyIdValue = n[`${prefix}KeyId`];
  const wif = n[`${prefix}PrivateKeyWif`];
  const present = [identityId, isBlank(keyIdValue) ? undefined : keyIdValue, isBlank(wif) ? undefined : wif]
    .filter(item => item !== undefined).length;
  if (present === 0) return undefined;
  if (present !== 3) {
    throw new Error(`${labelPrefix}: provide the identity ID, key ID and private key together, or leave all three empty`);
  }
  return [{
    identityId,
    [keyField]: [{
      keyId: requireInteger(keyIdValue, `${labelPrefix} key ID`),
      privateKey: toPrivateKey(wif, `${labelPrefix} private key`),
    }],
  }];
}

export const utilityOperations = Object.freeze({
  // Documents
  async getDocumentContestFundToJoin(n, c) {
    const document = new Document({
      properties: parseJsonObject(n.properties, 'Document properties'),
      documentTypeName: requireText(n.documentTypeName, 'Document type'),
      dataContractId: requireText(n.dataContractId, 'Data contract ID'),
      ownerId: requireText(n.ownerId, 'Owner ID'),
    });
    const fund = await c.documents.contestFundToJoin(document);
    // PrefundedVotingBalance exposes prototype getters only, which the generic
    // result formatter cannot see; undefined means no contest to join.
    if (!fund) return null;
    return { indexName: fund.indexName, credits: fund.credits.toString() };
  },

  // Encrypted document fields (local)
  async encryptDocumentProperty(n, c) {
    const pv = await platformVersion();
    return c.encryptedFor.encrypt({
      dataContract: toDataContract(n.dataContract, pv),
      documentTypeName: requireText(n.documentTypeName, 'Document type'),
      property: requireText(n.property, 'Property'),
      plaintext: requireRawText(n.plaintext, 'Plaintext'),
      senderKey: toPublicKey(n.senderKey, pv, 'Sender public key JSON'),
      senderPrivateKey: toPrivateKey(n.senderPrivateKeyWif, 'Sender private key'),
      recipientKey: toPublicKey(n.recipientKey, pv, 'Recipient public key JSON'),
    });
  },
  async decryptDocumentProperty(n, c) {
    const pv = await platformVersion();
    const bytes = await c.encryptedFor.decrypt({
      dataContract: toDataContract(n.dataContract, pv),
      document: toDocument(n.document, pv),
      property: requireText(n.property, 'Property'),
      recipientPrivateKey: toPrivateKey(n.recipientPrivateKeyWif, 'Recipient private key'),
      senderKey: toPublicKey(n.senderKey, pv, 'Sender public key JSON'),
    });
    return { utf8: decodeUtf8(bytes), base64: bytesToBase64(bytes), size: bytes.length };
  },
  async getEncryptedPropertyEnvelope(n, c) {
    const pv = await platformVersion();
    const envelope = await c.encryptedFor.envelope({
      dataContract: toDataContract(n.dataContract, pv),
      document: toDocument(n.document, pv),
      property: requireText(n.property, 'Property'),
    });
    // EncryptedPropertyEnvelope has prototype getters and no toJSON.
    return {
      recipientId: identifierString(envelope.recipientId),
      recipientKeyId: envelope.recipientKeyId,
      senderId: identifierString(envelope.senderId),
      senderKeyId: envelope.senderKeyId,
    };
  },

  // Private documents (DashPay private contact requests)
  async sealPrivateContactRequest(n, c) {
    const senderIdentity = await resolveIdentity(n.senderIdentity, 'Sender identity', c);
    const recipientIdentity = await resolveIdentity(n.recipientIdentity, 'Recipient identity', c);
    const signer = new IdentitySigner();
    const signingWif = requireText(n.signingPrivateKeyWif, 'Sender signing private key');
    wrapParse('Sender signing private key', () => signer.addKeyFromWif(signingWif));
    const request = {
      accountReference: requireInteger(n.accountReference, 'Account reference'),
      extendedPublicKey: decodeBytes(n.extendedPublicKey, 'Extended public key', { length: 69 }),
    };
    const accountLabel = optionalText(n.accountLabel);
    if (accountLabel !== undefined) request.accountLabel = accountLabel;
    const autoAcceptProof = decodeBytes(n.autoAcceptProof, 'Auto-accept proof', { required: false });
    if (autoAcceptProof) request.autoAcceptProof = autoAcceptProof;
    const shieldedAddress = decodeBytes(n.shieldedAddress, 'Shielded address', { required: false, length: 43 });
    if (shieldedAddress) request.shieldedAddress = shieldedAddress;
    const entry = await c.privateDocuments.sealContactRequest({
      senderIdentity,
      senderEncryptionKeyId: requireInteger(n.senderEncryptionKeyId, 'Sender encryption key ID'),
      senderEncryptionPrivateKey: toPrivateKey(n.senderEncryptionPrivateKeyWif, 'Sender encryption private key'),
      signer,
      recipientIdentity,
      recipientKeyId: requireInteger(n.recipientKeyId, 'Recipient key ID'),
      request,
    });
    return { size: entry.length, base64: bytesToBase64(entry), hex: bytesToHex(entry) };
  },
  async scanPrivateContactRequests(n, c) {
    const options = { startPosition: requireU64(isBlank(n.startPosition) ? '0' : n.startPosition, 'Start position') };
    const recipients = scanKeyBundle(n, 'recipient', 'Recipient', 'keys');
    if (recipients) options.recipients = recipients;
    const senders = scanKeyBundle(n, 'sender', 'Sender', 'encryptionKeys');
    if (senders) options.senders = senders;
    return c.privateDocuments.scanContactRequests(options);
  },
});

export async function executeUtilityOperation(operationKey, values, client) {
  const handler = Object.prototype.hasOwnProperty.call(utilityOperations, operationKey)
    ? utilityOperations[operationKey]
    : null;
  if (!handler) return { handled: false, result: undefined };
  return { handled: true, result: await handler(values, client) };
}
