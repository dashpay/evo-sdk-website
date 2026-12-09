import { normalizeType, SUPPORTED_INPUT_TYPES } from './input-types.js';

export const SUPPORTED_QUERIES = new Set([
  // Identity
  'getIdentity', 'getIdentityUnproved', 'getIdentityKeys', 'getIdentitiesContractKeys',
  'getIdentityNonce', 'getIdentityContractNonce', 'getIdentityBalance', 'getIdentitiesBalances',
  'getIdentityBalanceAndRevision', 'getIdentityByPublicKeyHash', 'getIdentityByNonUniquePublicKeyHash',
  'getIdentityTokenBalances', 'getIdentitiesTokenBalances', 'getIdentityTokenInfos', 'getIdentitiesTokenInfos',
  // Data Contracts
  'getDataContract', 'getDataContractHistory', 'getDataContracts',
  // Documents
  'getDocuments', 'getDocument', 'getDocumentCount', 'getDocumentSum', 'getDocumentAverage', 'getDocumentHistory',
  // Epoch
  'getEpochsInfo', 'getCurrentEpoch', 'getFinalizedEpochInfos', 'getEvonodesProposedEpochBlocksByIds', 'getEvonodesProposedEpochBlocksByRange',
  // Voting & Contested Resources
  'getContestedResources', 'getContestedResourceVotersForIdentity', 'getContestedResourceVoteState',
  'getContestedResourceIdentityVotes', 'getVotePollsByEndDate',
  // Protocol
  'getProtocolVersionUpgradeState', 'getProtocolVersionUpgradeVoteStatus',
  // Tokens
  'getTokenStatuses', 'getTokenDirectPurchasePrices', 'getTokenContractInfo', 'getTokenPerpetualDistributionLastClaim',
  'getTokenTotalSupply', 'getTokenBalancesForIdentity', 'getTokenPriceByContract',
  // Shielded
  'getShieldedPoolState', 'getShieldedEncryptedNotes', 'getShieldedAnchors', 'getShieldedMostRecentAnchor', 'getShieldedNullifiers',
  // Groups
  'getGroupInfo', 'getGroupInfos', 'getGroupMembers', 'getGroupActions', 'getGroupActionSigners',
  'getIdentityGroups', 'getGroupsDataContracts',
  // System
  'getStatus', 'getCurrentQuorumsInfo', 'getPrefundedSpecializedBalance', 'getTotalCreditsInPlatform', 'getPathElements',
  'waitForStateTransitionResult',
  // Platform Addresses
  'getPlatformAddress', 'getPlatformAddresses',
  // SDK utilities (no broadcast)
  'calculateTokenId', 'getDocumentContestFundToJoin',
  'encryptDocumentProperty', 'decryptDocumentProperty', 'getEncryptedPropertyEnvelope',
  'sealPrivateContactRequest', 'scanPrivateContactRequests',
]);

// Queries whose SDK methods only initialize wasm and compute locally: the
// executor hands them a client without opening a platform connection.
export const LOCAL_QUERIES = new Set([
  'calculateTokenId',
  'encryptDocumentProperty', 'decryptDocumentProperty', 'getEncryptedPropertyEnvelope',
]);

export const SUPPORTED_TRANSITIONS = new Set([
  'identityCreate', 'identityTopUp', 'identityCreditTransfer', 'identityCreditWithdrawal', 'identityUpdate',
  'dataContractCreate', 'dataContractUpdate',
  'documentCreate', 'documentReplace', 'documentDelete', 'documentTransfer', 'documentPurchase', 'documentSetPrice',
  'tokenMint', 'tokenBurn', 'tokenTransfer', 'tokenFreeze', 'tokenUnfreeze', 'tokenDestroyFrozen', 'tokenSetPriceForDirectPurchase', 'tokenDirectPurchase', 'tokenClaim', 'tokenEmergencyAction',
  'masternodeVote',
  // Platform Addresses
  'addressTransfer', 'addressTopUpIdentity', 'addressWithdraw', 'addressTransferFromIdentity', 'addressFundFromAssetLock', 'addressCreateIdentity',
]);

// Every declaration-backed SDK operation must either be exposed by the main
// operation UI or be listed here with the reason it is not yet supported. The
// catalog coverage test keeps this list intentional when the SDK adds methods.
export const PENDING_OPERATIONS = {
  queries: {},
  transitions: {
    dpnsRegister: 'Typed registration requires a usable credential fixture.',
    dpnsUsername: 'Typed masternode voting requires a usable voting-key fixture.',
  },
};

