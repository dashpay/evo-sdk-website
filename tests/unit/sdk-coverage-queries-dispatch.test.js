import { describe, it, expect, vi, beforeAll } from 'vitest';
import fs from 'node:fs';
import { PROOF_CAPABLE, SUPPORTED_QUERIES, DPNS_CATEGORY_DEFINITIONS } from '../../public/src/definitions-data.js';

// Dispatch coverage for the read-only SDK coverage queries in callEvo():
// the exact SDK method, the call shape built from form inputs, proof-mode
// routing to the *WithProof sibling, and handler-level validation.

// The browser bundle behind sdk-types.js cannot initialize its wasm under
// vitest, so swap in the SDK's Node build for VotePoll: the dispatcher then
// builds a real VotePoll instance that the tests can inspect.
const nodeSdk = vi.hoisted(() => ({ module: null }));
vi.mock('../../public/src/sdk-types.js', async (importOriginal) => {
  nodeSdk.module = await import('../../node_modules/@dashevo/evo-sdk/dist/sdk.js');
  return { ...(await importOriginal()), VotePoll: nodeSdk.module.VotePoll };
});

let callEvo;
let VotePoll;

beforeAll(async () => {
  // operations.js transitively imports state.js, which touches `document` at
  // import time; stub a minimal shim before dynamically importing (same
  // approach as operations-dispatch.test.js).
  vi.stubGlobal('document', {
    getElementById: () => null,
    querySelectorAll: () => [],
  });
  ({ callEvo } = await import('../../public/src/operations.js'));
  await nodeSdk.module.ensureInitialized();
  ({ VotePoll } = nodeSdk.module);
});

const apiDefinitions = JSON.parse(
  fs.readFileSync(new URL('../../public/api-definitions.json', import.meta.url), 'utf8'),
);

// Build a client whose every listed method is a mock resolving to a marker
// naming the method, so a test can assert which SDK method answered.
function makeClient(paths) {
  const client = {};
  for (const path of paths) {
    const parts = path.split('.');
    const method = parts.pop();
    let node = client;
    for (const part of parts) {
      node[part] = node[part] || {};
      node = node[part];
    }
    node[method] = vi.fn().mockResolvedValue(`result:${path}`);
  }
  return client;
}

function fnAt(client, path) {
  return path.split('.').reduce((node, part) => node[part], client);
}

// The wasm query deserializers reject an explicit undefined (it arrives as
// null) for non-optional fields, and toEqual() ignores undefined-valued keys,
// so assert separately that no query object carries one.
function expectNoUndefinedKeys(args) {
  for (const arg of args) {
    if (!arg || typeof arg !== 'object' || Array.isArray(arg)) continue;
    const undefinedKeys = Object.entries(arg).filter(([, value]) => value === undefined).map(([key]) => key);
    expect(undefinedKeys).toEqual([]);
  }
}

function run(client, itemKey, values = {}, useProof = false) {
  return callEvo(client, 'queries', itemKey, [], [], useProof, values);
}

const ID_A = '9P6sbYpXKLsCGYCnQn1EifqXJtE9aeYeQq4mtUx18cHP';
const ID_B = 'GE83PfonUhL6H4q7hBNABEnkrJvwLPcbutWFG4gfBzeH';

