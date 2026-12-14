import fs from 'node:fs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  DataContract, Document, ensureInitialized, EvoSDK, Identifier, Identity, IdentityPublicKey,
  IdentitySigner, KeyType, PrivateKey, Purpose, SecurityLevel, TokenConfigurationChangeItem, VotePoll,
} from '@dashevo/evo-sdk';
import { transitionOperations } from '../../public/src/transitions/registry.js';

vi.mock('../../public/src/sdk-types.js', () => import('@dashevo/evo-sdk'));

const catalog = JSON.parse(fs.readFileSync(new URL('../../public/sdk-operation-catalog.json', import.meta.url), 'utf8'));
const definitions = JSON.parse(fs.readFileSync(new URL('../../public/api-definitions.json', import.meta.url), 'utf8'));
const ownerId = '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk';
const otherId = '5RG84o6KsTaZudDqS8ytbaRB8QP4YYQ2uwzb6Hj8cfjX';
const dpnsContractId = 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec';
const proTxHash = 'a1'.repeat(32);
let privateKeyWif;
let moderator;
let identityKey;
let contract;
let snapshot;
let callEvo;
let computeAuthRequirements;

beforeAll(async () => {
  vi.stubGlobal('document', { getElementById: () => null, querySelectorAll: () => [] });
  ({ callEvo } = await import('../../public/src/operations.js'));
  ({ computeAuthRequirements } = await import('../../public/src/auth.js'));
  await ensureInitialized();
  const key = PrivateKey.fromBytes(new Uint8Array(32).fill(1), 'testnet');
  privateKeyWif = key.toWIF();
  identityKey = new IdentityPublicKey({
    keyId: 7, purpose: Purpose.AUTHENTICATION, securityLevel: SecurityLevel.CRITICAL,
    keyType: KeyType.ECDSA_SECP256K1, data: key.getPublicKey().toBytes(),
  });
  moderator = new Identity(ownerId);
  moderator.addPublicKey(identityKey);
  contract = new DataContract({
    ownerId, identityNonce: 1n, platformVersion: 15, fullValidation: false,
    schemas: {
      note: {
        position: 0, type: 'object', properties: { message: { type: 'string', position: 0 } },
        required: ['message'], additionalProperties: false,
      },
    },
  });
  const document = new Document({
    id: otherId, ownerId, documentTypeName: 'note', dataContractId: contract.id,
    revision: 1, properties: { message: 'hello' },
  });
  snapshot = document.toBase64(contract, 15);
});

afterAll(() => vi.unstubAllGlobals());