// SDK facade methods (from the catalog's declaration-derived `surface`) that
// no catalog operation references yet. Proof variants (`fooWithProof`) count as
// exposed when `foo` is exposed and the site calls `fooWithProof` for the proof
// toggle. Every entry needs a reason; remove it when the method is exposed.
// The site builds, signs and broadcasts transitions itself and never exports
// signed bytes, so a raw-transport UI would need a signed-payload import flow and
// per-variant rendering of StateTransitionProofResultType. The hash-based
// waitForStateTransitionResult query already covers status lookup.
const RAW_STATE_TRANSITION_REASON = 'Deferred: takes a pre-signed StateTransition object; the site has no signed-payload import/export flow and these wrappers duplicate what every transition operation already does internally.';
const NOT_YET_TRIAGED = 'Not yet exposed in the website UI; awaiting implementation.';
// Document builders return an unsigned Document for the caller to publish
// through a separate documents.create or documents.replace; on their own they
// show only a call shape, so the site leaves them out of the operation UI.
const DOCUMENT_BUILDER_REASON = 'Out of scope: local document builder with no standalone value in the operation UI; it returns an unsigned document that is only useful as input to documents.create or documents.replace.';
const CONTRACT_CACHE_REASON = 'Out of scope: only seeds the SDK client\'s contract cache; the site fetches contracts on demand, so a manual seeding form has no use in the operation UI.';
export const PENDING_SDK_METHODS = {
  // contractGroups
  'contractGroups.forContract': NOT_YET_TRIAGED,
  'contractGroups.forContractWithProof': NOT_YET_TRIAGED,
  'contractGroups.info': NOT_YET_TRIAGED,
  'contractGroups.infoWithProof': NOT_YET_TRIAGED,
  'contractGroups.members': NOT_YET_TRIAGED,
  'contractGroups.membersWithProof': NOT_YET_TRIAGED,
  // contracts
  'contracts.addKnown': CONTRACT_CACHE_REASON,
  'contracts.banUser': NOT_YET_TRIAGED,
  'contracts.claimFees': NOT_YET_TRIAGED,
  'contracts.clearUserWarnings': NOT_YET_TRIAGED,
  'contracts.documentRemovals': NOT_YET_TRIAGED,
  'contracts.documentRemovalsWithProof': NOT_YET_TRIAGED,
  'contracts.feePots': NOT_YET_TRIAGED,
  'contracts.feePotsWithProof': NOT_YET_TRIAGED,
  'contracts.getByRange': NOT_YET_TRIAGED,
  'contracts.getByRangeWithProof': NOT_YET_TRIAGED,
  'contracts.getLatestVersions': NOT_YET_TRIAGED,
  'contracts.getLatestVersionsWithProof': NOT_YET_TRIAGED,
  'contracts.moderationActionCounts': NOT_YET_TRIAGED,
  'contracts.moderationActionCountsWithProof': NOT_YET_TRIAGED,
  'contracts.moderationEntries': NOT_YET_TRIAGED,
  'contracts.moderationEntriesWithProof': NOT_YET_TRIAGED,
  'contracts.moderationStatus': NOT_YET_TRIAGED,
  'contracts.moderationStatusWithProof': NOT_YET_TRIAGED,
  'contracts.moderatorApproveTeamAction': NOT_YET_TRIAGED,
  'contracts.moderatorChangeDocumentFields': NOT_YET_TRIAGED,
  'contracts.moderatorDeleteDocument': NOT_YET_TRIAGED,
  'contracts.moderatorDeleteSettledDocument': NOT_YET_TRIAGED,
  'contracts.moderatorRestoreDocument': NOT_YET_TRIAGED,
  'contracts.suspendUser': NOT_YET_TRIAGED,
  'contracts.teamActionSigners': NOT_YET_TRIAGED,
  'contracts.teamActionSignersWithProof': NOT_YET_TRIAGED,
  'contracts.teamActions': NOT_YET_TRIAGED,
  'contracts.teamActionsWithProof': NOT_YET_TRIAGED,
  'contracts.unbanUser': NOT_YET_TRIAGED,
  'contracts.unsuspendUser': NOT_YET_TRIAGED,
  'contracts.warnUser': NOT_YET_TRIAGED,
  // decisionProposals
  'decisionProposals.build': DOCUMENT_BUILDER_REASON,
  'decisionProposals.buildEdit': DOCUMENT_BUILDER_REASON,
  'decisionProposals.byCreatedAt': NOT_YET_TRIAGED,
  'decisionProposals.byEndDate': NOT_YET_TRIAGED,
  'decisionProposals.byOwner': NOT_YET_TRIAGED,
  'decisionProposals.get': NOT_YET_TRIAGED,
  'decisionProposals.masternodeVote': NOT_YET_TRIAGED,
  'decisionProposals.pollId': NOT_YET_TRIAGED,
  'decisionProposals.pollState': NOT_YET_TRIAGED,
  'decisionProposals.vote': NOT_YET_TRIAGED,
  // decisionProposals.multipleChoice
  'decisionProposals.multipleChoice.build': DOCUMENT_BUILDER_REASON,
  'decisionProposals.multipleChoice.buildChoice': DOCUMENT_BUILDER_REASON,
  'decisionProposals.multipleChoice.buildEdit': DOCUMENT_BUILDER_REASON,
  'decisionProposals.multipleChoice.byCreatedAt': NOT_YET_TRIAGED,
  'decisionProposals.multipleChoice.byOwner': NOT_YET_TRIAGED,
  'decisionProposals.multipleChoice.choiceFund': NOT_YET_TRIAGED,
  'decisionProposals.multipleChoice.get': NOT_YET_TRIAGED,
  'decisionProposals.multipleChoice.keptChoice': NOT_YET_TRIAGED,
  'decisionProposals.multipleChoice.masternodeVote': NOT_YET_TRIAGED,
  'decisionProposals.multipleChoice.processingFee': NOT_YET_TRIAGED,
  'decisionProposals.multipleChoice.vote': NOT_YET_TRIAGED,
  'decisionProposals.multipleChoice.votePoll': NOT_YET_TRIAGED,
  'decisionProposals.multipleChoice.voteState': NOT_YET_TRIAGED,
  // documents
  'documents.chained': NOT_YET_TRIAGED,
  'documents.chainedWithProof': NOT_YET_TRIAGED,
  'documents.composite': NOT_YET_TRIAGED,
  'documents.compositeWithProof': NOT_YET_TRIAGED,
  'documents.erase': NOT_YET_TRIAGED,
  'documents.having': NOT_YET_TRIAGED,
  'documents.havingWithProof': NOT_YET_TRIAGED,
  'documents.ranked': NOT_YET_TRIAGED,
  'documents.rankedWithProof': NOT_YET_TRIAGED,
  // dpns
  'dpns.deleteName': NOT_YET_TRIAGED,
  'dpns.isNameTombstoned': NOT_YET_TRIAGED,
  'dpns.tombstoneName': NOT_YET_TRIAGED,
  // identities
  // Remove when the getIdentitiesContractKeys operation is enabled again; the
  // stale-entry check fails once it is.
  'identities.contractKeysWithProof': 'Blocked: the getIdentitiesContractKeys operation is disabled in the UI, so its proof toggle cannot run.',
  'identities.keysRemainingBudgets': NOT_YET_TRIAGED,
  'identities.keysRemainingBudgetsWithProof': NOT_YET_TRIAGED,
  'identities.updateKeyLimits': NOT_YET_TRIAGED,
  // moderationCharters
  'moderationCharters.buildJoinRequest': DOCUMENT_BUILDER_REASON,
  'moderationCharters.buildResignationRequest': DOCUMENT_BUILDER_REASON,
  'moderationCharters.joinRequests': NOT_YET_TRIAGED,
  'moderationCharters.pendingResignationRequests': NOT_YET_TRIAGED,
  'moderationCharters.seatedCharter': NOT_YET_TRIAGED,
  'moderationCharters.submittedCharter': NOT_YET_TRIAGED,
  'moderationCharters.submittedCharters': NOT_YET_TRIAGED,
  'moderationCharters.team': NOT_YET_TRIAGED,
  // privateDocuments
  'privateDocuments.entries': NOT_YET_TRIAGED,
  // stateTransitions
  'stateTransitions.broadcastAndWait': RAW_STATE_TRANSITION_REASON,
  'stateTransitions.broadcastAndWaitForAffectedState': RAW_STATE_TRANSITION_REASON,
  'stateTransitions.broadcastStateTransition': RAW_STATE_TRANSITION_REASON,
  'stateTransitions.waitForAffectedState': RAW_STATE_TRANSITION_REASON,
  'stateTransitions.waitForResponse': RAW_STATE_TRANSITION_REASON,
  // tokens
  'tokens.configUpdate': NOT_YET_TRIAGED,
  // voting
  'voting.masternodeYesNoVote': NOT_YET_TRIAGED,
  'voting.masternodeYesNoVoteWithProof': NOT_YET_TRIAGED,
  'voting.yesNoVotePollState': NOT_YET_TRIAGED,
  'voting.yesNoVotePollStateWithProof': NOT_YET_TRIAGED,
};