// [itemKey, sdk method, form values, expected SDK arguments, has proof variant]
const DISPATCH_CASES = [
  ['getIdentityKeysRemainingBudgets', 'identities.keysRemainingBudgets',
    { identityId: ID_A, keyIds: ['6', ' 0 ', 7] }, [ID_A, [6, 0, 7]], true],
  ['getDataContractsByRange', 'contracts.getByRange',
    { limit: 5, startAfter: ` ${ID_A} `, startAt: '', idsOnly: false },
    [{ limit: 5, startAfter: ID_A, startAt: undefined, idsOnly: undefined }], true],
  ['getDataContractsLatestVersions', 'contracts.getLatestVersions',
    { contractIds: [ID_A, '', ID_B], includeContracts: true },
    [{ contractIds: [ID_A, ID_B], includeContracts: true }], true],
  ['getDocumentsChained', 'documents.chained',
    {
      dataContractId: ID_A, innerDocumentType: 'like', where: '[["postId", "==", "p"]]', orderBy: null,
      innerLimit: 5, joinProperty: 'postId', outerDocumentType: 'post',
    },
    [{
      dataContractId: ID_A, innerDocumentType: 'like', where: [['postId', '==', 'p']], orderBy: undefined,
      innerLimit: 5, joinProperty: 'postId', outerDocumentType: 'post',
    }], true],
  ['getDocumentsComposite', 'documents.composite',
    {
      dataContractId: ID_A, documentType: 'post', where: [['live', '==', 1]], orderBy: '[["$createdAt", "desc"]]',
      limit: 3, subQueries: '[{"documentType": "like", "kind": "counts", "bind": {"sourceProperty": "$id", "field": "postId"}}]',
    },
    [{
      dataContractId: ID_A, documentType: 'post', where: [['live', '==', 1]], orderBy: [['$createdAt', 'desc']],
      limit: 3, subQueries: [{ documentType: 'like', kind: 'counts', bind: { sourceProperty: '$id', field: 'postId' } }],
    }], true],
  ['dpnsIsNameTombstoned', 'dpns.isNameTombstoned', { name: ' qa-ka-t0mb-2611 ' }, ['qa-ka-t0mb-2611'], false],
  ['getContractGroupInfo', 'contractGroups.info', { contractGroupId: ID_A }, [ID_A], true],
  ['getContractGroupMembers', 'contractGroups.members',
    { contractGroupId: ID_A, kind: 'contracts', startAfterContractId: null, limit: 3 },
    [{ contractGroupId: ID_A, kind: 'contracts', startAfter: undefined, limit: 3 }], true],
  ['getContractGroupsForContract', 'contractGroups.forContract', { contractId: ID_B }, [ID_B], true],
  ['getContractModerationStatus', 'contracts.moderationStatus',
    { contractId: ID_A, identityId: ID_B, lists: [] },
    [{ contractId: ID_A, identityId: ID_B, lists: undefined }], true],
  ['getContractModerationEntries', 'contracts.moderationEntries',
    { contractId: ID_A, list: 'banlist', startAfter: ID_B, limit: 2 },
    [{ contractId: ID_A, list: 'banlist', startAfter: ID_B, limit: 2 }], true],
  ['getContractDocumentRemovals', 'contracts.documentRemovals',
    { contractId: ID_A, documentTypeName: 'post', documentIds: [], startAfter: null, limit: null },
    [{ contractId: ID_A, documentTypeName: 'post', documentIds: undefined, startAfter: undefined, limit: undefined }], true],
  ['getContractTeamActions', 'contracts.teamActions',
    { contractId: ID_A, status: 'closed', startAtActionId: null, startAtActionIdIncluded: true, limit: 5 },
    [{ contractId: ID_A, status: 'closed', startAtActionId: undefined, startAtActionIdIncluded: undefined, limit: 5 }], true],
  ['getContractTeamActionSigners', 'contracts.teamActionSigners',
    { contractId: ID_A, status: 'closed', actionId: ID_B },
    [{ contractId: ID_A, status: 'closed', actionId: ID_B }], true],
  ['getContractModerationActionCounts', 'contracts.moderationActionCounts', { contractId: ID_A }, [ID_A], true],
  ['getContractFeePots', 'contracts.feePots', { contractId: ID_A }, [ID_A], true],
  ['getDecisionProposal', 'decisionProposals.get', { proposalId: ID_A }, [ID_A], false],
  ['getDecisionProposalsByEndDate', 'decisionProposals.byEndDate',
    { endDateFrom: 1700000000000, endDateTo: null, startAfter: '', limit: 10 },
    [{ endDateFrom: 1700000000000, endDateTo: undefined, startAfter: undefined, limit: 10 }], false],
  ['getDecisionProposalsByOwner', 'decisionProposals.byOwner',
    { ownerId: ID_A, startAfter: ID_B, limit: null },
    [{ ownerId: ID_A, startAfter: ID_B, limit: undefined }], false],
  ['getDecisionProposals', 'decisionProposals.byCreatedAt',
    { startAfter: null, limit: 4 }, [{ startAfter: undefined, limit: 4 }], false],
  ['getDecisionProposalPollState', 'decisionProposals.pollState', { proposalId: ID_A }, [ID_A], false],
  ['getDecisionProposalMasternodeVote', 'decisionProposals.masternodeVote',
    { proTxHash: 'abc', proposalId: ID_A }, ['abc', ID_A], false],
  ['getMultipleChoiceProposal', 'decisionProposals.multipleChoice.get', { proposalId: ID_A }, [ID_A], false],
  ['getMultipleChoiceProposalsByOwner', 'decisionProposals.multipleChoice.byOwner',
    { ownerId: ID_A, startAfter: null, limit: 1 }, [{ ownerId: ID_A, startAfter: undefined, limit: 1 }], false],
  ['getMultipleChoiceProposals', 'decisionProposals.multipleChoice.byCreatedAt',
    { startAfter: ID_B, limit: null }, [{ startAfter: ID_B, limit: undefined }], false],
  ['getMultipleChoiceProposalVotePoll', 'decisionProposals.multipleChoice.votePoll', { proposalId: ID_A }, [ID_A], false],
  ['getMultipleChoiceProposalVoteState', 'decisionProposals.multipleChoice.voteState', { proposalId: ID_A }, [ID_A], false],
  ['getMultipleChoiceProposalKeptChoice', 'decisionProposals.multipleChoice.keptChoice', { proposalId: ID_A }, [ID_A], false],
  ['getMultipleChoiceProposalMasternodeVote', 'decisionProposals.multipleChoice.masternodeVote',
    { proTxHash: 'abc', proposalId: ID_A }, ['abc', ID_A], false],
  ['getModerationSeatedCharter', 'moderationCharters.seatedCharter', { targetContractId: ID_A }, [ID_A], false],
  ['getModerationSubmittedCharter', 'moderationCharters.submittedCharter', { submittedCharterId: ID_A }, [ID_A], false],
  ['getModerationTeam', 'moderationCharters.team', { targetContractId: ID_A }, [ID_A], false],
  ['getModerationSubmittedCharters', 'moderationCharters.submittedCharters',
    { targetContractId: ID_A, startAfter: null, limit: 2 },
    [{ targetContractId: ID_A, startAfter: undefined, limit: 2 }], false],
  ['getModerationJoinRequests', 'moderationCharters.joinRequests',
    { submittedCharterId: ID_A, startAfter: ID_B, limit: null },
    [{ submittedCharterId: ID_A, startAfter: ID_B, limit: undefined }], false],
  ['getModerationPendingResignationRequests', 'moderationCharters.pendingResignationRequests',
    { electedCharterId: ID_A }, [ID_A], false],
];

