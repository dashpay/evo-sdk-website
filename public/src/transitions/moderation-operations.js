import { Document } from '../sdk-types.js';
import { createSigner } from '../transition-auth.js';
import { hasValue, required, unsignedInteger } from './inputs.js';

function jsonObject(value, label) {
  required(value, label);
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      throw new Error(`${label} must be valid JSON`);
    }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} must be a JSON object`);
  }
  return value;
}

function parseReason(value, needsReasonDocument) {
  const reason = jsonObject(value, 'Moderation reason');
  if (typeof reason.text !== 'string' || new TextEncoder().encode(reason.text).length > 1024) {
    throw new Error('Moderation reason text must be a string of at most 1024 UTF-8 bytes');
  }
  if (reason.code != null && (!Number.isInteger(reason.code) || reason.code < 0 || reason.code > 65535)) {
    throw new Error('Moderation reason code must be an integer between 0 and 65535');
  }
  if (needsReasonDocument || reason.reasonDocumentId !== undefined) {
    if (typeof reason.reasonDocumentId !== 'string' || !reason.reasonDocumentId.trim()) {
      throw new Error('A reasonDocumentId is required for this moderation reason');
    }
  }
  if (reason.documents !== undefined) {
    if (!Array.isArray(reason.documents) || reason.documents.length > 16) {
      throw new Error('Moderation reason can cite up to 16 documents');
    }
    const documents = new Set();
    for (const document of reason.documents) {
      if (typeof document?.documentTypeName !== 'string' || !document.documentTypeName.trim()
        || typeof document.documentId !== 'string' || !document.documentId.trim()) {
        throw new Error('Each cited document needs a document type and ID');
      }
      const key = JSON.stringify([document.documentTypeName, document.documentId]);
      if (documents.has(key)) throw new Error('Moderation reason cannot cite a document twice');
      documents.add(key);
    }
  }
  return reason;
}

const targetIdentity = { identityId: 'Target Identity ID' };
const documentType = { documentTypeName: 'Document Type' };
const targetDocument = { ...documentType, documentId: 'Document ID' };
const methods = {
  banUser: { inputs: targetIdentity, reason: 'required' },
  unbanUser: { inputs: targetIdentity },
  suspendUser: { inputs: targetIdentity, reason: 'required', until: true },
  unsuspendUser: { inputs: targetIdentity },
  warnUser: { inputs: targetIdentity, reason: 'required' },
  clearUserWarnings: { inputs: targetIdentity },
  moderatorDeleteDocument: { inputs: targetDocument, reason: 'optional' },
  moderatorDeleteSettledDocument: { inputs: targetDocument, reason: 'reasonDocument' },
  moderatorApproveTeamAction: { inputs: { actionId: 'Team Action ID' } },
  moderatorRestoreDocument: { inputs: documentType, snapshot: true },
  moderatorChangeDocumentFields: { inputs: targetDocument, reason: 'optional', fields: true },
  claimFees: { pot: true },
};

export const moderationTransitionOperations = Object.fromEntries(Object.entries(methods).map(([method, config]) => [method, {
  sdkMethod: `contracts.${method}`,
  async prepare(values, sdk) {
    const contractId = required(values.contractId, 'Data Contract ID');
    const moderatorId = required(values.moderatorId, 'Moderator Identity ID');
    const options = { contractId };
    for (const [name, label] of Object.entries(config.inputs || {})) {
      options[name] = required(values[name], label);
    }
    if (config.reason && (config.reason !== 'optional' || hasValue(values.reason))) {
      options.reason = parseReason(values.reason, config.reason === 'reasonDocument');
    }
    if (config.until) {
      options.until = BigInt(unsignedInteger(values.until, 'Suspension end time'));
      if (options.until === 0n) throw new Error('Suspension end time must be positive');
    }
    if (config.fields) options.fields = jsonObject(values.fields, 'Document fields');
    if (config.pot) {
      if (!['owner', 'moderators'].includes(values.pot)) throw new Error('Select the owner or moderators fee pot');
      options.pot = values.pot;
    }
    if (config.snapshot) {
      const snapshot = required(values.documentSnapshot, 'Document snapshot');
      const contract = await sdk.contracts.fetch(contractId);
      if (!contract) throw new Error(`Data contract not found: ${contractId}`);
      options.document = Document.fromBase64(snapshot, contract, options.documentTypeName, sdk.version());
    }
    options.signer = createSigner(values.privateKeyWif);
    options.identity = await sdk.identities.fetch(moderatorId);
    if (!options.identity) throw new Error(`Identity not found: ${moderatorId}`);
    return { options };
  },
  async execute({ options }, sdk) {
    return sdk.contracts[method](options);
  },
  renderCode(values) {
    const lines = [
      `import { ${config.snapshot ? 'Document, ' : ''}IdentitySigner } from '@dashevo/evo-sdk';`,
      `const identity = await sdk.identities.fetch(${JSON.stringify(values.moderatorId || '<moderatorId>')});`,
      "if (!identity) throw new Error('Identity not found');",
      'const signer = new IdentitySigner();',
      'signer.addKeyFromWif(privateKeyWif);',
    ];
    if (config.snapshot) lines.push(
      'const contract = await sdk.contracts.fetch(contractId);',
      "if (!contract) throw new Error('Data contract not found');",
      'const document = Document.fromBase64(documentSnapshot, contract, documentTypeName, sdk.version());',
    );
    lines.push('', `await sdk.contracts.${method}({`, '  identity, contractId, signer,');
    for (const name of Object.keys(config.inputs || {})) lines.push(`  ${name},`);
    if (config.reason) lines.push(config.reason === 'optional' ? '  reason: reason ?? undefined,' : '  reason,');
    if (config.until) lines.push('  until: BigInt(until),');
    if (config.fields) lines.push('  fields,');
    if (config.snapshot) lines.push('  document,');
    if (config.pot) lines.push('  pot,');
    lines.push('});');
    return lines.join('\n');
  },
}]));