export const DPNS_CATEGORY_DEFINITIONS = {
  lookup: {
    label: 'Lookup & Resolve',
    operations: {
      getDpnsUsername: {
        label: 'Get Primary Username',
        description: 'Fetch the primary DPNS username associated with an identity.',
        inputs: [
          { name: 'identityId', label: 'Identity ID', type: 'text', required: true },
        ],
      },
      getDpnsUsernames: {
        label: 'Get All Usernames',
        description: 'List DPNS usernames owned by an identity with an optional limit.',
        inputs: [
          { name: 'identityId', label: 'Identity ID', type: 'text', required: true },
          { name: 'limit', label: 'Limit', type: 'number', min: 1, max: 100, help: 'Optional maximum number of usernames to return.' },
        ],
      },
      getDpnsUsernameByName: {
        label: 'Get Username By Label',
        description: 'Fetch DPNS username information using its full label.',
        inputs: [
          { name: 'username', label: 'Username (e.g. alice)', type: 'text', required: true },
        ],
      },
      dpnsResolve: {
        label: 'Resolve Name',
        description: 'Resolve a fully-qualified DPNS name (e.g. alice.dash) to its identity.',
        inputs: [
          { name: 'name', label: 'DPNS Name', type: 'text', required: true },
        ],
      },
    },
  },
  validation: {
    label: 'Validation & Safety',
    operations: {
      dpnsCheckAvailability: {
        label: 'Is Name Available',
        description: 'Check if a DPNS label is currently available for registration.',
        inputs: [
          { name: 'label', label: 'Label', type: 'text', required: true },
        ],
      },
      dpnsConvertToHomographSafe: {
        label: 'Convert To Homograph Safe',
        description: 'Convert a DPNS label to its homograph-safe representation.',
        inputs: [
          { name: 'name', label: 'Label', type: 'text', required: true },
        ],
      },
      dpnsIsValidUsername: {
        label: 'Validate Username Format',
        description: 'Validate a DPNS label against format rules.',
        inputs: [
          { name: 'label', label: 'Label', type: 'text', required: true },
        ],
      },
      dpnsIsContestedUsername: {
        label: 'Is Contested Username',
        description: 'Determine if a label is part of the contested DPNS namespace.',
        inputs: [
          { name: 'label', label: 'Label', type: 'text', required: true },
        ],
      },
    },
  },
  // TODO(issue-67): Restore a Registration category after dpns.registerName
  // constructs Identity, IdentityPublicKey, IdentitySigner, and the preorder
  // callback required by the SDK's typed options.
  /*
  registration: {
    label: 'Registration',
    operations: {
      dpnsRegisterName: {
        label: 'Register DPNS Name',
        description: 'Register a DPNS label using an identity owned key and private key.',
        inputs: [
          { name: 'label', label: 'Label', type: 'text', required: true },
          { name: 'publicKeyId', label: 'Identity Public Key ID', type: 'number', required: true, min: 0 },
        ],
      },
    },
  },
  */
};