const ALL_PATHS = [
  ...DISPATCH_CASES.flatMap(([, path, , , proof]) => (proof ? [path, `${path}WithProof`] : [path])),
  'documents.ranked', 'documents.rankedWithProof', 'documents.having', 'documents.havingWithProof',
  'voting.yesNoVotePollState', 'voting.yesNoVotePollStateWithProof', 'privateDocuments.entries',
  'voting.masternodeYesNoVote', 'voting.masternodeYesNoVoteWithProof',
];

describe('SDK coverage query dispatch', () => {
  it.each(DISPATCH_CASES)('%s calls %s with the expected arguments', async (itemKey, path, values, expected, hasProof) => {
    const c = makeClient(ALL_PATHS);
    await expect(run(c, itemKey, values)).resolves.toBe(`result:${path}`);
    expect(fnAt(c, path)).toHaveBeenCalledTimes(1);
    expect(fnAt(c, path).mock.calls[0]).toEqual(expected);
    expectNoUndefinedKeys(fnAt(c, path).mock.calls[0]);

    if (hasProof) {
      await expect(run(c, itemKey, values, true)).resolves.toBe(`result:${path}WithProof`);
      expect(fnAt(c, `${path}WithProof`).mock.calls[0]).toEqual(expected);
      expect(fnAt(c, path)).toHaveBeenCalledTimes(1);
    } else {
      // No proof-info variant exists: a stray proof flag must not change the call.
      await expect(run(c, itemKey, values, true)).resolves.toBe(`result:${path}`);
      expect(fnAt(c, path)).toHaveBeenCalledTimes(2);
    }
  });

  it('wires the proof toggle exactly for queries with a *WithProof sibling', () => {
    const withProof = new Set([
      ...DISPATCH_CASES.filter(([, , , , proof]) => proof).map(([key]) => key),
      'getDocumentsRanked', 'getDocumentsHaving', 'getYesNoVotePollState', 'getMasternodeYesNoVote',
    ]);
    const withoutProof = [
      ...DISPATCH_CASES.filter(([, , , , proof]) => !proof).map(([key]) => key),
      'getPrivateDocumentEntries',
    ];
    for (const key of [...withProof, ...withoutProof]) {
      expect(SUPPORTED_QUERIES.has(key) || key in DPNS_CATEGORY_DEFINITIONS.validation.operations).toBe(true);
    }
    for (const key of withProof) expect(PROOF_CAPABLE.has(key)).toBe(true);
    for (const key of withoutProof) expect(PROOF_CAPABLE.has(key)).toBe(false);
  });

  it('keeps the DPNS tombstone operation in both definition sources', () => {
    const fromApi = apiDefinitions.queries.dpns.queries.dpnsIsNameTombstoned;
    const fromUi = DPNS_CATEGORY_DEFINITIONS.validation.operations.dpnsIsNameTombstoned;
    expect(fromApi.sdk_method).toBe('dpns.isNameTombstoned');
    expect(fromUi.inputs.map(input => input.name)).toEqual(fromApi.inputs.map(input => input.name));
  });
});