function mockIdentity() {
  return { fetch: vi.fn(async () => moderator) };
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

describe('contract moderation transitions', () => {
  const reason = { text: '', code: null, reasonDocumentId: otherId };
  const target = { identityId: otherId };
  const document = { documentTypeName: 'note', documentId: otherId };
  const cases = [
    ['banUser', { ...target, reason: JSON.stringify(reason) }, { ...target, reason }],
    ['unbanUser', target, target],
    ['suspendUser', { ...target, reason, until: 1900000000000 }, { ...target, reason, until: 1900000000000n }],
    ['unsuspendUser', target, target],
    ['warnUser', { ...target, reason }, { ...target, reason }],
    ['clearUserWarnings', target, target],
    ['moderatorDeleteDocument', document, document],
    ['moderatorDeleteSettledDocument', { ...document, reason }, { ...document, reason }],
    ['moderatorApproveTeamAction', { actionId: otherId }, { actionId: otherId }],
    ['moderatorRestoreDocument', { documentTypeName: 'note' }, { documentTypeName: 'note', document: expect.any(Document) }],
    ['moderatorChangeDocumentFields', { ...document, fields: '{"message":null}', reason }, { ...document, fields: { message: null }, reason }],
    ['claimFees', { pot: 'moderators' }, { pot: 'moderators' }],
  ];

  it.each(cases)('dispatches %s with the moderator signer and declared options', async (key, input, expected) => {
    const result = { contractId: dpnsContractId };
    const write = vi.fn(async () => result);
    const sdk = {
      identities: mockIdentity(),
      contracts: { [key]: write, fetch: vi.fn(async () => contract) },
      version: vi.fn(() => 15),
    };
    const values = { contractId: contract.id.toString(), moderatorId: ownerId, privateKeyWif, documentSnapshot: snapshot, ...input };
    await expect(registeredCall(key, values, sdk)).resolves.toBe(result);
    expect(sdk.identities.fetch).toHaveBeenCalledWith(ownerId);
    expect(write).toHaveBeenCalledExactlyOnceWith({
      contractId: values.contractId, identity: moderator, signer: expect.any(IdentitySigner), ...expected,
    });
    const [options] = write.mock.calls[0];
    expect(options.signer.keyCount).toBe(1);
    expectCodeParity(key, values, options);
    if (key === 'moderatorRestoreDocument') {
      expect(sdk.contracts.fetch).toHaveBeenCalledWith(values.contractId);
      expect(options.document.toBase64(contract, 15)).toBe(snapshot);
    } else {
      expect(sdk.contracts.fetch).not.toHaveBeenCalled();
    }
  });

  it.each([
    ['banUser', { reason: { text: '😀'.repeat(257) } }, '1024 UTF-8 bytes'],
    ['warnUser', { reason: { text: '', code: 65536 } }, 'between 0 and 65535'],
    ['warnUser', { reason: { text: '', documents: Array(2).fill(document) } }, 'cannot cite a document twice'],
    ['suspendUser', { reason, until: 1.5 }, 'Suspension end time must be an integer'],
    ['moderatorDeleteSettledDocument', { reason: { text: '' } }, 'reasonDocumentId is required'],
    ['moderatorChangeDocumentFields', { fields: '[]' }, 'Document fields must be a JSON object'],
    ['claimFees', { pot: 'all' }, 'Select the owner or moderators fee pot'],
  ])('validates %s before fetching the moderator', async (key, input, error) => {
    const sdk = { identities: mockIdentity() };
    await expect(transitionOperations[key].prepare({
      contractId: dpnsContractId, moderatorId: ownerId, privateKeyWif, ...target, ...document, ...input,
    }, sdk)).rejects.toThrow(error);
    expect(sdk.identities.fetch).not.toHaveBeenCalled();
  });
});

describe('masternode vote transitions', () => {
  function expectVoter(options) {
    expect(options.votingKey.toJSON()).toMatchObject({
      id: 0, purpose: Purpose.VOTING, securityLevel: SecurityLevel.HIGH, type: KeyType.ECDSA_HASH160,
      readOnly: true, data: 'ebAAiHYmspSpFFAaTNImtYsjWYM=',
    });
    expect(options.signer.keyCount).toBe(1);
  }

  it('dispatches the generic contested resource vote through callEvo as a typed poll and choice', async () => {
    const vote = { confirmed: true };
    const masternodeVote = vi.fn(async () => vote);
    const contestedResourceDropdown = {
      contractId: dpnsContractId, documentTypeName: 'domain', indexName: 'parentNameAndLabel', indexValues: ['dash', 'test'],
    };
    const values = { contestedResourceDropdown, masternodeProTxHash: proTxHash, votingKeyWif: privateKeyWif,
      voteChoice: 'towardsIdentity', targetIdentity: otherId };
    await expect(registeredCall('masternodeVote', values, { voting: { masternodeVote } })).resolves.toBe(vote);
    expect(masternodeVote).toHaveBeenCalledExactlyOnceWith({
      masternodeProTxHash: proTxHash, votePoll: expect.any(VotePoll), voteChoice: expect.anything(),
      votingKey: expect.any(IdentityPublicKey), signer: expect.any(IdentitySigner),
    });
    const [options] = masternodeVote.mock.calls[0];
    expect(options.votePoll.toJSON()).toEqual({ $type: 'contestedDocumentResourceVotePoll', ...contestedResourceDropdown });
    expect(options.voteChoice.toJSON()).toEqual({ $type: 'towardsIdentity', identity: otherId });
    expectVoter(options);
    expect(expectCodeParity('masternodeVote', values, options)).toContain('ResourceVoteChoice.TowardsIdentity');
  });

  it('normalizes the DPNS label and builds the DPNS contest poll', async () => {
    const sdk = new EvoSDK({ network: 'testnet' });
    const masternodeVote = vi.fn(async () => 'vote');
    const values = { masternodeProTxHash: proTxHash, votingKeyWif: privateKeyWif, contestedUsername: 'ALIce.DASH', voteChoice: 'lock' };
    await expect(registeredCall('dpnsUsername', values, { dpns: sdk.dpns, voting: { masternodeVote } })).resolves.toBe('vote');
    const [options] = masternodeVote.mock.calls[0];
    expect(options.votePoll.toJSON()).toEqual({
      $type: 'contestedDocumentResourceVotePoll', contractId: dpnsContractId,
      documentTypeName: 'domain', indexName: 'parentNameAndLabel', indexValues: ['dash', 'a11ce'],
    });
    expect(options.voteChoice.toJSON()).toEqual({ $type: 'lock' });
    expectVoter(options);
    expect(expectCodeParity('dpnsUsername', values, options)).toContain('convertToHomographSafe(label)');
  });

  it.each([
    ['decisionProposalVote', { voteChoice: 'no' }, 'no'],
    ['multipleChoiceProposalVote', { voteChoice: 'choice', choiceId: otherId }, { choiceId: otherId }],
    ['multipleChoiceProposalVote', { voteChoice: 'noneOfTheChoices' }, 'noneOfTheChoices'],
  ])('dispatches %s with the declared choice shape', async (key, input, voteChoice) => {
    const vote = vi.fn(async () => 'vote');
    const decisionProposals = key === 'decisionProposalVote' ? { vote } : { multipleChoice: { vote } };
    const values = { ...input, proposalId: ownerId, masternodeProTxHash: proTxHash, votingKeyWif: privateKeyWif };
    await expect(registeredCall(key, values, { decisionProposals })).resolves.toBe('vote');
    expect(vote).toHaveBeenCalledExactlyOnceWith({
      proposalId: ownerId, voteChoice, masternodeProTxHash: proTxHash,
      votingKey: expect.any(IdentityPublicKey), signer: expect.any(IdentitySigner),
    });
    const [options] = vote.mock.calls[0];
    expectVoter(options);
    expectCodeParity(key, values, options);
  });

  it.each([
    ['dpnsUsername', { voteChoice: 'towardsIdentity' }, 'Target Identity ID is required'],
    ['masternodeVote', { voteChoice: 'abstain', contractId: otherId, contestedResourceDropdown: { contractId: dpnsContractId } }, 'Data Contract ID changed'],
    ['decisionProposalVote', { voteChoice: 'lock' }, 'Select a proposal vote choice'],
    ['multipleChoiceProposalVote', { voteChoice: 'choice' }, 'Choice Document ID is required'],
    ['decisionProposalVote', { voteChoice: 'yes', proposalId: otherId }, 'Masternode ProTxHash is required'],
  ])('rejects invalid %s inputs', async (key, input, error) => {
    await expect(transitionOperations[key].prepare(input)).rejects.toThrow(error);
  });
});

describe('DPNS, document erase, identity key limits, and token configuration transitions', () => {
  it.each([
    ['dpnsRegister', 'registerName', { label: 'example', contestFund: '9007199254740993' }, { label: 'example', contestFund: 9007199254740993n }],
    ['dpnsRegister', 'registerName', { label: 'example' }, { label: 'example' }],
    ['dpnsDeleteName', 'deleteName', { name: 'example.dash' }, { name: 'example.dash' }],
    ['dpnsTombstoneName', 'tombstoneName', { name: 'example', confirmTombstone: true }, { name: 'example' }],
  ])('dispatches %s without passing UI-only fields or a preorder callback', async (key, method, input, expected) => {
    const write = vi.fn(async () => otherId);
    const sdk = { identities: mockIdentity(), dpns: { [method]: write } };
    const values = { ...input, identityId: ownerId, privateKeyWif, keyId: 7 };
    await expect(registeredCall(key, values, sdk)).resolves.toBe(otherId);
    expect(write).toHaveBeenCalledExactlyOnceWith({
      ...expected, ...(method === 'deleteName' ? {} : { identity: moderator }),
      identityKey: expect.any(IdentityPublicKey), signer: expect.any(IdentitySigner),
    });
    const [options] = write.mock.calls[0];
    expect(options.identityKey.toJSON()).toEqual(identityKey.toJSON());
    expectCodeParity(key, values, options);
  });

  it.each([undefined, otherId])('erases a deleted document with optional payer %s', async (identityId) => {
    const erase = vi.fn();
    const get = vi.fn();
    const sdk = { identities: mockIdentity(), documents: { erase, get } };
    const values = { documentId: otherId, dataContractId: dpnsContractId, documentTypeName: 'note', ownerId, identityId, privateKeyWif, confirmErase: true };
    await expect(registeredCall('documentErase', values, sdk)).resolves.toMatchObject({ status: 'success', documentId: otherId });
    expect(sdk.identities.fetch).toHaveBeenCalledWith(identityId ?? ownerId);
    expect(get).not.toHaveBeenCalled();
    expect(erase).toHaveBeenCalledExactlyOnceWith({
      document: { id: otherId, ownerId, dataContractId: dpnsContractId, documentTypeName: 'note' },
      ...(identityId ? { identityId } : {}), identityKey: expect.any(IdentityPublicKey), signer: expect.any(IdentitySigner),
    });
    expectCodeParity('documentErase', values, erase.mock.calls[0][0]);
  });

  it('uses a separate target key ID and converts key limit increases to bigint', async () => {
    const updateKeyLimits = vi.fn(async () => identityKey);
    const sdk = { identities: { ...mockIdentity(), updateKeyLimits } };
    const values = { identityId: ownerId, privateKeyWif, keyId: 2, addBudget: '9007199254740993', expiresAt: 1900000000000 };
    await expect(registeredCall('identityUpdateKeyLimits', values, sdk)).resolves.toBe(identityKey);
    expect(updateKeyLimits).toHaveBeenCalledExactlyOnceWith({
      identity: moderator, keyId: 2, addBudget: 9007199254740993n, expiresAt: 1900000000000n, signer: expect.any(IdentitySigner),
    });
    expect(computeAuthRequirements('identityUpdateKeyLimits').privateKey.allowKeyId).toBe(false);
    expectCodeParity('identityUpdateKeyLimits', values, updateKeyLimits.mock.calls[0][0]);
  });

  it.each([
    [{ configItemType: 'max_supply', configValue: '9007199254740993' }, 'MaxSupply', 9007199254740993n],
    [{ configItemType: 'max_supply', configValue: '' }, 'MaxSupply', undefined],
    [{ configItemType: 'minting_allow_choosing_destination', allowChoosingDestination: false }, 'MintingAllowChoosingDestination', false],
    [{ configItemType: 'minting_allow_choosing_destination', allowChoosingDestination: true }, 'MintingAllowChoosingDestination', true],
  ])('passes a typed token configuration item for %o', async (input, itemName, item) => {
    const configUpdate = vi.fn(async () => ({ groupPower: 0 }));
    const sdk = { identities: mockIdentity(), tokens: { configUpdate } };
    const values = { ...input, dataContractId: dpnsContractId, tokenPosition: 0, identityId: ownerId, privateKeyWif, publicNote: 'test' };
    await expect(registeredCall('tokenConfigUpdate', values, sdk)).resolves.toMatchObject({ status: 'success', groupPower: 0 });
    expect(configUpdate).toHaveBeenCalledExactlyOnceWith({
      dataContractId: expect.any(Identifier), tokenPosition: 0, identityId: expect.any(Identifier),
      configurationChangeItem: expect.any(TokenConfigurationChangeItem), publicNote: 'test',
      identityKey: expect.any(IdentityPublicKey), signer: expect.any(IdentitySigner),
    });
    const [options] = configUpdate.mock.calls[0];
    expect(options.dataContractId.toString()).toBe(dpnsContractId);
    expect(options.identityId.toString()).toBe(ownerId);
    expect(options.configurationChangeItem.itemName).toBe(itemName);
    expect(options.configurationChangeItem.item).toBe(item);
    expect(expectCodeParity('tokenConfigUpdate', values, options)).toContain(`${itemName}Item(`);
  });

  it.each([
    ['dpnsTombstoneName', { name: 'example', confirmTombstone: false }, 'permanently tombstone'],
    ['dpnsRegister', { label: 'example', contestFund: '-1' }, 'Contest fund must be an unsigned 64-bit integer'],
    ['documentErase', { documentId: otherId, confirmErase: false }, 'permanently erase this document history'],
    ['documentErase', { documentId: otherId, confirmErase: true }, 'Document Owner ID is required'],
    ['identityUpdateKeyLimits', { keyId: 0, addBudget: '0' }, 'Added budget must be positive'],
    ['identityUpdateKeyLimits', { keyId: 0 }, 'Provide an added budget or a new expiry'],
    ['identityUpdateKeyLimits', { keyId: 0, expiresAt: Number.MAX_SAFE_INTEGER + 1 }, 'New expiry must be an integer'],
    ['tokenConfigUpdate', { dataContractId: dpnsContractId, tokenPosition: 65536 }, 'Token position must be an integer'],
    ['tokenConfigUpdate', { dataContractId: dpnsContractId, tokenPosition: 0 }, 'Select a token configuration change'],
    ['tokenConfigUpdate', { dataContractId: dpnsContractId, tokenPosition: 0, configItemType: 'max_supply', configValue: '18446744073709551616' }, 'Max supply must be an unsigned 64-bit integer'],
  ])('validates %s before fetching the signing identity', async (key, input, error) => {
    const sdk = { identities: mockIdentity() };
    await expect(transitionOperations[key].prepare({ identityId: ownerId, privateKeyWif, ...input }, sdk)).rejects.toThrow(error);
    expect(sdk.identities.fetch).not.toHaveBeenCalled();
  });

  it('rejects an explicit DPNS key ID that does not match the WIF', async () => {
    const identity = new Identity(ownerId);
    const otherKey = PrivateKey.fromBytes(new Uint8Array(32).fill(2), 'testnet');
    identity.addPublicKey(new IdentityPublicKey({
      keyId: 0, purpose: Purpose.AUTHENTICATION, securityLevel: SecurityLevel.HIGH,
      keyType: KeyType.ECDSA_SECP256K1, data: otherKey.getPublicKey().toBytes(),
    }));
    identity.addPublicKey(identityKey);
    const sdk = { identities: { fetch: vi.fn(async () => identity) } };
    const input = { name: 'example', identityId: ownerId, privateKeyWif };
    await expect(transitionOperations.dpnsDeleteName.prepare({ ...input, keyId: 0 }, sdk)).rejects.toThrow('matches the WIF');
    const prepared = await transitionOperations.dpnsDeleteName.prepare(input, sdk);
    expect(prepared.options.identityKey.keyId).toBe(7);
  });
});