// Blank language behavior differs between generation and validation.
const WALLET_LANGUAGE_CODE_OPTIONS = [
  { value: 'en', label: 'English (en)' },
  { value: 'zh-cn', label: 'Chinese, Simplified (zh-cn)' },
  { value: 'zh-tw', label: 'Chinese, Traditional (zh-tw)' },
  { value: 'cs', label: 'Czech (cs)' },
  { value: 'fr', label: 'French (fr)' },
  { value: 'it', label: 'Italian (it)' },
  { value: 'ja', label: 'Japanese (ja)' },
  { value: 'ko', label: 'Korean (ko)' },
  { value: 'pt', label: 'Portuguese (pt)' },
  { value: 'es', label: 'Spanish (es)' },
];

const WALLET_GENERATE_LANGUAGE_OPTIONS = [
  { value: '', label: 'Default (English)' },
  ...WALLET_LANGUAGE_CODE_OPTIONS,
];

const WALLET_VALIDATE_LANGUAGE_OPTIONS = [
  { value: '', label: 'Any wordlist (best effort)' },
  ...WALLET_LANGUAGE_CODE_OPTIONS,
];

const WALLET_SAFETY_HELP = 'Generated key material is for testing only — never use it to store real funds.';

const WALLET_MNEMONIC_INPUTS = [
  { name: 'mnemonic', label: 'Mnemonic Seed Phrase', type: 'password', required: true },
  { name: 'passphrase', label: 'Passphrase (optional)', type: 'password', preserveWhitespace: true, help: 'Whitespace is significant and changes the derived keys; the passphrase is used exactly as entered.' },
];

// BIP32 child indices below 2^31; the SDK wraps larger or negative values.
const WALLET_INDEX_HELP = 'Integer from 0 to 2147483647.';
const WALLET_FIXED_NETWORK_HELP = 'The coin type is fixed by the method; the network selector does not affect this operation.';