describe('SDK coverage query validation and conversion', () => {
  it('getIdentityKeysRemainingBudgets rejects non-integer and out-of-range key IDs', async () => {
    const c = makeClient(ALL_PATHS);
    for (const bad of ['x', '1.5', '-1', '4294967296']) {
      await expect(run(c, 'getIdentityKeysRemainingBudgets', { identityId: ID_A, keyIds: ['6', bad] }))
        .rejects.toThrow(`Invalid key ID "${bad}"`);
    }
    expect(c.identities.keysRemainingBudgets).not.toHaveBeenCalled();
  });

  it('getIdentityKeysRemainingBudgets requires at least one numeric key ID', async () => {
    await expect(run(makeClient(ALL_PATHS), 'getIdentityKeysRemainingBudgets', { identityId: ID_A, keyIds: [] }))
      .rejects.toThrow('At least one key ID is required');
  });

  it('getDataContractsLatestVersions requires at least one ID', async () => {
    await expect(run(makeClient(ALL_PATHS), 'getDataContractsLatestVersions', { contractIds: [] }))
      .rejects.toThrow('At least one data contract ID is required');
  });

  it('getDataContractsLatestVersions omits includeContracts when unchecked', async () => {
    const c = makeClient(ALL_PATHS);
    await run(c, 'getDataContractsLatestVersions', { contractIds: [ID_A], includeContracts: false }, true);
    expect(c.contracts.getLatestVersionsWithProof.mock.calls[0][0]).toStrictEqual({ contractIds: [ID_A] });
  });

  it('getDataContractsByRange with idsOnly lists the map keys (plain and proof-wrapped)', async () => {
    const c = makeClient(ALL_PATHS);
    c.contracts.getByRange.mockResolvedValue(new Map([[ID_A, undefined], [ID_B, undefined]]));
    await expect(run(c, 'getDataContractsByRange', { idsOnly: true, limit: 2 })).resolves.toEqual([ID_A, ID_B]);
    expect(c.contracts.getByRange).toHaveBeenCalledWith({ limit: 2, startAfter: undefined, startAt: undefined, idsOnly: true });

    const metadata = { height: 1 };
    const proof = { quorumHash: 'q' };
    c.contracts.getByRangeWithProof.mockResolvedValue({ data: new Map([[ID_B, undefined]]), metadata, proof });
    await expect(run(c, 'getDataContractsByRange', { idsOnly: true }, true)).resolves.toEqual({ data: [ID_B], metadata, proof });
  });

  it('getDataContractsByRange without idsOnly returns the SDK result untouched', async () => {
    const c = makeClient(ALL_PATHS);
    const map = new Map([[ID_A, { id: ID_A }]]);
    c.contracts.getByRange.mockResolvedValue(map);
    await expect(run(c, 'getDataContractsByRange', {})).resolves.toBe(map);
  });

  it('getContractGroupMembers builds the startAfter cursor only when a contract ID is given', async () => {
    const c = makeClient(ALL_PATHS);
    await run(c, 'getContractGroupMembers', {
      contractGroupId: ID_A, kind: 'documentTypes', startAfterContractId: ID_B, startAfterDocumentTypeName: 'post',
      startAfterTokenPosition: null, limit: null,
    });
    expect(c.contractGroups.members).toHaveBeenLastCalledWith({
      contractGroupId: ID_A, kind: 'documentTypes', startAfter: { contractId: ID_B, documentTypeName: 'post' }, limit: undefined,
    });
    await run(c, 'getContractGroupMembers', {
      contractGroupId: ID_A, kind: 'tokens', startAfterContractId: ID_B, startAfterTokenPosition: 0,
    });
    expect(c.contractGroups.members).toHaveBeenLastCalledWith({
      contractGroupId: ID_A, kind: 'tokens', startAfter: { contractId: ID_B, tokenPosition: 0 }, limit: undefined,
    });
    await run(c, 'getContractGroupMembers', { contractGroupId: ID_A, kind: null, startAfterDocumentTypeName: 'post' });
    expect(c.contractGroups.members).toHaveBeenLastCalledWith({
      contractGroupId: ID_A, kind: 'contracts', startAfter: undefined, limit: undefined,
    });
  });

  it('getContractModerationStatus passes selected lists through', async () => {
    const c = makeClient(ALL_PATHS);
    await run(c, 'getContractModerationStatus', { contractId: ID_A, identityId: ID_B, lists: ['banlist', 'warnings'] });
    expect(c.contracts.moderationStatus).toHaveBeenCalledWith({ contractId: ID_A, identityId: ID_B, lists: ['banlist', 'warnings'] });
  });

  it('getContractDocumentRemovals passes document IDs when given', async () => {
    const c = makeClient(ALL_PATHS);
    await run(c, 'getContractDocumentRemovals', { contractId: ID_A, documentTypeName: 'post', documentIds: [ID_B] });
    expect(c.contracts.documentRemovals).toHaveBeenCalledWith({
      contractId: ID_A, documentTypeName: 'post', documentIds: [ID_B], startAfter: undefined, limit: undefined,
    });
  });

  it('getContractTeamActions sends startAtActionIdIncluded only with a start action', async () => {
    const c = makeClient(ALL_PATHS);
    await run(c, 'getContractTeamActions', { contractId: ID_A, status: 'active', startAtActionId: ID_B, startAtActionIdIncluded: false });
    expect(c.contracts.teamActions).toHaveBeenCalledWith({
      contractId: ID_A, status: 'active', startAtActionId: ID_B, startAtActionIdIncluded: false, limit: undefined,
    });
  });

  describe('getDocumentsRanked / getDocumentsHaving', () => {
    const base = {
      dataContractId: ID_A, documentTypeName: 'like', groupBy: 'postId', aggregateType: 'count',
      limit: 3, direction: 'desc', where: null, timeRange: null, integerRange: null,
    };
    const expectedBase = {
      dataContractId: ID_A, documentTypeName: 'like', groupBy: 'postId', aggregate: { type: 'count' },
      limit: 3, direction: 'desc', where: undefined, timeRange: undefined, integerRange: undefined,
    };

    it('ranked builds the count aggregate and passes offset', async () => {
      const c = makeClient(ALL_PATHS);
      await run(c, 'getDocumentsRanked', { ...base, offset: 2 });
      expect(c.documents.ranked).toHaveBeenCalledWith({ ...expectedBase, offset: 2 });
      await run(c, 'getDocumentsRanked', { ...base, offset: null }, true);
      expect(c.documents.rankedWithProof).toHaveBeenCalledWith({ ...expectedBase, offset: undefined });
      expectNoUndefinedKeys(c.documents.rankedWithProof.mock.calls[0]);
    });

    it('ranked builds sum/avg aggregates with their property and parses JSON range inputs', async () => {
      const c = makeClient(ALL_PATHS);
      await run(c, 'getDocumentsRanked', {
        ...base, aggregateType: 'sum', aggregateProperty: ' amount ', direction: '',
        where: '[["category", "==", "news"]]', timeRange: '[{"field": "$createdAt", "selector": "newest"}]',
        integerRange: [{ field: 'score', start: 0 }],
      });
      expect(c.documents.ranked).toHaveBeenCalledWith({
        ...expectedBase,
        aggregate: { type: 'sum', property: 'amount' },
        direction: undefined,
        where: [['category', '==', 'news']],
        timeRange: [{ field: '$createdAt', selector: 'newest' }],
        integerRange: [{ field: 'score', start: 0 }],
        offset: undefined,
      });
    });

    it('rejects sum/avg without a property, unknown aggregates, a missing limit and bad JSON', async () => {
      const c = makeClient(ALL_PATHS);
      await expect(run(c, 'getDocumentsRanked', { ...base, aggregateType: 'avg' })).rejects.toThrow('Aggregate property is required');
      await expect(run(c, 'getDocumentsRanked', { ...base, aggregateType: 'max' })).rejects.toThrow('Unsupported aggregate type');
      await expect(run(c, 'getDocumentsRanked', { ...base, limit: null })).rejects.toThrow('Limit must be a positive integer');
      await expect(run(c, 'getDocumentsRanked', { ...base, limit: 1.5 })).rejects.toThrow('Limit must be a positive integer');
      await expect(run(c, 'getDocumentsRanked', { ...base, groupBy: ' ' })).rejects.toThrow('Group by property is required');
      await expect(run(c, 'getDocumentsRanked', { ...base, where: '{oops' })).rejects.toThrow('Invalid JSON in Index Pins');
      expect(c.documents.ranked).not.toHaveBeenCalled();
    });

    it('having builds comparison and between bounds', async () => {
      const c = makeClient(ALL_PATHS);
      await run(c, 'getDocumentsHaving', { ...base, havingOperator: '>=', havingValue: '2' });
      expect(c.documents.having).toHaveBeenLastCalledWith({ ...expectedBase, having: { operator: '>=', value: 2 } });
      expectNoUndefinedKeys(c.documents.having.mock.calls[0]);

      await run(c, 'getDocumentsHaving', { ...base, havingOperator: 'between', havingValue: '2, 10' }, true);
      expect(c.documents.havingWithProof).toHaveBeenLastCalledWith({ ...expectedBase, having: { operator: 'between', value: [2, 10] } });

      await run(c, 'getDocumentsHaving', { ...base, havingOperator: '<', havingValue: '99999999999999999999' });
      expect(c.documents.having).toHaveBeenLastCalledWith({ ...expectedBase, having: { operator: '<', value: 99999999999999999999n } });

      await run(c, 'getDocumentsHaving', { ...base, havingOperator: '>', havingValue: '2.5' });
      expect(c.documents.having).toHaveBeenLastCalledWith({ ...expectedBase, having: { operator: '>', value: 2.5 } });
    });

    it('having rejects missing, non-numeric and malformed between values', async () => {
      const c = makeClient(ALL_PATHS);
      await expect(run(c, 'getDocumentsHaving', { ...base, havingOperator: '>=', havingValue: '' })).rejects.toThrow('Having value is required');
      await expect(run(c, 'getDocumentsHaving', { ...base, havingOperator: '>=', havingValue: 'lots' })).rejects.toThrow('is not a number');
      await expect(run(c, 'getDocumentsHaving', { ...base, havingOperator: 'between', havingValue: '5' }))
        .rejects.toThrow('two comma-separated values');
      expect(c.documents.having).not.toHaveBeenCalled();
    });
  });

  it('getDocumentsChained requires a positive inner limit and a join property', async () => {
    const c = makeClient(ALL_PATHS);
    const values = { dataContractId: ID_A, innerDocumentType: 'like', innerLimit: 5, joinProperty: 'postId', outerDocumentType: 'post' };
    await expect(run(c, 'getDocumentsChained', { ...values, innerLimit: 0 })).rejects.toThrow('Inner limit must be a positive integer');
    await expect(run(c, 'getDocumentsChained', { ...values, joinProperty: '' })).rejects.toThrow('Join property is required');
    await expect(run(c, 'getDocumentsChained', { ...values, where: '[oops' })).rejects.toThrow('Invalid JSON in Inner Where');
    expect(c.documents.chained).not.toHaveBeenCalled();
  });

  it('getDocumentsComposite requires 1 to 10 sub-queries and a positive limit', async () => {
    const c = makeClient(ALL_PATHS);
    const values = { dataContractId: ID_A, documentType: 'post', limit: 3, subQueries: [{ documentType: 'like' }] };
    await expect(run(c, 'getDocumentsComposite', { ...values, subQueries: null })).rejects.toThrow('1 to 10 sub-query objects');
    await expect(run(c, 'getDocumentsComposite', { ...values, subQueries: '[]' })).rejects.toThrow('1 to 10 sub-query objects');
    await expect(run(c, 'getDocumentsComposite', { ...values, subQueries: '{"documentType": "like"}' })).rejects.toThrow('1 to 10 sub-query objects');
    await expect(run(c, 'getDocumentsComposite', { ...values, subQueries: Array(11).fill({ documentType: 'like' }) }))
      .rejects.toThrow('1 to 10 sub-query objects');
    await expect(run(c, 'getDocumentsComposite', { ...values, limit: -1 })).rejects.toThrow('Limit must be a positive integer');
    expect(c.documents.composite).not.toHaveBeenCalled();
  });

  it('dpnsIsNameTombstoned requires a name', async () => {
    await expect(run(makeClient(ALL_PATHS), 'dpnsIsNameTombstoned', { name: '  ' })).rejects.toThrow('Name is required');
  });

  describe('getYesNoVotePollState', () => {
    const pollJson = {
      $type: 'yesNoVotePoll',
      purpose: { $type: 'decisionProposal', documentId: 'EtVXH6bwz4ChrkAzo6VoQsUdGruLYkVuL2iPB4em91vW' },
      supermajorityNumerator: 60,
      supermajorityDenominator: 100,
      minimumVotingPower: { $type: 'fractionOfTotal', numerator: 10, denominator: 100, rounding: 'up' },
    };

    it('converts the JSON input into a real VotePoll instance', async () => {
      const c = makeClient(ALL_PATHS);
      await run(c, 'getYesNoVotePollState', { votePoll: JSON.stringify(pollJson) });
      const [votePoll] = c.voting.yesNoVotePollState.mock.calls[0];
      expect(votePoll).toBeInstanceOf(VotePoll);
      expect(votePoll.toJSON()).toEqual(pollJson);

      // The json input type delivers an already-parsed object.
      await run(c, 'getYesNoVotePollState', { votePoll: pollJson }, true);
      const [proofPoll] = c.voting.yesNoVotePollStateWithProof.mock.calls[0];
      expect(proofPoll).toBeInstanceOf(VotePoll);
      expect(proofPoll.toJSON()).toEqual(pollJson);
    });

    it('rejects missing, non-object and malformed vote polls', async () => {
      const c = makeClient(ALL_PATHS);
      await expect(run(c, 'getYesNoVotePollState', { votePoll: null })).rejects.toThrow('VotePoll JSON object');
      await expect(run(c, 'getYesNoVotePollState', { votePoll: '[1]' })).rejects.toThrow('VotePoll JSON object');
      await expect(run(c, 'getYesNoVotePollState', { votePoll: '{bad' })).rejects.toThrow('Invalid JSON in Vote Poll');
      await expect(run(c, 'getYesNoVotePollState', { votePoll: { $type: 'nonsense' } })).rejects.toThrow();
      expect(c.voting.yesNoVotePollState).not.toHaveBeenCalled();
    });
  });

  describe('getMasternodeYesNoVote', () => {
    const proTxHash = '143dcd6a6b7684fde01e88a10e5d65de9a29244c5ecd586d14a342657025f113';
    const pollJson = {
      $type: 'yesNoVotePoll',
      purpose: { $type: 'decisionProposal', documentId: 'EtVXH6bwz4ChrkAzo6VoQsUdGruLYkVuL2iPB4em91vW' },
      supermajorityNumerator: 60,
      supermajorityDenominator: 100,
      minimumVotingPower: { $type: 'fractionOfTotal', numerator: 10, denominator: 100, rounding: 'up' },
    };

    it('passes the trimmed ProTxHash and a real VotePoll instance (plain and proof)', async () => {
      const c = makeClient(ALL_PATHS);
      await expect(run(c, 'getMasternodeYesNoVote', { proTxHash: ` ${proTxHash} `, votePoll: JSON.stringify(pollJson) }))
        .resolves.toBe('result:voting.masternodeYesNoVote');
      const [hash, votePoll] = c.voting.masternodeYesNoVote.mock.calls[0];
      expect(hash).toBe(proTxHash);
      expect(votePoll).toBeInstanceOf(VotePoll);
      expect(votePoll.toJSON()).toEqual(pollJson);

      await expect(run(c, 'getMasternodeYesNoVote', { proTxHash, votePoll: pollJson }, true))
        .resolves.toBe('result:voting.masternodeYesNoVoteWithProof');
      const [proofHash, proofPoll] = c.voting.masternodeYesNoVoteWithProof.mock.calls[0];
      expect(proofHash).toBe(proTxHash);
      expect(proofPoll).toBeInstanceOf(VotePoll);
    });

    it('shows a verified absence (undefined proof data) as data: null', async () => {
      const c = makeClient(ALL_PATHS);
      const metadata = { height: 1 };
      const proof = { quorumHash: 'q' };
      c.voting.masternodeYesNoVoteWithProof.mockResolvedValue({ data: undefined, metadata, proof });
      await expect(run(c, 'getMasternodeYesNoVote', { proTxHash, votePoll: pollJson }, true))
        .resolves.toStrictEqual({ data: null, metadata, proof });

      const vote = { data: { choice: 'yes', timesVoted: 1 }, metadata, proof };
      c.voting.masternodeYesNoVoteWithProof.mockResolvedValue(vote);
      await expect(run(c, 'getMasternodeYesNoVote', { proTxHash, votePoll: pollJson }, true)).resolves.toBe(vote);
    });

    it('requires a ProTxHash and a VotePoll JSON object', async () => {
      const c = makeClient(ALL_PATHS);
      await expect(run(c, 'getMasternodeYesNoVote', { proTxHash: '  ', votePoll: pollJson }))
        .rejects.toThrow('Masternode ProTxHash is required');
      await expect(run(c, 'getMasternodeYesNoVote', { proTxHash, votePoll: '[1]' }))
        .rejects.toThrow('VotePoll JSON object');
      expect(c.voting.masternodeYesNoVote).not.toHaveBeenCalled();
    });
  });

  describe('getPrivateDocumentEntries', () => {
    it('passes startPosition as a bigint (default 0) and hex-encodes entry data', async () => {
      const c = makeClient(ALL_PATHS);
      c.privateDocuments.entries.mockResolvedValue({
        entries: [
          { position: 5n, blockHeight: 10n, blockTimeMs: 20n, data: new Uint8Array([0x00, 0xab, 0x0f]) },
        ],
        totalCount: 9n,
      });
      await expect(run(c, 'getPrivateDocumentEntries', {
        dataContractId: ID_A, documentTypeName: 'privateContactRequest', startPosition: ' 5 ',
      })).resolves.toEqual({
        entries: [{ position: 5n, blockHeight: 10n, blockTimeMs: 20n, data: '00ab0f' }],
        totalCount: 9n,
      });
      expect(c.privateDocuments.entries).toHaveBeenCalledWith(ID_A, 'privateContactRequest', 5n);

      await run(c, 'getPrivateDocumentEntries', { dataContractId: ID_A, documentTypeName: 'note', startPosition: null }, true);
      expect(c.privateDocuments.entries).toHaveBeenLastCalledWith(ID_A, 'note', 0n);
    });

    it('rejects a negative, non-integer or above-u64 start position', async () => {
      const c = makeClient(ALL_PATHS);
      // wasm-bindgen would wrap 2^64 + 5 to 5 instead of rejecting it.
      for (const startPosition of ['-1', '1.5', '18446744073709551621']) {
        await expect(run(c, 'getPrivateDocumentEntries', { dataContractId: ID_A, documentTypeName: 'note', startPosition }))
          .rejects.toThrow('Start position must be an integer from 0 to 18446744073709551615');
      }
      await run(c, 'getPrivateDocumentEntries', { dataContractId: ID_A, documentTypeName: 'note', startPosition: '18446744073709551615' });
      expect(c.privateDocuments.entries).toHaveBeenLastCalledWith(ID_A, 'note', 18446744073709551615n);
      c.privateDocuments.entries.mockClear();
      await expect(run(c, 'getPrivateDocumentEntries', { dataContractId: ID_A, documentTypeName: 'note', startPosition: '-1' })).rejects.toThrow();
      expect(c.privateDocuments.entries).not.toHaveBeenCalled();
    });
  });
});

