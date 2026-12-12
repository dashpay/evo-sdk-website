import { MAX_KEY_ID } from './auth-preview.js';
import { namedArgs } from './form/collect.js';
import { getSelectedNetwork, wallet } from './sdk-client.js';
import { VotePoll } from './sdk-types.js';
import { executeTransitionOperation } from './transitions/registry.js';
import { executeUtilityOperation } from './utility-operations.js';

export async function callEvo(client, groupKey, itemKey, defs, args, useProof, extraArgs = {}) {
  const n = { ...namedArgs(defs, args), ...(extraArgs || {}) };
  const c = client;

  const registered = await executeTransitionOperation(itemKey, defs, args, extraArgs, c);
  if (registered.handled) return registered.result;

  const utility = await executeUtilityOperation(itemKey, n, c);
  if (utility.handled) return utility.result;

  const toStringArray = (value) => {
    if (!Array.isArray(value)) return [];
    return value.filter(item => item !== undefined && item !== null && item !== '');
  };

  const toNumberArray = (value) => {
    if (!Array.isArray(value)) return [];
    return value
      .map(item => {
        const num = Number(item);
        return Number.isFinite(num) ? num : null;
      })
      .filter(item => item !== null);
  };

  const toNumber = (value, fallback = null) => {
    if (value === undefined || value === null || value === '') return fallback;
    const num = Number(value);
    return Number.isNaN(num) ? fallback : num;
  };

  const parseJson = (value, label = 'field') => {
    if (value === undefined || value === null || value === '') return undefined;
    if (typeof value !== 'string') return value;
    try {
      return JSON.parse(value);
    } catch (e) {
      throw new Error(`Invalid JSON in ${label}: ${e.message}`);
    }
  };

  const hexToBytes = (value, label = 'value') => {
    const hex = String(value ?? '').trim().replace(/^0x/i, '');
    if (!/^[0-9a-fA-F]{64}$/.test(hex)) {
      throw new Error(`Invalid ${label}: expected 64 hexadecimal characters (32 bytes).`);
    }
    const bytes = new Uint8Array(32);
    for (let i = 0; i < 32; i += 1) {
      bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }
    return bytes;
  };

  // BIP32 child numbers and similar u32 inputs: the wasm boundary silently
  // wraps negative or oversized values, so reject them before calling.
  const requireIndex = (value, label, max = 0x7fffffff) => {
    const num = toNumber(value);
    if (num === null || !Number.isInteger(num) || num < 0 || num > max) {
      throw new Error(`${label} must be an integer from 0 to ${max}`);
    }
    return num;
  };

  const bytesToHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

  const requireTrimmed = (value, label) => {
    const trimmed = String(value ?? '').trim();
    if (!trimmed) throw new Error(`${label} is required`);
    return trimmed;
  };

  // Anchors arrive as raw 32-byte values (a single one for mostRecentAnchor,
  // an array for anchors); hex-encode them for display while keeping proof
  // metadata wrappers intact.
  const anchorsToHex = (result) => {
    const convert = (data) => {
      if (data === undefined || data === null) return data;
      return Array.isArray(data) ? data.map(bytesToHex) : bytesToHex(data);
    };
    if (result && typeof result === 'object' && 'data' in result && 'metadata' in result && 'proof' in result) {
      return { data: convert(result.data), metadata: result.metadata, proof: result.proof };
    }
    return convert(result);
  };

  // Apply a display conversion to a query result, keeping proof metadata
  // wrappers ({ data, metadata, proof }) intact.
  const mapResultData = (result, convert) => {
    if (result && typeof result === 'object' && 'data' in result && 'metadata' in result && 'proof' in result) {
      return { data: convert(result.data), metadata: result.metadata, proof: result.proof };
    }
    return convert(result);
  };

  const optionalText = (value) => {
    if (value === undefined || value === null) return undefined;
    const trimmed = String(value).trim();
    return trimmed || undefined;
  };

  // The wasm query deserializers reject explicit undefined (sent as null)
  // for non-optional fields such as booleans, so omit unset keys entirely.
  const compact = (object) => Object.fromEntries(
    Object.entries(object).filter(([, value]) => value !== undefined),
  );

  const requirePositiveInteger = (value, label) => {
    const num = toNumber(value);
    if (num === null || !Number.isInteger(num) || num <= 0) {
      throw new Error(`${label} must be a positive integer.`);
    }
    return num;
  };

  const parseNonNegativeBigInt = (value, label) => {
    const raw = (value === undefined || value === null || value === '') ? '0' : String(value).trim();
    // wasm-bindgen wraps 64-bit arguments modulo 2^64, so bound them here.
    if (!/^\d+$/.test(raw) || BigInt(raw) > 0xFFFFFFFFFFFFFFFFn) {
      throw new Error(`${label} must be an integer from 0 to 18446744073709551615.`);
    }
    return BigInt(raw);
  };

  // Aggregate select shared by documents.ranked / documents.having.
  const aggregateSelect = () => {
    const type = n.aggregateType || 'count';
    if (type === 'count') return { type };
    if (type !== 'sum' && type !== 'avg') {
      throw new Error(`Unsupported aggregate type: ${type}`);
    }
    const property = optionalText(n.aggregateProperty);
    if (!property) {
      throw new Error('Aggregate property is required for sum and average.');
    }
    return { type, property };
  };

  const rankedQueryPayload = () => ({
    dataContractId: n.dataContractId,
    documentTypeName: n.documentTypeName,
    groupBy: requireTrimmed(n.groupBy, 'Group by property'),
    aggregate: aggregateSelect(),
    limit: requirePositiveInteger(n.limit, 'Limit'),
    direction: n.direction || undefined,
    where: parseJson(n.where, 'Index Pins'),
    timeRange: parseJson(n.timeRange, 'Time Range'),
    integerRange: parseJson(n.integerRange, 'Integer Range'),
  });

  const HAVING_BETWEEN_OPERATORS = new Set(['between', 'Between', 'BetweenExcludeBounds', 'BetweenExcludeLeft', 'BetweenExcludeRight']);
  const parseHavingNumber = (raw) => {
    const text = String(raw).trim();
    if (/^-?\d+$/.test(text)) {
      const asNumber = Number(text);
      return Number.isSafeInteger(asNumber) ? asNumber : BigInt(text);
    }
    const num = Number(text);
    if (!text || !Number.isFinite(num)) {
      throw new Error(`Having value "${text}" is not a number.`);
    }
    return num;
  };
  const havingBound = () => {
    const operator = n.havingOperator || '>=';
    const raw = requireTrimmed(n.havingValue, 'Having value');
    if (HAVING_BETWEEN_OPERATORS.has(operator)) {
      const parts = raw.split(',').map(part => part.trim());
      if (parts.length !== 2) {
        throw new Error('Between operators need two comma-separated values (e.g. 2,10).');
      }
      return { operator, value: [parseHavingNumber(parts[0]), parseHavingNumber(parts[1])] };
    }
    return { operator, value: parseHavingNumber(raw) };
  };

  // The SDK takes a real VotePoll instance; plain objects are rejected.
  const votePollFromJson = (value) => {
    const json = parseJson(value, 'Vote Poll');
    if (!json || typeof json !== 'object' || Array.isArray(json)) {
      throw new Error('Vote poll must be a VotePoll JSON object.');
    }
    return VotePoll.fromJSON(json);
  };

  const documentsQueryPayload = () => {
    const groupBy = toStringArray(n.groupBy);
    return {
      dataContractId: n.dataContractId || n.contractId,
      documentTypeName: n.documentTypeName || n.documentType,
      where: parseJson(n.where, 'Where'),
      orderBy: parseJson(n.orderBy, 'Order By'),
      limit: n.limit ?? undefined,
      startAfter: n.startAfter ?? undefined,
      startAt: n.startAt ?? undefined,
      ...(groupBy.length ? { groupBy } : {}),
    };
  };

  switch (itemKey) {
    // Identity queries
    case 'getIdentity':
      return useProof ? c.identities.fetchWithProof(n.id) : c.identities.fetch(n.id);
    case 'getIdentityUnproved':
      return c.identities.fetchUnproved(n.id);
    case 'getIdentityKeys': {
      const requestType = n.requestType || n.keyRequestType || 'all';
      const specificKeyIds = toNumberArray(n.specificKeyIds);
      let purposeMap = n.purposeMap ?? n.searchPurposeMap;
      if (purposeMap !== undefined) {
        purposeMap = parseJson(purposeMap, 'Purpose Map');
      }

      let request;
      if (requestType === 'specific') {
        request = { type: 'specific', specificKeyIds };
      } else if (requestType === 'search') {
        request = { type: 'search', purposeMap: purposeMap || {} };
      } else {
        request = { type: 'all' };
      }

      const query = {
        identityId: n.identityId,
        request,
        limit: n.limit ?? undefined,
        offset: n.offset ?? undefined,
      };

      return useProof ? c.identities.getKeysWithProof(query) : c.identities.getKeys(query);
    }
    case 'getIdentitiesContractKeys': {
      const identityIds = toStringArray(n.identityIds);
      const purposes = toNumberArray(n.purposes);
      const payload = {
        identityIds,
        contractId: n.contractId,
        purposes,
      };
      return useProof ? c.identities.contractKeysWithProof(payload) : c.identities.contractKeys(payload);
    }
    case 'getIdentityNonce':
      return useProof ? c.identities.nonceWithProof(n.identityId) : c.identities.nonce(n.identityId);
    case 'getIdentityContractNonce':
      return useProof ? c.identities.contractNonceWithProof(n.identityId, n.contractId) : c.identities.contractNonce(n.identityId, n.contractId);
    case 'getIdentityBalance':
      return useProof ? c.identities.balanceWithProof(n.identityId) : c.identities.balance(n.identityId);
    case 'getIdentitiesBalances': {
      const identityIds = toStringArray(n.identityIds);
      return useProof ? c.identities.balancesWithProof(identityIds) : c.identities.balances(identityIds);
    }
    case 'getIdentityBalanceAndRevision':
      return useProof ? c.identities.balanceAndRevisionWithProof(n.identityId) : c.identities.balanceAndRevision(n.identityId);
    case 'getIdentityByPublicKeyHash':
      return useProof ? c.identities.byPublicKeyHashWithProof(n.publicKeyHash) : c.identities.byPublicKeyHash(n.publicKeyHash);
    case 'getIdentityByNonUniquePublicKeyHash': {
      const startAfter = n.startAfter || undefined;
      return useProof ? c.identities.byNonUniquePublicKeyHashWithProof(n.publicKeyHash, startAfter) : c.identities.byNonUniquePublicKeyHash(n.publicKeyHash, startAfter);
    }
    case 'getIdentityTokenBalances': {
      const tokenIds = toStringArray(n.tokenIds);
      return useProof ? c.identities.tokenBalancesWithProof(n.identityId, tokenIds) : c.identities.tokenBalances(n.identityId, tokenIds);
    }
    case 'getIdentitiesTokenBalances': {
      const identityIds = toStringArray(n.identityIds);
      return useProof ? c.tokens.balancesWithProof(identityIds, n.tokenId) : c.tokens.balances(identityIds, n.tokenId);
    }
    case 'getIdentityTokenInfos': {
      const tokenIds = toStringArray(n.tokenIds);
      return useProof
        ? c.tokens.identityTokenInfosWithProof(n.identityId, tokenIds)
        : c.tokens.identityTokenInfos(n.identityId, tokenIds);
    }
    case 'getIdentitiesTokenInfos': {
      const identityIds = toStringArray(n.identityIds);
      return useProof ? c.tokens.identitiesTokenInfosWithProof(identityIds, n.tokenId) : c.tokens.identitiesTokenInfos(identityIds, n.tokenId);
    }

    // Identity transitions
    // Data contracts
    case 'getDataContract':
      return useProof ? c.contracts.fetchWithProof(n.id) : c.contracts.fetch(n.id);
    case 'getDataContractHistory':
      return useProof
        ? c.contracts.getHistoryWithProof({ dataContractId: n.dataContractId || n.id, limit: n.limit ?? undefined, startAtMs: n.startAtMs ?? undefined })
        : c.contracts.getHistory({ dataContractId: n.dataContractId || n.id, limit: n.limit ?? undefined, startAtMs: n.startAtMs ?? undefined });
    case 'getDataContracts':
      return useProof ? c.contracts.getManyWithProof(n.ids) : c.contracts.getMany(n.ids);
    // Documents
    case 'getDocuments': {
      const payload = documentsQueryPayload();
      return useProof ? c.documents.queryWithProof(payload) : c.documents.query(payload);
    }
    case 'getDocument':
      return useProof
        ? c.documents.getWithProof(n.dataContractId || n.contractId, n.documentTypeName || n.documentType, n.documentId)
        : c.documents.get(n.dataContractId || n.contractId, n.documentTypeName || n.documentType, n.documentId);
    case 'getDocumentCount': {
      const payload = documentsQueryPayload();
      return useProof ? c.documents.countWithProof(payload) : c.documents.count(payload);
    }
    case 'getDocumentSum': {
      if (!n.sumProperty) {
        throw new Error('Sum property is required.');
      }
      const payload = documentsQueryPayload();
      return useProof ? c.documents.sumWithProof(payload, n.sumProperty) : c.documents.sum(payload, n.sumProperty);
    }
    case 'getDocumentAverage': {
      if (!n.averageProperty) {
        throw new Error('Average property is required.');
      }
      const payload = documentsQueryPayload();
      return useProof ? c.documents.averageWithProof(payload, n.averageProperty) : c.documents.average(payload, n.averageProperty);
    }
    case 'getDocumentHistory': {
      const hasAfterTime = n.startAfterTimeMs != null;
      const hasAfterRevision = n.startAfterRevision != null;
      if (hasAfterTime !== hasAfterRevision) {
        throw new Error('Start After needs both a time (ms) and a revision.');
      }
      const payload = {
        dataContractId: n.dataContractId,
        documentTypeName: n.documentTypeName,
        documentId: n.documentId,
        startAtMs: n.startAtMs ?? undefined,
        startAtRevision: n.startAtRevision ?? undefined,
        revision: n.revision ?? undefined,
        startAfter: hasAfterTime ? { timeMs: n.startAfterTimeMs, revision: n.startAfterRevision } : undefined,
        limit: n.limit ?? undefined,
      };
      return useProof ? c.documents.historyWithProof(payload) : c.documents.history(payload);
    }
    // DPNS
    case 'getDpnsUsername':
      return useProof ? c.dpns.usernameWithProof(n.identityId) : c.dpns.username(n.identityId);
    case 'getDpnsUsernames':
      return useProof
        ? c.dpns.usernamesWithProof({ identityId: n.identityId, limit: n.limit ?? undefined })
        : c.dpns.usernames({ identityId: n.identityId, limit: n.limit ?? undefined });
    case 'getDpnsUsernameByName':
      return useProof ? c.dpns.getUsernameByNameWithProof(n.username) : c.dpns.getUsernameByName(n.username);
    case 'dpnsResolve':
      return c.dpns.resolveName(n.name);
    case 'dpnsCheckAvailability':
      return c.dpns.isNameAvailable(n.label);
    case 'dpnsConvertToHomographSafe':
      return c.dpns.convertToHomographSafe(n.name);
    case 'dpnsIsValidUsername':
      return c.dpns.isValidUsername(n.label);
    case 'dpnsIsContestedUsername':
      return c.dpns.isContestedUsername(n.label);

    // Wallet helpers: local wasm operations that must never touch the
    // platform client (executeSelected passes client = null for them).
    case 'walletGenerateMnemonic': {
      const wordCount = toNumber(n.wordCount, 12);
      if (![12, 15, 18, 21, 24].includes(wordCount)) {
        throw new Error('Word count must be 12, 15, 18, 21, or 24');
      }
      const params = { wordCount };
      if (n.languageCode) params.languageCode = n.languageCode;
      return wallet.generateMnemonic(params);
    }
    case 'walletValidateMnemonic':
      return wallet.validateMnemonic(requireTrimmed(n.mnemonic, 'Mnemonic'), n.languageCode || undefined);
    case 'walletMnemonicToSeed': {
      const seed = await wallet.mnemonicToSeed(requireTrimmed(n.mnemonic, 'Mnemonic'), n.passphrase || undefined);
      return bytesToHex(seed);
    }
    case 'walletGenerateKeyPair':
      return wallet.generateKeyPair(getSelectedNetwork());
    case 'walletGenerateKeyPairs': {
      const count = toNumber(n.count);
      if (!Number.isInteger(count) || count < 1 || count > 100) {
        throw new Error('Count must be an integer between 1 and 100');
      }
      return wallet.generateKeyPairs(getSelectedNetwork(), count);
    }
    case 'walletKeyPairFromWif':
      return wallet.keyPairFromWif(requireTrimmed(n.privateKeyWif, 'Private key WIF'));
    case 'walletKeyPairFromHex':
      return wallet.keyPairFromHex(requireTrimmed(n.privateKeyHex, 'Private key hex'), getSelectedNetwork());
    case 'walletPubkeyToAddress':
      return wallet.pubkeyToAddress(requireTrimmed(n.pubkeyHex, 'Public key hex'), getSelectedNetwork());
    case 'walletValidateAddress':
      return wallet.validateAddress(requireTrimmed(n.address, 'Address'), getSelectedNetwork());
    case 'walletSignMessage': {
      // Whitespace is legitimate signed data: require a non-empty message but
      // pass it through exactly as entered, without trimming.
      if (typeof n.message !== 'string' || n.message.length === 0) {
        throw new Error('Message is required');
      }
      return wallet.signMessage(n.message, requireTrimmed(n.privateKeyWif, 'Private key WIF'));
    }
    // HD key derivation. Mnemonic-based helpers take the network from the
    // site's selector; the fixed-coin-type path builders do not.
    case 'walletDeriveKeyFromSeedPhrase':
      return wallet.deriveKeyFromSeedPhrase({
        mnemonic: requireTrimmed(n.mnemonic, 'Mnemonic'),
        passphrase: n.passphrase || undefined,
        network: getSelectedNetwork(),
      });
    case 'walletDeriveKeyFromSeedWithPath':
      return wallet.deriveKeyFromSeedWithPath({
        mnemonic: requireTrimmed(n.mnemonic, 'Mnemonic'),
        passphrase: n.passphrase || undefined,
        path: requireTrimmed(n.path, 'Derivation path'),
        network: getSelectedNetwork(),
      });
    case 'walletDeriveKeyFromSeedWithExtendedPath':
      return wallet.deriveKeyFromSeedWithExtendedPath({
        mnemonic: requireTrimmed(n.mnemonic, 'Mnemonic'),
        passphrase: n.passphrase || undefined,
        path: requireTrimmed(n.path, 'Derivation path'),
        network: getSelectedNetwork(),
      });
    case 'walletDeriveDashpayContactKey':
      return wallet.deriveDashpayContactKey({
        mnemonic: requireTrimmed(n.mnemonic, 'Mnemonic'),
        passphrase: n.passphrase || undefined,
        senderIdentityId: requireTrimmed(n.senderIdentityId, 'Sender identity ID'),
        receiverIdentityId: requireTrimmed(n.receiverIdentityId, 'Receiver identity ID'),
        account: requireIndex(n.account, 'Account'),
        addressIndex: requireIndex(n.addressIndex, 'Address index'),
        network: getSelectedNetwork(),
      });
    case 'walletDerivationPathBip44Mainnet':
    case 'walletDerivationPathBip44Testnet': {
      const account = requireIndex(n.account, 'Account');
      const change = requireIndex(n.change, 'Change', 1);
      const index = requireIndex(n.index, 'Address index');
      return itemKey === 'walletDerivationPathBip44Mainnet'
        ? wallet.derivationPathBip44Mainnet(account, change, index)
        : wallet.derivationPathBip44Testnet(account, change, index);
    }
    case 'walletDerivationPathDip9Mainnet':
    case 'walletDerivationPathDip9Testnet': {
      const featureType = requireIndex(n.featureType, 'Feature type');
      const account = requireIndex(n.account, 'Account');
      const index = requireIndex(n.index, 'Index');
      return itemKey === 'walletDerivationPathDip9Mainnet'
        ? wallet.derivationPathDip9Mainnet(featureType, account, index)
        : wallet.derivationPathDip9Testnet(featureType, account, index);
    }
    case 'walletDerivationPathDip13Mainnet':
      return wallet.derivationPathDip13Mainnet(requireIndex(n.account, 'Account'));
    case 'walletDerivationPathDip13Testnet':
      return wallet.derivationPathDip13Testnet(requireIndex(n.account, 'Account'));
    case 'walletDeriveChildPublicKey':
      return wallet.deriveChildPublicKey(
        requireTrimmed(n.xpub, 'Extended public key'),
        requireIndex(n.index, 'Child index'),
        n.hardened === true,
      );
    case 'walletXprvToXpub':
      return wallet.xprvToXpub(requireTrimmed(n.xprv, 'Extended private key'));
    case 'dpnsRegisterName': {
      if (!n.label) {
        throw new Error('Label is required for DPNS registration.');
      }
      if (!n.identityId) {
        throw new Error('Identity ID is required for DPNS registration.');
      }
      if (!n.privateKeyWif) {
        throw new Error('Private key WIF is required for DPNS registration.');
      }
      const publicKeyId = toNumber(n.publicKeyId);
      if (publicKeyId === null) {
        throw new Error('Identity public key ID must be provided for DPNS registration.');
      }
      return c.dpns.registerName({
        label: n.label,
        identityId: n.identityId,
        publicKeyId,
        privateKeyWif: n.privateKeyWif,
      });
    }

    // Epoch
    case 'getEpochsInfo':
      return useProof
        ? c.epoch.epochsInfoWithProof({ startEpoch: n.startEpoch ?? null, count: n.count ?? null, ascending: n.ascending ?? null })
        : c.epoch.epochsInfo({ startEpoch: n.startEpoch ?? null, count: n.count ?? null, ascending: n.ascending ?? null });
    case 'getCurrentEpoch':
      return useProof ? c.epoch.currentWithProof() : c.epoch.current();
    case 'getFinalizedEpochInfos':
      return useProof
        ? c.epoch.finalizedInfosWithProof({ startEpoch: n.startEpoch ?? null, count: n.count ?? null, ascending: n.ascending ?? null })
        : c.epoch.finalizedInfos({ startEpoch: n.startEpoch ?? null, count: n.count ?? null, ascending: n.ascending ?? null });
    case 'getEvonodesProposedEpochBlocksByIds':
      return useProof ? c.epoch.evonodesProposedBlocksByIdsWithProof(n.epoch, toStringArray(n.ids)) : c.epoch.evonodesProposedBlocksByIds(n.epoch, toStringArray(n.ids));
    case 'getEvonodesProposedEpochBlocksByRange':
      return useProof
        ? c.epoch.evonodesProposedBlocksByRangeWithProof({
          epoch: n.epoch,
          limit: n.limit ?? undefined,
          startAfter: n.startAfter ?? undefined,
          orderAscending: n.orderAscending ?? undefined,
        })
        : c.epoch.evonodesProposedBlocksByRange({
          epoch: n.epoch,
          limit: n.limit ?? undefined,
          startAfter: n.startAfter ?? undefined,
          orderAscending: n.orderAscending ?? undefined,
        });

    // Protocol
    case 'getProtocolVersionUpgradeState':
      return useProof ? c.protocol.versionUpgradeStateWithProof() : c.protocol.versionUpgradeState();
    case 'getProtocolVersionUpgradeVoteStatus':
      return useProof
        ? c.protocol.versionUpgradeVoteStatusWithProof(n.startProTxHash, n.count ?? undefined)
        : c.protocol.versionUpgradeVoteStatus(n.startProTxHash, n.count ?? undefined);

    // Tokens
    case 'getTokenStatuses':
      return useProof ? c.tokens.statusesWithProof(toStringArray(n.tokenIds)) : c.tokens.statuses(toStringArray(n.tokenIds));
    case 'getTokenDirectPurchasePrices':
      return useProof ? c.tokens.directPurchasePricesWithProof(toStringArray(n.tokenIds)) : c.tokens.directPurchasePrices(toStringArray(n.tokenIds));
    case 'getTokenContractInfo': {
      const contractId = n.dataContractId || n.contractId;
      return useProof ? c.tokens.contractInfoWithProof(contractId) : c.tokens.contractInfo(contractId);
    }
    case 'getTokenPerpetualDistributionLastClaim':
      return useProof ? c.tokens.perpetualDistributionLastClaimWithProof(n.identityId, n.tokenId) : c.tokens.perpetualDistributionLastClaim(n.identityId, n.tokenId);
    case 'getTokenTotalSupply':
      return useProof ? c.tokens.totalSupplyWithProof(n.tokenId) : c.tokens.totalSupply(n.tokenId);
    case 'getTokenBalancesForIdentity': {
      const tokenIds = toStringArray(n.tokenIds);
      return useProof ? c.tokens.identityBalancesWithProof(n.identityId, tokenIds) : c.tokens.identityBalances(n.identityId, tokenIds);
    }
    case 'getTokenPriceByContract': {
      const contractId = n.dataContractId || n.contractId;
      const tokenPosition = requireIndex(n.tokenPosition, 'Token position', 65535);
      return c.tokens.priceByContract(contractId, tokenPosition);
    }
    case 'calculateTokenId':
      // Local derivation; the wasm boundary wraps positions outside u16.
      return c.tokens.calculateId(
        requireTrimmed(n.contractId || n.dataContractId, 'Contract ID'),
        requireIndex(n.tokenPosition, 'Token position', 65535),
      );
    // Group queries
    case 'getGroupInfo': {
      const contractId = n.dataContractId || n.contractId;
      const position = toNumber(n.groupContractPosition, 0);
      return useProof ? c.group.infoWithProof(contractId, position) : c.group.info(contractId, position);
    }
    case 'getGroupInfos': {
      const contractId = n.dataContractId || n.contractId;
      return useProof
        ? c.group.infosWithProof({ dataContractId: contractId, startAt: n.startAtInfo ?? undefined, limit: n.count ?? undefined })
        : c.group.infos({ dataContractId: contractId, startAt: n.startAtInfo ?? undefined, limit: n.count ?? undefined });
    }
    case 'getGroupMembers': {
      const contractId = n.dataContractId || n.contractId;
      const position = toNumber(n.groupContractPosition, 0);
      const memberIds = toStringArray(n.memberIds);
      const opts = {
        dataContractId: contractId,
        groupContractPosition: position,
        memberIds: memberIds.length ? memberIds : undefined,
        startAtMemberId: n.startAt ?? undefined,
        limit: n.limit ?? undefined,
      };
      return useProof ? c.group.membersWithProof(opts) : c.group.members(opts);
    }
    case 'getGroupActions': {
      const contractId = n.dataContractId || n.contractId;
      const position = toNumber(n.groupContractPosition, 0);
      const opts = { dataContractId: contractId, groupContractPosition: position, status: n.status, startAt: n.startAtInfo ?? undefined, limit: n.count ?? undefined };
      return useProof ? c.group.actionsWithProof(opts) : c.group.actions(opts);
    }
    case 'getGroupActionSigners': {
      const contractId = n.dataContractId || n.contractId;
      const position = toNumber(n.groupContractPosition, 0);
      const payload = { dataContractId: contractId, groupContractPosition: position, status: n.status, actionId: n.actionId };
      return useProof ? c.group.actionSignersWithProof(payload) : c.group.actionSigners(payload);
    }
    case 'getIdentityGroups': {
      const memberDataContracts = toStringArray(n.memberDataContracts);
      const ownerDataContracts = toStringArray(n.ownerDataContracts);
      const moderatorDataContracts = toStringArray(n.moderatorDataContracts);
      const opts = {
        identityId: n.identityId,
        memberDataContracts: memberDataContracts.length ? memberDataContracts : undefined,
        ownerDataContracts: ownerDataContracts.length ? ownerDataContracts : undefined,
        moderatorDataContracts: moderatorDataContracts.length ? moderatorDataContracts : undefined,
      };
      return useProof ? c.group.identityGroupsWithProof(opts) : c.group.identityGroups(opts);
    }
    case 'getGroupsDataContracts': {
      const contractIds = toStringArray(n.dataContractIds || n.contractIds);
      return useProof ? c.group.groupsDataContractsWithProof(contractIds) : c.group.groupsDataContracts(contractIds);
    }

    // Contested resources & voting
    case 'getContestedResources': {
      const contractId = n.dataContractId || n.contractId;
      const payload = {
        dataContractId: contractId,
        documentTypeName: n.documentTypeName,
        indexName: n.indexName,
        startAtValue: n.startAtValue ?? undefined,
        limit: n.limit ?? undefined,
        orderAscending: n.orderAscending ?? undefined,
      };
      return useProof ? c.group.contestedResourcesWithProof(payload) : c.group.contestedResources(payload);
    }
    case 'getContestedResourceVotersForIdentity': {
      const contractId = n.dataContractId || n.contractId;
      const payload = {
        dataContractId: contractId,
        documentTypeName: n.documentTypeName,
        indexName: n.indexName,
        indexValues: toStringArray(n.indexValues),
        contestantId: n.contestantId,
        orderAscending: n.orderAscending ?? undefined,
      };
      if (useProof) {
        return c.group.contestedResourceVotersForIdentityWithProof({
          ...payload,
          startAtVoterId: n.startAtVoterId ?? n.startAtIdentifierInfo ?? undefined,
          startAtIncluded: n.startAtIncluded ?? undefined,
          limit: n.limit ?? n.count ?? undefined,
        });
      }
      return c.group.contestedResourceVotersForIdentity({
        ...payload,
        startAtVoterId: n.startAtVoterId ?? n.startAtVoterInfo ?? undefined,
        startAtIncluded: n.startAtIncluded ?? undefined,
        limit: n.limit ?? undefined,
      });
    }
    case 'getContestedResourceVoteState': {
      const contractId = n.dataContractId || n.contractId;
      const payload = {
        dataContractId: contractId,
        documentTypeName: n.documentTypeName,
        indexName: n.indexName,
        indexValues: toStringArray(n.indexValues),
        resultType: n.resultType,
        includeLockedAndAbstaining: n.includeLockedAndAbstaining ?? n.allowIncludeLockedAndAbstainingVoteTally ?? undefined,
        startAtContenderId: n.startAtContenderId ?? n.startAtIdentifierInfo ?? undefined,
        startAtIncluded: n.startAtIncluded ?? undefined,
        limit: n.count ?? n.limit ?? undefined,
        orderAscending: n.orderAscending ?? undefined,
      };
      return useProof ? c.voting.contestedResourceVoteStateWithProof(payload) : c.voting.contestedResourceVoteState(payload);
    }
    case 'getContestedResourceIdentityVotes': {
      const query = {
        identityId: n.identityId,
        limit: n.limit ?? undefined,
        startAtVoteId: n.startAtVoteId ?? n.startAtVotePollIdInfo ?? undefined,
        startAtIncluded: n.startAtIncluded ?? undefined,
        orderAscending: n.orderAscending ?? undefined,
      };
      return useProof ? c.voting.contestedResourceIdentityVotesWithProof(query) : c.voting.contestedResourceIdentityVotes(query);
    }
    case 'getVotePollsByEndDate': {
      const query = {
        startTimeMs: n.startTimeMs ?? undefined,
        startTimeIncluded: n.startTimeMs ? (n.startTimeIncluded ?? undefined) : undefined,
        endTimeMs: n.endTimeMs ?? undefined,
        endTimeIncluded: n.endTimeMs ? (n.endTimeIncluded ?? undefined) : undefined,
        limit: n.limit ?? undefined,
        offset: n.offset ?? undefined,
        orderAscending: n.orderAscending ?? undefined,
      };
      return useProof ? c.voting.votePollsByEndDateWithProof(query) : c.voting.votePollsByEndDate(query);
    }

    case 'masternodeVote': {
      const contested = (typeof n.contestedResourceDropdown === 'object' && n.contestedResourceDropdown !== null)
        ? n.contestedResourceDropdown
        : {};
      const contractId = n.contractId || contested.contractId;
      const documentTypeName = n.documentTypeName || contested.documentTypeName;
      const indexName = n.indexName || contested.indexName;
      let indexValues = Array.isArray(n.indexValues) ? n.indexValues : contested.indexValues;
      if (!Array.isArray(indexValues) || !indexValues.length) {
        throw new Error('Index values are required. Use "Get Contested Resources" to load them.');
      }
      let voteChoice = n.voteChoice;
      if (!voteChoice) {
        throw new Error('Vote choice is required.');
      }
      if (voteChoice === 'towardsIdentity') {
        const targetIdentity = n.targetIdentity || '';
        if (!targetIdentity) {
          throw new Error('Target identity ID is required when voting towards an identity.');
        }
        voteChoice = `towardsIdentity:${targetIdentity}`;
      }
      const masternodeProTxHash = n.masternodeProTxHash || contested.masternodeProTxHash;
      if (!masternodeProTxHash) {
        throw new Error('Masternode ProTxHash is required. Enter it in the Identity ID field.');
      }
      if (!contractId || !documentTypeName || !indexName) {
        throw new Error('Contested resource details are incomplete. Fetch contested resources and select one.');
      }
      return c.voting.masternodeVote({
        masternodeProTxHash,
        contractId,
        documentTypeName,
        indexName,
        indexValues,
        voteChoice,
        votingKeyWif: n.votingKeyWif,
      });
    }

    // System
    case 'getStatus':
      return c.system.status();
    case 'getCurrentQuorumsInfo':
      return c.system.currentQuorumsInfo();
    case 'getTotalCreditsInPlatform':
      return useProof ? c.system.totalCreditsInPlatformWithProof() : c.system.totalCreditsInPlatform();
    case 'getPrefundedSpecializedBalance':
      return useProof ? c.system.prefundedSpecializedBalanceWithProof(n.identityId) : c.system.prefundedSpecializedBalance(n.identityId);
    case 'getPathElements': {
      const path = toStringArray(n.path);
      const keys = toStringArray(n.keys);
      return useProof ? c.system.pathElementsWithProof(path, keys) : c.system.pathElements(path, keys);
    }
    case 'waitForStateTransitionResult':
      return c.stateTransitions.waitForStateTransitionResult(n.stateTransitionHash);

    // Platform Address queries
    case 'getPlatformAddress':
      return useProof ? c.addresses.getWithProof(n.address) : c.addresses.get(n.address);
    case 'getPlatformAddresses': {
      const addresses = toStringArray(n.addresses);
      return useProof ? c.addresses.getManyWithProof(addresses) : c.addresses.getMany(addresses);
    }

    // Shielded pool queries
    case 'getShieldedPoolState':
      return useProof ? c.shielded.poolStateWithProof() : c.shielded.poolState();
    case 'getShieldedEncryptedNotes': {
      const startIndexRaw = (n.startIndex === undefined || n.startIndex === null || n.startIndex === '')
        ? '0'
        : String(n.startIndex).trim();
      if (!/^\d+$/.test(startIndexRaw)) {
        throw new Error('Start index must be a non-negative integer.');
      }
      const count = toNumber(n.count);
      if (count === null || !Number.isInteger(count) || count <= 0) {
        throw new Error('Count must be a positive integer.');
      }
      const startIndex = BigInt(startIndexRaw);
      return useProof ? c.shielded.encryptedNotesWithProof(startIndex, count) : c.shielded.encryptedNotes(startIndex, count);
    }
    case 'getShieldedAnchors': {
      const result = useProof ? await c.shielded.anchorsWithProof() : await c.shielded.anchors();
      return anchorsToHex(result);
    }
    case 'getShieldedMostRecentAnchor': {
      const result = useProof ? await c.shielded.mostRecentAnchorWithProof() : await c.shielded.mostRecentAnchor();
      return anchorsToHex(result);
    }
    case 'getShieldedNullifiers': {
      const nullifiers = toStringArray(n.nullifiers).map((value, i) => hexToBytes(value, `nullifier #${i + 1}`));
      if (!nullifiers.length) {
        throw new Error('At least one nullifier is required.');
      }
      return useProof ? c.shielded.nullifiersWithProof(nullifiers) : c.shielded.nullifiers(nullifiers);
    }

    // Identity key budgets
    case 'getIdentityKeysRemainingBudgets': {
      const keyIds = toStringArray(n.keyIds).map((value) => {
        const text = String(value).trim();
        if (!/^\d+$/.test(text) || Number(text) > MAX_KEY_ID) {
          throw new Error(`Invalid key ID "${text}": expected an integer from 0 to ${MAX_KEY_ID}.`);
        }
        return Number(text);
      });
      if (!keyIds.length) {
        throw new Error('At least one key ID is required.');
      }
      return useProof
        ? c.identities.keysRemainingBudgetsWithProof(n.identityId, keyIds)
        : c.identities.keysRemainingBudgets(n.identityId, keyIds);
    }

    // Data contract range / version reads
    case 'getDataContractsByRange': {
      const query = compact({
        limit: n.limit ?? undefined,
        startAfter: optionalText(n.startAfter),
        startAt: optionalText(n.startAt),
        idsOnly: n.idsOnly ? true : undefined,
      });
      const result = useProof ? await c.contracts.getByRangeWithProof(query) : await c.contracts.getByRange(query);
      // With idsOnly every map value is undefined: list the IDs instead.
      return query.idsOnly ? mapResultData(result, (map) => (map instanceof Map ? [...map.keys()] : map)) : result;
    }
    case 'getDataContractsLatestVersions': {
      const contractIds = toStringArray(n.contractIds);
      if (!contractIds.length) {
        throw new Error('At least one data contract ID is required.');
      }
      const query = compact({ contractIds, includeContracts: n.includeContracts ? true : undefined });
      return useProof ? c.contracts.getLatestVersionsWithProof(query) : c.contracts.getLatestVersions(query);
    }

    // Ranked / grouped / joined document queries
    case 'getDocumentsRanked': {
      const query = compact({ ...rankedQueryPayload(), offset: n.offset ?? undefined });
      return useProof ? c.documents.rankedWithProof(query) : c.documents.ranked(query);
    }
    case 'getDocumentsHaving': {
      const query = compact({ ...rankedQueryPayload(), having: havingBound() });
      return useProof ? c.documents.havingWithProof(query) : c.documents.having(query);
    }
    case 'getDocumentsChained': {
      const query = compact({
        dataContractId: n.dataContractId,
        innerDocumentType: n.innerDocumentType,
        where: parseJson(n.where, 'Inner Where'),
        orderBy: parseJson(n.orderBy, 'Inner Order By'),
        innerLimit: requirePositiveInteger(n.innerLimit, 'Inner limit'),
        joinProperty: requireTrimmed(n.joinProperty, 'Join property'),
        outerDocumentType: n.outerDocumentType,
      });
      return useProof ? c.documents.chainedWithProof(query) : c.documents.chained(query);
    }
    case 'getDocumentsComposite': {
      const subQueries = parseJson(n.subQueries, 'Sub-Queries');
      if (!Array.isArray(subQueries) || subQueries.length < 1 || subQueries.length > 10) {
        throw new Error('Sub-queries must be a JSON array of 1 to 10 sub-query objects.');
      }
      const query = compact({
        dataContractId: n.dataContractId,
        documentType: n.documentType,
        where: parseJson(n.where, 'Where'),
        orderBy: parseJson(n.orderBy, 'Order By'),
        limit: requirePositiveInteger(n.limit, 'Limit'),
        subQueries,
      });
      return useProof ? c.documents.compositeWithProof(query) : c.documents.composite(query);
    }

    // DPNS tombstones
    case 'dpnsIsNameTombstoned':
      return c.dpns.isNameTombstoned(requireTrimmed(n.name, 'Name'));

    // Yes/no vote polls
    case 'getYesNoVotePollState': {
      const votePoll = votePollFromJson(n.votePoll);
      return useProof ? c.voting.yesNoVotePollStateWithProof(votePoll) : c.voting.yesNoVotePollState(votePoll);
    }
    case 'getMasternodeYesNoVote': {
      const proTxHash = requireTrimmed(n.proTxHash, 'Masternode ProTxHash');
      const votePoll = votePollFromJson(n.votePoll);
      if (!useProof) return c.voting.masternodeYesNoVote(proTxHash, votePoll);
      // A masternode that has not voted yields a verified-absent proof whose
      // data getter is undefined; show it as data: null rather than dropping it.
      const result = await c.voting.masternodeYesNoVoteWithProof(proTxHash, votePoll);
      return result && typeof result === 'object' && 'proof' in result && result.data === undefined
        ? { data: null, metadata: result.metadata, proof: result.proof }
        : result;
    }

    // Contract groups
    case 'getContractGroupInfo':
      return useProof ? c.contractGroups.infoWithProof(n.contractGroupId) : c.contractGroups.info(n.contractGroupId);
    case 'getContractGroupMembers': {
      const startAfterContractId = optionalText(n.startAfterContractId);
      let startAfter;
      if (startAfterContractId) {
        startAfter = { contractId: startAfterContractId };
        const documentTypeName = optionalText(n.startAfterDocumentTypeName);
        if (documentTypeName) startAfter.documentTypeName = documentTypeName;
        const tokenPosition = toNumber(n.startAfterTokenPosition);
        if (tokenPosition !== null) startAfter.tokenPosition = tokenPosition;
      }
      const query = compact({
        contractGroupId: n.contractGroupId,
        kind: n.kind || 'contracts',
        startAfter,
        limit: n.limit ?? undefined,
      });
      return useProof ? c.contractGroups.membersWithProof(query) : c.contractGroups.members(query);
    }
    case 'getContractGroupsForContract':
      return useProof ? c.contractGroups.forContractWithProof(n.contractId) : c.contractGroups.forContract(n.contractId);

    // Contract moderation reads
    case 'getContractModerationStatus': {
      const lists = toStringArray(n.lists);
      const query = compact({ contractId: n.contractId, identityId: n.identityId, lists: lists.length ? lists : undefined });
      return useProof ? c.contracts.moderationStatusWithProof(query) : c.contracts.moderationStatus(query);
    }
    case 'getContractModerationEntries': {
      const query = compact({
        contractId: n.contractId,
        list: n.list,
        startAfter: optionalText(n.startAfter),
        limit: n.limit ?? undefined,
      });
      return useProof ? c.contracts.moderationEntriesWithProof(query) : c.contracts.moderationEntries(query);
    }
    case 'getContractDocumentRemovals': {
      const documentIds = toStringArray(n.documentIds);
      const query = compact({
        contractId: n.contractId,
        documentTypeName: n.documentTypeName,
        documentIds: documentIds.length ? documentIds : undefined,
        startAfter: optionalText(n.startAfter),
        limit: n.limit ?? undefined,
      });
      return useProof ? c.contracts.documentRemovalsWithProof(query) : c.contracts.documentRemovals(query);
    }
    case 'getContractTeamActions': {
      const startAtActionId = optionalText(n.startAtActionId);
      const query = compact({
        contractId: n.contractId,
        status: n.status,
        startAtActionId,
        startAtActionIdIncluded: startAtActionId ? Boolean(n.startAtActionIdIncluded) : undefined,
        limit: n.limit ?? undefined,
      });
      return useProof ? c.contracts.teamActionsWithProof(query) : c.contracts.teamActions(query);
    }
    case 'getContractTeamActionSigners': {
      const query = compact({ contractId: n.contractId, status: n.status, actionId: n.actionId });
      return useProof ? c.contracts.teamActionSignersWithProof(query) : c.contracts.teamActionSigners(query);
    }
    case 'getContractModerationActionCounts':
      return useProof ? c.contracts.moderationActionCountsWithProof(n.contractId) : c.contracts.moderationActionCounts(n.contractId);
    case 'getContractFeePots':
      return useProof ? c.contracts.feePotsWithProof(n.contractId) : c.contracts.feePots(n.contractId);

    // Decision proposals (every read is proved; no proof-info variants)
    case 'getDecisionProposal':
      return c.decisionProposals.get(n.proposalId);
    case 'getDecisionProposalsByEndDate':
      return c.decisionProposals.byEndDate(compact({
        endDateFrom: n.endDateFrom ?? undefined,
        endDateTo: n.endDateTo ?? undefined,
        startAfter: optionalText(n.startAfter),
        limit: n.limit ?? undefined,
      }));
    case 'getDecisionProposalsByOwner':
      return c.decisionProposals.byOwner(compact({ ownerId: n.ownerId, startAfter: optionalText(n.startAfter), limit: n.limit ?? undefined }));
    case 'getDecisionProposals':
      return c.decisionProposals.byCreatedAt(compact({ startAfter: optionalText(n.startAfter), limit: n.limit ?? undefined }));
    case 'getDecisionProposalPollState':
      return c.decisionProposals.pollState(n.proposalId);
    case 'getDecisionProposalMasternodeVote':
      return c.decisionProposals.masternodeVote(n.proTxHash, n.proposalId);
    case 'getMultipleChoiceProposal':
      return c.decisionProposals.multipleChoice.get(n.proposalId);
    case 'getMultipleChoiceProposalsByOwner':
      return c.decisionProposals.multipleChoice.byOwner(compact({ ownerId: n.ownerId, startAfter: optionalText(n.startAfter), limit: n.limit ?? undefined }));
    case 'getMultipleChoiceProposals':
      return c.decisionProposals.multipleChoice.byCreatedAt(compact({ startAfter: optionalText(n.startAfter), limit: n.limit ?? undefined }));
    case 'getMultipleChoiceProposalVotePoll':
      return c.decisionProposals.multipleChoice.votePoll(n.proposalId);
    case 'getMultipleChoiceProposalVoteState':
      return c.decisionProposals.multipleChoice.voteState(n.proposalId);
    case 'getMultipleChoiceProposalKeptChoice':
      return c.decisionProposals.multipleChoice.keptChoice(n.proposalId);
    case 'getMultipleChoiceProposalMasternodeVote':
      return c.decisionProposals.multipleChoice.masternodeVote(n.proTxHash, n.proposalId);

    // Moderation charters (every read is proved; no proof-info variants)
    case 'getModerationSeatedCharter':
      return c.moderationCharters.seatedCharter(n.targetContractId);
    case 'getModerationSubmittedCharter':
      return c.moderationCharters.submittedCharter(n.submittedCharterId);
    case 'getModerationTeam':
      return c.moderationCharters.team(n.targetContractId);
    case 'getModerationSubmittedCharters':
      return c.moderationCharters.submittedCharters(compact({
        targetContractId: n.targetContractId,
        startAfter: optionalText(n.startAfter),
        limit: n.limit ?? undefined,
      }));
    case 'getModerationJoinRequests':
      return c.moderationCharters.joinRequests(compact({
        submittedCharterId: n.submittedCharterId,
        startAfter: optionalText(n.startAfter),
        limit: n.limit ?? undefined,
      }));
    case 'getModerationPendingResignationRequests':
      return c.moderationCharters.pendingResignationRequests(n.electedCharterId);

    // Private documents
    case 'getPrivateDocumentEntries': {
      const startPosition = parseNonNegativeBigInt(n.startPosition, 'Start position');
      const page = await c.privateDocuments.entries(n.dataContractId, n.documentTypeName, startPosition);
      // Entry payloads are opaque encrypted bytes: show them as hex.
      if (!page || !Array.isArray(page.entries)) return page;
      return {
        ...page,
        entries: page.entries.map(entry => (entry && entry.data instanceof Uint8Array
          ? { ...entry, data: bytesToHex(entry.data) }
          : entry)),
      };
    }

    default:
      throw new Error(`Operation ${itemKey} is not supported in the demo UI.`);
  }
}