const WALLET_BIP44_INPUTS = [
  { name: 'account', label: 'Account', type: 'number', required: true, min: 0, value: 0, help: WALLET_INDEX_HELP },
  { name: 'change', label: 'Change', type: 'number', required: true, min: 0, value: 0, help: '0 for receiving addresses, 1 for change addresses.' },
  { name: 'index', label: 'Address Index', type: 'number', required: true, min: 0, value: 0, help: WALLET_INDEX_HELP },
];

const WALLET_DIP9_INPUTS = [
  { name: 'featureType', label: 'Feature Type', type: 'number', required: true, min: 0, value: 5, help: 'DIP9 feature index, e.g. 5 for identity keys, 15 for DashPay.' },
  { name: 'account', label: 'Account', type: 'number', required: true, min: 0, value: 0, help: WALLET_INDEX_HELP },
  { name: 'index', label: 'Index', type: 'number', required: true, min: 0, value: 0, help: WALLET_INDEX_HELP },
];

const WALLET_DIP13_INPUTS = [
  { name: 'account', label: 'Account', type: 'number', required: true, min: 0, value: 0, help: WALLET_INDEX_HELP },
];

// Wallet helpers run locally in the wasm runtime and never contact the
// platform; network-dependent operations read the site's network selector.
// Keep these in sync with the queries.wallet entries in api-definitions.json
// (the docs/catalog source), mirroring the DPNS two-source arrangement.
export const WALLET_CATEGORY_DEFINITIONS = {
  keyGeneration: {
    label: 'Key Generation & Utilities',
    operations: {
      walletGenerateMnemonic: {
        label: 'Generate Mnemonic',
        description: `Generate a random BIP39 mnemonic seed phrase. ${WALLET_SAFETY_HELP}`,
        inputs: [
          { name: 'wordCount', label: 'Word Count', type: 'select', value: '12', options: [
            { value: '12', label: '12 words' },
            { value: '15', label: '15 words' },
            { value: '18', label: '18 words' },
            { value: '21', label: '21 words' },
            { value: '24', label: '24 words' },
          ] },
          { name: 'languageCode', label: 'Language', type: 'select', options: WALLET_GENERATE_LANGUAGE_OPTIONS },
        ],
      },
      walletValidateMnemonic: {
        label: 'Validate Mnemonic',
        description: 'Check whether a BIP39 mnemonic seed phrase is valid. Select the matching language for non-English wordlists; the default check does not detect every language.',
        inputs: [
          { name: 'mnemonic', label: 'Mnemonic Seed Phrase', type: 'password', required: true },
          { name: 'languageCode', label: 'Language', type: 'select', options: WALLET_VALIDATE_LANGUAGE_OPTIONS },
        ],
      },
      walletMnemonicToSeed: {
        label: 'Mnemonic to Seed',
        description: 'Derive the 64-byte BIP39 seed (hex-encoded) from a mnemonic seed phrase and optional passphrase.',
        inputs: [
          { name: 'mnemonic', label: 'Mnemonic Seed Phrase', type: 'password', required: true },
          // BIP39 passphrase whitespace is significant — it changes the seed.
          { name: 'passphrase', label: 'Passphrase (optional)', type: 'password', preserveWhitespace: true, help: 'Whitespace is significant and changes the derived seed; the passphrase is used exactly as entered.' },
        ],
      },
      walletGenerateKeyPair: {
        label: 'Generate Key Pair',
        description: `Generate a random private key with its public key and address for the selected network. ${WALLET_SAFETY_HELP}`,
        inputs: [],
      },
      walletGenerateKeyPairs: {
        label: 'Generate Key Pairs',
        description: `Generate multiple random key pairs at once for the selected network. ${WALLET_SAFETY_HELP}`,
        inputs: [
          { name: 'count', label: 'Count', type: 'number', required: true, min: 1, max: 100, value: 1 },
        ],
      },
      walletKeyPairFromWif: {
        label: 'Key Pair from WIF',
        description: 'Import a private key from WIF and show its public key and address.',
        inputs: [
          { name: 'privateKeyWif', label: 'Private Key (WIF)', type: 'password', required: true, help: 'The WIF version prefix determines the network; the network selector does not affect this operation.' },
        ],
      },
      walletKeyPairFromHex: {
        label: 'Key Pair from Hex',
        description: 'Import a raw 32-byte private key (64 hex characters) and show its WIF, public key, and address for the selected network.',
        inputs: [
          { name: 'privateKeyHex', label: 'Private Key (hex)', type: 'password', required: true },
        ],
      },
      walletPubkeyToAddress: {
        label: 'Public Key to Address',
        description: 'Convert a compressed public key (hex) to a Dash address for the selected network.',
        inputs: [
          { name: 'pubkeyHex', label: 'Public Key (hex)', type: 'text', required: true, placeholder: '0378d430274f8c5ec1321338151e9f27f4c676a008bdf8638d07c0b6be9ab35c71' },
        ],
      },
      walletValidateAddress: {
        label: 'Validate Address',
        description: 'Check whether a Dash address is valid for the selected network.',
        inputs: [
          { name: 'address', label: 'Address', type: 'text', required: true, placeholder: 'yXSSUfQ8AFeWVionamYzedYSf3PANMazbw' },
        ],
      },
      walletSignMessage: {
        label: 'Sign Message',
        description: 'Sign an arbitrary message with a private key (WIF) using deterministic ECDSA. The message is signed exactly as entered, including whitespace.',
        inputs: [
          { name: 'message', label: 'Message', type: 'textarea', required: true, preserveWhitespace: true },
          { name: 'privateKeyWif', label: 'Private Key (WIF)', type: 'password', required: true },
        ],
      },
    },
  },
  keyDerivation: {
    label: 'Key Derivation (HD)',
    operations: {
      walletDeriveKeyFromSeedPhrase: {
        label: 'Derive Key from Seed Phrase',
        description: 'Derive the seed-phrase key (the first 32 bytes of the BIP39 seed) with its WIF, public key, and address for the selected network.',
        inputs: WALLET_MNEMONIC_INPUTS,
      },
      walletDeriveKeyFromSeedWithPath: {
        label: 'Derive Key from Seed with Path',
        description: 'Derive a key from a mnemonic along a BIP32 derivation path (hardened steps marked with \') for the selected network.',
        inputs: [
          ...WALLET_MNEMONIC_INPUTS,
          { name: 'path', label: 'Derivation Path', type: 'text', required: true, placeholder: "m/44'/1'/0'/0/0" },
        ],
      },
      walletDeriveKeyFromSeedWithExtendedPath: {
        label: 'Derive Key from Seed with Extended Path',
        description: 'Derive a key and its extended private/public keys along a DIP14 path that may contain 256-bit (0x-prefixed hex) indices, for the selected network.',
        inputs: [
          ...WALLET_MNEMONIC_INPUTS,
          { name: 'path', label: 'Derivation Path', type: 'text', required: true, placeholder: "m/9'/1'/15'/0'/0x…'/0x…'/0", help: 'Accepts ordinary BIP32 indices and DIP14 256-bit indices written as 0x-prefixed hex.' },
        ],
      },
      walletDeriveDashpayContactKey: {
        label: 'Derive DashPay Contact Key',
        description: 'Derive a DIP15 DashPay contact payment key for a sender/receiver identity pair, for the selected network.',
        inputs: [
          ...WALLET_MNEMONIC_INPUTS,
          { name: 'senderIdentityId', label: 'Sender Identity ID', type: 'text', required: true },
          { name: 'receiverIdentityId', label: 'Receiver Identity ID', type: 'text', required: true },
          { name: 'account', label: 'Account', type: 'number', required: true, min: 0, value: 0, help: WALLET_INDEX_HELP },
          { name: 'addressIndex', label: 'Address Index', type: 'number', required: true, min: 0, value: 0, help: WALLET_INDEX_HELP },
        ],
      },
      walletDerivationPathBip44Mainnet: {
        label: 'BIP44 Derivation Path (Mainnet)',
        description: `Build the BIP44 path m/44'/5'/account'/change/index (coin type 5). ${WALLET_FIXED_NETWORK_HELP}`,
        inputs: WALLET_BIP44_INPUTS,
      },
      walletDerivationPathBip44Testnet: {
        label: 'BIP44 Derivation Path (Testnet)',
        description: `Build the BIP44 path m/44'/1'/account'/change/index (coin type 1). ${WALLET_FIXED_NETWORK_HELP}`,
        inputs: WALLET_BIP44_INPUTS,
      },
      walletDerivationPathDip9Mainnet: {
        label: 'DIP9 Derivation Path (Mainnet)',
        description: `Build a DIP9 feature path m/9'/5'/featureType'/account/index (coin type 5). ${WALLET_FIXED_NETWORK_HELP}`,
        inputs: WALLET_DIP9_INPUTS,
      },
      walletDerivationPathDip9Testnet: {
        label: 'DIP9 Derivation Path (Testnet)',
        description: `Build a DIP9 feature path m/9'/1'/featureType'/account/index (coin type 1). ${WALLET_FIXED_NETWORK_HELP}`,
        inputs: WALLET_DIP9_INPUTS,
      },
      walletDerivationPathDip13Mainnet: {
        label: 'DIP13 Identity Path (Mainnet)',
        description: `Build the DIP13 HD identity key path m/9'/5'/account' (coin type 5). ${WALLET_FIXED_NETWORK_HELP}`,
        inputs: WALLET_DIP13_INPUTS,
      },
      walletDerivationPathDip13Testnet: {
        label: 'DIP13 Identity Path (Testnet)',
        description: `Build the DIP13 HD identity key path m/9'/1'/account' (coin type 1). ${WALLET_FIXED_NETWORK_HELP}`,
        inputs: WALLET_DIP13_INPUTS,
      },
      walletDeriveChildPublicKey: {
        label: 'Derive Child Public Key',
        description: 'Derive a non-hardened child extended public key from an extended public key (xpub/tpub). Hardened children need the private key.',
        inputs: [
          { name: 'xpub', label: 'Extended Public Key', type: 'text', required: true, placeholder: 'tpubDC5FSnBiZDMm…' },
          { name: 'index', label: 'Child Index', type: 'number', required: true, min: 0, value: 0, help: WALLET_INDEX_HELP },
          { name: 'hardened', label: 'Hardened', type: 'checkbox', help: 'An extended public key cannot derive hardened children; the SDK rejects this.' },
        ],
      },
      walletXprvToXpub: {
        label: 'Extended Private to Public Key',
        description: 'Convert an extended private key (xprv/tprv) to its extended public key (xpub/tpub).',
        inputs: [
          { name: 'xprv', label: 'Extended Private Key', type: 'password', required: true },
        ],
      },
    },
  },
};