// The group list cursors are objects (GroupInfosStartAt, GroupActionsStartAt),
// entered as JSON; a raw string would be rejected by the SDK.
describe('group Start At cursors', () => {
  const CONTRACT = '49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N';
  const cases = [
    ['getGroupInfos', 'group.infos', { dataContractId: CONTRACT }, { position: 0, included: true }],
    ['getGroupActions', 'group.actions', { dataContractId: CONTRACT, groupContractPosition: 0, status: 'ACTIVE' },
      { actionId: '6XJzL6Qb8Zhwxt4HFwh8NAn7q1u4dwdoUf8EmgzDudFZ', included: false }],
  ];

  it.each(cases)('%s declares its cursor as a JSON input', key => {
    const input = apiDefinitions.queries.group.queries[key].inputs.find(entry => entry.name === 'startAtInfo');
    expect(input.type).toBe('json');
    expect(() => JSON.parse(input.placeholder)).not.toThrow();
  });

  it.each(cases)('%s passes the cursor as an object, with and without proof', async (key, path, values, cursor) => {
    for (const useProof of [false, true]) {
      const method = useProof ? `${path}WithProof` : path;
      const c = makeClient([path, `${path}WithProof`]);
      // The form parses a JSON input to an object; extra args arrive as text.
      for (const startAtInfo of [cursor, JSON.stringify(cursor)]) {
        await run(c, key, { ...values, startAtInfo }, useProof);
        expect(fnAt(c, method).mock.lastCall[0].startAt).toEqual(cursor);
      }
      await run(c, key, { ...values, startAtInfo: null }, useProof);
      expect(fnAt(c, method).mock.lastCall[0].startAt).toBeUndefined();
    }
  });

  it.each(cases)('%s rejects invalid cursor JSON before calling the SDK', async (key, path, values) => {
    const c = makeClient([path, `${path}WithProof`]);
    await expect(run(c, key, { ...values, startAtInfo: '{' })).rejects.toThrow('Invalid JSON in Start At Info');
    expect(fnAt(c, path)).not.toHaveBeenCalled();
  });
});