export const PROOF_CAPABLE = new Set([
  // Identity
  'getIdentity', 'getIdentityKeys', 'getIdentitiesContractKeys', 'getIdentityNonce', 'getIdentityContractNonce',
  'getIdentityBalance', 'getIdentitiesBalances', 'getIdentityBalanceAndRevision', 'getIdentityByPublicKeyHash',
  'getIdentityByNonUniquePublicKeyHash', 'getIdentityTokenBalances', 'getIdentitiesTokenBalances', 'getIdentityTokenInfos',
  'getIdentitiesTokenInfos',
  // Data Contracts & Documents
  'getDataContract', 'getDataContractHistory', 'getDataContracts', 'getDocuments', 'getDocument',
  'getDocumentCount', 'getDocumentSum', 'getDocumentAverage', 'getDocumentHistory',
  // DPNS
  'getDpnsUsername', 'getDpnsUsernames', 'getDpnsUsernameByName',
  // Epoch
  'getEpochsInfo', 'getCurrentEpoch', 'getFinalizedEpochInfos', 'getEvonodesProposedEpochBlocksByIds',
  'getEvonodesProposedEpochBlocksByRange',
  // Voting & Contested Resources
  'getContestedResources', 'getContestedResourceVotersForIdentity', 'getContestedResourceVoteState',
  'getContestedResourceIdentityVotes', 'getVotePollsByEndDate',
  // Protocol
  'getProtocolVersionUpgradeState', 'getProtocolVersionUpgradeVoteStatus',
  // Tokens
  'getTokenStatuses', 'getTokenDirectPurchasePrices', 'getTokenContractInfo',
  'getTokenPerpetualDistributionLastClaim', 'getTokenTotalSupply', 'getIdentitiesTokenInfos', 'getIdentityTokenInfos',
  'getIdentitiesTokenBalances', 'getIdentityTokenBalances', 'getTokenBalancesForIdentity',
  // Shielded
  'getShieldedPoolState', 'getShieldedEncryptedNotes', 'getShieldedAnchors', 'getShieldedMostRecentAnchor', 'getShieldedNullifiers',
  // Groups
  'getGroupInfo', 'getGroupInfos', 'getGroupMembers', 'getGroupActions', 'getGroupActionSigners',
  'getIdentityGroups', 'getGroupsDataContracts',
  // Platform Addresses
  'getPlatformAddress', 'getPlatformAddresses',
  // System
  'getPrefundedSpecializedBalance', 'getTotalCreditsInPlatform', 'getPathElements',
]);

export function getTypeConfig(type) {
  return TYPE_CONFIG[type] || null;
}

export const TRANSITION_AUTH_REQUIREMENTS = {
  identityCreate: {
    assetLockProof: { required: true, target: 'assetLockProof' },
    privateKey: { required: true, targets: ['assetLockPrivateKeyWif'] },
  },
  identityTopUp: {
    identity: { required: true, targets: ['identityId'] },
    assetLockProof: { required: true, target: 'assetLockProof' },
    privateKey: { required: true, targets: ['assetLockPrivateKeyWif'] },
  },
  identityCreditTransfer: {
    identity: { required: true, targets: ['identityId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true, keyIdTarget: 'keyId' },
  },
  identityCreditWithdrawal: {
    identity: { required: true, targets: ['identityId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true, keyIdTarget: 'keyId' },
  },
  identityUpdate: {
    identity: { required: true, targets: ['identityId'] },
    privateKey: { required: true, targets: ['privateKeyWif'] },
  },
  dataContractCreate: {
    identity: { required: true, targets: ['ownerId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true, keyIdTarget: 'keyId' },
  },
  dataContractUpdate: {
    identity: { required: true, targets: ['ownerId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true, keyIdTarget: 'keyId' },
  },
  documentCreate: {
    identity: { required: true, targets: ['ownerId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true },
  },
  documentReplace: {
    identity: { required: true, targets: ['ownerId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true },
  },
  documentDelete: {
    identity: { required: true, targets: ['ownerId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true },
  },
  documentTransfer: {
    identity: { required: true, targets: ['ownerId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true },
  },
  documentPurchase: {
    identity: { required: true, targets: ['buyerId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true },
  },
  documentSetPrice: {
    identity: { required: true, targets: ['ownerId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true },
  },
  tokenMint: {
    identity: { required: true, targets: ['identityId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true },
  },
  tokenBurn: {
    identity: { required: true, targets: ['identityId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true },
  },
  tokenTransfer: {
    identity: { required: true, targets: ['identityId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true },
  },
  tokenFreeze: {
    identity: { required: true, targets: ['identityId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true },
  },
  tokenUnfreeze: {
    identity: { required: true, targets: ['identityId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true },
  },
  tokenDestroyFrozen: {
    identity: { required: true, targets: ['identityId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true },
  },
  tokenSetPriceForDirectPurchase: {
    identity: { required: true, targets: ['identityId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true },
  },
  tokenDirectPurchase: {
    identity: { required: true, targets: ['identityId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true },
  },
  tokenClaim: {
    identity: { required: true, targets: ['identityId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true },
  },
  tokenEmergencyAction: {
    identity: { required: true, targets: ['identityId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: true },
  },
  masternodeVote: {
    identity: { required: true, targets: ['masternodeProTxHash'] },
    privateKey: { required: true, targets: ['votingKeyWif'] },
  },
  // Platform Address transitions
  addressTransfer: {
    identity: { required: false },
    privateKey: { required: true, targets: ['addressPrivateKeyWif'] },
  },
  addressTopUpIdentity: {
    identity: { required: false },
    privateKey: { required: true, targets: ['addressPrivateKeyWif'] },
  },
  addressWithdraw: {
    identity: { required: false },
    privateKey: { required: true, targets: ['addressPrivateKeyWif'] },
  },
  addressTransferFromIdentity: {
    identity: { required: true, targets: ['identityId'] },
    privateKey: { required: true, targets: ['privateKeyWif'] },
  },
  addressFundFromAssetLock: {
    identity: { required: false },
    assetLockProof: { required: true, target: 'assetLockProof' },
    privateKey: { required: true, targets: ['assetLockPrivateKeyWif'] },
  },
  addressCreateIdentity: {
    identity: { required: false },
    privateKey: { required: true, targets: ['addressPrivateKeyWif'] },
  },
};

export const DPNS_AUTH_REQUIREMENTS = {
  dpnsRegisterName: {
    identity: { required: true, targets: ['identityId'] },
    privateKey: { required: true, targets: ['privateKeyWif'], allowKeyId: false },
  },
};

export const TYPE_CONFIG = {
  queries: { definitionKey: 'queries', itemsKey: 'queries', allowProof: true },
  transitions: { definitionKey: 'transitions', itemsKey: 'transitions', allowProof: false },
  dpns: { definitionKey: 'dpns', itemsKey: 'operations', allowProof: true },
  wallet: { definitionKey: 'wallet', itemsKey: 'operations', allowProof: false },
};

export function filterDefinitions(source, entriesKey, allowSet) {
  const filtered = {};
  for (const [groupKey, group] of Object.entries(source || {})) {
    const items = group?.[entriesKey];
    if (!items) continue;
    const allowed = Object.entries(items).filter(([key, def]) => {
      if (!allowSet.has(key)) return false;
      const inputs = def?.inputs;
      if (!Array.isArray(inputs)) return true;
      return inputs.every(input => SUPPORTED_INPUT_TYPES.has(normalizeType(input.type)));
    });
    if (!allowed.length) continue;
    filtered[groupKey] = {
      ...group,
      [entriesKey]: Object.fromEntries(allowed),
    };
  }
  return filtered;
}
