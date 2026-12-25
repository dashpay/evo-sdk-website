# Evo SDK - AI Reference

Return types: generated from `@dashevo/evo-sdk@5.1.3` published declarations under `dist/`. See [named return type declarations](TYPE_REFERENCE.md).

## Overview
The Evo SDK is a thin TypeScript wrapper around the Dash Platform WASM runtime. It exposes ergonomic namespaces (identities, documents, contracts, tokens, and more) optimized for automation and AI-assisted workflows.

## Quick Setup
```javascript
import { EvoSDK, IdentitySigner } from '@dashevo/evo-sdk';

// Create a trusted testnet client and connect
const sdk = EvoSDK.testnetTrusted();
await sdk.connect();

// Optional: customize connection or enable proofs
// const sdk = new EvoSDK({ network: 'testnet', trusted: true, proofs: true });
```

## Authentication
Evo SDK state transitions accept typed payload objects and signer objects. Fetch the identity, select the public key that matches your private key, and keep production keys out of source control:
```javascript
const identityId = '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk';
const privateKeyWif = 'L1ExamplePrivateKeyWifGoesHere';
const keyId = 2;

const identity = await sdk.identities.fetch(identityId);
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(keyId);
if (!identityKey) throw new Error('Identity key not found');

const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);
```

## Query Operations

### Pattern
All queries follow this pattern:
```javascript
const result = await sdk.<namespace>.<method>(params);
```

### Available Queries
#### Identity Queries

**Get Identity** - `identities.fetch`
*Fetch an identity by its identifier.*

Signature: `fetch(identityId: wasm.IdentifierLike): Promise<wasm.Identity | undefined>`

Parameters:
- `identityId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.Identity | undefined>`
  - Type declarations: [`wasm.Identity`](TYPE_REFERENCE.md#type-identity)

Example:
```javascript
const result = await sdk.identities.fetch('5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk');
```

**Get Identity (Unproved)** - `identities.fetchUnproved`
*Fetch an identity without requesting cryptographic proofs.*

Signature: `fetchUnproved(identityId: wasm.IdentifierLike): Promise<wasm.Identity>`

Parameters:
- `identityId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.Identity>`
  - Type declarations: [`wasm.Identity`](TYPE_REFERENCE.md#type-identity)

Example:
```javascript
const result = await sdk.identities.fetchUnproved('5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk');
```

**Get Identity Keys** - `identities.getKeys`
*Retrieve public keys for an identity, including support for specific key IDs or purpose searches.*

Signature: `getKeys(query: wasm.IdentityKeysQuery): Promise<wasm.IdentityPublicKey[]>`

Parameters:
- `query`: `wasm.IdentityKeysQuery` (required)
  - Type declarations: [`wasm.IdentityKeysQuery`](TYPE_REFERENCE.md#type-identitykeysquery)
  - `identityId`: `IdentifierLike` (required)
    - Identity identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `request`: `IdentityKeysRequest` (required)
    - Requested key selection strategy.
  - Type declarations: [`IdentityKeysRequest`](TYPE_REFERENCE.md#type-identitykeysrequest)
  - `limit`: `number` (optional)
    - Maximum number of keys to return after applying request filters.
  - `offset`: `number` (optional)
    - Number of keys to skip from the beginning of the result set.

Returns:

- `Promise<wasm.IdentityPublicKey[]>`
  - Type declarations: [`wasm.IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)

Example:
```javascript
const result = await sdk.identities.getKeys({
    identityId: '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk',
    request: { type: 'all' },
    limit: 10,
    offset: 0
});
```

**Get Contract Keys for Identities** - `identities.contractKeys`
*Fetch contract-specific keys for one or more identities.*

**Disabled:** Requires fix for upstream issue: https://github.com/dashpay/platform/issues/3028

Signature: `contractKeys(query: wasm.IdentitiesContractKeysQuery): Promise<wasm.IdentityContractKeys[]>`

Parameters:
- `query`: `wasm.IdentitiesContractKeysQuery` (required)
  - Type declarations: [`wasm.IdentitiesContractKeysQuery`](TYPE_REFERENCE.md#type-identitiescontractkeysquery)
  - `identityIds`: `Array<IdentifierLike>` (required)
    - Identity identifiers to fetch keys for.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `contractId`: `IdentifierLike` (required)
    - Data contract identifier (reserved for future filtering).
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `purposes`: `number[]` (optional)
    - Optional list of purposes to include.

Returns:

- `Promise<wasm.IdentityContractKeys[]>`
  - Type declarations: [`wasm.IdentityContractKeys`](TYPE_REFERENCE.md#type-identitycontractkeys)

Example:
```javascript
const result = await sdk.identities.contractKeys({
    identityIds: ['5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk'],
    contractId: 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec'
});
```

**Get Identity Nonce** - `identities.nonce`
*Retrieve the global nonce associated with an identity.*

Signature: `nonce(identityId: wasm.IdentifierLike): Promise<bigint | undefined>`

Parameters:
- `identityId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<bigint | undefined>`

Example:
```javascript
const result = await sdk.identities.nonce('5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk');
```

**Get Identity Contract Nonce** - `identities.contractNonce`
*Retrieve the per-contract nonce for an identity.*

Signature: `contractNonce(identityId: wasm.IdentifierLike, contractId: wasm.IdentifierLike): Promise<bigint | undefined>`

Parameters:
- `identityId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

- `contractId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<bigint | undefined>`

Example:
```javascript
const result = await sdk.identities.contractNonce('5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk', 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec');
```

**Get Identity Balance** - `identities.balance`
*Fetch the credit balance for an identity.*

Signature: `balance(identityId: wasm.IdentifierLike): Promise<bigint | undefined>`

Parameters:
- `identityId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<bigint | undefined>`

Example:
```javascript
const result = await sdk.identities.balance('5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk');
```

**Get Multiple Identity Balances** - `identities.balances`
*Fetch balances for multiple identities in a single request.*

Signature: `balances(identityIds: wasm.IdentifierLikeArray): Promise<Map<string, bigint | undefined>>`

Parameters:
- `identityIds`: `wasm.IdentifierLikeArray` (required)
  - Type declarations: [`wasm.IdentifierLikeArray`](TYPE_REFERENCE.md#type-identifierlikearray)

Returns:

- `Promise<Map<string, bigint | undefined>>`

Example:
```javascript
const result = await sdk.identities.balances(['5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk']);
```

**Get Identity Balance & Revision** - `identities.balanceAndRevision`
*Retrieve both the balance and revision number for an identity.*

Signature: `balanceAndRevision(identityId: wasm.IdentifierLike): Promise<wasm.IdentityBalanceAndRevision | undefined>`

Parameters:
- `identityId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.IdentityBalanceAndRevision | undefined>`
  - Type declarations: [`wasm.IdentityBalanceAndRevision`](TYPE_REFERENCE.md#type-identitybalanceandrevision)

Example:
```javascript
const result = await sdk.identities.balanceAndRevision('5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk');
```

**Get Identity by Unique Public Key Hash** - `identities.byPublicKeyHash`
*Lookup an identity via its unique public key hash.*

Signature: `byPublicKeyHash(publicKeyHash: wasm.PublicKeyHashLike): Promise<wasm.Identity | undefined>`

Parameters:
- `publicKeyHash`: `wasm.PublicKeyHashLike` (required)
  - Type declarations: [`wasm.PublicKeyHashLike`](TYPE_REFERENCE.md#type-publickeyhashlike)

Returns:

- `Promise<wasm.Identity | undefined>`
  - Type declarations: [`wasm.Identity`](TYPE_REFERENCE.md#type-identity)

Example:
```javascript
const result = await sdk.identities.byPublicKeyHash('b7e904ce25ed97594e72f7af0e66f298031c1754');
```

**Get Identity by Non-Unique Public Key Hash** - `identities.byNonUniquePublicKeyHash`
*Lookup identities that match a non-unique public key hash.*

Signature: `byNonUniquePublicKeyHash(publicKeyHash: wasm.PublicKeyHashLike, startAfter?: wasm.IdentifierLike): Promise<wasm.Identity[]>`

Parameters:
- `publicKeyHash`: `wasm.PublicKeyHashLike` (required)
  - Type declarations: [`wasm.PublicKeyHashLike`](TYPE_REFERENCE.md#type-publickeyhashlike)

- `startAfter`: `wasm.IdentifierLike` (optional)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.Identity[]>`
  - Type declarations: [`wasm.Identity`](TYPE_REFERENCE.md#type-identity)

Example:
```javascript
const result = await sdk.identities.byNonUniquePublicKeyHash('518038dc858461bcee90478fd994bba8057b7531');
```

**Get Identity Token Balances** - `identities.tokenBalances`
*Retrieve balances for a set of token IDs held by an identity.*

Signature: `tokenBalances(identityId: wasm.IdentifierLike, tokenIds: wasm.IdentifierLikeArray): Promise<Map<string, bigint>>`

Parameters:
- `identityId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

- `tokenIds`: `wasm.IdentifierLikeArray` (required)
  - Type declarations: [`wasm.IdentifierLikeArray`](TYPE_REFERENCE.md#type-identifierlikearray)

Returns:

- `Promise<Map<string, bigint>>`

Example:
```javascript
const result = await sdk.identities.tokenBalances('5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk', ['Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv']);
```

**Get Token Balances for Identities** - `tokens.balances`
*Fetch balances for multiple identities for a single token.*

Signature: `balances(identityIds: wasm.IdentifierLikeArray, tokenId: wasm.IdentifierLike): Promise<Map<string, bigint>>`

Parameters:
- `identityIds`: `wasm.IdentifierLikeArray` (required)
  - Type declarations: [`wasm.IdentifierLikeArray`](TYPE_REFERENCE.md#type-identifierlikearray)

- `tokenId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<Map<string, bigint>>`

Example:
```javascript
const result = await sdk.tokens.balances(['5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk'], 'Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv');
```

**Get Identity Token Info** - `tokens.identityTokenInfos`
*Retrieve token metadata and balances for an identity.*

Signature: `identityTokenInfos(identityId: wasm.IdentifierLike, tokenIds: wasm.IdentifierLikeArray): Promise<Map<string, wasm.IdentityTokenInfo>>`

Parameters:
- `identityId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

- `tokenIds`: `wasm.IdentifierLikeArray` (required)
  - Type declarations: [`wasm.IdentifierLikeArray`](TYPE_REFERENCE.md#type-identifierlikearray)

Returns:

- `Promise<Map<string, wasm.IdentityTokenInfo>>`
  - Type declarations: [`wasm.IdentityTokenInfo`](TYPE_REFERENCE.md#type-identitytokeninfo)

Example:
```javascript
const result = await sdk.tokens.identityTokenInfos('5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk', ['Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv'], { limit: 10, offset: 0 });
```

**Get Token Info for Identities** - `tokens.identitiesTokenInfos`
*Retrieve token metadata for multiple identities for a single token.*

Signature: `identitiesTokenInfos(identityIds: wasm.IdentifierLikeArray, tokenId: wasm.IdentifierLike): Promise<Map<string, wasm.IdentityTokenInfo>>`

Parameters:
- `identityIds`: `wasm.IdentifierLikeArray` (required)
  - Type declarations: [`wasm.IdentifierLikeArray`](TYPE_REFERENCE.md#type-identifierlikearray)

- `tokenId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<Map<string, wasm.IdentityTokenInfo>>`
  - Type declarations: [`wasm.IdentityTokenInfo`](TYPE_REFERENCE.md#type-identitytokeninfo)

Example:
```javascript
const result = await sdk.tokens.identitiesTokenInfos(['5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk'], 'Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv');
```

**Get Identity Keys Remaining Budgets** - `identities.keysRemainingBudgets`
*Fetch the remaining spending budget (in credits) of selected identity keys. Keys without a budget limit return null.*

Signature: `keysRemainingBudgets(identityId: wasm.IdentifierLike, keyIds: number[]): Promise<Map<number, bigint | null>>`

Parameters:
- `identityId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

- `keyIds`: `number[]` (required)

Returns:

- `Promise<Map<number, bigint | null>>`

Example:
```javascript
// Map of key ID -> remaining budget in credits (null = no budget limit).
const result = await sdk.identities.keysRemainingBudgets('2esYu1iWUUyF9cCidBBWDUYqpLBsw5afyJUKjATjLGkf', [6]);
```

#### Data Contract Queries

**Get Data Contract** - `contracts.fetch`
*Fetch a data contract by its identifier.*

Signature: `fetch(contractId: wasm.IdentifierLike): Promise<wasm.DataContract | undefined>`

Parameters:
- `contractId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.DataContract | undefined>`
  - Type declarations: [`wasm.DataContract`](TYPE_REFERENCE.md#type-datacontract)

Example:
```javascript
const result = await sdk.contracts.fetch('GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec');
```

**Get Data Contract History** - `contracts.getHistory`
*Retrieve the version history for a data contract.*

Signature: `getHistory(query: wasm.DataContractHistoryQuery): Promise<Map<bigint, wasm.DataContract>>`

Parameters:
- `query`: `wasm.DataContractHistoryQuery` (required)
  - Type declarations: [`wasm.DataContractHistoryQuery`](TYPE_REFERENCE.md#type-datacontracthistoryquery)
  - `dataContractId`: `IdentifierLike` (required)
    - Data contract identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `limit`: `number` (optional)
    - Maximum number of entries to return.
  - `startAtMs`: `number` (optional)
    - Millisecond timestamp (inclusive) to start from.

Returns:

- `Promise<Map<bigint, wasm.DataContract>>`
  - Type declarations: [`wasm.DataContract`](TYPE_REFERENCE.md#type-datacontract)

Example:
```javascript
const result = await sdk.contracts.getHistory({
    dataContractId: 'HLY575cNazmc5824FxqaEMEBuzFeE4a98GDRNKbyJqCM',
    limit: 10,
    startAtMs: 0
});
```

**Get Data Contracts** - `contracts.getMany`
*Fetch multiple data contracts by their identifiers.*

Signature: `getMany(contractIds: wasm.IdentifierLikeArray): Promise<Map<string, wasm.DataContract | undefined>>`

Parameters:
- `contractIds`: `wasm.IdentifierLikeArray` (required)
  - Type declarations: [`wasm.IdentifierLikeArray`](TYPE_REFERENCE.md#type-identifierlikearray)

Returns:

- `Promise<Map<string, wasm.DataContract | undefined>>`
  - Type declarations: [`wasm.DataContract`](TYPE_REFERENCE.md#type-datacontract)

Example:
```javascript
const result = await sdk.contracts.getMany([
    'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec',
    'ALybvzfcCwMs7sinDwmtumw17NneuW7RgFtFHgjKmF3A'
]);
```

**Get Data Contracts By Range** - `contracts.getByRange`
*Page through every data contract on the network in identifier order. Enable "IDs only" to list identifiers without fetching contract bodies.*

Signature: `getByRange(query: wasm.DataContractsByRangeQuery): Promise<Map<string, wasm.DataContract | undefined>>`

Parameters:
- `query`: `wasm.DataContractsByRangeQuery` (required)
  - Type declarations: [`wasm.DataContractsByRangeQuery`](TYPE_REFERENCE.md#type-datacontractsbyrangequery)
  - `limit`: `number` (optional)
    - Maximum number of contracts in the page, 1..=100.
  - `startAfter`: `IdentifierLike` (optional)
    - Contract id to resume after (exclusive). Mutually exclusive with `startAt`.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `startAt`: `IdentifierLike` (optional)
    - Contract id to start at (inclusive). Mutually exclusive with `startAfter`.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `idsOnly`: `boolean` (optional)
    - Return contract ids only: every map value is `undefined` and the proof is much smaller.

Returns:

- `Promise<Map<string, wasm.DataContract | undefined>>`
  - Type declarations: [`wasm.DataContract`](TYPE_REFERENCE.md#type-datacontract)

Example:
```javascript
// With idsOnly every map value is undefined; the keys are the contract IDs.
const contracts = await sdk.contracts.getByRange({ limit: 5, idsOnly: true })
return [...contracts.keys()];
```

**Get Data Contracts Latest Versions** - `contracts.getLatestVersions`
*Fetch the latest version number of several data contracts, optionally with the contract bodies. Unknown IDs return null.*

Signature: `getLatestVersions(query: wasm.DataContractsLatestVersionsQuery): Promise<Map<string, wasm.DataContractLatestVersion | undefined>>`

Parameters:
- `query`: `wasm.DataContractsLatestVersionsQuery` (required)
  - Type declarations: [`wasm.DataContractsLatestVersionsQuery`](TYPE_REFERENCE.md#type-datacontractslatestversionsquery)
  - `contractIds`: `IdentifierLike[]` (required)
    - Data contract identifiers, at least one and at most 100.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `includeContracts`: `boolean` (optional)
    - Also return the contracts. Off by default: the query exists to learn the versions without
transferring the contracts.

Returns:

- `Promise<Map<string, wasm.DataContractLatestVersion | undefined>>`
  - Type declarations: [`wasm.DataContractLatestVersion`](TYPE_REFERENCE.md#type-datacontractlatestversion)

Example:
```javascript
const versions = await sdk.contracts.getLatestVersions({
    contractIds: ['GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec', 'ALybvzfcCwMs7sinDwmtumw17NneuW7RgFtFHgjKmF3A']
})
// Each value is a DataContractLatestVersion (undefined for an unknown ID).
return Object.fromEntries([...versions].map(([id, latest]) => [id, latest ? latest.version : null]));
```

#### Document Queries

**Get Documents** - `documents.query`
*Query documents from a data contract using optional filters.*

Signature: `query(query: wasm.DocumentsQuery): Promise<Map<string, wasm.Document | undefined>>`

Parameters:
- `query`: `wasm.DocumentsQuery` (required)
  - Type declarations: [`wasm.DocumentsQuery`](TYPE_REFERENCE.md#type-documentsquery)
  - `dataContractId`: `IdentifierLike` (required)
    - Data contract identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `documentTypeName`: `string` (required)
    - Document type name.
  - `where`: `DocumentWhereClause[]` (optional)
    - Optional filter clauses expressed as [field, operator, value].
  - Type declarations: [`DocumentWhereClause`](TYPE_REFERENCE.md#type-documentwhereclause)
  - `orderBy`: `DocumentOrderByClause[]` (optional)
    - Optional sorting clauses expressed as [field, direction].
  - Type declarations: [`DocumentOrderByClause`](TYPE_REFERENCE.md#type-documentorderbyclause)
  - `limit`: `number` (optional)
    - Maximum number of documents to return.
  - `startAfter`: `IdentifierLike` (optional)
    - Exclusive document ID to resume from.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `startAt`: `IdentifierLike` (optional)
    - Inclusive document ID to start from.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `groupBy`: `string[]` (optional)
    - Aggregate-query option: SQL-shaped `GROUP BY` field list. Mirrors
the v1 wire's `group_by: repeated string` directly. The regular
document fetch (`getDocuments`) refuses it: it returns the documents
themselves, which cannot be grouped.

- `[]` or omitted → one ungrouped result entry, keyed by the
  empty string. Its value is the total count for
  `getDocumentsCount`, total sum for `getDocumentsSum`, or
  `{count, sum}` for `getDocumentsAverage`.
- `["<in_field>"]` where `<in_field>` matches an `In`
  constraint → per-`In`-value entries (PerInValue).
- `["<range_field>"]` where `<range_field>` matches a range
  constraint → per-distinct-value entries within the range
  (RangeDistinct).
- `["<in_field>", "<range_field>"]` for compound `In + range`
  queries → compound distinct entries.

Entry direction comes from the first `orderBy` clause's
direction (which also drives walk order on the materialize +
prove path); set `orderBy: [["<range_field>", "asc"|"desc"]]`
alongside `groupBy: ["<range_field>"]` to control sort.
  - `timeRange`: `{ field: string; selector: "newest" | "oldest" | "byStart"; startMs?: number; grid?: { range: number; step: number; phase?: number; }; }[]` (optional)
    - Time-range bucket selections for "trending"-style queries. Each entry
picks a single bucket of a timestamp field covered by a `timeRange`
index. For the relative selectors the server resolves the bucket from
the current block time and the proof verifier re-derives it from the
signed response metadata; `"byStart"` names the bucket absolutely, so
both sides read it straight from the query. Provable either way.
Requires protocol version 14+ (the first version whose contract
grammar hosts `timeRange` indexes): on a network not yet proven to run
it, the SDK refuses the query without sending it
(`ProtocolVersionNotActive`).

- `selector: "oldest"` → the oldest still-active range (a near-full
  trailing window of ~`range`; best for "trending over the last window").
- `selector: "newest"` → the freshest started range (latest partial slice).
- `selector: "byStart"` → the range starting exactly at `startMs` — any
  window, current or historic. `startMs` is then required and must be a
  window start on the grid (`phase + k * step`, in milliseconds); an
  off-grid start is rejected rather than snapped, and an empty window
  is a provable empty answer. The relative selectors must not carry
  `startMs`.

`grid` names one of the field's grids in the contract's own declared
seconds (`{ range, step, phase? }`) — required when the contract buckets
the field with more than one `timeRange` grid, where the bare selector
is ambiguous and rejected. A zero phase is spelled by omission.
  - `integerRange`: `{ field: string; start: number | string; grid?: { range: number; step: number; phase?: number; }; }[]` (optional)
    - Integer-range window selections. Each entry picks one window of an
integer field covered by an `integerRange` index, named by its start:
`start` must be a window start on the grid (`phase + k * step`, within
the field's integer type, or the type's minimum for a clamped bottom
window). An off-grid start is rejected rather than snapped, and an
empty window is a provable empty answer. The server and the proof
verifier resolve the same window from the query alone. Requires
protocol version 14+, as `timeRange` does.

`start` is a number, or a decimal string for values beyond
`Number.MAX_SAFE_INTEGER`. `grid` names one of the field's grids
verbatim (`{ range, step, phase? }`) and is required when the contract
buckets the field with more than one `integerRange` grid.

Returns:

- `Promise<Map<string, wasm.Document | undefined>>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
const result = await sdk.documents.query({
    dataContractId: 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec',
    documentTypeName: 'domain',
    where: [["normalizedParentDomainName", "==", "dash"]],
    orderBy: [["normalizedLabel", "asc"]],
    limit: 10
});
```

**Get Document** - `documents.get`
*Fetch a specific document by ID.*

Signature: `get(contractId: wasm.IdentifierLike, type: string, documentId: wasm.IdentifierLike): Promise<wasm.Document | undefined>`

Parameters:
- `contractId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

- `type`: `string` (required)

- `documentId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.Document | undefined>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
const result = await sdk.documents.get(
    'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec',
    'domain',
    '7NYmEKQsYtniQRUmxwdPGeVcirMoPh5ZPyAKz8BWFy3r'
);
```

**Get Document Count** - `documents.count`
*Count documents matching a query. Requires an index declaring countable on the queried properties. Returns a map of group key to count; without groupBy the map has a single aggregate entry.*

Signature: `count(query: wasm.DocumentsQuery): Promise<Map<string, bigint>>`

Parameters:
- `query`: `wasm.DocumentsQuery` (required)
  - Type declarations: [`wasm.DocumentsQuery`](TYPE_REFERENCE.md#type-documentsquery)
  - `dataContractId`: `IdentifierLike` (required)
    - Data contract identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `documentTypeName`: `string` (required)
    - Document type name.
  - `where`: `DocumentWhereClause[]` (optional)
    - Optional filter clauses expressed as [field, operator, value].
  - Type declarations: [`DocumentWhereClause`](TYPE_REFERENCE.md#type-documentwhereclause)
  - `orderBy`: `DocumentOrderByClause[]` (optional)
    - Optional sorting clauses expressed as [field, direction].
  - Type declarations: [`DocumentOrderByClause`](TYPE_REFERENCE.md#type-documentorderbyclause)
  - `limit`: `number` (optional)
    - Maximum number of documents to return.
  - `startAfter`: `IdentifierLike` (optional)
    - Exclusive document ID to resume from.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `startAt`: `IdentifierLike` (optional)
    - Inclusive document ID to start from.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `groupBy`: `string[]` (optional)
    - Aggregate-query option: SQL-shaped `GROUP BY` field list. Mirrors
the v1 wire's `group_by: repeated string` directly. The regular
document fetch (`getDocuments`) refuses it: it returns the documents
themselves, which cannot be grouped.

- `[]` or omitted → one ungrouped result entry, keyed by the
  empty string. Its value is the total count for
  `getDocumentsCount`, total sum for `getDocumentsSum`, or
  `{count, sum}` for `getDocumentsAverage`.
- `["<in_field>"]` where `<in_field>` matches an `In`
  constraint → per-`In`-value entries (PerInValue).
- `["<range_field>"]` where `<range_field>` matches a range
  constraint → per-distinct-value entries within the range
  (RangeDistinct).
- `["<in_field>", "<range_field>"]` for compound `In + range`
  queries → compound distinct entries.

Entry direction comes from the first `orderBy` clause's
direction (which also drives walk order on the materialize +
prove path); set `orderBy: [["<range_field>", "asc"|"desc"]]`
alongside `groupBy: ["<range_field>"]` to control sort.
  - `timeRange`: `{ field: string; selector: "newest" | "oldest" | "byStart"; startMs?: number; grid?: { range: number; step: number; phase?: number; }; }[]` (optional)
    - Time-range bucket selections for "trending"-style queries. Each entry
picks a single bucket of a timestamp field covered by a `timeRange`
index. For the relative selectors the server resolves the bucket from
the current block time and the proof verifier re-derives it from the
signed response metadata; `"byStart"` names the bucket absolutely, so
both sides read it straight from the query. Provable either way.
Requires protocol version 14+ (the first version whose contract
grammar hosts `timeRange` indexes): on a network not yet proven to run
it, the SDK refuses the query without sending it
(`ProtocolVersionNotActive`).

- `selector: "oldest"` → the oldest still-active range (a near-full
  trailing window of ~`range`; best for "trending over the last window").
- `selector: "newest"` → the freshest started range (latest partial slice).
- `selector: "byStart"` → the range starting exactly at `startMs` — any
  window, current or historic. `startMs` is then required and must be a
  window start on the grid (`phase + k * step`, in milliseconds); an
  off-grid start is rejected rather than snapped, and an empty window
  is a provable empty answer. The relative selectors must not carry
  `startMs`.

`grid` names one of the field's grids in the contract's own declared
seconds (`{ range, step, phase? }`) — required when the contract buckets
the field with more than one `timeRange` grid, where the bare selector
is ambiguous and rejected. A zero phase is spelled by omission.
  - `integerRange`: `{ field: string; start: number | string; grid?: { range: number; step: number; phase?: number; }; }[]` (optional)
    - Integer-range window selections. Each entry picks one window of an
integer field covered by an `integerRange` index, named by its start:
`start` must be a window start on the grid (`phase + k * step`, within
the field's integer type, or the type's minimum for a clamped bottom
window). An off-grid start is rejected rather than snapped, and an
empty window is a provable empty answer. The server and the proof
verifier resolve the same window from the query alone. Requires
protocol version 14+, as `timeRange` does.

`start` is a number, or a decimal string for values beyond
`Number.MAX_SAFE_INTEGER`. `grid` names one of the field's grids
verbatim (`{ range, step, phase? }`) and is required when the contract
buckets the field with more than one `integerRange` grid.

Returns:

- `Promise<Map<string, bigint>>`

Example:
```javascript
// Requires an index declaring countable on the queried properties.
const result = await sdk.documents.count({
    dataContractId: 'BdgTqaTAPYMyhp1WdeWdcvYSgoD7AuJ7tVCaCSXyQgyP',
    documentTypeName: 'review',
    where: [["resourceId", "==", "identities-names"]],
    orderBy: [["resourceId", "asc"]]
});
```

**Get Document Sum** - `documents.sum`
*Sum a numeric document property across documents matching a query. Requires an index declaring summable for the property. Returns a map of group key to sum.*

Signature: `sum(query: wasm.DocumentsQuery, sumProperty: string): Promise<Map<string, bigint>>`

Parameters:
- `query`: `wasm.DocumentsQuery` (required)
  - Type declarations: [`wasm.DocumentsQuery`](TYPE_REFERENCE.md#type-documentsquery)
  - `dataContractId`: `IdentifierLike` (required)
    - Data contract identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `documentTypeName`: `string` (required)
    - Document type name.
  - `where`: `DocumentWhereClause[]` (optional)
    - Optional filter clauses expressed as [field, operator, value].
  - Type declarations: [`DocumentWhereClause`](TYPE_REFERENCE.md#type-documentwhereclause)
  - `orderBy`: `DocumentOrderByClause[]` (optional)
    - Optional sorting clauses expressed as [field, direction].
  - Type declarations: [`DocumentOrderByClause`](TYPE_REFERENCE.md#type-documentorderbyclause)
  - `limit`: `number` (optional)
    - Maximum number of documents to return.
  - `startAfter`: `IdentifierLike` (optional)
    - Exclusive document ID to resume from.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `startAt`: `IdentifierLike` (optional)
    - Inclusive document ID to start from.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `groupBy`: `string[]` (optional)
    - Aggregate-query option: SQL-shaped `GROUP BY` field list. Mirrors
the v1 wire's `group_by: repeated string` directly. The regular
document fetch (`getDocuments`) refuses it: it returns the documents
themselves, which cannot be grouped.

- `[]` or omitted → one ungrouped result entry, keyed by the
  empty string. Its value is the total count for
  `getDocumentsCount`, total sum for `getDocumentsSum`, or
  `{count, sum}` for `getDocumentsAverage`.
- `["<in_field>"]` where `<in_field>` matches an `In`
  constraint → per-`In`-value entries (PerInValue).
- `["<range_field>"]` where `<range_field>` matches a range
  constraint → per-distinct-value entries within the range
  (RangeDistinct).
- `["<in_field>", "<range_field>"]` for compound `In + range`
  queries → compound distinct entries.

Entry direction comes from the first `orderBy` clause's
direction (which also drives walk order on the materialize +
prove path); set `orderBy: [["<range_field>", "asc"|"desc"]]`
alongside `groupBy: ["<range_field>"]` to control sort.
  - `timeRange`: `{ field: string; selector: "newest" | "oldest" | "byStart"; startMs?: number; grid?: { range: number; step: number; phase?: number; }; }[]` (optional)
    - Time-range bucket selections for "trending"-style queries. Each entry
picks a single bucket of a timestamp field covered by a `timeRange`
index. For the relative selectors the server resolves the bucket from
the current block time and the proof verifier re-derives it from the
signed response metadata; `"byStart"` names the bucket absolutely, so
both sides read it straight from the query. Provable either way.
Requires protocol version 14+ (the first version whose contract
grammar hosts `timeRange` indexes): on a network not yet proven to run
it, the SDK refuses the query without sending it
(`ProtocolVersionNotActive`).

- `selector: "oldest"` → the oldest still-active range (a near-full
  trailing window of ~`range`; best for "trending over the last window").
- `selector: "newest"` → the freshest started range (latest partial slice).
- `selector: "byStart"` → the range starting exactly at `startMs` — any
  window, current or historic. `startMs` is then required and must be a
  window start on the grid (`phase + k * step`, in milliseconds); an
  off-grid start is rejected rather than snapped, and an empty window
  is a provable empty answer. The relative selectors must not carry
  `startMs`.

`grid` names one of the field's grids in the contract's own declared
seconds (`{ range, step, phase? }`) — required when the contract buckets
the field with more than one `timeRange` grid, where the bare selector
is ambiguous and rejected. A zero phase is spelled by omission.
  - `integerRange`: `{ field: string; start: number | string; grid?: { range: number; step: number; phase?: number; }; }[]` (optional)
    - Integer-range window selections. Each entry picks one window of an
integer field covered by an `integerRange` index, named by its start:
`start` must be a window start on the grid (`phase + k * step`, within
the field's integer type, or the type's minimum for a clamped bottom
window). An off-grid start is rejected rather than snapped, and an
empty window is a provable empty answer. The server and the proof
verifier resolve the same window from the query alone. Requires
protocol version 14+, as `timeRange` does.

`start` is a number, or a decimal string for values beyond
`Number.MAX_SAFE_INTEGER`. `grid` names one of the field's grids
verbatim (`{ range, step, phase? }`) and is required when the contract
buckets the field with more than one `integerRange` grid.

- `sumProperty`: `string` (required)

Returns:

- `Promise<Map<string, bigint>>`

Example:
```javascript
// The second argument names the numeric document property to sum.
// Requires an index declaring summable for that property; no known
// testnet contract has one yet, so this call shape is illustrative
// and the server will reject it against this contract.
const result = await sdk.documents.sum({
    dataContractId: 'BdgTqaTAPYMyhp1WdeWdcvYSgoD7AuJ7tVCaCSXyQgyP',
    documentTypeName: 'review',
    where: [["resourceId", "==", "identities-names"]],
    orderBy: [["resourceId", "asc"]]
}, 'rating');
```

**Get Document Average** - `documents.average`
*Aggregate a numeric document property across documents matching a query. Requires an index declaring summable for the property. Returns a map of group key to {count, sum} - divide sum by count to obtain the average.*

Signature: `average(query: wasm.DocumentsQuery, averageProperty: string): Promise<Map<string, { count: bigint; sum: bigint; }>>`

Parameters:
- `query`: `wasm.DocumentsQuery` (required)
  - Type declarations: [`wasm.DocumentsQuery`](TYPE_REFERENCE.md#type-documentsquery)
  - `dataContractId`: `IdentifierLike` (required)
    - Data contract identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `documentTypeName`: `string` (required)
    - Document type name.
  - `where`: `DocumentWhereClause[]` (optional)
    - Optional filter clauses expressed as [field, operator, value].
  - Type declarations: [`DocumentWhereClause`](TYPE_REFERENCE.md#type-documentwhereclause)
  - `orderBy`: `DocumentOrderByClause[]` (optional)
    - Optional sorting clauses expressed as [field, direction].
  - Type declarations: [`DocumentOrderByClause`](TYPE_REFERENCE.md#type-documentorderbyclause)
  - `limit`: `number` (optional)
    - Maximum number of documents to return.
  - `startAfter`: `IdentifierLike` (optional)
    - Exclusive document ID to resume from.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `startAt`: `IdentifierLike` (optional)
    - Inclusive document ID to start from.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `groupBy`: `string[]` (optional)
    - Aggregate-query option: SQL-shaped `GROUP BY` field list. Mirrors
the v1 wire's `group_by: repeated string` directly. The regular
document fetch (`getDocuments`) refuses it: it returns the documents
themselves, which cannot be grouped.

- `[]` or omitted → one ungrouped result entry, keyed by the
  empty string. Its value is the total count for
  `getDocumentsCount`, total sum for `getDocumentsSum`, or
  `{count, sum}` for `getDocumentsAverage`.
- `["<in_field>"]` where `<in_field>` matches an `In`
  constraint → per-`In`-value entries (PerInValue).
- `["<range_field>"]` where `<range_field>` matches a range
  constraint → per-distinct-value entries within the range
  (RangeDistinct).
- `["<in_field>", "<range_field>"]` for compound `In + range`
  queries → compound distinct entries.

Entry direction comes from the first `orderBy` clause's
direction (which also drives walk order on the materialize +
prove path); set `orderBy: [["<range_field>", "asc"|"desc"]]`
alongside `groupBy: ["<range_field>"]` to control sort.
  - `timeRange`: `{ field: string; selector: "newest" | "oldest" | "byStart"; startMs?: number; grid?: { range: number; step: number; phase?: number; }; }[]` (optional)
    - Time-range bucket selections for "trending"-style queries. Each entry
picks a single bucket of a timestamp field covered by a `timeRange`
index. For the relative selectors the server resolves the bucket from
the current block time and the proof verifier re-derives it from the
signed response metadata; `"byStart"` names the bucket absolutely, so
both sides read it straight from the query. Provable either way.
Requires protocol version 14+ (the first version whose contract
grammar hosts `timeRange` indexes): on a network not yet proven to run
it, the SDK refuses the query without sending it
(`ProtocolVersionNotActive`).

- `selector: "oldest"` → the oldest still-active range (a near-full
  trailing window of ~`range`; best for "trending over the last window").
- `selector: "newest"` → the freshest started range (latest partial slice).
- `selector: "byStart"` → the range starting exactly at `startMs` — any
  window, current or historic. `startMs` is then required and must be a
  window start on the grid (`phase + k * step`, in milliseconds); an
  off-grid start is rejected rather than snapped, and an empty window
  is a provable empty answer. The relative selectors must not carry
  `startMs`.

`grid` names one of the field's grids in the contract's own declared
seconds (`{ range, step, phase? }`) — required when the contract buckets
the field with more than one `timeRange` grid, where the bare selector
is ambiguous and rejected. A zero phase is spelled by omission.
  - `integerRange`: `{ field: string; start: number | string; grid?: { range: number; step: number; phase?: number; }; }[]` (optional)
    - Integer-range window selections. Each entry picks one window of an
integer field covered by an `integerRange` index, named by its start:
`start` must be a window start on the grid (`phase + k * step`, within
the field's integer type, or the type's minimum for a clamped bottom
window). An off-grid start is rejected rather than snapped, and an
empty window is a provable empty answer. The server and the proof
verifier resolve the same window from the query alone. Requires
protocol version 14+, as `timeRange` does.

`start` is a number, or a decimal string for values beyond
`Number.MAX_SAFE_INTEGER`. `grid` names one of the field's grids
verbatim (`{ range, step, phase? }`) and is required when the contract
buckets the field with more than one `integerRange` grid.

- `averageProperty`: `string` (required)

Returns:

- `Promise<Map<string, { count: bigint; sum: bigint; }>>`

Example:
```javascript
// Returns { count, sum } per entry - divide sum by count for the average.
// Requires an index declaring summable for the aggregated property; no
// known testnet contract has one yet, so this call shape is illustrative
// and the server will reject it against this contract.
const result = await sdk.documents.average({
    dataContractId: 'BdgTqaTAPYMyhp1WdeWdcvYSgoD7AuJ7tVCaCSXyQgyP',
    documentTypeName: 'review',
    where: [["resourceId", "==", "identities-names"]],
    orderBy: [["resourceId", "asc"]]
}, 'rating');
```

**Get Document History** - `documents.history`
*Fetch historical revisions of a document. Requires a document type with history retention enabled (documentsKeepHistory).*

Signature: `history(query: wasm.DocumentHistoryQuery): Promise<wasm.DocumentHistoryResult>`

Parameters:
- `query`: `wasm.DocumentHistoryQuery` (required)
  - Type declarations: [`wasm.DocumentHistoryQuery`](TYPE_REFERENCE.md#type-documenthistoryquery)
  - `dataContractId`: `IdentifierLike` (required)
    - Data contract identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `documentTypeName`: `string` (required)
    - Document type name.
  - `documentId`: `IdentifierLike` (required)
    - Document identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `startAtMs`: `bigint | number` (optional)
    - Inclusive lower time bound. Supply at most one selector. A query without one reads a
page from the first retained revision, as `startAtMs: 0` does, up to `limit` entries.

Every selector is an exact u64: a `number` is accepted only up to
`Number.MAX_SAFE_INTEGER`, and anything larger must be a `bigint`, since
JavaScript would have rounded it before the query is built.
  - `startAfter`: `{ timeMs: bigint | number; revision: bigint | number; } | DocumentHistoryEntry` (optional)
    - Complete exclusive cursor returned by a previous page.

`startAfter`, `startAtRevision` and `revision` need Platform protocol version 15.
Below it only `startAtMs` is served, and the others are refused before sending.
  - Type declarations: [`DocumentHistoryEntry`](TYPE_REFERENCE.md#type-documenthistoryentry)
  - `startAtRevision`: `bigint | number` (optional)
  - `revision`: `bigint | number` (optional)
  - `limit`: `number` (optional)
    - Maximum ten entries. A single revision requires limit one.

Returns:

- `Promise<wasm.DocumentHistoryResult>`
  - Type declarations: [`wasm.DocumentHistoryResult`](TYPE_REFERENCE.md#type-documenthistoryresult)

Example:
```javascript
// Requires a document type with history retention (documentsKeepHistory).
const result = await sdk.documents.history({
    dataContractId: 'BdgTqaTAPYMyhp1WdeWdcvYSgoD7AuJ7tVCaCSXyQgyP',
    documentTypeName: 'review',
    documentId: '2kWsepFc3PoHEee97xpJQTfbXtaDU9RHB4KdH52wk8f4',
    limit: 10
});
```

**Get Contest Fund to Join** - `documents.contestFundToJoin`
*Compute the prefunded voting balance a prospective document must carry to join a contested resource (for example a short DPNS name). Returns the contested index name and credits, or null when the document would not be contested.*

Signature: `contestFundToJoin(document: wasm.Document): Promise<wasm.PrefundedVotingBalance | undefined>`

Parameters:
- `document`: `wasm.Document` (required)
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)
  - `documentTypeName`: `string` (required)
  - `moderatedAt`: `bigint | undefined` (required)
    - The block time at which a moderator of the contract last wrote the fields the document
type keeps for its moderators (`moderatorAbilities.changeFields`); `undefined` until one
does.
  - `moderatedBy`: `Identifier | undefined` (required)
    - The moderator who last wrote those fields; `undefined` until one does.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `properties`: `Record<string, unknown>` (required)
  - `__struct`: `string` (required)
  - `__type`: `string` (required)

Returns:

- `Promise<wasm.PrefundedVotingBalance | undefined>`
  - Type declarations: [`wasm.PrefundedVotingBalance`](TYPE_REFERENCE.md#type-prefundedvotingbalance)

Example:
```javascript
import { Document } from '@dashevo/evo-sdk';
const document = new Document({
  properties: { label: 'alice', parentDomainName: 'dash' },
  documentTypeName: 'domain',
  dataContractId: 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec',
  ownerId: '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk',
});
const fund = await sdk.documents.contestFundToJoin(document);
console.log(fund?.indexName, fund?.credits);
```

**Get Ranked Documents** - `documents.ranked`
*Rank groups of documents by an aggregate (count, sum or average) over a ranked index, for example the most-liked posts.*

Signature: `ranked(query: wasm.DocumentsRankedQuery): Promise<wasm.DocumentsRankedResult>`

Parameters:
- `query`: `wasm.DocumentsRankedQuery` (required)
  - Type declarations: [`wasm.DocumentsRankedQuery`](TYPE_REFERENCE.md#type-documentsrankedquery)
  - `dataContractId`: `IdentifierLike` (required)
    - Data contract identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `documentTypeName`: `string` (required)
    - Document type name.
  - `groupBy`: `string` (required)
    - The single `GROUP BY` property — the covering ranked index's
*trailing* property, whose distinct values are the ranking's group
keys. A compound ranked index ranks each prefix separately: pin
every leading property through `where`, and group by the trailing
one.
  - `aggregate`: `DocumentsAggregateSelect` (required)
    - Which aggregate the groups are ranked by.
  - Type declarations: [`DocumentsAggregateSelect`](TYPE_REFERENCE.md#type-documentsaggregateselect)
  - `limit`: `number` (required)
    - The ranking's `n`. Required, and `1 <= limit <= 100`.

This is a hard ceiling, not a clamp: the limit is echoed inside the
proof envelope and re-checked when the client reconstructs the page,
so an oversized request is rejected rather than truncated.
  - `direction`: `DocumentsRankDirection` (optional)
    - `'desc'` walks from the largest aggregate down — the "top n"
reading, where entry 0 is the highest-scoring group. `'asc'` is the
"bottom n" reading.
  - Type declarations: [`DocumentsRankDirection`](TYPE_REFERENCE.md#type-documentsrankdirection)
  - `offset`: `number` (optional)
    - How many ranks to skip before the returned page. There is
deliberately no ceiling: the skipped region is attested from counted
subtree commitments rather than walked, so a deep offset costs what
a shallow one does.

An offset past the end of the ranking is a legitimate answer rather
than an error — the page comes back empty and `startingRank` is the
ranking's whole attested population.

Cannot combine with a branching `in` pin: that attestation is per
secondary, and an `in` merges several with no counted structure over
the union. Page one prefix at a time (`==` pin plus `offset`), or
drop the offset. `0` stays legal as the offset-free spelling.
  - `where`: `DocumentsIndexPin[]` (optional)
    - Pins on the covering compound index's leading properties — `==`
(`contains` on a typed array), or one bounded `in`. Omit entirely
for a single-property ranked index.
  - Type declarations: [`DocumentsIndexPin`](TYPE_REFERENCE.md#type-documentsindexpin)
  - `timeRange`: `{ field: string; selector: "newest" | "oldest" | "byStart"; startMs?: number; grid?: { range: number; step: number; phase?: number; }; }[]` (optional)
    - Optional time-range bucket selection — at most one entry, pinning the
covering bucketed index's window (same shape and semantics as
`DocumentsQuery.timeRange`). `"newest"`/`"oldest"` rank the current
window; `"byStart"` ranks any window, current or historic, named by
its grid-aligned start in milliseconds.
  - `integerRange`: `{ field: string; start: number | string; grid?: { range: number; step: number; phase?: number; }; }[]` (optional)
    - Optional integer-range window selection — at most one entry, pinning
the covering bucketed index's window (same shape and semantics as
`DocumentsQuery.integerRange`): the window starting at `start`.

Returns:

- `Promise<wasm.DocumentsRankedResult>`
  - Type declarations: [`wasm.DocumentsRankedResult`](TYPE_REFERENCE.md#type-documentsrankedresult)

Example:
```javascript
// Most-liked posts: rank 'like' documents grouped by postId.
const result = await sdk.documents.ranked({
    dataContractId: '5Kucw9g9TsiSRXbns2mPumXKVkYW7jwVrTdjFuFhMEwU',
    documentTypeName: 'like',
    groupBy: 'postId',
    aggregate: { type: 'count' },
    direction: 'desc',
    limit: 3
});
```

**Get Documents Having** - `documents.having`
*Return groups of documents whose aggregate (count, sum or average) passes a HAVING bound, ranked by that aggregate.*

Signature: `having(query: wasm.DocumentsHavingQuery): Promise<wasm.DocumentsHavingResult>`

Parameters:
- `query`: `wasm.DocumentsHavingQuery` (required)
  - Type declarations: [`wasm.DocumentsHavingQuery`](TYPE_REFERENCE.md#type-documentshavingquery)
  - `dataContractId`: `IdentifierLike` (required)
    - Data contract identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `documentTypeName`: `string` (required)
    - Document type name.
  - `groupBy`: `string` (required)
    - The single `GROUP BY` property. Same contract as `DocumentsRankedQuery`.
  - `aggregate`: `DocumentsAggregateSelect` (required)
    - Which aggregate the bound applies to.
  - Type declarations: [`DocumentsAggregateSelect`](TYPE_REFERENCE.md#type-documentsaggregateselect)
  - `having`: `DocumentsHavingBound` (required)
    - The one bound. Exactly one clause — multi-clause `AND` is rejected.
  - Type declarations: [`DocumentsHavingBound`](TYPE_REFERENCE.md#type-documentshavingbound)
  - `limit`: `number` (required)
    - Required, `1 <= limit <= 100`. Same hard-ceiling semantics as ranked.
  - `direction`: `DocumentsRankDirection` (optional)
    - Walk direction along the axis inside the bound. Optional here,
unlike ranked, where the ordering *is* the query.
  - Type declarations: [`DocumentsRankDirection`](TYPE_REFERENCE.md#type-documentsrankdirection)
  - `where`: `DocumentsIndexPin[]` (optional)
    - Pins on the covering compound index's leading properties — `==`
(`contains` on a typed array), or one bounded `in`. A having-range
query has no `offset`, so the ranked surface's offset-versus-`in`
exclusion does not arise here.
  - Type declarations: [`DocumentsIndexPin`](TYPE_REFERENCE.md#type-documentsindexpin)
  - `timeRange`: `{ field: string; selector: "newest" | "oldest" | "byStart"; startMs?: number; grid?: { range: number; step: number; phase?: number; }; }[]` (optional)
    - Optional time-range bucket selection — at most one entry, pinning the
covering bucketed index's window (same shape and semantics as
`DocumentsQuery.timeRange`). `"newest"`/`"oldest"` rank the current
window; `"byStart"` ranks any window, current or historic, named by
its grid-aligned start in milliseconds.
  - `integerRange`: `{ field: string; start: number | string; grid?: { range: number; step: number; phase?: number; }; }[]` (optional)
    - Optional integer-range window selection — at most one entry, pinning
the covering bucketed index's window (same shape and semantics as
`DocumentsQuery.integerRange`): the window starting at `start`.

Returns:

- `Promise<wasm.DocumentsHavingResult>`
  - Type declarations: [`wasm.DocumentsHavingResult`](TYPE_REFERENCE.md#type-documentshavingresult)

Example:
```javascript
// Posts with at least two likes.
const result = await sdk.documents.having({
    dataContractId: '5Kucw9g9TsiSRXbns2mPumXKVkYW7jwVrTdjFuFhMEwU',
    documentTypeName: 'like',
    groupBy: 'postId',
    aggregate: { type: 'count' },
    having: { operator: '>=', value: 2 },
    direction: 'desc',
    limit: 10
});
```

**Get Chained Documents** - `documents.chained`
*Run a provable semi-join: query an indexOnly inner document type, then fetch the outer documents its join property refers to (for example the posts a set of likes point at).*

Signature: `chained(query: wasm.ChainedDocumentsQuery): Promise<wasm.ChainedDocumentsResult>`

Parameters:
- `query`: `wasm.ChainedDocumentsQuery` (required)
  - Type declarations: [`wasm.ChainedDocumentsQuery`](TYPE_REFERENCE.md#type-chaineddocumentsquery)
  - `dataContractId`: `string | Uint8Array` (required)
    - The contract both document types live in.
  - `innerDocumentType`: `string` (required)
    - The indexOnly document type queried directly (e.g. "like").
  - `where`: `any[]` (optional)
    - Inner where clauses, same shape as a documents query's `where`.
  - `orderBy`: `any[]` (optional)
    - Inner ordering, same shape as a documents query's `orderBy`.
  - `innerLimit`: `number` (required)
    - REQUIRED page size of the inner query — it bounds the derived
outer query, so there is no server-default fallback.
  - `joinProperty`: `string` (required)
    - The inner property whose proven values become the outer `$id`s.
  - `outerDocumentType`: `string` (required)
    - The joined document type — the `refersTo` target (e.g. "post").

Returns:

- `Promise<wasm.ChainedDocumentsResult>`
  - Type declarations: [`wasm.ChainedDocumentsResult`](TYPE_REFERENCE.md#type-chaineddocumentsresult)

Example:
```javascript
// The likes of one post (inner), joined to the post they refer to (outer).
const result = await sdk.documents.chained({
    dataContractId: '5Kucw9g9TsiSRXbns2mPumXKVkYW7jwVrTdjFuFhMEwU',
    innerDocumentType: 'like',
    where: [['postId', '==', '2jwhLDsxpLFUCAAHhFYY6bWNLu5wvMB9cEwMRnpYtCGU']],
    innerLimit: 5,
    joinProperty: 'postId',
    outerDocumentType: 'post'
});
```

**Get Composite Documents** - `documents.composite`
*Fetch a page of documents plus up to 10 bound sub-queries (joins, lookups or per-document counts) proven together in one request.*

Signature: `composite(query: wasm.CompositeDocumentsQuery): Promise<wasm.CompositeDocumentsResult>`

Parameters:
- `query`: `wasm.CompositeDocumentsQuery` (required)
  - Type declarations: [`wasm.CompositeDocumentsQuery`](TYPE_REFERENCE.md#type-compositedocumentsquery)
  - `dataContractId`: `string | Uint8Array` (required)
  - `documentType`: `string` (required)
  - `where`: `any[]` (optional)
    - Page where clauses, same shape as a documents query's `where`.
  - `orderBy`: `any[]` (optional)
    - Page ordering, same shape as a documents query's `orderBy`.
  - `limit`: `number` (required)
    - REQUIRED page size — it bounds every derived clause, so there is no server-default fallback.
  - `subQueries`: `CompositeSubQuery[]` (required)
    - Between 1 and 10.
  - Type declarations: [`CompositeSubQuery`](TYPE_REFERENCE.md#type-compositesubquery)

Returns:

- `Promise<wasm.CompositeDocumentsResult>`
  - Type declarations: [`wasm.CompositeDocumentsResult`](TYPE_REFERENCE.md#type-compositedocumentsresult)

Example:
```javascript
// A page of one author's posts plus a like count per post.
const result = await sdk.documents.composite({
    dataContractId: '5Kucw9g9TsiSRXbns2mPumXKVkYW7jwVrTdjFuFhMEwU',
    documentType: 'post',
    where: [['live', '==', 1], ['mod', '==', null], ['$ownerId', '==', '4VPNH3S1rpCryznciAPJgFYVhcx6YiTKqSPxvos9iris']],
    orderBy: [['$createdAt', 'desc']],
    limit: 3,
    subQueries: [{ documentType: 'like', kind: 'counts', bind: { sourceProperty: '$id', field: 'postId' } }]
});
```

#### DPNS Queries

**Get Primary Username** - `dpns.username`
*Fetch the primary DPNS username for an identity.*

Signature: `username(identityId: wasm.IdentifierLike): Promise<string | undefined>`

Parameters:
- `identityId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<string | undefined>`

Example:
```javascript
const result = await sdk.dpns.username('5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk');
```

**List Usernames for Identity** - `dpns.usernames`
*Fetch all DPNS usernames owned by an identity.*

Signature: `usernames(query: wasm.DpnsUsernamesQuery): Promise<string[]>`

Parameters:
- `query`: `wasm.DpnsUsernamesQuery` (required)
  - Type declarations: [`wasm.DpnsUsernamesQuery`](TYPE_REFERENCE.md#type-dpnsusernamesquery)
  - `identityId`: `IdentifierLike` (required)
    - Identity to fetch usernames for.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `limit`: `number` (optional)
    - Maximum number of usernames to return. Use 0 for default.

Returns:

- `Promise<string[]>`

Example:
```javascript
const result = await sdk.dpns.usernames({ identityId: '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk', limit: 10 });
```

**Get Username by Name** - `dpns.getUsernameByName`
*Fetch DPNS username details by full name.*

Signature: `getUsernameByName(username: string): Promise<wasm.DpnsUsernameInfo | undefined>`

Parameters:
- `username`: `string` (required)

Returns:

- `Promise<wasm.DpnsUsernameInfo | undefined>`
  - Type declarations: [`wasm.DpnsUsernameInfo`](TYPE_REFERENCE.md#type-dpnsusernameinfo)

Example:
```javascript
const result = await sdk.dpns.getUsernameByName('alice.dash');
```

**Resolve DPNS Name** - `dpns.resolveName`
*Resolve a DPNS name to its identity information.*

Signature: `resolveName(name: string): Promise<string | undefined>`

Parameters:
- `name`: `string` (required)

Returns:

- `Promise<string | undefined>`

Example:
```javascript
const result = await sdk.dpns.resolveName('alice.dash');
```

**Check DPNS Availability** - `dpns.isNameAvailable`
*Check if a DPNS label is available for registration.*

Signature: `isNameAvailable(label: string): Promise<boolean>`

Parameters:
- `label`: `string` (required)

Returns:

- `Promise<boolean>`

Example:
```javascript
const result = await sdk.dpns.isNameAvailable('alice');
```

**Convert to Homograph Safe** - `dpns.convertToHomographSafe`
*Convert a label to its homograph-safe representation.*

Signature: `convertToHomographSafe(input: string): Promise<string>`

Parameters:
- `input`: `string` (required)

Returns:

- `Promise<string>`

Example:
```javascript
const result = await sdk.dpns.convertToHomographSafe('ąlice');
```

**Validate Username** - `dpns.isValidUsername`
*Validate whether a label conforms to DPNS username rules.*

Signature: `isValidUsername(label: string): Promise<boolean>`

Parameters:
- `label`: `string` (required)

Returns:

- `Promise<boolean>`

Example:
```javascript
const result = sdk.dpns.isValidUsername('alice');
```

**Is Contested Username** - `dpns.isContestedUsername`
*Check if a label is currently part of a contested DPNS registration.*

Signature: `isContestedUsername(label: string): Promise<boolean>`

Parameters:
- `label`: `string` (required)

Returns:

- `Promise<boolean>`

Example:
```javascript
const result = sdk.dpns.isContestedUsername('alice');
```

**Is Name Tombstoned** - `dpns.isNameTombstoned`
*Check whether a DPNS name was deleted and tombstoned, which blocks it from being registered again.*

Signature: `isNameTombstoned(name: string): Promise<boolean>`

Parameters:
- `name`: `string` (required)

Returns:

- `Promise<boolean>`

Example:
```javascript
const result = await sdk.dpns.isNameTombstoned('qa-ka-t0mb-2611');
```

#### Voting & Contested Resources

**Get Contested Resources** - `group.contestedResources`
*List contested resources for a document type and index.*

Signature: `contestedResources(query: wasm.VotePollsByDocumentTypeQuery): Promise<any[]>`

Parameters:
- `query`: `wasm.VotePollsByDocumentTypeQuery` (required)
  - Type declarations: [`wasm.VotePollsByDocumentTypeQuery`](TYPE_REFERENCE.md#type-votepollsbydocumenttypequery)
  - `dataContractId`: `IdentifierLike` (required)
    - Data contract identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `documentTypeName`: `string` (required)
    - Document type to query.
  - `indexName`: `string` (required)
    - Index name to query.
  - `startIndexValues`: `unknown[]` (optional)
    - Optional lower bound for index range, commonly an array of composite values.
  - `endIndexValues`: `unknown[]` (optional)
    - Optional upper bound for index range, commonly an array of composite values.
  - `startAtValue`: `unknown` (optional)
    - Cursor value to resume iteration from.
Provide a JS value matching the index schema (e.g., string, number, array).
  - `startAtValueIncluded`: `boolean` (optional)
    - Whether to include `startAtValue` in the result set.
  - `limit`: `number` (optional)
    - Maximum number of records to return.
  - `orderAscending`: `boolean` (optional)
    - Sort order. When omitted, the query defaults to ascending order.

Returns:

- `Promise<any[]>`

Example:
```javascript
const result = await sdk.group.contestedResources({
    dataContractId: 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec',
    documentTypeName: 'domain',
    indexName: 'parentNameAndLabel',
    startAtValue: null,
    limit: 10,
    orderAscending: true
});
```

**Get Contested Resource Vote State** - `voting.contestedResourceVoteState`
*Retrieve vote tallies for a contested resource.*

Signature: `contestedResourceVoteState(query: wasm.ContestedResourceVoteStateQuery): Promise<wasm.ContestedResourceVoteState>`

Parameters:
- `query`: `wasm.ContestedResourceVoteStateQuery` (required)
  - Type declarations: [`wasm.ContestedResourceVoteStateQuery`](TYPE_REFERENCE.md#type-contestedresourcevotestatequery)
  - `dataContractId`: `IdentifierLike` (required)
    - Data contract identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `documentTypeName`: `string` (required)
    - Contested document type name.
  - `indexName`: `string` (required)
    - Index name to query.
  - `indexValues`: `unknown[]` (optional)
    - Optional index values used as query parameters.
  - `resultType`: `'documents' | 'voteTally' | 'documentsAndVoteTally'` (optional)
    - Result projection type.
  - `limit`: `number` (optional)
    - Maximum number of records to return.
  - `startAtContenderId`: `IdentifierLike` (optional)
    - Contender identifier to resume from (exclusive by default).
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `startAtIncluded`: `boolean` (optional)
    - Include the start contender when true.
  - `includeLockedAndAbstaining`: `boolean` (optional)
    - Include locked and abstaining tallies when true.

Returns:

- `Promise<wasm.ContestedResourceVoteState>`
  - Type declarations: [`wasm.ContestedResourceVoteState`](TYPE_REFERENCE.md#type-contestedresourcevotestate)

Example:
```javascript
const result = await sdk.voting.contestedResourceVoteState({
    dataContractId: 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec',
    documentTypeName: 'domain',
    indexName: 'parentNameAndLabel',
    indexValues: ['dash', 'alice'],
    resultType: 'documents',
    limit: 10,
    orderAscending: true
});
```

**Get Voters for Identity** - `group.contestedResourceVotersForIdentity`
*List voters that voted for a specific identity in a contested resource.*

Signature: `contestedResourceVotersForIdentity(query: wasm.ContestedResourceVotersForIdentityQuery): Promise<wasm.Identifier[]>`

Parameters:
- `query`: `wasm.ContestedResourceVotersForIdentityQuery` (required)
  - Type declarations: [`wasm.ContestedResourceVotersForIdentityQuery`](TYPE_REFERENCE.md#type-contestedresourcevotersforidentityquery)
  - `dataContractId`: `IdentifierLike` (required)
    - Data contract identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `documentTypeName`: `string` (required)
    - Contested document type name.
  - `indexName`: `string` (required)
    - Index name used to locate the contested resource.
  - `indexValues`: `unknown[]` (optional)
    - Optional index values used as query arguments.
  - `contestantId`: `IdentifierLike` (required)
    - Contested identity identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `limit`: `number` (optional)
    - Maximum number of voters to return.
  - `startAtVoterId`: `IdentifierLike` (optional)
    - Voter identifier to resume from (exclusive by default).
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `startAtIncluded`: `boolean` (optional)
    - Include the `startAtVoterId` when true.
  - `orderAscending`: `boolean` (optional)
    - Sort order. When omitted, defaults to ascending.

Returns:

- `Promise<wasm.Identifier[]>`
  - Type declarations: [`wasm.Identifier`](TYPE_REFERENCE.md#type-identifier)

Example:
```javascript
const result = await sdk.group.contestedResourceVotersForIdentity({
    dataContractId: 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec',
    documentTypeName: 'domain',
    indexName: 'parentNameAndLabel',
    indexValues: ['dash', 'alice'],
    contestantId: '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk',
    limit: 10,
    orderAscending: true
});
```

**Get Identity Votes** - `voting.contestedResourceIdentityVotes`
*Fetch contested resource votes submitted by a particular identity.*

Signature: `contestedResourceIdentityVotes(query: wasm.ContestedResourceIdentityVotesQuery): Promise<Map<string, wasm.ResourceVoteWithCount>>`

Parameters:
- `query`: `wasm.ContestedResourceIdentityVotesQuery` (required)
  - Type declarations: [`wasm.ContestedResourceIdentityVotesQuery`](TYPE_REFERENCE.md#type-contestedresourceidentityvotesquery)
  - `identityId`: `IdentifierLike` (required)
    - Identity identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `limit`: `number` (optional)
    - Maximum number of votes to return.
  - `startAtVoteId`: `IdentifierLike` (optional)
    - Vote identifier to resume from (exclusive by default).
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `startAtIncluded`: `boolean` (optional)
    - Include the `startAtVoteId` when true.
  - `orderAscending`: `boolean` (optional)
    - Sort order. When omitted, defaults to ascending.

Returns:

- `Promise<Map<string, wasm.ResourceVoteWithCount>>`
  - Type declarations: [`wasm.ResourceVoteWithCount`](TYPE_REFERENCE.md#type-resourcevotewithcount)

Example:
```javascript
const result = await sdk.voting.contestedResourceIdentityVotes({
    identityId: '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk',
    limit: 10,
    orderAscending: true
});
```

**Get Vote Polls by End Date** - `voting.votePollsByEndDate`
*Fetch vote polls filtered by end time using millisecond timestamps.*

Signature: `votePollsByEndDate(query?: wasm.VotePollsByEndDateQuery): Promise<wasm.VotePollsByEndDateEntry[]>`

Parameters:
- `query`: `wasm.VotePollsByEndDateQuery` (optional)
  - Type declarations: [`wasm.VotePollsByEndDateQuery`](TYPE_REFERENCE.md#type-votepollsbyenddatequery)
  - `startTimeMs`: `number | bigint` (optional)
    - Starting timestamp (milliseconds) to filter polls. Accepts the
`timestampMs` bigint of a returned entry, for paging.
  - `startTimeIncluded`: `boolean` (optional)
    - Include the `startTimeMs` boundary when true.
  - `endTimeMs`: `number | bigint` (optional)
    - Ending timestamp (milliseconds) to filter polls.
  - `endTimeIncluded`: `boolean` (optional)
    - Include the `endTimeMs` boundary when true.
  - `limit`: `number` (optional)
    - Maximum number of buckets to return.
  - `offset`: `number` (optional)
    - Offset into the paginated result set.
  - `orderAscending`: `boolean` (optional)
    - Sort order for timestamps; ascending by default.

Returns:

- `Promise<wasm.VotePollsByEndDateEntry[]>`
  - Type declarations: [`wasm.VotePollsByEndDateEntry`](TYPE_REFERENCE.md#type-votepollsbyenddateentry)

Example:
```javascript
const result = await sdk.voting.votePollsByEndDate({
    startTimeMs: null,
    endTimeMs: null,
    limit: 10,
    orderAscending: true,
});
```

**Get Yes/No Vote Poll State** - `voting.yesNoVotePollState`
*Fetch the tally and status of a yes/no vote poll (such as a decision proposal poll) from its VotePoll JSON.*

Signature: `yesNoVotePollState(votePoll: wasm.VotePoll): Promise<wasm.YesNoVotePollState | undefined>`

Parameters:
- `votePoll`: `wasm.VotePoll` (required)
  - Type declarations: [`wasm.VotePoll`](TYPE_REFERENCE.md#type-votepoll)
  - `documentTypeName`: `string` (required)
  - `indexName`: `string` (required)
  - `indexValues`: `Array<any>` (required)
  - `kind`: `string` (required)
    - The kind of poll: `contestedDocumentResourceVotePoll` or `yesNoVotePoll`, the `$type`
tag `toJSON()` writes (the specs check they agree).
  - `__struct`: `string` (required)
  - `__type`: `string` (required)

Returns:

- `Promise<wasm.YesNoVotePollState | undefined>`
  - Type declarations: [`wasm.YesNoVotePollState`](TYPE_REFERENCE.md#type-yesnovotepollstate)

Example:
```javascript
// Takes a VotePoll instance: either VotePoll.fromJSON({ $type: 'yesNoVotePoll', ... })
// or, as here, the votePoll of a decision proposal's poll state.
const { votePoll } = await sdk.decisionProposals.pollState('EtVXH6bwz4ChrkAzo6VoQsUdGruLYkVuL2iPB4em91vW')
return await sdk.voting.yesNoVotePollState(votePoll);
```

**Get Masternode Yes/No Vote** - `voting.masternodeYesNoVote`
*Fetch how a masternode voted in a yes/no vote poll (such as a decision proposal poll), from its ProTxHash and the poll's VotePoll JSON. Empty if it has not voted.*

Signature: `masternodeYesNoVote(proTxHash: wasm.IdentifierLike, votePoll: wasm.VotePoll): Promise<wasm.MasternodeYesNoVote | undefined>`

Parameters:
- `proTxHash`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

- `votePoll`: `wasm.VotePoll` (required)
  - Type declarations: [`wasm.VotePoll`](TYPE_REFERENCE.md#type-votepoll)
  - `documentTypeName`: `string` (required)
  - `indexName`: `string` (required)
  - `indexValues`: `Array<any>` (required)
  - `kind`: `string` (required)
    - The kind of poll: `contestedDocumentResourceVotePoll` or `yesNoVotePoll`, the `$type`
tag `toJSON()` writes (the specs check they agree).
  - `__struct`: `string` (required)
  - `__type`: `string` (required)

Returns:

- `Promise<wasm.MasternodeYesNoVote | undefined>`
  - Type declarations: [`wasm.MasternodeYesNoVote`](TYPE_REFERENCE.md#type-masternodeyesnovote)

Example:
```javascript
// undefined when the masternode has not voted in this poll.
const { votePoll } = await sdk.decisionProposals.pollState('EtVXH6bwz4ChrkAzo6VoQsUdGruLYkVuL2iPB4em91vW')
return await sdk.voting.masternodeYesNoVote('143dcd6a6b7684fde01e88a10e5d65de9a29244c5ecd586d14a342657025f113', votePoll);
```

#### Protocol & Version

**Get Protocol Version Upgrade State** - `protocol.versionUpgradeState`
*Retrieve protocol upgrade vote tallies.*

Signature: `versionUpgradeState(): Promise<wasm.ProtocolVersionUpgradeState>`

No parameters required.

Returns:

- `Promise<wasm.ProtocolVersionUpgradeState>`
  - Type declarations: [`wasm.ProtocolVersionUpgradeState`](TYPE_REFERENCE.md#type-protocolversionupgradestate)

Example:
```javascript
const result = await sdk.protocol.versionUpgradeState();
```

**Get Protocol Version Vote Status** - `protocol.versionUpgradeVoteStatus`
*Fetch voting status for masternodes on protocol upgrades.*

Signature: `versionUpgradeVoteStatus(startProTxHash: wasm.ProTxHashLike | undefined, count: number): Promise<Map<string, wasm.ProtocolVersionUpgradeVoteStatus>>`

Parameters:
- `startProTxHash`: `wasm.ProTxHashLike | undefined` (required)
  - Type declarations: [`wasm.ProTxHashLike`](TYPE_REFERENCE.md#type-protxhashlike)

- `count`: `number` (required)

Returns:

- `Promise<Map<string, wasm.ProtocolVersionUpgradeVoteStatus>>`
  - Type declarations: [`wasm.ProtocolVersionUpgradeVoteStatus`](TYPE_REFERENCE.md#type-protocolversionupgradevotestatus)

Example:
```javascript
const result = await sdk.protocol.versionUpgradeVoteStatus('143dcd6a6b7684fde01e88a10e5d65de9a29244c5ecd586d14a342657025f113', 10);
```

#### Epoch & Block Queries

**Get Epochs Info** - `epoch.epochsInfo`
*Retrieve summary information for one or more epochs.*

Signature: `epochsInfo(query?: EpochsQuery): Promise<Map<number, wasm.ExtendedEpochInfo | undefined>>`

Parameters:
- `query`: `EpochsQuery` (optional)
  - Type declarations: [`EpochsQuery`](TYPE_REFERENCE.md#type-epochsquery)
  - `startEpoch`: `number` (optional)
    - Starting epoch index.
  - `count`: `number` (optional)
    - Maximum number of epochs to return.
  - `ascending`: `boolean` (optional)
    - Sort order for returned epochs.

Returns:

- `Promise<Map<number, wasm.ExtendedEpochInfo | undefined>>`
  - Type declarations: [`wasm.ExtendedEpochInfo`](TYPE_REFERENCE.md#type-extendedepochinfo)

Example:
```javascript
const result = await sdk.epoch.epochsInfo({
    startEpoch: 8635,
    count: 5,
    ascending: true
});
```

**Get Current Epoch** - `epoch.current`
*Fetch the current platform epoch.*

Signature: `current(): Promise<wasm.ExtendedEpochInfo>`

No parameters required.

Returns:

- `Promise<wasm.ExtendedEpochInfo>`
  - Type declarations: [`wasm.ExtendedEpochInfo`](TYPE_REFERENCE.md#type-extendedepochinfo)

Example:
```javascript
const result = await sdk.epoch.current();
```

**Get Finalized Epoch Infos** - `epoch.finalizedInfos`
*Retrieve finalized epoch information for a range.*

Signature: `finalizedInfos(query: FinalizedEpochsQuery): Promise<Map<number, wasm.FinalizedEpochInfo | undefined>>`

Parameters:
- `query`: `FinalizedEpochsQuery` (required)
  - Type declarations: [`FinalizedEpochsQuery`](TYPE_REFERENCE.md#type-finalizedepochsquery)
  - `startEpoch`: `number` (required)
    - Starting epoch index (required).
  - `count`: `number` (optional)
    - Maximum number of epochs to return.
  - `ascending`: `boolean` (optional)
    - Sort order for returned epochs.

Returns:

- `Promise<Map<number, wasm.FinalizedEpochInfo | undefined>>`
  - Type declarations: [`wasm.FinalizedEpochInfo`](TYPE_REFERENCE.md#type-finalizedepochinfo)

Example:
```javascript
const result = await sdk.epoch.finalizedInfos({
    startEpoch: 8635,
    count: 5,
    ascending: true
});
```

**Get Epoch Blocks by Evonode IDs** - `epoch.evonodesProposedBlocksByIds`
*Fetch proposed blocks for specific evonode ProTx hashes.*

Signature: `evonodesProposedBlocksByIds(epoch: number, ids: wasm.ProTxHashLikeArray): Promise<Map<string, bigint>>`

Parameters:
- `epoch`: `number` (required)

- `ids`: `wasm.ProTxHashLikeArray` (required)
  - Type declarations: [`wasm.ProTxHashLikeArray`](TYPE_REFERENCE.md#type-protxhashlikearray)

Returns:

- `Promise<Map<string, bigint>>`

Example:
```javascript
const result = await sdk.epoch.evonodesProposedBlocksByIds(
    8635,
    ['143dcd6a6b7684fde01e88a10e5d65de9a29244c5ecd586d14a342657025f113']
);
```

**Get Epoch Blocks by Range** - `epoch.evonodesProposedBlocksByRange`
*Fetch proposed blocks in range order.*

Signature: `evonodesProposedBlocksByRange(query: EvonodeProposedBlocksRangeQuery): Promise<Map<string, bigint>>`

Parameters:
- `query`: `EvonodeProposedBlocksRangeQuery` (required)
  - Type declarations: [`EvonodeProposedBlocksRangeQuery`](TYPE_REFERENCE.md#type-evonodeproposedblocksrangequery)
  - `epoch`: `number` (required)
    - Epoch index to query.
  - `limit`: `number` (optional)
    - Maximum number of items to return.
  - `startAfter`: `ProTxHashLike` (optional)
    - ProTxHash to resume from (exclusive by default).
  - Type declarations: [`ProTxHashLike`](TYPE_REFERENCE.md#type-protxhashlike)

Returns:

- `Promise<Map<string, bigint>>`

Example:
```javascript
const result = await sdk.epoch.evonodesProposedBlocksByRange({
    epoch: 8635,
    limit: 5
});
```

#### Token Queries

**Calculate Token ID** - `tokens.calculateId`
*Calculate a token ID from a contract ID and token position. Runs locally in the WebAssembly runtime; no network connection is made.*

Signature: `calculateId(contractId: wasm.IdentifierLike, tokenPosition: number): Promise<string>`

Parameters:
- `contractId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

- `tokenPosition`: `number` (required)

Returns:

- `Promise<string>`

Example:
```javascript
const result = await sdk.tokens.calculateId('ALybvzfcCwMs7sinDwmtumw17NneuW7RgFtFHgjKmF3A', 0);
```

**Get Token Statuses** - `tokens.statuses`
*Retrieve status information for one or more tokens.*

Signature: `statuses(tokenIds: wasm.IdentifierLikeArray): Promise<Map<string, wasm.TokenStatus>>`

Parameters:
- `tokenIds`: `wasm.IdentifierLikeArray` (required)
  - Type declarations: [`wasm.IdentifierLikeArray`](TYPE_REFERENCE.md#type-identifierlikearray)

Returns:

- `Promise<Map<string, wasm.TokenStatus>>`
  - Type declarations: [`wasm.TokenStatus`](TYPE_REFERENCE.md#type-tokenstatus)

Example:
```javascript
const result = await sdk.tokens.statuses([
    'Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv',
    'H7FRpZJqZK933r9CzZMsCuf1BM34NT5P2wSJyjDkprqy'
]);
```

**Get Direct Purchase Prices** - `tokens.directPurchasePrices`
*Fetch direct purchase prices for tokens.*

Signature: `directPurchasePrices(tokenIds: wasm.IdentifierLikeArray): Promise<Map<string, wasm.TokenPriceInfo>>`

Parameters:
- `tokenIds`: `wasm.IdentifierLikeArray` (required)
  - Type declarations: [`wasm.IdentifierLikeArray`](TYPE_REFERENCE.md#type-identifierlikearray)

Returns:

- `Promise<Map<string, wasm.TokenPriceInfo>>`
  - Type declarations: [`wasm.TokenPriceInfo`](TYPE_REFERENCE.md#type-tokenpriceinfo)

Example:
```javascript
const result = await sdk.tokens.directPurchasePrices([
    'Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv'
]);
```

**Get Token Contract Info** - `tokens.contractInfo`
*Retrieve metadata for a token contract.*

Signature: `contractInfo(tokenId: wasm.IdentifierLike): Promise<wasm.TokenContractInfo | undefined>`

Parameters:
- `tokenId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.TokenContractInfo | undefined>`
  - Type declarations: [`wasm.TokenContractInfo`](TYPE_REFERENCE.md#type-tokencontractinfo)

Example:
```javascript
const result = await sdk.tokens.contractInfo('ALybvzfcCwMs7sinDwmtumw17NneuW7RgFtFHgjKmF3A');
```

**Get Token Distribution Last Claim** - `tokens.perpetualDistributionLastClaim`
*Fetch the last perpetual distribution claim for an identity and token.*

Signature: `perpetualDistributionLastClaim(identityId: wasm.IdentifierLike, tokenId: wasm.IdentifierLike): Promise<wasm.RewardDistributionMoment | undefined>`

Parameters:
- `identityId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

- `tokenId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.RewardDistributionMoment | undefined>`
  - Type declarations: [`wasm.RewardDistributionMoment`](TYPE_REFERENCE.md#type-rewarddistributionmoment)

Example:
```javascript
const result = await sdk.tokens.perpetualDistributionLastClaim(
    '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk',
    'Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv'
);
```

**Get Token Total Supply** - `tokens.totalSupply`
*Fetch the total supply for a token.*

Signature: `totalSupply(tokenId: wasm.IdentifierLike): Promise<wasm.TokenTotalSupply | undefined>`

Parameters:
- `tokenId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.TokenTotalSupply | undefined>`
  - Type declarations: [`wasm.TokenTotalSupply`](TYPE_REFERENCE.md#type-tokentotalsupply)

Example:
```javascript
const result = await sdk.tokens.totalSupply('Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv');
```

**Get Token Balances for Identity** - `tokens.identityBalances`
*Fetch one identity's balances across multiple tokens. The result map is keyed by token ID (unlike Get Identities Token Balances, which is keyed by identity ID).*

Signature: `identityBalances(identityId: wasm.IdentifierLike, tokenIds: wasm.IdentifierLikeArray): Promise<Map<string, bigint>>`

Parameters:
- `identityId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

- `tokenIds`: `wasm.IdentifierLikeArray` (required)
  - Type declarations: [`wasm.IdentifierLikeArray`](TYPE_REFERENCE.md#type-identifierlikearray)

Returns:

- `Promise<Map<string, bigint>>`

Example:
```javascript
// The result map is keyed by token ID.
const result = await sdk.tokens.identityBalances('5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk', ['Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv']);
```

**Get Token Price by Contract** - `tokens.priceByContract`
*Retrieve the price details for a token indexed by contract position.*

Signature: `priceByContract(contractId: wasm.IdentifierLike, tokenPosition: number): Promise<wasm.TokenPriceInfo>`

Parameters:
- `contractId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

- `tokenPosition`: `number` (required)

Returns:

- `Promise<wasm.TokenPriceInfo>`
  - Type declarations: [`wasm.TokenPriceInfo`](TYPE_REFERENCE.md#type-tokenpriceinfo)

Example:
```javascript
const result = await sdk.tokens.priceByContract('ALybvzfcCwMs7sinDwmtumw17NneuW7RgFtFHgjKmF3A', 0);
```

#### Group Queries

**Get Group Info** - `group.info`
*Fetch metadata for a specific group contract position.*

Signature: `info(contractId: wasm.IdentifierLike, groupContractPosition: number): Promise<wasm.Group | undefined>`

Parameters:
- `contractId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

- `groupContractPosition`: `number` (required)

Returns:

- `Promise<wasm.Group | undefined>`
  - Type declarations: [`wasm.Group`](TYPE_REFERENCE.md#type-group)

Example:
```javascript
const result = await sdk.group.info('49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N', 0);
```

**List Group Infos** - `group.infos`
*List group information entries for a contract.*

Signature: `infos(query: wasm.GroupInfosQuery): Promise<Map<number, wasm.Group | undefined>>`

Parameters:
- `query`: `wasm.GroupInfosQuery` (required)
  - Type declarations: [`wasm.GroupInfosQuery`](TYPE_REFERENCE.md#type-groupinfosquery)
  - `dataContractId`: `IdentifierLike` (required)
    - Data contract identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `startAt`: `GroupInfosStartAt` (optional)
    - Cursor describing where to resume from.
  - Type declarations: [`GroupInfosStartAt`](TYPE_REFERENCE.md#type-groupinfosstartat)
  - `limit`: `number` (optional)
    - Maximum number of groups to return.

Returns:

- `Promise<Map<number, wasm.Group | undefined>>`
  - Type declarations: [`wasm.Group`](TYPE_REFERENCE.md#type-group)

Example:
```javascript
const result = await sdk.group.infos({ dataContractId: '49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N', startAt: null, limit: 10 });
```

**Get Group Members** - `group.members`
*Retrieve member entries for a group.*

Signature: `members(query: wasm.GroupMembersQuery): Promise<Map<string, bigint>>`

Parameters:
- `query`: `wasm.GroupMembersQuery` (required)
  - Type declarations: [`wasm.GroupMembersQuery`](TYPE_REFERENCE.md#type-groupmembersquery)
  - `dataContractId`: `IdentifierLike` (required)
    - Data contract identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `groupContractPosition`: `number` (required)
    - Group position inside the contract.
  - `memberIds`: `Array<Identifier | Uint8Array | string>` (optional)
    - Optional list of member IDs to retrieve. When provided, pagination options are ignored.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `startAtMemberId`: `IdentifierLike` (optional)
    - Member identifier to resume from.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `limit`: `number` (optional)
    - Maximum number of members to return when not requesting specific IDs.

Returns:

- `Promise<Map<string, bigint>>`

Example:
```javascript
const result = await sdk.group.members({ dataContractId: '49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N', groupContractPosition: 0, limit: 10 });
```

**Get Group Actions** - `group.actions`
*Fetch actions associated with a group.*

Signature: `actions(query: wasm.GroupActionsQuery): Promise<Map<string, wasm.GroupAction | undefined>>`

Parameters:
- `query`: `wasm.GroupActionsQuery` (required)
  - Type declarations: [`wasm.GroupActionsQuery`](TYPE_REFERENCE.md#type-groupactionsquery)
  - `dataContractId`: `IdentifierLike` (required)
    - Data contract identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `groupContractPosition`: `number` (required)
    - Position of the group within the contract.
  - `status`: `GroupActionStatusFilter` (required)
    - Filter actions by status.
  - Type declarations: [`GroupActionStatusFilter`](TYPE_REFERENCE.md#type-groupactionstatusfilter)
  - `startAt`: `GroupActionsStartAt` (optional)
    - Cursor describing where to resume from.
  - Type declarations: [`GroupActionsStartAt`](TYPE_REFERENCE.md#type-groupactionsstartat)
  - `limit`: `number` (optional)
    - Maximum number of actions to return.

Returns:

- `Promise<Map<string, wasm.GroupAction | undefined>>`
  - Type declarations: [`wasm.GroupAction`](TYPE_REFERENCE.md#type-groupaction)

Example:
```javascript
const result = await sdk.group.actions({ dataContractId: '49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N', groupContractPosition: 0, status: 'ACTIVE', limit: 10 });
```

**Get Group Action Signers** - `group.actionSigners`
*List signers for a specific group action.*

Signature: `actionSigners(query: wasm.GroupActionSignersQuery): Promise<Map<string, bigint>>`

Parameters:
- `query`: `wasm.GroupActionSignersQuery` (required)
  - Type declarations: [`wasm.GroupActionSignersQuery`](TYPE_REFERENCE.md#type-groupactionsignersquery)
  - `dataContractId`: `IdentifierLike` (required)
    - Data contract identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `groupContractPosition`: `number` (required)
    - Position of the group within the contract.
  - `status`: `GroupActionStatusFilter` (required)
    - Action status filter.
  - Type declarations: [`GroupActionStatusFilter`](TYPE_REFERENCE.md#type-groupactionstatusfilter)
  - `actionId`: `IdentifierLike` (required)
    - Group action identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<Map<string, bigint>>`

Example:
```javascript
const result = await sdk.group.actionSigners({ dataContractId: '49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N', groupContractPosition: 0, status: 'ACTIVE', actionId: '6XJzL6Qb8Zhwxt4HFwh8NAn7q1u4dwdoUf8EmgzDudFZ' });
```

**Get Identity Groups** - `group.identityGroups`
*Fetch group memberships for an identity.*

Signature: `identityGroups(query: wasm.IdentityGroupsQuery): Promise<wasm.IdentityGroupInfo[]>`

Parameters:
- `query`: `wasm.IdentityGroupsQuery` (required)
  - Type declarations: [`wasm.IdentityGroupsQuery`](TYPE_REFERENCE.md#type-identitygroupsquery)
  - `identityId`: `IdentifierLike` (required)
    - Identity identifier.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `memberDataContracts`: `Array<Identifier | Uint8Array | string>` (optional)
    - Data contracts where the identity participates as a member.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `ownerDataContracts`: `Array<Identifier | Uint8Array | string>` (optional)
    - Data contracts where the identity participates as an owner.
(Currently not implemented server-side.)
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `moderatorDataContracts`: `Array<Identifier | Uint8Array | string>` (optional)
    - Data contracts where the identity participates as a moderator.
(Currently not implemented server-side.)
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)

Returns:

- `Promise<wasm.IdentityGroupInfo[]>`
  - Type declarations: [`wasm.IdentityGroupInfo`](TYPE_REFERENCE.md#type-identitygroupinfo)

Example:
```javascript
const result = await sdk.group.identityGroups({ identityId: '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk' });
```

**Get Groups Data Contracts** - `group.groupsDataContracts`
*Fetch group configuration documents for the supplied data contracts.*

Signature: `groupsDataContracts(dataContractIds: wasm.IdentifierLikeArray): Promise<Map<string, Map<number, wasm.Group | undefined>>>`

Parameters:
- `dataContractIds`: `wasm.IdentifierLikeArray` (required)
  - Type declarations: [`wasm.IdentifierLikeArray`](TYPE_REFERENCE.md#type-identifierlikearray)

Returns:

- `Promise<Map<string, Map<number, wasm.Group | undefined>>>`
  - Type declarations: [`wasm.Group`](TYPE_REFERENCE.md#type-group)

Example:
```javascript
const result = await sdk.group.groupsDataContracts(['GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec']);
```

#### System & Utility

**Get Platform Status** - `system.status`
*Retrieve basic platform status information.*

Signature: `status(): Promise<wasm.StatusResponse>`

No parameters required.

Returns:

- `Promise<wasm.StatusResponse>`
  - Type declarations: [`wasm.StatusResponse`](TYPE_REFERENCE.md#type-statusresponse)

Example:
```javascript
const result = await sdk.system.status();
```

**Get Current Quorums Info** - `system.currentQuorumsInfo`
*Fetch details about currently active quorums.*

Signature: `currentQuorumsInfo(): Promise<wasm.CurrentQuorumsInfo>`

No parameters required.

Returns:

- `Promise<wasm.CurrentQuorumsInfo>`
  - Type declarations: [`wasm.CurrentQuorumsInfo`](TYPE_REFERENCE.md#type-currentquorumsinfo)

Example:
```javascript
const result = await sdk.system.currentQuorumsInfo();
```

**Get Prefunded Specialized Balance** - `system.prefundedSpecializedBalance`
*Retrieve a prefunded specialized balance entry.*

Signature: `prefundedSpecializedBalance(identityId: wasm.IdentifierLike): Promise<wasm.PrefundedSpecializedBalance>`

Parameters:
- `identityId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.PrefundedSpecializedBalance>`
  - Type declarations: [`wasm.PrefundedSpecializedBalance`](TYPE_REFERENCE.md#type-prefundedspecializedbalance)

Example:
```javascript
const result = await sdk.system.prefundedSpecializedBalance('AzaU7zqCT7X1kxh8yWxkT9PxAgNqWDu4Gz13emwcRyAT');
```

**Get Total Credits in Platform** - `system.totalCreditsInPlatform`
*Fetch the total credit balance stored in the platform.*

Signature: `totalCreditsInPlatform(): Promise<bigint>`

No parameters required.

Returns:

- `Promise<bigint>`

Example:
```javascript
const result = await sdk.system.totalCreditsInPlatform();
```

**Get Path Elements** - `system.pathElements`
*Access items in the GroveDB state tree by specifying a path and keys.*

Signature: `pathElements(path: wasm.GrovePathSegment[], keys: wasm.GrovePathSegment[]): Promise<wasm.PathElement[]>`

Parameters:
- `path`: `wasm.GrovePathSegment[]` (required)
  - Type declarations: [`wasm.GrovePathSegment`](TYPE_REFERENCE.md#type-grovepathsegment)

- `keys`: `wasm.GrovePathSegment[]` (required)
  - Type declarations: [`wasm.GrovePathSegment`](TYPE_REFERENCE.md#type-grovepathsegment)

Returns:

- `Promise<wasm.PathElement[]>`
  - Type declarations: [`wasm.PathElement`](TYPE_REFERENCE.md#type-pathelement)

Example:
```javascript
const result = await sdk.system.pathElements(['96'], ['5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk']);
```

**Wait for State Transition Result** - `stateTransitions.waitForStateTransitionResult`
*Wait for a state transition to be processed and return the result.*

Signature: `waitForStateTransitionResult(stateTransitionHash: string): Promise<wasm.StateTransitionResult>`

Parameters:
- `stateTransitionHash`: `string` (required)

Returns:

- `Promise<wasm.StateTransitionResult>`
  - Type declarations: [`wasm.StateTransitionResult`](TYPE_REFERENCE.md#type-statetransitionresult)

Example:
```javascript
const result = await sdk.stateTransitions.waitForStateTransitionResult('0000000000000000000000000000000000000000000000000000000000000000');
```

#### Platform Address Queries

**Get Platform Address** - `addresses.get`
*Fetch information about a Platform address including its nonce and balance.*

Signature: `get(address: wasm.PlatformAddressLike): Promise<wasm.PlatformAddressInfo | undefined>`

Parameters:
- `address`: `wasm.PlatformAddressLike` (required)
  - - The platform address to query (PlatformAddress, Uint8Array, or bech32m string)
  - Type declarations: [`wasm.PlatformAddressLike`](TYPE_REFERENCE.md#type-platformaddresslike)

Returns:

- `Promise<wasm.PlatformAddressInfo | undefined>`
  - Type declarations: [`wasm.PlatformAddressInfo`](TYPE_REFERENCE.md#type-platformaddressinfo)

Example:
```javascript
const result = await sdk.addresses.get('tdash1krt0z5hrcaphyuraxmk2h2ff8nyv5fmncsgf7evf');
```

**Get Multiple Platform Addresses** - `addresses.getMany`
*Fetch information about multiple Platform addresses.*

Signature: `getMany(addresses: wasm.PlatformAddressLikeArray): Promise<Map<string, wasm.PlatformAddressInfo | undefined>>`

Parameters:
- `addresses`: `wasm.PlatformAddressLikeArray` (required)
  - - Array of platform addresses to query
  - Type declarations: [`wasm.PlatformAddressLikeArray`](TYPE_REFERENCE.md#type-platformaddresslikearray)

Returns:

- `Promise<Map<string, wasm.PlatformAddressInfo | undefined>>`
  - Type declarations: [`wasm.PlatformAddressInfo`](TYPE_REFERENCE.md#type-platformaddressinfo)

Example:
```javascript
const result = await sdk.addresses.getMany(['tdash1krt0z5hrcaphyuraxmk2h2ff8nyv5fmncsgf7evf']);
```

#### Shielded Queries

**Get Shielded Pool State** - `shielded.poolState`
*Fetch the total balance of the shielded pool in credits. Returns nothing if the pool is empty.*

Signature: `poolState(): Promise<bigint | undefined>`

No parameters required.

Returns:

- `Promise<bigint | undefined>`

Example:
```javascript
// Total shielded pool balance in credits (undefined if the pool is empty).
const result = await sdk.shielded.poolState();
```

**Get Shielded Encrypted Notes** - `shielded.encryptedNotes`
*Fetch a page of encrypted shielded notes by global note index.*

Signature: `encryptedNotes(startIndex: bigint, count: number): Promise<wasm.ShieldedEncryptedNote[]>`

Parameters:
- `startIndex`: `bigint` (required)

- `count`: `number` (required)

Returns:

- `Promise<wasm.ShieldedEncryptedNote[]>`
  - Type declarations: [`wasm.ShieldedEncryptedNote`](TYPE_REFERENCE.md#type-shieldedencryptednote)

Example:
```javascript
const result = await sdk.shielded.encryptedNotes(0n, 10);
```

**Get Shielded Anchors** - `shielded.anchors`
*Fetch all valid anchors for building Orchard spend proofs. The SDK returns 32-byte Uint8Array values; this page displays them hex-encoded.*

Signature: `anchors(): Promise<Uint8Array[]>`

No parameters required.

Returns:

- `Promise<Uint8Array[]>`

Example:
```javascript
// Each anchor is a 32-byte Uint8Array.
const result = await sdk.shielded.anchors();
```

**Get Most Recent Shielded Anchor** - `shielded.mostRecentAnchor`
*Fetch the most recent shielded anchor. The SDK returns a 32-byte Uint8Array, or nothing if no anchor exists yet; this page displays it hex-encoded.*

Signature: `mostRecentAnchor(): Promise<Uint8Array | undefined>`

No parameters required.

Returns:

- `Promise<Uint8Array | undefined>`

Example:
```javascript
// 32-byte Uint8Array, or undefined if no anchor exists yet.
const result = await sdk.shielded.mostRecentAnchor();
```

**Get Shielded Nullifier Statuses** - `shielded.nullifiers`
*Check whether shielded nullifiers have been spent.*

Signature: `nullifiers(nullifiers: Uint8Array[]): Promise<wasm.ShieldedNullifierStatus[]>`

Parameters:
- `nullifiers`: `Uint8Array[]` (required)

Returns:

- `Promise<wasm.ShieldedNullifierStatus[]>`
  - Type declarations: [`wasm.ShieldedNullifierStatus`](TYPE_REFERENCE.md#type-shieldednullifierstatus)

Example:
```javascript
// Each nullifier must be exactly 32 bytes.
const nullifier = new Uint8Array(32);
return await sdk.shielded.nullifiers([nullifier]);
```

#### Encrypted Fields

**Encrypt Document Property** - `encryptedFor.encrypt`
*Encrypt a message into a byte property whose schema declares encryptedFor (ECDH on secp256k1, AES-256-CBC). Returns the ciphertext and both key-ID properties to set on the document; the recipient identity property is the caller's to set. Runs locally; no network connection is made.*

Signature: `encrypt(options: wasm.EncryptDocumentPropertyOptions): Promise<Record<string, unknown>>`

Parameters:
- `options`: `wasm.EncryptDocumentPropertyOptions` (required)
  - Type declarations: [`wasm.EncryptDocumentPropertyOptions`](TYPE_REFERENCE.md#type-encryptdocumentpropertyoptions)
  - `dataContract`: `DataContract` (required)
    - The contract that declares the document type.
  - Type declarations: [`DataContract`](TYPE_REFERENCE.md#type-datacontract)
  - `documentTypeName`: `string` (required)
    - The document type.
  - `property`: `string` (required)
    - The property declaring `encryptedFor`, such as `encryptedMessage`; dotted when nested.
  - `plaintext`: `Uint8Array | string` (required)
    - The message. A string is encoded as UTF-8.
  - `senderKey`: `IdentityPublicKey` (required)
    - The writer's key; its id goes into the declaration's `senderKey` property.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `senderPrivateKey`: `PrivateKey` (required)
    - The private half of `senderKey`.
  - Type declarations: [`PrivateKey`](TYPE_REFERENCE.md#type-privatekey)
  - `recipientKey`: `IdentityPublicKey` (required)
    - The recipient's key; its id goes into the declaration's `recipientKey` property.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)

Returns:

- `Promise<Record<string, unknown>>`

Example:
```javascript
import { PrivateKey } from '@dashevo/evo-sdk';
const properties = await sdk.encryptedFor.encrypt({
  dataContract,
  documentTypeName: 'note',
  property: 'message',
  plaintext: 'hello',
  senderKey,
  senderPrivateKey: PrivateKey.fromWIF(senderPrivateKeyWif),
  recipientKey,
});
```

**Decrypt Document Property** - `encryptedFor.decrypt`
*Decrypt a byte property whose schema declares encryptedFor. The recipient uses its private key and the sender's public key; the sender can read its own message with its private key and the recipient's public key. The scheme has no authentication tag, so a wrong key may yield garbage instead of an error. Runs locally.*

Signature: `decrypt(options: wasm.DecryptDocumentPropertyOptions): Promise<Uint8Array>`

Parameters:
- `options`: `wasm.DecryptDocumentPropertyOptions` (required)
  - Type declarations: [`wasm.DecryptDocumentPropertyOptions`](TYPE_REFERENCE.md#type-decryptdocumentpropertyoptions)
  - `dataContract`: `DataContract` (required)
    - The contract that declares the document's type.
  - Type declarations: [`DataContract`](TYPE_REFERENCE.md#type-datacontract)
  - `document`: `Document` (required)
    - The document holding the ciphertext; its type is `document.documentTypeName`.
  - Type declarations: [`Document`](TYPE_REFERENCE.md#type-document)
  - `property`: `string` (required)
    - The property declaring `encryptedFor`.
  - `recipientPrivateKey`: `PrivateKey` (required)
    - The private half of the recipient's key, the one `recipientKey` names.
  - Type declarations: [`PrivateKey`](TYPE_REFERENCE.md#type-privatekey)
  - `senderKey`: `IdentityPublicKey` (required)
    - The sender's key, the one `senderKey` names (see `encryptedPropertyEnvelope`).
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)

Returns:

- `Promise<Uint8Array>`

Example:
```javascript
import { PrivateKey } from '@dashevo/evo-sdk';
const bytes = await sdk.encryptedFor.decrypt({
  dataContract,
  document,
  property: 'message',
  recipientPrivateKey: PrivateKey.fromWIF(recipientPrivateKeyWif),
  senderKey,
});
console.log(new TextDecoder().decode(bytes));
```

**Get Encrypted Property Envelope** - `encryptedFor.envelope`
*Report whose keys an encrypted property is under: the recipient identity and key ID, and the sender (document owner) and key ID. Documents whose owner may have changed are refused. Runs locally.*

Signature: `envelope(options: wasm.EncryptedPropertyEnvelopeOptions): Promise<wasm.EncryptedPropertyEnvelope>`

Parameters:
- `options`: `wasm.EncryptedPropertyEnvelopeOptions` (required)
  - Type declarations: [`wasm.EncryptedPropertyEnvelopeOptions`](TYPE_REFERENCE.md#type-encryptedpropertyenvelopeoptions)
  - `dataContract`: `DataContract` (required)
    - The contract that declares the document's type.
  - Type declarations: [`DataContract`](TYPE_REFERENCE.md#type-datacontract)
  - `document`: `Document` (required)
    - The document; its type is `document.documentTypeName`.
  - Type declarations: [`Document`](TYPE_REFERENCE.md#type-document)
  - `property`: `string` (required)
    - The property declaring `encryptedFor`.

Returns:

- `Promise<wasm.EncryptedPropertyEnvelope>`
  - Type declarations: [`wasm.EncryptedPropertyEnvelope`](TYPE_REFERENCE.md#type-encryptedpropertyenvelope)

Example:
```javascript
const envelope = await sdk.encryptedFor.envelope({ dataContract, document, property: 'message' });
console.log(envelope.recipientId.toString(), envelope.recipientKeyId, envelope.senderId.toString(), envelope.senderKeyId);
```

#### Contract Groups

**Get Contract Group Info** - `contractGroups.info`
*Fetch the owner, admins, name and description of a contract group (an identity-owned set of contracts, document types and tokens).*

Signature: `info(contractGroupId: wasm.IdentifierLike): Promise<wasm.ContractGroupInfo | undefined>`

Parameters:
- `contractGroupId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.ContractGroupInfo | undefined>`
  - Type declarations: [`wasm.ContractGroupInfo`](TYPE_REFERENCE.md#type-contractgroupinfo)

Example:
```javascript
const result = await sdk.contractGroups.info('9P6sbYpXKLsCGYCnQn1EifqXJtE9aeYeQq4mtUx18cHP');
```

**Get Contract Group Members** - `contractGroups.members`
*List the contracts, document types or tokens that belong to a contract group.*

Signature: `members(query: wasm.ContractGroupMembersQuery): Promise<wasm.ContractGroupMembersPage>`

Parameters:
- `query`: `wasm.ContractGroupMembersQuery` (required)
  - Type declarations: [`wasm.ContractGroupMembersQuery`](TYPE_REFERENCE.md#type-contractgroupmembersquery)
  - `contractGroupId`: `IdentifierLike` (required)
    - The contract group to read.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `kind`: `ContractGroupMemberKind` (required)
    - Which kind of member to read.
  - Type declarations: [`ContractGroupMemberKind`](TYPE_REFERENCE.md#type-contractgroupmemberkind)
  - `startAfter`: `ContractGroupMemberCursor` (optional)
    - Continue after this entry; omit for the first page. Use the page's `nextStartAfter`.
  - Type declarations: [`ContractGroupMemberCursor`](TYPE_REFERENCE.md#type-contractgroupmembercursor)
  - `limit`: `number` (optional)
    - Maximum number of members to return, 1 to 100.

Returns:

- `Promise<wasm.ContractGroupMembersPage>`
  - Type declarations: [`wasm.ContractGroupMembersPage`](TYPE_REFERENCE.md#type-contractgroupmemberspage)

Example:
```javascript
const result = await sdk.contractGroups.members({
    contractGroupId: '9P6sbYpXKLsCGYCnQn1EifqXJtE9aeYeQq4mtUx18cHP',
    kind: 'contracts',
    limit: 10
});
```

**Get Contract Groups For Contract** - `contractGroups.forContract`
*List the contract groups that include a contract, its document types or its tokens.*

Signature: `forContract(contractId: wasm.IdentifierLike): Promise<wasm.ContractGroupMemberships>`

Parameters:
- `contractId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.ContractGroupMemberships>`
  - Type declarations: [`wasm.ContractGroupMemberships`](TYPE_REFERENCE.md#type-contractgroupmemberships)

Example:
```javascript
const result = await sdk.contractGroups.forContract('GE83PfonUhL6H4q7hBNABEnkrJvwLPcbutWFG4gfBzeH');
```

#### Contract Moderation

**Get Moderation Status** - `contracts.moderationStatus`
*Check whether an identity is banned, suspended or warned on a moderated contract.*

Signature: `moderationStatus(query: wasm.ContractModerationStatusQuery): Promise<wasm.ContractModerationStatus>`

Parameters:
- `query`: `wasm.ContractModerationStatusQuery` (required)
  - Type declarations: [`wasm.ContractModerationStatusQuery`](TYPE_REFERENCE.md#type-contractmoderationstatusquery)
  - `contractId`: `IdentifierLike` (required)
    - The moderated contract.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `identityId`: `IdentifierLike` (required)
    - The identity.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `lists`: `ContractModerationListKind[]` (optional)
    - The lists to read; each must be one the contract keeps (see the contract's
`config.moderation`). Omit to read every list the contract keeps, which costs one
extra request for the contract.
  - Type declarations: [`ContractModerationListKind`](TYPE_REFERENCE.md#type-contractmoderationlistkind)

Returns:

- `Promise<wasm.ContractModerationStatus>`
  - Type declarations: [`wasm.ContractModerationStatus`](TYPE_REFERENCE.md#type-contractmoderationstatus)

Example:
```javascript
// The contract must be moderated.
const result = await sdk.contracts.moderationStatus({
    contractId: 'xYdwEvUCcKiPfhZMpjvUptReYR34DDgGNP9Ti4AFtHq',
    identityId: '5T9NKrPoBWrEDgyGfSHqaqDSKeTkHMr3otusqaxGmbyP'
});
```

**Get Moderation Entries** - `contracts.moderationEntries`
*List the identities on one moderation list (ban list, suspensions or warnings) of a moderated contract.*

Signature: `moderationEntries(query: wasm.ContractModerationEntriesQuery): Promise<wasm.ContractModerationEntriesPage>`

Parameters:
- `query`: `wasm.ContractModerationEntriesQuery` (required)
  - Type declarations: [`wasm.ContractModerationEntriesQuery`](TYPE_REFERENCE.md#type-contractmoderationentriesquery)
  - `contractId`: `IdentifierLike` (required)
    - The moderated contract.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `list`: `ContractModerationListKind` (required)
    - The list to read; the contract must keep it.
  - Type declarations: [`ContractModerationListKind`](TYPE_REFERENCE.md#type-contractmoderationlistkind)
  - `startAfter`: `IdentifierLike` (optional)
    - Continue after this identity; omit for the first page. Use the page's `nextStartAfter`.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `limit`: `number` (optional)
    - Maximum number of entries to return, 1 to 100.

Returns:

- `Promise<wasm.ContractModerationEntriesPage>`
  - Type declarations: [`wasm.ContractModerationEntriesPage`](TYPE_REFERENCE.md#type-contractmoderationentriespage)

Example:
```javascript
const result = await sdk.contracts.moderationEntries({
    contractId: 'xYdwEvUCcKiPfhZMpjvUptReYR34DDgGNP9Ti4AFtHq',
    list: 'banlist',
    limit: 10
});
```

**Get Document Removals** - `contracts.documentRemovals`
*List the records of documents a contract's moderators removed from a document type.*

Signature: `documentRemovals(query: wasm.ContractDocumentRemovalsQuery): Promise<wasm.ContractDocumentRemovalsPage>`

Parameters:
- `query`: `wasm.ContractDocumentRemovalsQuery` (required)
  - Type declarations: [`wasm.ContractDocumentRemovalsQuery`](TYPE_REFERENCE.md#type-contractdocumentremovalsquery)
  - `contractId`: `IdentifierLike` (required)
    - The moderated contract.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `documentTypeName`: `string` (required)
    - The document type; it must set `moderatorAbilities.delete` and not
`moderatorAbilities.deleteKeepsRecord: false`, as no other keeps records.
  - `documentIds`: `IdentifierLike[]` (optional)
    - Read the records of these documents alone, 1 to 100 distinct ids. A document with no
record is left out of the answer. Refused beside `startAfter` or `limit`.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `startAfter`: `IdentifierLike` (optional)
    - Continue after this document; omit for the first page. Use the page's `nextStartAfter`.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `limit`: `number` (optional)
    - Maximum number of records to return, 1 to 100.

Returns:

- `Promise<wasm.ContractDocumentRemovalsPage>`
  - Type declarations: [`wasm.ContractDocumentRemovalsPage`](TYPE_REFERENCE.md#type-contractdocumentremovalspage)

Example:
```javascript
const result = await sdk.contracts.documentRemovals({
    contractId: 'DUQpJN25coBYRiH9f1eX3BRKq4tdFEAijeuYjwVcF5HD',
    documentTypeName: 'post',
    limit: 10
});
```

**Get Moderation Team Actions** - `contracts.teamActions`
*List the active or closed actions an elected moderation team proposed for a contract, with their approval counts.*

Signature: `teamActions(query: wasm.ContractTeamActionsQuery): Promise<wasm.ContractTeamActionsPage>`

Parameters:
- `query`: `wasm.ContractTeamActionsQuery` (required)
  - Type declarations: [`wasm.ContractTeamActionsQuery`](TYPE_REFERENCE.md#type-contractteamactionsquery)
  - `contractId`: `IdentifierLike` (required)
    - The elected contract.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `status`: `ContractTeamActionStatus` (required)
    - Which actions to read: those still gathering approvals, or those that ran.
  - Type declarations: [`ContractTeamActionStatus`](TYPE_REFERENCE.md#type-contractteamactionstatus)
  - `startAtActionId`: `IdentifierLike` (optional)
    - Start the page at this action; omit for the first page. Use the page's
`nextStartAtActionId`.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `startAtActionIdIncluded`: `boolean` (optional)
    - Whether the page includes the `startAtActionId` action itself. Refused without
`startAtActionId`.
  - `limit`: `number | bigint` (optional)
    - Maximum number of actions to return, 1 to 100.

Returns:

- `Promise<wasm.ContractTeamActionsPage>`
  - Type declarations: [`wasm.ContractTeamActionsPage`](TYPE_REFERENCE.md#type-contractteamactionspage)

Example:
```javascript
const result = await sdk.contracts.teamActions({
    contractId: 'DUQpJN25coBYRiH9f1eX3BRKq4tdFEAijeuYjwVcF5HD',
    status: 'closed',
    limit: 10
});
```

**Get Moderation Team Action Signers** - `contracts.teamActionSigners`
*List the moderators who signed (approved) a moderation team action.*

Signature: `teamActionSigners(query: wasm.ContractTeamActionSignersQuery): Promise<wasm.ContractTeamActionSigners>`

Parameters:
- `query`: `wasm.ContractTeamActionSignersQuery` (required)
  - Type declarations: [`wasm.ContractTeamActionSignersQuery`](TYPE_REFERENCE.md#type-contractteamactionsignersquery)
  - `contractId`: `IdentifierLike` (required)
    - The elected contract.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `status`: `ContractTeamActionStatus` (required)
    - Whether the action is active or closed.
  - Type declarations: [`ContractTeamActionStatus`](TYPE_REFERENCE.md#type-contractteamactionstatus)
  - `actionId`: `IdentifierLike` (required)
    - The action.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.ContractTeamActionSigners>`
  - Type declarations: [`wasm.ContractTeamActionSigners`](TYPE_REFERENCE.md#type-contractteamactionsigners)

Example:
```javascript
const result = await sdk.contracts.teamActionSigners({
    contractId: 'DUQpJN25coBYRiH9f1eX3BRKq4tdFEAijeuYjwVcF5HD',
    status: 'closed',
    actionId: 'EQvrjC4rhCbjLnm6dVisYZQeLti31dC8Tu2ZfndZxgx6'
});
```

**Get Moderation Action Counts** - `contracts.moderationActionCounts`
*Fetch how many moderation actions each elected moderator of a contract has taken.*

Signature: `moderationActionCounts(contractId: wasm.IdentifierLike): Promise<wasm.ContractModerationActionCounts>`

Parameters:
- `contractId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.ContractModerationActionCounts>`
  - Type declarations: [`wasm.ContractModerationActionCounts`](TYPE_REFERENCE.md#type-contractmoderationactioncounts)

Example:
```javascript
// The contract must be moderated by an elected team.
const result = await sdk.contracts.moderationActionCounts('2t8D4GKrixvbqCxRBLovAY8V64T4u4qgseTykM1pu7Pp');
```

**Get Contract Fee Pots** - `contracts.feePots`
*Fetch the owner and moderator fee pots of a contract (credits accrued and the last claim).*

Signature: `feePots(contractId: wasm.IdentifierLike): Promise<wasm.ContractFeePots>`

Parameters:
- `contractId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.ContractFeePots>`
  - Type declarations: [`wasm.ContractFeePots`](TYPE_REFERENCE.md#type-contractfeepots)

Example:
```javascript
const result = await sdk.contracts.feePots('9Z5W23rzbMdwPBEn9e5pKKz6rmRVAkoCYDTWaqzLpWqS');
```

#### Decision Proposals

**Get Decision Proposal** - `decisionProposals.get`
*Fetch a yes/no decision proposal document by its ID.*

Signature: `get(proposalId: wasm.IdentifierLike): Promise<wasm.Document | undefined>`

Parameters:
- `proposalId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.Document | undefined>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
const result = await sdk.decisionProposals.get('EtVXH6bwz4ChrkAzo6VoQsUdGruLYkVuL2iPB4em91vW');
```

**Get Decision Proposals By End Date** - `decisionProposals.byEndDate`
*List yes/no decision proposals ordered by end date, optionally within a time window.*

Signature: `byEndDate(query?: wasm.DecisionProposalsByEndDateQuery): Promise<Map<string, wasm.Document | undefined>>`

Parameters:
- `query`: `wasm.DecisionProposalsByEndDateQuery` (optional)
  - Type declarations: [`wasm.DecisionProposalsByEndDateQuery`](TYPE_REFERENCE.md#type-decisionproposalsbyenddatequery)
  - `endDateFrom`: `bigint | number` (optional)
    - The earliest end date listed, included. The current time lists the open proposals.
Omit it for no lower bound.
  - `endDateTo`: `bigint | number` (optional)
    - The end date the listing stops before. Omit it for no upper bound.
  - `startAfter`: `IdentifierLike` (optional)
    - Continue after this proposal; omit for the first page.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `limit`: `number` (optional)
    - Maximum number of proposals to return, 1 to 100.

Returns:

- `Promise<Map<string, wasm.Document | undefined>>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
// Proposals still open: end date from now onwards.
const result = await sdk.decisionProposals.byEndDate({ endDateFrom: Date.now(), limit: 10 });
```

**Get Decision Proposals By Owner** - `decisionProposals.byOwner`
*List the yes/no decision proposals created by an identity.*

Signature: `byOwner(query: wasm.DecisionProposalsByOwnerQuery): Promise<Map<string, wasm.Document | undefined>>`

Parameters:
- `query`: `wasm.DecisionProposalsByOwnerQuery` (required)
  - Type declarations: [`wasm.DecisionProposalsByOwnerQuery`](TYPE_REFERENCE.md#type-decisionproposalsbyownerquery)
  - `ownerId`: `IdentifierLike` (required)
    - The proposer.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `startAfter`: `IdentifierLike` (optional)
    - Continue after this proposal; omit for the first page.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `limit`: `number` (optional)
    - Maximum number of proposals to return, 1 to 100.

Returns:

- `Promise<Map<string, wasm.Document | undefined>>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
const result = await sdk.decisionProposals.byOwner({ ownerId: '2esYu1iWUUyF9cCidBBWDUYqpLBsw5afyJUKjATjLGkf', limit: 10 });
```

**Get Decision Proposals** - `decisionProposals.byCreatedAt`
*List yes/no decision proposals, newest first.*

Signature: `byCreatedAt(query?: wasm.DecisionProposalsPageQuery): Promise<Map<string, wasm.Document | undefined>>`

Parameters:
- `query`: `wasm.DecisionProposalsPageQuery` (optional)
  - Type declarations: [`wasm.DecisionProposalsPageQuery`](TYPE_REFERENCE.md#type-decisionproposalspagequery)
  - `startAfter`: `IdentifierLike` (optional)
    - Continue after this proposal; omit for the first page.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `limit`: `number` (optional)
    - Maximum number of proposals to return, 1 to 100.

Returns:

- `Promise<Map<string, wasm.Document | undefined>>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
const result = await sdk.decisionProposals.byCreatedAt({ limit: 10 });
```

**Get Decision Proposal Poll State** - `decisionProposals.pollState`
*Fetch the vote tally, status and result of a yes/no decision proposal's poll.*

Signature: `pollState(proposalId: wasm.IdentifierLike): Promise<wasm.YesNoVotePollState | undefined>`

Parameters:
- `proposalId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.YesNoVotePollState | undefined>`
  - Type declarations: [`wasm.YesNoVotePollState`](TYPE_REFERENCE.md#type-yesnovotepollstate)

Example:
```javascript
const result = await sdk.decisionProposals.pollState('EtVXH6bwz4ChrkAzo6VoQsUdGruLYkVuL2iPB4em91vW');
```

**Get Masternode Decision Proposal Vote** - `decisionProposals.masternodeVote`
*Fetch a masternode's vote on a yes/no decision proposal (empty if it has not voted).*

Signature: `masternodeVote(proTxHash: wasm.IdentifierLike, proposalId: wasm.IdentifierLike): Promise<wasm.MasternodeYesNoVote | undefined>`

Parameters:
- `proTxHash`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

- `proposalId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.MasternodeYesNoVote | undefined>`
  - Type declarations: [`wasm.MasternodeYesNoVote`](TYPE_REFERENCE.md#type-masternodeyesnovote)

Example:
```javascript
// undefined when the masternode has not voted.
const result = await sdk.decisionProposals.masternodeVote(
    '143dcd6a6b7684fde01e88a10e5d65de9a29244c5ecd586d14a342657025f113',
    'EtVXH6bwz4ChrkAzo6VoQsUdGruLYkVuL2iPB4em91vW'
);
```

**Get Multiple-Choice Proposal** - `decisionProposals.multipleChoice.get`
*Fetch a multiple-choice decision proposal document by its ID.*

Signature: `get(proposalId: wasm.IdentifierLike): Promise<wasm.Document | undefined>`

Parameters:
- `proposalId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.Document | undefined>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
const result = await sdk.decisionProposals.multipleChoice.get('9TLMC1UoUWvC7kEYhDaGtwgXprQQffyx5Gqw654dfEVy');
```

**Get Multiple-Choice Proposals By Owner** - `decisionProposals.multipleChoice.byOwner`
*List the multiple-choice decision proposals created by an identity.*

Signature: `byOwner(query: wasm.DecisionProposalsByOwnerQuery): Promise<Map<string, wasm.Document | undefined>>`

Parameters:
- `query`: `wasm.DecisionProposalsByOwnerQuery` (required)
  - Type declarations: [`wasm.DecisionProposalsByOwnerQuery`](TYPE_REFERENCE.md#type-decisionproposalsbyownerquery)
  - `ownerId`: `IdentifierLike` (required)
    - The proposer.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `startAfter`: `IdentifierLike` (optional)
    - Continue after this proposal; omit for the first page.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `limit`: `number` (optional)
    - Maximum number of proposals to return, 1 to 100.

Returns:

- `Promise<Map<string, wasm.Document | undefined>>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
const result = await sdk.decisionProposals.multipleChoice.byOwner({
    ownerId: 'HTaFBYvWRR7mMmBktgsAWsuwsZircUKJk75XrDXRV9aJ',
    limit: 10
});
```

**Get Multiple-Choice Proposals** - `decisionProposals.multipleChoice.byCreatedAt`
*List multiple-choice decision proposals, newest first.*

Signature: `byCreatedAt(query?: wasm.DecisionProposalsPageQuery): Promise<Map<string, wasm.Document | undefined>>`

Parameters:
- `query`: `wasm.DecisionProposalsPageQuery` (optional)
  - Type declarations: [`wasm.DecisionProposalsPageQuery`](TYPE_REFERENCE.md#type-decisionproposalspagequery)
  - `startAfter`: `IdentifierLike` (optional)
    - Continue after this proposal; omit for the first page.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `limit`: `number` (optional)
    - Maximum number of proposals to return, 1 to 100.

Returns:

- `Promise<Map<string, wasm.Document | undefined>>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
const result = await sdk.decisionProposals.multipleChoice.byCreatedAt({ limit: 10 });
```

**Get Multiple-Choice Proposal Vote Poll** - `decisionProposals.multipleChoice.votePoll`
*Derive the contested-resource VotePoll of a multiple-choice proposal's choices (computed locally, no network call). Use it with the contested resource queries.*

Signature: `votePoll(proposalId: wasm.IdentifierLike): Promise<wasm.VotePoll>`

Parameters:
- `proposalId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.VotePoll>`
  - Type declarations: [`wasm.VotePoll`](TYPE_REFERENCE.md#type-votepoll)

Example:
```javascript
// Derived locally; feed it to the contested resource queries.
const result = await sdk.decisionProposals.multipleChoice.votePoll('9TLMC1UoUWvC7kEYhDaGtwgXprQQffyx5Gqw654dfEVy');
```

**Get Multiple-Choice Proposal Vote State** - `decisionProposals.multipleChoice.voteState`
*Fetch the per-choice vote tallies of a multiple-choice proposal and, once finished, the kept choice.*

Signature: `voteState(proposalId: wasm.IdentifierLike): Promise<wasm.MultipleChoiceProposalVote>`

Parameters:
- `proposalId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.MultipleChoiceProposalVote>`
  - Type declarations: [`wasm.MultipleChoiceProposalVote`](TYPE_REFERENCE.md#type-multiplechoiceproposalvote)

Example:
```javascript
const result = await sdk.decisionProposals.multipleChoice.voteState('9TLMC1UoUWvC7kEYhDaGtwgXprQQffyx5Gqw654dfEVy');
```

**Get Multiple-Choice Proposal Kept Choice** - `decisionProposals.multipleChoice.keptChoice`
*Fetch the winning (kept) choice document of a finished multiple-choice proposal.*

Signature: `keptChoice(proposalId: wasm.IdentifierLike): Promise<wasm.Document | undefined>`

Parameters:
- `proposalId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.Document | undefined>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
const result = await sdk.decisionProposals.multipleChoice.keptChoice('9TLMC1UoUWvC7kEYhDaGtwgXprQQffyx5Gqw654dfEVy');
```

**Get Masternode Multiple-Choice Vote** - `decisionProposals.multipleChoice.masternodeVote`
*Fetch a masternode's vote on a multiple-choice proposal (empty if it has not voted).*

Signature: `masternodeVote(proTxHash: wasm.IdentifierLike, proposalId: wasm.IdentifierLike): Promise<wasm.MasternodeMultipleChoiceVote | undefined>`

Parameters:
- `proTxHash`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

- `proposalId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.MasternodeMultipleChoiceVote | undefined>`
  - Type declarations: [`wasm.MasternodeMultipleChoiceVote`](TYPE_REFERENCE.md#type-masternodemultiplechoicevote)

Example:
```javascript
// undefined when the masternode has not voted.
const result = await sdk.decisionProposals.multipleChoice.masternodeVote(
    '143dcd6a6b7684fde01e88a10e5d65de9a29244c5ecd586d14a342657025f113',
    '9TLMC1UoUWvC7kEYhDaGtwgXprQQffyx5Gqw654dfEVy'
);
```

#### Moderation Charters

**Get Seated Charter** - `moderationCharters.seatedCharter`
*Fetch the elected charter currently seated as a contract's moderation team.*

Signature: `seatedCharter(targetContractId: wasm.IdentifierLike): Promise<wasm.Document | undefined>`

Parameters:
- `targetContractId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.Document | undefined>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
const result = await sdk.moderationCharters.seatedCharter('2t8D4GKrixvbqCxRBLovAY8V64T4u4qgseTykM1pu7Pp');
```

**Get Submitted Charter** - `moderationCharters.submittedCharter`
*Fetch a submitted moderation charter document by its ID.*

Signature: `submittedCharter(submittedCharterId: wasm.IdentifierLike): Promise<wasm.Document | undefined>`

Parameters:
- `submittedCharterId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.Document | undefined>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
const result = await sdk.moderationCharters.submittedCharter('r8fQCVxZjfja9RAYbYWekmjdcvQkXNkoXkA3pjEDtHn');
```

**Get Moderation Team** - `moderationCharters.team`
*Fetch a contract's seated moderation team: leader, members and the charters behind it.*

Signature: `team(targetContractId: wasm.IdentifierLike): Promise<wasm.ModerationTeam | undefined>`

Parameters:
- `targetContractId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.ModerationTeam | undefined>`
  - Type declarations: [`wasm.ModerationTeam`](TYPE_REFERENCE.md#type-moderationteam)

Example:
```javascript
const team = await sdk.moderationCharters.team('2t8D4GKrixvbqCxRBLovAY8V64T4u4qgseTykM1pu7Pp')
return team && {
    leaderId: team.leaderId.toString(),
    members: team.members.map((id) => id.toString()),
    electedMembers: team.electedMembers.map((id) => id.toString()),
    electedCharterId: team.electedCharterId.toString(),
    submittedCharterId: team.submittedCharterId.toString()
};
```

**Get Submitted Charters** - `moderationCharters.submittedCharters`
*List the moderation charters submitted for a contract.*

Signature: `submittedCharters(query: wasm.ModerationSubmittedChartersQuery): Promise<Map<string, wasm.Document | undefined>>`

Parameters:
- `query`: `wasm.ModerationSubmittedChartersQuery` (required)
  - Type declarations: [`wasm.ModerationSubmittedChartersQuery`](TYPE_REFERENCE.md#type-moderationsubmittedchartersquery)
  - `targetContractId`: `IdentifierLike` (required)
    - The contract the proposals are for.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `startAfter`: `IdentifierLike` (optional)
    - Continue after this proposal; omit for the first page.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `limit`: `number` (optional)
    - Maximum number of proposals to return, 1 to 100.

Returns:

- `Promise<Map<string, wasm.Document | undefined>>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
const result = await sdk.moderationCharters.submittedCharters({
    targetContractId: '2t8D4GKrixvbqCxRBLovAY8V64T4u4qgseTykM1pu7Pp',
    limit: 10
});
```

**Get Join Requests** - `moderationCharters.joinRequests`
*List the requests to join a submitted moderation charter.*

Signature: `joinRequests(query: wasm.ModerationJoinRequestsQuery): Promise<Map<string, wasm.Document | undefined>>`

Parameters:
- `query`: `wasm.ModerationJoinRequestsQuery` (required)
  - Type declarations: [`wasm.ModerationJoinRequestsQuery`](TYPE_REFERENCE.md#type-moderationjoinrequestsquery)
  - `submittedCharterId`: `IdentifierLike` (required)
    - The proposal, a `submittedCharter` document.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `startAfter`: `IdentifierLike` (optional)
    - Continue after this join request; omit for the first page.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `limit`: `number` (optional)
    - Maximum number of join requests to return, 1 to 100.

Returns:

- `Promise<Map<string, wasm.Document | undefined>>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
const result = await sdk.moderationCharters.joinRequests({
    submittedCharterId: 'r8fQCVxZjfja9RAYbYWekmjdcvQkXNkoXkA3pjEDtHn',
    limit: 10
});
```

**Get Pending Resignation Requests** - `moderationCharters.pendingResignationRequests`
*List the pending resignation requests of a seated (elected) charter.*

Signature: `pendingResignationRequests(electedCharterId: wasm.IdentifierLike): Promise<wasm.Document[]>`

Parameters:
- `electedCharterId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

Returns:

- `Promise<wasm.Document[]>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
const result = await sdk.moderationCharters.pendingResignationRequests('8aAqmttkkZQbsGvofp3JPWAntnXNvHMY8DJemZAcU9Um');
```

#### Private Documents

**Seal Private Contact Request** - `privateDocuments.sealContactRequest`
*Seal a DashPay private contact request entry that only the recipient can open, signed with one of the sender's HIGH or CRITICAL authentication keys. Nothing is broadcast; appending the entry is paid from the shielded pool and is not supported here.*

Signature: `sealContactRequest(options: wasm.SealPrivateContactRequestOptions): Promise<Uint8Array>`

Parameters:
- `options`: `wasm.SealPrivateContactRequestOptions` (required)
  - Type declarations: [`wasm.SealPrivateContactRequestOptions`](TYPE_REFERENCE.md#type-sealprivatecontactrequestoptions)
  - `senderIdentity`: `Identity` (required)
    - The sending identity.
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `senderEncryptionKeyId`: `number` (required)
    - The id of its enabled ECDSA_SECP256K1 ENCRYPTION key, which the entry names: the pair's
shared key and the sender's outgoing viewing key are derived from it.
  - `senderEncryptionPrivateKey`: `PrivateKey` (required)
    - That key's private key.
  - Type declarations: [`PrivateKey`](TYPE_REFERENCE.md#type-privatekey)
  - `signer`: `IdentitySigner` (required)
    - The signer the sender signs its transitions with. It signs the request with the first of
the sender's enabled AUTHENTICATION keys at HIGH or CRITICAL that it holds.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `recipientIdentity`: `Identity` (required)
    - The recipient identity.
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `recipientKeyId`: `number` (required)
    - The id of its enabled ECDSA_SECP256K1 DECRYPTION or ENCRYPTION key to seal to.
  - `request`: `PrivateContactRequestFields` (required)
  - Type declarations: [`PrivateContactRequestFields`](TYPE_REFERENCE.md#type-privatecontactrequestfields)

Returns:

- `Promise<Uint8Array>`

Example:
```javascript
import { IdentitySigner, PrivateKey } from '@dashevo/evo-sdk';
const signer = new IdentitySigner();
signer.addKeyFromWif(signingPrivateKeyWif);
const entry = await sdk.privateDocuments.sealContactRequest({
  senderIdentity,
  senderEncryptionKeyId: 2,
  senderEncryptionPrivateKey: PrivateKey.fromWIF(senderEncryptionPrivateKeyWif),
  signer,
  recipientIdentity,
  recipientKeyId: 1,
  request: { accountReference: 0, extendedPublicKey },
});
```

**Scan Private Contact Requests** - `privateDocuments.scanContactRequests`
*Read one page of DashPay's private contact request store from a position and return the requests addressed to, or sent by, the given identities. Requests are verified but nothing is broadcast. With no keys the scan only reports the page position and count. Note: the node serving the scan can see which identities are looked up.*

Signature: `scanContactRequests(options: wasm.ScanPrivateContactRequestsOptions): Promise<wasm.PrivateContactRequestScanResult>`

Parameters:
- `options`: `wasm.ScanPrivateContactRequestsOptions` (required)
  - Type declarations: [`wasm.ScanPrivateContactRequestsOptions`](TYPE_REFERENCE.md#type-scanprivatecontactrequestsoptions)
  - `startPosition`: `bigint | number` (required)
    - The position to read from: 0, then the `nextPosition` of the previous scan.
  - `recipients`: `PrivateContactRequestScanRecipient[]` (optional)
  - Type declarations: [`PrivateContactRequestScanRecipient`](TYPE_REFERENCE.md#type-privatecontactrequestscanrecipient)
  - `senders`: `PrivateContactRequestScanSender[]` (optional)
  - Type declarations: [`PrivateContactRequestScanSender`](TYPE_REFERENCE.md#type-privatecontactrequestscansender)

Returns:

- `Promise<wasm.PrivateContactRequestScanResult>`
  - Type declarations: [`wasm.PrivateContactRequestScanResult`](TYPE_REFERENCE.md#type-privatecontactrequestscanresult)

Example:
```javascript
const page = await sdk.privateDocuments.scanContactRequests({ startPosition: 0n });
console.log(page.totalCount, page.nextPosition, page.isComplete);
```

**Get Private Document Entries** - `privateDocuments.entries`
*Fetch the encrypted entries of a private document type from a position onwards. Entry data is shown as hex.*

Signature: `entries(dataContractId: wasm.IdentifierLike, documentTypeName: string, startPosition: bigint): Promise<wasm.PrivateDocumentEntriesPage>`

Parameters:
- `dataContractId`: `wasm.IdentifierLike` (required)
  - Type declarations: [`wasm.IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)

- `documentTypeName`: `string` (required)

- `startPosition`: `bigint` (required)

Returns:

- `Promise<wasm.PrivateDocumentEntriesPage>`
  - Type declarations: [`wasm.PrivateDocumentEntriesPage`](TYPE_REFERENCE.md#type-privatedocumententriespage)

Example:
```javascript
// startPosition is a bigint; each entry's data is encrypted bytes (shown as hex).
const page = await sdk.privateDocuments.entries(
    'Bwr4WHCPz5rFVAD87RqTs3izo4zpzwsEdKPWUT1NS1C7',
    'privateContactRequest',
    0n
)
const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
return { ...page, entries: page.entries.map((entry) => ({ ...entry, data: toHex(entry.data) })) };
```

## State Transition Operations

### Pattern
State transition signatures and option objects below are generated from the installed SDK declarations. Example variables such as identities, keys, signers, and contracts are prerequisites prepared by the caller:
```javascript
const result = await sdk.<namespace>.<transition>(options);
```

### Available State Transitions
#### Identity Transitions

**Identity Create** - `identities.create`
*Create a new identity with initial credits*

Signature: `create(options: wasm.IdentityCreateOptions): Promise<void>`

Parameters:
- `options`: `wasm.IdentityCreateOptions` (required)
  - Type declarations: [`wasm.IdentityCreateOptions`](TYPE_REFERENCE.md#type-identitycreateoptions)
  - `identity`: `Identity` (required)
    - The identity to create (with public keys set up).
Use Identity.create() to build the identity structure first.
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `assetLockProof`: `AssetLockProof` (required)
    - Asset lock proof from the Core chain.
Use AssetLockProof.createInstantAssetLockProof() or AssetLockProof.createChainAssetLockProof().
  - Type declarations: [`AssetLockProof`](TYPE_REFERENCE.md#type-assetlockproof)
  - `assetLockPrivateKey`: `PrivateKey` (required)
    - Private key for signing the asset lock proof.
This is the private key that controls the asset lock output.
  - Type declarations: [`PrivateKey`](TYPE_REFERENCE.md#type-privatekey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing private keys for the identity's public keys.
Use IdentitySigner to add keys for signing identity key proofs.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<void>`

Example:
```javascript
import { AssetLockProof, Identity, IdentityPublicKeyInCreation, IdentitySigner, KeyType, PrivateKey, Purpose, SecurityLevel } from '@dashevo/evo-sdk';
const assetLockProof = AssetLockProof.fromHex(assetLockProofHex);
const assetLockPrivateKey = PrivateKey.fromWIF(assetLockPrivateKeyWif);
const identityPrivateKey = PrivateKey.fromWIF(identityPrivateKeyWif);
const identity = new Identity(assetLockProof.createIdentityId());
const masterKey = new IdentityPublicKeyInCreation({ keyId: 0, purpose: Purpose.AUTHENTICATION, securityLevel: SecurityLevel.MASTER, keyType: KeyType.ECDSA_SECP256K1, data: identityPrivateKey.getPublicKey().toBytes() }).toIdentityPublicKey();
identity.addPublicKey(masterKey);
const signer = new IdentitySigner();
signer.addKey(identityPrivateKey);
await sdk.identities.create({ identity, assetLockProof, assetLockPrivateKey, signer });
```

**Identity Top Up** - `identities.topUp`
*Add credits to an existing identity*

Signature: `topUp(options: wasm.IdentityTopUpOptions): Promise<bigint>`

Parameters:
- `options`: `wasm.IdentityTopUpOptions` (required)
  - Type declarations: [`wasm.IdentityTopUpOptions`](TYPE_REFERENCE.md#type-identitytopupoptions)
  - `identity`: `Identity` (required)
    - The identity to top up.
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `assetLockProof`: `AssetLockProof` (required)
    - Asset lock proof from the Core chain.
Use AssetLockProof.createInstantAssetLockProof() or AssetLockProof.createChainAssetLockProof().
  - Type declarations: [`AssetLockProof`](TYPE_REFERENCE.md#type-assetlockproof)
  - `assetLockPrivateKey`: `PrivateKey` (required)
    - Private key for signing the asset lock proof.
This is the private key that controls the asset lock output.
  - Type declarations: [`PrivateKey`](TYPE_REFERENCE.md#type-privatekey)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<bigint>`

Example:
```javascript
import { AssetLockProof, PrivateKey } from '@dashevo/evo-sdk';
const identity = await sdk.identities.fetch(identityId);
if (!identity) throw new Error('Identity not found');
const assetLockProof = AssetLockProof.fromHex(assetLockProofHex);
const assetLockPrivateKey = PrivateKey.fromWIF(assetLockPrivateKeyWif);
await sdk.identities.topUp({ identity, assetLockProof, assetLockPrivateKey });
```

**Identity Update** - `identities.update`
*Update identity keys (add or disable)*

Signature: `update(options: wasm.IdentityUpdateOptions): Promise<void>`

Parameters:
- `options`: `wasm.IdentityUpdateOptions` (required)
  - Type declarations: [`wasm.IdentityUpdateOptions`](TYPE_REFERENCE.md#type-identityupdateoptions)
  - `identity`: `Identity` (required)
    - The identity to update.
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `addPublicKeys`: `IdentityPublicKeyInCreation[]` (optional)
    - Array of public keys to add to the identity.
Use IdentityPublicKeyInCreation to create new keys. A key built with `totalBudget` or
`expiresAt` is registered with those limits (protocol version 14); the signer must hold
its private key as well as the master key, since a new key signs its own registration.
  - Type declarations: [`IdentityPublicKeyInCreation`](TYPE_REFERENCE.md#type-identitypublickeyincreation)
  - `disablePublicKeys`: `number[]` (optional)
    - Array of key IDs to disable.
Cannot disable master, critical auth, or transfer keys.
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key for the identity's master key.
Use IdentitySigner to add the master key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<void>`

Example:
```javascript
import { IdentityPublicKeyInCreation, IdentitySigner, PrivateKey } from '@dashevo/evo-sdk';
const identity = await sdk.identities.fetch(identityId);
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);
const newKey = PrivateKey.fromWIF(newKeyWif);
if (newKey.getPublicKey().toBytes().length !== 33) throw new Error('Use a compressed WIF');
signer.addKey(newKey); // ECDSA_SECP256K1 keys sign their own registration
// Platform assigns new key IDs in order after the identity's highest key ID.
const keyId = Math.max(0, ...identity.publicKeys.map(key => key.keyId)) + 1;
const addPublicKeys = [new IdentityPublicKeyInCreation({
  keyId,
  purpose: 'AUTHENTICATION',
  securityLevel: 'HIGH',
  keyType: 'ECDSA_SECP256K1',
  data: newKey.getPublicKey().toBytes(),
  totalBudget: BigInt(totalBudget),
})];
await sdk.identities.update({ identity, addPublicKeys, signer });
```

**Identity Credit Transfer** - `identities.creditTransfer`
*Transfer credits between identities*

Signature: `creditTransfer(options: wasm.IdentityCreditTransferOptions): Promise<wasm.IdentityCreditTransferResult>`

Parameters:
- `options`: `wasm.IdentityCreditTransferOptions` (required)
  - Type declarations: [`wasm.IdentityCreditTransferOptions`](TYPE_REFERENCE.md#type-identitycredittransferoptions)
  - `identity`: `Identity` (required)
    - The sender identity.
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `recipientId`: `IdentifierLike` (required)
    - The identity ID of the recipient.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `amount`: `bigint` (required)
    - The amount of credits to transfer.
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key for the sender's transfer key.
Use IdentitySigner to add the transfer key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `signingKey`: `IdentityPublicKey` (optional)
    - Optional identity public key to use for signing.
If not provided, auto-selects an available transfer key.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.IdentityCreditTransferResult>`
  - Type declarations: [`wasm.IdentityCreditTransferResult`](TYPE_REFERENCE.md#type-identitycredittransferresult)

Example:
```javascript
import { IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch("<identityId>");
if (!identity) throw new Error('Identity not found');
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

await sdk.identities.creditTransfer({
  identity,
  recipientId: "<recipientId>",
  amount: BigInt("<amount>"),
  signer,
});
```

**Identity Credit Withdrawal** - `identities.creditWithdrawal`
*Withdraw credits from identity to Dash address*

Signature: `creditWithdrawal(options: wasm.IdentityCreditWithdrawalOptions): Promise<bigint>`

Parameters:
- `options`: `wasm.IdentityCreditWithdrawalOptions` (required)
  - Type declarations: [`wasm.IdentityCreditWithdrawalOptions`](TYPE_REFERENCE.md#type-identitycreditwithdrawaloptions)
  - `identity`: `Identity` (required)
    - The identity to withdraw from.
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `amount`: `bigint` (required)
    - The amount of credits to withdraw.
  - `toAddress`: `string` (optional)
    - Optional Dash address to send the withdrawn credits to.
  - `coreFeePerByte`: `number` (optional)
    - Core (L1) fee per byte for the withdrawal transaction.
This determines the mining fee for the Core blockchain transaction.
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key for the identity's transfer/owner key.
Use IdentitySigner to add the key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `signingKey`: `IdentityPublicKey` (optional)
    - Optional identity public key to use for signing.
If not provided, auto-selects a matching transfer or owner key.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<bigint>`

Example:
```javascript
import { IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch("<identityId>");
if (!identity) throw new Error('Identity not found');
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

await sdk.identities.creditWithdrawal({
  identity,
  amount: BigInt("<amount>"),
  toAddress: "<toAddress>",
  coreFeePerByte: <coreFeePerByte>,
  signer,
});
```

**Identity Update Key Limits** - `identities.updateKeyLimits`
*Raise an existing authentication key’s spending budget or extend its expiry. Sign with the identity’s MASTER key or an unlimited, unbounded CRITICAL authentication key. Requires protocol 14.*

Signature: `updateKeyLimits(options: wasm.IdentityKeyLimitsUpdateOptions): Promise<wasm.IdentityPublicKey>`

Parameters:
- `options`: `wasm.IdentityKeyLimitsUpdateOptions` (required)
  - Type declarations: [`wasm.IdentityKeyLimitsUpdateOptions`](TYPE_REFERENCE.md#type-identitykeylimitsupdateoptions)
  - `identity`: `Identity` (required)
    - The identity holding the key: the new total is computed from the key as it holds it
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `keyId`: `number` (required)
    - The key whose limits are raised
  - `addBudget`: `bigint` (optional)
    - Credits added to the key's total budget, and to what is left of it
  - `expiresAt`: `bigint` (optional)
    - The new expiry of the key in milliseconds, later than its current one
  - `signer`: `IdentitySigner` (required)
    - Signer holding a MASTER key, or a CRITICAL authentication key without limits and without contract bounds, of the identity
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional broadcast settings
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.IdentityPublicKey>`
  - Type declarations: [`wasm.IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)

Example:
```javascript
const result = await sdk.identities.updateKeyLimits({ identity, keyId, addBudget: BigInt(addBudget), signer });
```

#### Data Contract Transitions

**Data Contract Create** - `contracts.publish`
*Create a new data contract*

Signature: `publish(options: wasm.ContractPublishOptions): Promise<wasm.DataContract>`

Parameters:
- `options`: `wasm.ContractPublishOptions` (required)
  - Type declarations: [`wasm.ContractPublishOptions`](TYPE_REFERENCE.md#type-contractpublishoptions)
  - `dataContract`: `DataContract` (required)
    - The data contract to create.
Use `new DataContract(...)` or `DataContract.fromJSON(...)` to construct it.
  - Type declarations: [`DataContract`](TYPE_REFERENCE.md#type-datacontract)
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
Get this from the owner identity's public keys.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key that corresponds to the identity key.
Use IdentitySigner to add the private key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.DataContract>`
  - Type declarations: [`wasm.DataContract`](TYPE_REFERENCE.md#type-datacontract)

Example:
```javascript
import { DataContract, IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch("<ownerId>");
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(keyId);
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

const identityNonce = (await sdk.identities.nonce(identity.id)) + 1n;
const dataContract = new DataContract({ ownerId: identity.id, identityNonce, schemas, tokens, fullValidation: false });

await sdk.contracts.publish({ dataContract, identityKey, signer });
```

**Data Contract Update** - `contracts.update`
*Add document types, groups, or tokens to an existing data contract*

Signature: `update(options: wasm.ContractUpdateOptions): Promise<void>`

Parameters:
- `options`: `wasm.ContractUpdateOptions` (required)
  - Type declarations: [`wasm.ContractUpdateOptions`](TYPE_REFERENCE.md#type-contractupdateoptions)
  - `dataContract`: `DataContract` (required)
    - The updated data contract.
Use the existing contract and modify it, or create a new one with
`DataContract.fromJSON(...)`. Version must be incremented.
  - Type declarations: [`DataContract`](TYPE_REFERENCE.md#type-datacontract)
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
Get this from the owner identity's public keys.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key that corresponds to the identity key.
Use IdentitySigner to add the private key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<void>`

Example:
```javascript
import { DataContract, IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch("<ownerId>");
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(keyId);
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

const dataContract = await sdk.contracts.fetch("<dataContractId>");
if (!dataContract) throw new Error('Data contract not found');
dataContract.version += 1;
dataContract.setSchemas({ ...dataContract.schemas, ...newDocumentSchemas }, undefined, false);

await sdk.contracts.update({ dataContract, identityKey, signer });
```

#### Document Transitions

**Document Create** - `documents.create`
*Create a new document*

Signature: `create(options: wasm.DocumentCreateOptions): Promise<wasm.Document>`

Parameters:
- `options`: `wasm.DocumentCreateOptions` (required)
  - Type declarations: [`wasm.DocumentCreateOptions`](TYPE_REFERENCE.md#type-documentcreateoptions)
  - `document`: `Document` (required)
    - The document to create.
Use `new Document(...)` or `Document.fromJSON(...)` to construct it.
Must include dataContractId, documentTypeName, ownerId, and entropy.
  - Type declarations: [`Document`](TYPE_REFERENCE.md#type-document)
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
Get this from the owner identity's public keys.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key that corresponds to the identity key.
Use IdentitySigner to add the private key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `tokenPaymentInfo`: `DocumentTokenPaymentInfo` (optional)
    - Optional token payment agreement for document types with tokenCost.create.
  - Type declarations: [`DocumentTokenPaymentInfo`](TYPE_REFERENCE.md#type-documenttokenpaymentinfo)
  - `contestFund`: `bigint` (optional)
    - The most, in credits, the document pays into the contest it joins when its
document type has a contested index. From protocol version 14 it is charged
the fund to join the contest, which doubles once the contest holds 250
contenders and again for every 50 more, and is refused, paid, when that is
more than this. The identity must hold what it states. Leave it out to state
the fund to join read just before the document is submitted. A document that
joins no contest ignores it.
  - `actionFeeAgreement`: `DocumentActionFeeAgreement` (optional)
    - The action fee the signer agrees to pay, as the contract shown to the user
declares it. Required when the document type's `actionFees` charge for this
action (protocol version 14+). `DocumentActionFeeAgreement.forDocumentTypeAction`
builds it from that contract.
  - Type declarations: [`DocumentActionFeeAgreement`](TYPE_REFERENCE.md#type-documentactionfeeagreement)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.Document>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
import { IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch("<ownerId>");
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(0);
if (!identityKey) throw new Error('Identity key not found');
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

import { Document } from '@dashevo/evo-sdk';
const document = new Document({ dataContractId: "<contractId>", documentTypeName: "<documentType>", ownerId: "<ownerId>", properties });

const confirmed = await sdk.documents.create({ document, identityKey, signer });
```

**Document Replace** - `documents.replace`
*Replace an existing document*

Signature: `replace(options: wasm.DocumentReplaceOptions): Promise<void>`

Parameters:
- `options`: `wasm.DocumentReplaceOptions` (required)
  - Type declarations: [`wasm.DocumentReplaceOptions`](TYPE_REFERENCE.md#type-documentreplaceoptions)
  - `document`: `Document` (required)
    - The document with updated data.
Must have the same ID as the existing document.

Its `revision` must be the revision this replace writes: the stored
revision + 1. The SDK sends the revision as given and does not increase
it, so increase it yourself: a document fetched from Platform carries the
stored revision. Passing the stored revision is refused with
"Document ... has invalid revision Some(n). The desired revision is n".
A document still at revision 1 is sent as a create instead: the create
derives a new document ID, so it can succeed and leave the original
unchanged.
  - Type declarations: [`Document`](TYPE_REFERENCE.md#type-document)
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
Get this from the owner identity's public keys.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key that corresponds to the identity key.
Use IdentitySigner to add the private key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `tokenPaymentInfo`: `DocumentTokenPaymentInfo` (optional)
    - Optional token payment agreement for document types with tokenCost.replace.
  - Type declarations: [`DocumentTokenPaymentInfo`](TYPE_REFERENCE.md#type-documenttokenpaymentinfo)
  - `actionFeeAgreement`: `DocumentActionFeeAgreement` (optional)
    - The action fee the signer agrees to pay, as the contract shown to the user
declares it. Required when the document type's `actionFees` charge for this
action (protocol version 14+). `DocumentActionFeeAgreement.forDocumentTypeAction`
builds it from that contract.
  - Type declarations: [`DocumentActionFeeAgreement`](TYPE_REFERENCE.md#type-documentactionfeeagreement)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<void>`

Example:
```javascript
import { IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch("<ownerId>");
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(0);
if (!identityKey) throw new Error('Identity key not found');
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

import { Document } from '@dashevo/evo-sdk';
const document = new Document({ dataContractId, documentTypeName, ownerId, properties, id: documentId, revision: Number(BigInt(revision) + 1n) });

await sdk.documents.replace({ document, identityKey, signer });
```

**Document Delete** - `documents.delete`
*Delete an existing document*

Signature: `delete(options: wasm.DocumentDeleteOptions): Promise<void>`

Parameters:
- `options`: `wasm.DocumentDeleteOptions` (required)
  - Type declarations: [`wasm.DocumentDeleteOptions`](TYPE_REFERENCE.md#type-documentdeleteoptions)
  - `document`: `Document | { id: IdentifierLike; ownerId: IdentifierLike; dataContractId: IdentifierLike; documentTypeName: string; }` (required)
    - The document to delete - either a Document instance or an object with identifiers.
  - Type declarations: [`Document`](TYPE_REFERENCE.md#type-document), [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
Get this from the owner identity's public keys.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key that corresponds to the identity key.
Use IdentitySigner to add the private key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `tokenPaymentInfo`: `DocumentTokenPaymentInfo` (optional)
    - Optional token payment agreement for document types with tokenCost.delete.
  - Type declarations: [`DocumentTokenPaymentInfo`](TYPE_REFERENCE.md#type-documenttokenpaymentinfo)
  - `actionFeeAgreement`: `DocumentActionFeeAgreement` (optional)
    - The action fee the signer agrees to pay, as the contract shown to the user
declares it. Required when the document type's `actionFees` charge for this
action (protocol version 14+). `DocumentActionFeeAgreement.forDocumentTypeAction`
builds it from that contract.
  - Type declarations: [`DocumentActionFeeAgreement`](TYPE_REFERENCE.md#type-documentactionfeeagreement)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<void>`

Example:
```javascript
import { IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch("<ownerId>");
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(0);
if (!identityKey) throw new Error('Identity key not found');
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

const document = { id: documentId, ownerId, dataContractId, documentTypeName };
await sdk.documents.delete({ document, identityKey, signer });
```

**Document Transfer** - `documents.transfer`
*Transfer document ownership*

Signature: `transfer(options: wasm.DocumentTransferOptions): Promise<void>`

Parameters:
- `options`: `wasm.DocumentTransferOptions` (required)
  - Type declarations: [`wasm.DocumentTransferOptions`](TYPE_REFERENCE.md#type-documenttransferoptions)
  - `document`: `Document` (required)
    - The document to transfer.
Must include id, ownerId, dataContractId, documentTypeName, and revision.

Its `revision` must be the revision this transfer writes: the stored
revision + 1. The SDK sends the revision as given and does not increase
it, so increase it yourself: a document fetched from Platform carries the
stored revision. Passing the stored revision is refused with
"Document ... has invalid revision Some(n). The desired revision is n".
  - Type declarations: [`Document`](TYPE_REFERENCE.md#type-document)
  - `recipientId`: `Identifier` (required)
    - The new owner's identity ID.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
Get this from the owner identity's public keys.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key that corresponds to the identity key.
Use IdentitySigner to add the private key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `tokenPaymentInfo`: `DocumentTokenPaymentInfo` (optional)
    - Optional token payment agreement for document types with tokenCost.transfer.
  - Type declarations: [`DocumentTokenPaymentInfo`](TYPE_REFERENCE.md#type-documenttokenpaymentinfo)
  - `actionFeeAgreement`: `DocumentActionFeeAgreement` (optional)
    - The action fee the signer agrees to pay, as the contract shown to the user
declares it. Required when the document type's `actionFees` charge for this
action (protocol version 14+). `DocumentActionFeeAgreement.forDocumentTypeAction`
builds it from that contract.
  - Type declarations: [`DocumentActionFeeAgreement`](TYPE_REFERENCE.md#type-documentactionfeeagreement)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<void>`

Example:
```javascript
import { Identifier, IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch("<ownerId>");
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(0);
if (!identityKey) throw new Error('Identity key not found');
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

const document = await sdk.documents.get("<contractId>", "<documentType>", "<documentId>");
if (!document) throw new Error('Document not found');
document.revision = BigInt(document.revision) + 1n;

const recipientIdentifier = Identifier.fromBase58(recipientId);
await sdk.documents.transfer({ document, recipientId: recipientIdentifier, identityKey, signer });
```

**Document Purchase** - `documents.purchase`
*Purchase a document*

Signature: `purchase(options: wasm.DocumentPurchaseOptions): Promise<void>`

Parameters:
- `options`: `wasm.DocumentPurchaseOptions` (required)
  - Type declarations: [`wasm.DocumentPurchaseOptions`](TYPE_REFERENCE.md#type-documentpurchaseoptions)
  - `document`: `Document` (required)
    - The document to purchase.
Must include id, ownerId, dataContractId, documentTypeName, and revision.

Its `revision` must be the revision this purchase writes: the stored
revision + 1. The SDK sends the revision as given and does not increase
it, so increase it yourself: a document fetched from Platform carries the
stored revision. Passing the stored revision is refused with
"Document ... has invalid revision Some(n). The desired revision is n".
  - Type declarations: [`Document`](TYPE_REFERENCE.md#type-document)
  - `buyerId`: `Identifier` (required)
    - The buyer's identity ID.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `price`: `bigint` (required)
    - The purchase price in credits.
Must match the document's listed price.
  - `identityKey`: `IdentityPublicKey` (required)
    - The public key to use for signing the transition.
Get this from the buyer identity's public keys.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key that corresponds to the identity key.
Use IdentitySigner to add the private key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `tokenPaymentInfo`: `DocumentTokenPaymentInfo` (optional)
    - Optional token payment agreement for document types with tokenCost.purchase.
  - Type declarations: [`DocumentTokenPaymentInfo`](TYPE_REFERENCE.md#type-documenttokenpaymentinfo)
  - `actionFeeAgreement`: `DocumentActionFeeAgreement` (optional)
    - The action fee the signer agrees to pay, as the contract shown to the user
declares it. Required when the document type's `actionFees` charge for this
action (protocol version 14+). `DocumentActionFeeAgreement.forDocumentTypeAction`
builds it from that contract.
  - Type declarations: [`DocumentActionFeeAgreement`](TYPE_REFERENCE.md#type-documentactionfeeagreement)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<void>`

Example:
```javascript
import { Identifier, IdentitySigner } from '@dashevo/evo-sdk';

const buyer = await sdk.identities.fetch("<buyerId>");
if (!buyer) throw new Error('Identity not found');
const identityKey = buyer.getPublicKeyById(0);
if (!identityKey) throw new Error('Identity key not found');
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

const document = await sdk.documents.get("<contractId>", "<documentType>", "<documentId>");
if (!document) throw new Error('Document not found');
document.revision = BigInt(document.revision) + 1n;

const buyerIdentifier = Identifier.fromBase58(buyerId);
await sdk.documents.purchase({ document, buyerId: buyerIdentifier, price: BigInt("<price>"), identityKey, signer });
```

**Document Set Price** - `documents.setPrice`
*Set or update document price*

Signature: `setPrice(options: wasm.DocumentSetPriceOptions): Promise<void>`

Parameters:
- `options`: `wasm.DocumentSetPriceOptions` (required)
  - Type declarations: [`wasm.DocumentSetPriceOptions`](TYPE_REFERENCE.md#type-documentsetpriceoptions)
  - `document`: `Document` (required)
    - The document to set a price on.
Must include id, ownerId, dataContractId, documentTypeName, and revision.

Its `revision` must be the revision this price update writes: the stored
revision + 1. The SDK sends the revision as given and does not increase
it, so increase it yourself: a document fetched from Platform carries the
stored revision. Passing the stored revision is refused with
"Document ... has invalid revision Some(n). The desired revision is n".
  - Type declarations: [`Document`](TYPE_REFERENCE.md#type-document)
  - `price`: `bigint` (required)
    - The price in credits.
A price of 0 does not take the document off sale: it stays listed, and
anyone may buy it for 0 credits.
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
Get this from the owner identity's public keys.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key that corresponds to the identity key.
Use IdentitySigner to add the private key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `tokenPaymentInfo`: `DocumentTokenPaymentInfo` (optional)
    - Optional token payment agreement for document types with tokenCost.update_price.
  - Type declarations: [`DocumentTokenPaymentInfo`](TYPE_REFERENCE.md#type-documenttokenpaymentinfo)
  - `actionFeeAgreement`: `DocumentActionFeeAgreement` (optional)
    - The action fee the signer agrees to pay, as the contract shown to the user
declares it. Required when the document type's `actionFees` charge for this
action (protocol version 14+). `DocumentActionFeeAgreement.forDocumentTypeAction`
builds it from that contract.
  - Type declarations: [`DocumentActionFeeAgreement`](TYPE_REFERENCE.md#type-documentactionfeeagreement)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<void>`

Example:
```javascript
import { IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch("<ownerId>");
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(0);
if (!identityKey) throw new Error('Identity key not found');
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

const document = await sdk.documents.get("<contractId>", "<documentType>", "<documentId>");
if (!document) throw new Error('Document not found');
document.revision = BigInt(document.revision) + 1n;

await sdk.documents.setPrice({ document, price: BigInt("<price>"), identityKey, signer });
```

**DPNS Register Name** - `dpns.registerName`
*Register a DPNS username. The SDK handles the preorder and domain submission. Enter the owner identity and its DPNS authentication key in the shared fields.*

Signature: `registerName(options: wasm.DpnsRegisterNameOptions): Promise<wasm.RegisterDpnsNameResult>`

Parameters:
- `options`: `wasm.DpnsRegisterNameOptions` (required)
  - Type declarations: [`wasm.DpnsRegisterNameOptions`](TYPE_REFERENCE.md#type-dpnsregisternameoptions)
  - `label`: `string` (required)
    - The username label to register (without the .dash suffix).
Must be a valid DPNS username (3-63 characters, alphanumeric and hyphens).
  - `identity`: `Identity` (required)
    - The identity that will own the username.
Fetch the identity first using `getIdentity()`.
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
Get this from the identity's public keys.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key that corresponds to the identity key.
Use IdentitySigner to add the private key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `preorderCallback`: `(preorderDocument: Document) => void` (optional)
    - Optional callback called after the preorder document is submitted.
Receives the preorder Document object.
  - Type declarations: [`Document`](TYPE_REFERENCE.md#type-document)
  - `contestFund`: `bigint` (optional)
    - The most, in credits, the registration pays into the contest a contested
name joins. From protocol version 14 it is charged the fund to join the
contest, which doubles once the contest holds 250 contenders and again
for every 50 more, and is refused, paid, when that is more than this.
The identity must hold what it states. Leave it out to state the fund to
join read just before the domain is submitted.

Returns:

- `Promise<wasm.RegisterDpnsNameResult>`
  - Type declarations: [`wasm.RegisterDpnsNameResult`](TYPE_REFERENCE.md#type-registerdpnsnameresult)

Example:
```javascript
const result = await sdk.dpns.registerName({ label, identity, identityKey, signer });
```

**Document Erase** - `documents.erase`
*Irreversible. Permanently erase one history chunk of an already deleted document of an erasable type. Requires protocol 15. The owner signs the first erase. A funded identity can sign subsequent erases by entering its ID in the shared field.*

Signature: `erase(options: wasm.DocumentEraseOptions): Promise<void>`

Parameters:
- `options`: `wasm.DocumentEraseOptions` (required)
  - Type declarations: [`wasm.DocumentEraseOptions`](TYPE_REFERENCE.md#type-documenteraseoptions)
  - `document`: `Document | { id: IdentifierLike; ownerId: IdentifierLike; dataContractId: IdentifierLike; documentTypeName: string; }` (required)
    - The document to erase, or the identifiers that name it. The document is
already invisible to ordinary reads, so its identifiers are all that is
needed.
  - Type declarations: [`Document`](TYPE_REFERENCE.md#type-document), [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `identityId`: `IdentifierLike` (optional)
    - The identity submitting and paying for this erase. It is the identity the
key and signer below belong to, and its contract nonce is consumed.
Defaults to the document's owner, which is who the first erase must come
from; the erases after it may come from any identity, which then names
itself here.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
The first erase must be signed by the document's owner; any identity may
sign the ones after it.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key that corresponds to the identity key.
Use IdentitySigner to add the private key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<void>`

Example:
```javascript
const document = { id: documentId, ownerId, dataContractId, documentTypeName };
await sdk.documents.erase({ document, identityId, identityKey, signer });
```

**DPNS Delete Name** - `dpns.deleteName`
*Delete a DPNS name and release it for registration. The name must be non-contested and held by the signing identity. Requires protocol 15.*

Signature: `deleteName(options: wasm.DpnsDeleteNameOptions): Promise<wasm.Identifier>`

Parameters:
- `options`: `wasm.DpnsDeleteNameOptions` (required)
  - Type declarations: [`wasm.DpnsDeleteNameOptions`](TYPE_REFERENCE.md#type-dpnsdeletenameoptions)
  - `name`: `string` (required)
    - The name to delete: its label ("alice") or the full name ("alice.dash").
  - `identityKey`: `IdentityPublicKey` (required)
    - The key of the identity holding the name that signs the delete.
Get this from the identity's public keys.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key that corresponds to the identity key.
Use IdentitySigner to add the private key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)

Returns:

- `Promise<wasm.Identifier>`
  - Type declarations: [`wasm.Identifier`](TYPE_REFERENCE.md#type-identifier)

Example:
```javascript
const result = await sdk.dpns.deleteName({ name, identityKey, signer });
```

**DPNS Tombstone Name** - `dpns.tombstoneName`
*Irreversible. Tombstoning deletes the owner’s DPNS name and blocks re-registration. Includes names won in a contest. Requires protocol 15.*

Signature: `tombstoneName(options: wasm.DpnsTombstoneNameOptions): Promise<wasm.Document>`

Parameters:
- `options`: `wasm.DpnsTombstoneNameOptions` (required)
  - Type declarations: [`wasm.DpnsTombstoneNameOptions`](TYPE_REFERENCE.md#type-dpnstombstonenameoptions)
  - `name`: `string` (required)
    - The name to tombstone: its label ("alice") or the full name ("alice.dash").
  - `identity`: `Identity` (required)
    - The identity holding the name.
Fetch the identity first using `getIdentity()`.
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `identityKey`: `IdentityPublicKey` (required)
    - The key of that identity that signs the tombstone.
Get this from the identity's public keys.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key that corresponds to the identity key.
Use IdentitySigner to add the private key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)

Returns:

- `Promise<wasm.Document>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
const result = await sdk.dpns.tombstoneName({ name, identity, identityKey, signer });
```

#### Token Transitions

**Token Burn** - `tokens.burn`
*Burn tokens*

Signature: `burn(options: wasm.TokenBurnOptions): Promise<wasm.TokenBurnResult>`

Parameters:
- `options`: `wasm.TokenBurnOptions` (required)
  - Type declarations: [`wasm.TokenBurnOptions`](TYPE_REFERENCE.md#type-tokenburnoptions)
  - `dataContractId`: `Identifier` (required)
    - The ID of the data contract containing the token.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `tokenPosition`: `number` (required)
    - The position of the token in the contract (0-indexed).
  - `amount`: `bigint` (required)
    - The amount of tokens to burn.
  - `identityId`: `Identifier` (required)
    - The identity ID of the token holder burning tokens.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `publicNote`: `string` (optional)
    - Optional public note for the burn operation.
Only the proposer of a group action writes a note: it is left off when signing
someone else's action (`GroupStateTransitionInfoStatus.otherSigner()` as a
non-proposer), and the action keeps the proposer's note.
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key that corresponds to the identity key.
Use IdentitySigner to add the private key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `groupInfo`: `GroupStateTransitionInfoStatus` (optional)
    - Optional group action info for group-managed token burning.
Use GroupStateTransitionInfoStatus.proposer() to propose a new group action,
or GroupStateTransitionInfoStatus.otherSigner() to vote on an existing action.
  - Type declarations: [`GroupStateTransitionInfoStatus`](TYPE_REFERENCE.md#type-groupstatetransitioninfostatus)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.TokenBurnResult>`
  - Type declarations: [`wasm.TokenBurnResult`](TYPE_REFERENCE.md#type-tokenburnresult)

Example:
```javascript
import { Identifier, IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch(identityId);
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(keyId);
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

await sdk.tokens.burn({
  dataContractId: Identifier.fromBase58(contractId),
  tokenPosition: Number(tokenPosition),
  identityId: Identifier.fromBase58(identityId),
  amount: BigInt(amount),
  publicNote: publicNote || undefined,
  identityKey,
  signer,
});
```

**Token Mint** - `tokens.mint`
*Mint new tokens*

Signature: `mint(options: wasm.TokenMintOptions): Promise<wasm.TokenMintResult>`

Parameters:
- `options`: `wasm.TokenMintOptions` (required)
  - Type declarations: [`wasm.TokenMintOptions`](TYPE_REFERENCE.md#type-tokenmintoptions)
  - `dataContractId`: `Identifier` (required)
    - The ID of the data contract containing the token.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `tokenPosition`: `number` (required)
    - The position of the token in the contract (0-indexed).
  - `amount`: `bigint` (required)
    - The amount of tokens to mint.
  - `identityId`: `Identifier` (required)
    - The identity ID of the minter.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `recipientId`: `Identifier` (optional)
    - Optional recipient identity ID.
If not provided, mints to the minter's identity.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `publicNote`: `string` (optional)
    - Optional public note for the mint operation.
Only the proposer of a group action writes a note: it is left off when signing
someone else's action (`GroupStateTransitionInfoStatus.otherSigner()` as a
non-proposer), and the action keeps the proposer's note.
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
Get this from the minter identity's public keys.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key that corresponds to the identity key.
Use IdentitySigner to add the private key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `groupInfo`: `GroupStateTransitionInfoStatus` (optional)
    - Optional group action info for group-managed token minting.
Use GroupStateTransitionInfoStatus.proposer() to propose a new group action,
or GroupStateTransitionInfoStatus.otherSigner() to vote on an existing action.
  - Type declarations: [`GroupStateTransitionInfoStatus`](TYPE_REFERENCE.md#type-groupstatetransitioninfostatus)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.TokenMintResult>`
  - Type declarations: [`wasm.TokenMintResult`](TYPE_REFERENCE.md#type-tokenmintresult)

Example:
```javascript
import { Identifier, IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch(identityId);
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(keyId);
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

await sdk.tokens.mint({
  dataContractId: Identifier.fromBase58(contractId),
  tokenPosition: Number(tokenPosition),
  identityId: Identifier.fromBase58(identityId),
  recipientId: issuedToIdentityId ? Identifier.fromBase58(issuedToIdentityId) : undefined,
  amount: BigInt(amount),
  publicNote: publicNote || undefined,
  identityKey,
  signer,
});
```

**Token Claim** - `tokens.claim`
*Claim tokens from a distribution*

Signature: `claim(options: wasm.TokenClaimOptions): Promise<wasm.TokenClaimResult>`

Parameters:
- `options`: `wasm.TokenClaimOptions` (required)
  - Type declarations: [`wasm.TokenClaimOptions`](TYPE_REFERENCE.md#type-tokenclaimoptions)
  - `dataContractId`: `Identifier` (required)
    - The ID of the data contract containing the token.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `tokenPosition`: `number` (required)
    - The position of the token in the contract (0-indexed).
  - `identityId`: `Identifier` (required)
    - The identity ID claiming the tokens.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `distributionType`: `"preProgrammed" | "perpetual" | "oncePerIdentity"` (required)
    - The type of distribution to claim from: "preProgrammed", "perpetual" or "oncePerIdentity".
  - `publicNote`: `string` (optional)
    - Optional public note for the claim operation.
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key that corresponds to the identity key.
Use IdentitySigner to add the private key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.TokenClaimResult>`
  - Type declarations: [`wasm.TokenClaimResult`](TYPE_REFERENCE.md#type-tokenclaimresult)

Example:
```javascript
import { Identifier, IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch(identityId);
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(keyId);
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

await sdk.tokens.claim({
  dataContractId: Identifier.fromBase58(contractId),
  tokenPosition: Number(tokenPosition),
  identityId: Identifier.fromBase58(identityId),
  distributionType: distributionType,
  publicNote: publicNote || undefined,
  identityKey,
  signer,
});
```

**Token Set Price** - `tokens.setPrice`
*Set or update the price for direct token purchases*

Signature: `setPrice(options: wasm.TokenSetPriceOptions): Promise<wasm.TokenSetPriceResult>`

Parameters:
- `options`: `wasm.TokenSetPriceOptions` (required)
  - Type declarations: [`wasm.TokenSetPriceOptions`](TYPE_REFERENCE.md#type-tokensetpriceoptions)
  - `dataContractId`: `Identifier` (required)
    - The ID of the data contract containing the token.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `tokenPosition`: `number` (required)
    - The position of the token in the contract (0-indexed).
  - `authorityId`: `Identifier` (required)
    - The identity ID of the token authority setting the price.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `price`: `bigint | null` (optional)
    - The flat price in credits for one token (SinglePrice schedule).
Set to null to disable direct purchases.
Mutually exclusive with `priceTiers`.
  - `priceTiers`: `Record<string, bigint>` (optional)
    - Tiered direct-purchase pricing (SetPrices schedule).

Maps the minimum bulk-buy amount (token amount, as a string key)
to the per-token price in credits for that tier. Keys are unsigned
integers encoded as strings; values are credit amounts as bigint.

Example: `{ "1": 1_000n, "100": 900n, "1000": 800n }` charges 1000
credits/token for purchases of 1+, 900 for purchases of 100+, and
800 for purchases of 1000+.

Mutually exclusive with `price`. Must contain at least one entry.
  - `publicNote`: `string` (optional)
    - Optional public note for the price change.
Only the proposer of a group action writes a note: it is left off when signing
someone else's action (`GroupStateTransitionInfoStatus.otherSigner()` as a
non-proposer), and the action keeps the proposer's note.
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key for the authority's authentication key.
Use IdentitySigner to add the authentication key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `groupInfo`: `GroupStateTransitionInfoStatus` (optional)
    - Optional group action info for group-managed price changes.
Use GroupStateTransitionInfoStatus.proposer() to propose a new group action,
or GroupStateTransitionInfoStatus.otherSigner() to vote on an existing action.
  - Type declarations: [`GroupStateTransitionInfoStatus`](TYPE_REFERENCE.md#type-groupstatetransitioninfostatus)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.TokenSetPriceResult>`
  - Type declarations: [`wasm.TokenSetPriceResult`](TYPE_REFERENCE.md#type-tokensetpriceresult)

Example:
```javascript
import { Identifier, IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch(identityId);
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(keyId);
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

await sdk.tokens.setPrice({
  dataContractId: Identifier.fromBase58(contractId),
  tokenPosition: Number(tokenPosition),
  authorityId: Identifier.fromBase58(identityId),
  price: priceData == null || priceData === '' ? null : BigInt(priceData),
  publicNote: publicNote || undefined,
  identityKey,
  signer,
});
```

**Token Direct Purchase** - `tokens.directPurchase`
*Purchase tokens directly at the configured price*

Signature: `directPurchase(options: wasm.TokenDirectPurchaseOptions): Promise<wasm.TokenDirectPurchaseResult>`

Parameters:
- `options`: `wasm.TokenDirectPurchaseOptions` (required)
  - Type declarations: [`wasm.TokenDirectPurchaseOptions`](TYPE_REFERENCE.md#type-tokendirectpurchaseoptions)
  - `dataContractId`: `Identifier` (required)
    - The ID of the data contract containing the token.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `tokenPosition`: `number` (required)
    - The position of the token in the contract (0-indexed).
  - `buyerId`: `Identifier` (required)
    - The identity ID purchasing the tokens.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `amount`: `bigint` (required)
    - The amount of tokens to purchase.
  - `maxTotalCost`: `bigint` (required)
    - The maximum total credits the buyer is willing to pay.
The actual cost may be less if the token price is lower.
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key for the buyer's authentication key.
Use IdentitySigner to add the authentication key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.TokenDirectPurchaseResult>`
  - Type declarations: [`wasm.TokenDirectPurchaseResult`](TYPE_REFERENCE.md#type-tokendirectpurchaseresult)

Example:
```javascript
import { Identifier, IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch(identityId);
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(keyId);
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

await sdk.tokens.directPurchase({
  dataContractId: Identifier.fromBase58(contractId),
  tokenPosition: Number(tokenPosition),
  buyerId: Identifier.fromBase58(identityId),
  amount: BigInt(amount),
  maxTotalCost: BigInt(totalAgreedPrice),
  publicNote: publicNote || undefined,
  identityKey,
  signer,
});
```

**Token Emergency Action** - `tokens.emergencyAction`
*Perform an emergency action on a token*

Signature: `emergencyAction(options: wasm.TokenEmergencyActionOptions): Promise<wasm.TokenEmergencyActionResult>`

Parameters:
- `options`: `wasm.TokenEmergencyActionOptions` (required)
  - Type declarations: [`wasm.TokenEmergencyActionOptions`](TYPE_REFERENCE.md#type-tokenemergencyactionoptions)
  - `dataContractId`: `Identifier` (required)
    - The ID of the data contract containing the token.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `tokenPosition`: `number` (required)
    - The position of the token in the contract (0-indexed).
  - `authorityId`: `Identifier` (required)
    - The identity ID of the token authority performing the action.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `action`: `"pause" | "resume"` (required)
    - The emergency action to perform: "pause" or "resume".
  - `publicNote`: `string` (optional)
    - Optional public note for the emergency action.
Only the proposer of a group action writes a note: it is left off when signing
someone else's action (`GroupStateTransitionInfoStatus.otherSigner()` as a
non-proposer), and the action keeps the proposer's note.
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key for the authority's authentication key.
Use IdentitySigner to add the authentication key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `groupInfo`: `GroupStateTransitionInfoStatus` (optional)
    - Optional group action info for group-managed emergency actions.
Use GroupStateTransitionInfoStatus.proposer() to propose a new group action,
or GroupStateTransitionInfoStatus.otherSigner() to vote on an existing action.
  - Type declarations: [`GroupStateTransitionInfoStatus`](TYPE_REFERENCE.md#type-groupstatetransitioninfostatus)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.TokenEmergencyActionResult>`
  - Type declarations: [`wasm.TokenEmergencyActionResult`](TYPE_REFERENCE.md#type-tokenemergencyactionresult)

Example:
```javascript
import { Identifier, IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch(identityId);
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(keyId);
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

await sdk.tokens.emergencyAction({
  dataContractId: Identifier.fromBase58(contractId),
  tokenPosition: Number(tokenPosition),
  authorityId: Identifier.fromBase58(identityId),
  action: actionType,
  publicNote: publicNote || undefined,
  identityKey,
  signer,
});
```

**Token Transfer** - `tokens.transfer`
*Transfer tokens between identities*

Signature: `transfer(options: wasm.TokenTransferOptions): Promise<wasm.TokenTransferResult>`

Parameters:
- `options`: `wasm.TokenTransferOptions` (required)
  - Type declarations: [`wasm.TokenTransferOptions`](TYPE_REFERENCE.md#type-tokentransferoptions)
  - `dataContractId`: `Identifier` (required)
    - The ID of the data contract containing the token.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `tokenPosition`: `number` (required)
    - The position of the token in the contract (0-indexed).
  - `amount`: `bigint` (required)
    - The amount of tokens to transfer.
  - `senderId`: `Identifier` (required)
    - The sender's identity ID.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `recipientId`: `Identifier` (required)
    - The recipient's identity ID.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `publicNote`: `string` (optional)
    - Optional public note for the transfer.
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key for the sender's authentication key.
Use IdentitySigner to add the authentication key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.TokenTransferResult>`
  - Type declarations: [`wasm.TokenTransferResult`](TYPE_REFERENCE.md#type-tokentransferresult)

Example:
```javascript
import { Identifier, IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch(identityId);
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(keyId);
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

await sdk.tokens.transfer({
  dataContractId: Identifier.fromBase58(contractId),
  tokenPosition: Number(tokenPosition),
  senderId: Identifier.fromBase58(identityId),
  recipientId: Identifier.fromBase58(recipientId),
  amount: BigInt(amount),
  publicNote: publicNote || undefined,
  identityKey,
  signer,
});
```

**Token Freeze** - `tokens.freeze`
*Freeze tokens for a specific identity*

Signature: `freeze(options: wasm.TokenFreezeOptions): Promise<wasm.TokenFreezeResult>`

Parameters:
- `options`: `wasm.TokenFreezeOptions` (required)
  - Type declarations: [`wasm.TokenFreezeOptions`](TYPE_REFERENCE.md#type-tokenfreezeoptions)
  - `dataContractId`: `Identifier` (required)
    - The ID of the data contract containing the token.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `tokenPosition`: `number` (required)
    - The position of the token in the contract (0-indexed).
  - `authorityId`: `Identifier` (required)
    - The identity ID of the token authority performing the freeze.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `frozenIdentityId`: `Identifier` (required)
    - The identity ID to freeze.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `publicNote`: `string` (optional)
    - Optional public note for the freeze operation.
Only the proposer of a group action writes a note: it is left off when signing
someone else's action (`GroupStateTransitionInfoStatus.otherSigner()` as a
non-proposer), and the action keeps the proposer's note.
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key for the authority's authentication key.
Use IdentitySigner to add the authentication key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `groupInfo`: `GroupStateTransitionInfoStatus` (optional)
    - Optional group action info for group-managed token freezing.
Use GroupStateTransitionInfoStatus.proposer() to propose a new group action,
or GroupStateTransitionInfoStatus.otherSigner() to vote on an existing action.
  - Type declarations: [`GroupStateTransitionInfoStatus`](TYPE_REFERENCE.md#type-groupstatetransitioninfostatus)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.TokenFreezeResult>`
  - Type declarations: [`wasm.TokenFreezeResult`](TYPE_REFERENCE.md#type-tokenfreezeresult)

Example:
```javascript
import { Identifier, IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch(identityId);
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(keyId);
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

await sdk.tokens.freeze({
  dataContractId: Identifier.fromBase58(contractId),
  tokenPosition: Number(tokenPosition),
  authorityId: Identifier.fromBase58(identityId),
  frozenIdentityId: Identifier.fromBase58(identityToFreeze),
  publicNote: publicNote || undefined,
  identityKey,
  signer,
});
```

**Token Unfreeze** - `tokens.unfreeze`
*Unfreeze tokens for a specific identity*

Signature: `unfreeze(options: wasm.TokenUnfreezeOptions): Promise<wasm.TokenUnfreezeResult>`

Parameters:
- `options`: `wasm.TokenUnfreezeOptions` (required)
  - Type declarations: [`wasm.TokenUnfreezeOptions`](TYPE_REFERENCE.md#type-tokenunfreezeoptions)
  - `dataContractId`: `Identifier` (required)
    - The ID of the data contract containing the token.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `tokenPosition`: `number` (required)
    - The position of the token in the contract (0-indexed).
  - `authorityId`: `Identifier` (required)
    - The identity ID of the token authority performing the unfreeze.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `frozenIdentityId`: `Identifier` (required)
    - The identity ID to unfreeze.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `publicNote`: `string` (optional)
    - Optional public note for the unfreeze operation.
Only the proposer of a group action writes a note: it is left off when signing
someone else's action (`GroupStateTransitionInfoStatus.otherSigner()` as a
non-proposer), and the action keeps the proposer's note.
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key for the authority's authentication key.
Use IdentitySigner to add the authentication key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `groupInfo`: `GroupStateTransitionInfoStatus` (optional)
    - Optional group action info for group-managed token unfreezing.
Use GroupStateTransitionInfoStatus.proposer() to propose a new group action,
or GroupStateTransitionInfoStatus.otherSigner() to vote on an existing action.
  - Type declarations: [`GroupStateTransitionInfoStatus`](TYPE_REFERENCE.md#type-groupstatetransitioninfostatus)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.TokenUnfreezeResult>`
  - Type declarations: [`wasm.TokenUnfreezeResult`](TYPE_REFERENCE.md#type-tokenunfreezeresult)

Example:
```javascript
import { Identifier, IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch(identityId);
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(keyId);
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

await sdk.tokens.unfreeze({
  dataContractId: Identifier.fromBase58(contractId),
  tokenPosition: Number(tokenPosition),
  authorityId: Identifier.fromBase58(identityId),
  frozenIdentityId: Identifier.fromBase58(identityToUnfreeze),
  publicNote: publicNote || undefined,
  identityKey,
  signer,
});
```

**Token Destroy Frozen** - `tokens.destroyFrozen`
*Destroy frozen tokens*

Signature: `destroyFrozen(options: wasm.TokenDestroyFrozenOptions): Promise<wasm.TokenDestroyFrozenResult>`

Parameters:
- `options`: `wasm.TokenDestroyFrozenOptions` (required)
  - Type declarations: [`wasm.TokenDestroyFrozenOptions`](TYPE_REFERENCE.md#type-tokendestroyfrozenoptions)
  - `dataContractId`: `Identifier` (required)
    - The ID of the data contract containing the token.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `tokenPosition`: `number` (required)
    - The position of the token in the contract (0-indexed).
  - `authorityId`: `Identifier` (required)
    - The identity ID of the token authority performing the destruction.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `frozenIdentityId`: `Identifier` (required)
    - The frozen identity ID whose tokens will be destroyed.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `publicNote`: `string` (optional)
    - Optional public note for the destruction operation.
Only the proposer of a group action writes a note: it is left off when signing
someone else's action (`GroupStateTransitionInfoStatus.otherSigner()` as a
non-proposer), and the action keeps the proposer's note.
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key for the authority's authentication key.
Use IdentitySigner to add the authentication key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `groupInfo`: `GroupStateTransitionInfoStatus` (optional)
    - Optional group action info for group-managed token destruction.
Use GroupStateTransitionInfoStatus.proposer() to propose a new group action,
or GroupStateTransitionInfoStatus.otherSigner() to vote on an existing action.
  - Type declarations: [`GroupStateTransitionInfoStatus`](TYPE_REFERENCE.md#type-groupstatetransitioninfostatus)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.TokenDestroyFrozenResult>`
  - Type declarations: [`wasm.TokenDestroyFrozenResult`](TYPE_REFERENCE.md#type-tokendestroyfrozenresult)

Example:
```javascript
import { Identifier, IdentitySigner } from '@dashevo/evo-sdk';

const identity = await sdk.identities.fetch(identityId);
if (!identity) throw new Error('Identity not found');
const identityKey = identity.getPublicKeyById(keyId);
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);

await sdk.tokens.destroyFrozen({
  dataContractId: Identifier.fromBase58(contractId),
  tokenPosition: Number(tokenPosition),
  authorityId: Identifier.fromBase58(identityId),
  frozenIdentityId: Identifier.fromBase58(frozenIdentityId),
  publicNote: publicNote || undefined,
  identityKey,
  signer,
});
```

**Token Configuration Update** - `tokens.configUpdate`
*Update maximum supply or whether minting can choose a destination. Sign with the authorized identity’s CRITICAL authentication key. The SDK also supports conventions, perpetual distribution, marketplace trade mode, the default mint destination, manual mint and burn authority, freeze and unfreeze authority, frozen-fund destruction, emergency action authority, and admin and control groups. This form supports direct updates for the two changes shown.*

Signature: `configUpdate(options: wasm.TokenConfigUpdateOptions): Promise<wasm.TokenConfigUpdateResult>`

Parameters:
- `options`: `wasm.TokenConfigUpdateOptions` (required)
  - Type declarations: [`wasm.TokenConfigUpdateOptions`](TYPE_REFERENCE.md#type-tokenconfigupdateoptions)
  - `dataContractId`: `Identifier` (required)
    - The ID of the data contract containing the token.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `tokenPosition`: `number` (required)
    - The position of the token in the contract (0-indexed).
  - `identityId`: `Identifier` (required)
    - The identity ID of the token owner performing the update.
  - Type declarations: [`Identifier`](TYPE_REFERENCE.md#type-identifier)
  - `configurationChangeItem`: `TokenConfigurationChangeItem` (required)
    - The configuration change to apply.
Use TokenConfigurationChangeItem static methods to create this value.
  - Type declarations: [`TokenConfigurationChangeItem`](TYPE_REFERENCE.md#type-tokenconfigurationchangeitem)
  - `publicNote`: `string` (optional)
    - Optional public note for the config update.
Only the proposer of a group action writes a note: it is left off when signing
someone else's action (`GroupStateTransitionInfoStatus.otherSigner()` as a
non-proposer), and the action keeps the proposer's note.
  - `identityKey`: `IdentityPublicKey` (required)
    - The identity public key to use for signing the transition.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key that corresponds to the identity key.
Use IdentitySigner to add the private key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `groupInfo`: `GroupStateTransitionInfoStatus` (optional)
    - Optional group action info for group-managed config updates.
Use GroupStateTransitionInfoStatus.proposer() to propose a new group action,
or GroupStateTransitionInfoStatus.otherSigner() to vote on an existing action.
  - Type declarations: [`GroupStateTransitionInfoStatus`](TYPE_REFERENCE.md#type-groupstatetransitioninfostatus)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.TokenConfigUpdateResult>`
  - Type declarations: [`wasm.TokenConfigUpdateResult`](TYPE_REFERENCE.md#type-tokenconfigupdateresult)

Example:
```javascript
const configurationChangeItem = configItemType === 'max_supply'
  ? TokenConfigurationChangeItem.MaxSupplyItem(configValue ? BigInt(configValue) : null)
  : TokenConfigurationChangeItem.MintingAllowChoosingDestinationItem(allowChoosingDestination);
await sdk.tokens.configUpdate({ dataContractId: Identifier.fromBase58(dataContractId), tokenPosition, identityId: Identifier.fromBase58(identityId), configurationChangeItem, identityKey, signer });
```

#### Voting Transitions

**DPNS Username Vote** - `voting.masternodeVote`
*Cast a vote for a contested DPNS username. Enter the masternode ProTxHash in the shared Identity ID field and its registered voting WIF in the Private Key field.*

Signature: `masternodeVote(options: wasm.MasternodeVoteOptions): Promise<wasm.Vote>`

Parameters:
- `options`: `wasm.MasternodeVoteOptions` (required)
  - Type declarations: [`wasm.MasternodeVoteOptions`](TYPE_REFERENCE.md#type-masternodevoteoptions)
  - `masternodeProTxHash`: `IdentifierLike` (required)
    - The ProTxHash of the masternode: an Identifier, its 32 bytes, the hex Core's RPC shows,
or base58.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `votePoll`: `VotePoll` (required)
    - The vote poll to vote on: a contested resource poll
(VotePoll.createContestedDocumentResourceVotePoll() creates one), or a yes/no poll as
getVotePollsByEndDate returns it.
  - Type declarations: [`VotePoll`](TYPE_REFERENCE.md#type-votepoll)
  - `voteChoice`: `ResourceVoteChoice | YesNoAbstainVoteChoiceName` (required)
    - The vote choice. On a contested resource, a ResourceVoteChoice:
ResourceVoteChoice.towardsIdentity(), ResourceVoteChoice.abstain(), or
ResourceVoteChoice.lock(). On a yes/no poll, 'yes', 'no' or 'abstain'.
  - Type declarations: [`ResourceVoteChoice`](TYPE_REFERENCE.md#type-resourcevotechoice), [`YesNoAbstainVoteChoiceName`](TYPE_REFERENCE.md#type-yesnoabstainvotechoicename)
  - `votingKey`: `IdentityPublicKey` (required)
    - The masternode's voting public key.
This should be the voting key associated with the masternode.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key for the masternode's voting key.
Use IdentitySigner to add the voting key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.Vote>`
  - Type declarations: [`wasm.Vote`](TYPE_REFERENCE.md#type-vote)

Example:
```javascript
const result = await sdk.voting.masternodeVote({ masternodeProTxHash, votePoll, voteChoice, votingKey, signer });
```

**Contested Resource** - `voting.masternodeVote`
*Cast a vote for contested resources as a masternode. Enter the masternode ProTxHash in the shared Identity ID field and its registered voting WIF in the Private Key field.*

Signature: `masternodeVote(options: wasm.MasternodeVoteOptions): Promise<wasm.Vote>`

Parameters:
- `options`: `wasm.MasternodeVoteOptions` (required)
  - Type declarations: [`wasm.MasternodeVoteOptions`](TYPE_REFERENCE.md#type-masternodevoteoptions)
  - `masternodeProTxHash`: `IdentifierLike` (required)
    - The ProTxHash of the masternode: an Identifier, its 32 bytes, the hex Core's RPC shows,
or base58.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `votePoll`: `VotePoll` (required)
    - The vote poll to vote on: a contested resource poll
(VotePoll.createContestedDocumentResourceVotePoll() creates one), or a yes/no poll as
getVotePollsByEndDate returns it.
  - Type declarations: [`VotePoll`](TYPE_REFERENCE.md#type-votepoll)
  - `voteChoice`: `ResourceVoteChoice | YesNoAbstainVoteChoiceName` (required)
    - The vote choice. On a contested resource, a ResourceVoteChoice:
ResourceVoteChoice.towardsIdentity(), ResourceVoteChoice.abstain(), or
ResourceVoteChoice.lock(). On a yes/no poll, 'yes', 'no' or 'abstain'.
  - Type declarations: [`ResourceVoteChoice`](TYPE_REFERENCE.md#type-resourcevotechoice), [`YesNoAbstainVoteChoiceName`](TYPE_REFERENCE.md#type-yesnoabstainvotechoicename)
  - `votingKey`: `IdentityPublicKey` (required)
    - The masternode's voting public key.
This should be the voting key associated with the masternode.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key for the masternode's voting key.
Use IdentitySigner to add the voting key before calling.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.Vote>`
  - Type declarations: [`wasm.Vote`](TYPE_REFERENCE.md#type-vote)

Example:
```javascript
const result = await sdk.voting.masternodeVote({ masternodeProTxHash, votePoll, voteChoice, votingKey, signer });
```

**Decision Proposal Vote** - `decisionProposals.vote`
*Cast a yes, no, or abstain vote on an active decision proposal. Requires protocol 15. Enter the masternode ProTxHash in the shared Identity ID field and its registered voting WIF in the Private Key field.*

Signature: `vote(options: wasm.DecisionProposalVoteOptions): Promise<wasm.Vote>`

Parameters:
- `options`: `wasm.DecisionProposalVoteOptions` (required)
  - Type declarations: [`wasm.DecisionProposalVoteOptions`](TYPE_REFERENCE.md#type-decisionproposalvoteoptions)
  - `masternodeProTxHash`: `IdentifierLike` (required)
    - The ProTxHash of the masternode: an Identifier, its 32 bytes, the hex Core's RPC shows,
or base58.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `proposalId`: `IdentifierLike` (required)
    - The proposal.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `voteChoice`: `YesNoAbstainVoteChoiceName` (required)
    - The answer. A masternode may vote 5 times on a proposal, but not give the answer it
already gave.
  - Type declarations: [`YesNoAbstainVoteChoiceName`](TYPE_REFERENCE.md#type-yesnoabstainvotechoicename)
  - `votingKey`: `IdentityPublicKey` (required)
    - The masternode's voting public key.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer holding the private key of the voting key.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.Vote>`
  - Type declarations: [`wasm.Vote`](TYPE_REFERENCE.md#type-vote)

Example:
```javascript
const result = await sdk.decisionProposals.vote({ masternodeProTxHash, proposalId, voteChoice: 'yes', votingKey, signer });
```

**Multiple-choice Proposal Vote** - `decisionProposals.multipleChoice.vote`
*Cast a vote on an active multiple-choice proposal. Requires protocol 15. Enter the masternode ProTxHash in the shared Identity ID field and its registered voting WIF in the Private Key field.*

Signature: `vote(options: wasm.MultipleChoiceProposalVoteOptions): Promise<wasm.Vote>`

Parameters:
- `options`: `wasm.MultipleChoiceProposalVoteOptions` (required)
  - Type declarations: [`wasm.MultipleChoiceProposalVoteOptions`](TYPE_REFERENCE.md#type-multiplechoiceproposalvoteoptions)
  - `masternodeProTxHash`: `IdentifierLike` (required)
    - The ProTxHash of the masternode: an Identifier, its 32 bytes, the hex Core's RPC shows,
or base58.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `proposalId`: `IdentifierLike` (required)
    - The proposal.
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `voteChoice`: `MultipleChoiceVoteChoice` (required)
    - The answer.
  - Type declarations: [`MultipleChoiceVoteChoice`](TYPE_REFERENCE.md#type-multiplechoicevotechoice)
  - `votingKey`: `IdentityPublicKey` (required)
    - The masternode's voting public key.
  - Type declarations: [`IdentityPublicKey`](TYPE_REFERENCE.md#type-identitypublickey)
  - `signer`: `IdentitySigner` (required)
    - Signer holding the private key of the voting key.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.Vote>`
  - Type declarations: [`wasm.Vote`](TYPE_REFERENCE.md#type-vote)

Example:
```javascript
const result = await sdk.decisionProposals.multipleChoice.vote({ masternodeProTxHash, proposalId, voteChoice: { choiceId }, votingKey, signer });
```

#### Platform Address Transitions

**Address Transfer** - `addresses.transfer`
*Transfer credits between Platform addresses*

Signature: `transfer(options: wasm.AddressFundsTransferOptions): Promise<Map<string, wasm.PlatformAddressInfo>>`

Parameters:
- `options`: `wasm.AddressFundsTransferOptions` (required)
  - - Transfer options including inputs, outputs, and signer
  - Type declarations: [`wasm.AddressFundsTransferOptions`](TYPE_REFERENCE.md#type-addressfundstransferoptions)
  - `inputs`: `PlatformAddressInput[]` (required)
    - Array of input addresses with amounts to spend.
Use PlatformAddressInput for typed inputs (nonces fetched automatically).
  - Type declarations: [`PlatformAddressInput`](TYPE_REFERENCE.md#type-platformaddressinput)
  - `outputs`: `PlatformAddressOutput[]` (required)
    - Array of output addresses with amounts to receive.
Use PlatformAddressOutput for typed outputs.
  - Type declarations: [`PlatformAddressOutput`](TYPE_REFERENCE.md#type-platformaddressoutput)
  - `signer`: `PlatformAddressSigner` (required)
    - Signer containing private keys for all input addresses.
Use PlatformAddressSigner to add keys before calling transfer.
  - Type declarations: [`PlatformAddressSigner`](TYPE_REFERENCE.md#type-platformaddresssigner)
  - `feeStrategy`: `FeeStrategyStep[]` (optional)
    - Fee strategy defining how transaction fees are paid.
Array of FeeStrategyStep, each specifying to deduct from an input or reduce an output.
  - Type declarations: [`FeeStrategyStep`](TYPE_REFERENCE.md#type-feestrategystep)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<Map<string, wasm.PlatformAddressInfo>>`
  - Type declarations: [`wasm.PlatformAddressInfo`](TYPE_REFERENCE.md#type-platformaddressinfo)

Example:
```javascript
import { PlatformAddressSigner, PrivateKey } from '@dashevo/evo-sdk';
const signer = new PlatformAddressSigner();
const senderAddress = signer.addKey(PrivateKey.fromWIF(addressPrivateKeyWif));
const addressInfo = await sdk.addresses.get(senderAddress);
if (!addressInfo) throw new Error('Platform Address is not funded');
const input = { address: senderAddress.toBech32m(network), amount: BigInt(amount) };
const output = { address: recipientAddress, amount: BigInt(amount) };
await sdk.addresses.transfer({ inputs: [input], outputs: [output], signer });
```

**Top Up Identity from Address** - `addresses.topUpIdentity`
*Top up an identity using Platform address credits*

Signature: `topUpIdentity(options: wasm.IdentityTopUpFromAddressesOptions): Promise<wasm.IdentityTopUpFromAddressesResult>`

Parameters:
- `options`: `wasm.IdentityTopUpFromAddressesOptions` (required)
  - - Top up options including identity ID, inputs, and signer
  - Type declarations: [`wasm.IdentityTopUpFromAddressesOptions`](TYPE_REFERENCE.md#type-identitytopupfromaddressesoptions)
  - `identity`: `Identity` (required)
    - The identity to top up.
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `inputs`: `PlatformAddressInput[]` (required)
    - Array of input addresses with amounts to use for top up.
Use PlatformAddressInput for typed inputs (nonces fetched automatically).
  - Type declarations: [`PlatformAddressInput`](TYPE_REFERENCE.md#type-platformaddressinput)
  - `signer`: `PlatformAddressSigner` (required)
    - Signer containing private keys for all input addresses.
Use PlatformAddressSigner to add keys before calling top up.
  - Type declarations: [`PlatformAddressSigner`](TYPE_REFERENCE.md#type-platformaddresssigner)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.IdentityTopUpFromAddressesResult>`
  - Type declarations: [`wasm.IdentityTopUpFromAddressesResult`](TYPE_REFERENCE.md#type-identitytopupfromaddressesresult)

Example:
```javascript
const identity = await sdk.identities.fetch(identityId);
if (!identity) throw new Error('Identity not found');
import { PlatformAddressSigner, PrivateKey } from '@dashevo/evo-sdk';
const signer = new PlatformAddressSigner();
const senderAddress = signer.addKey(PrivateKey.fromWIF(addressPrivateKeyWif));
const addressInfo = await sdk.addresses.get(senderAddress);
if (!addressInfo) throw new Error('Platform Address is not funded');
const input = { address: senderAddress.toBech32m(network), amount: BigInt(amount) };
await sdk.addresses.topUpIdentity({ identity, inputs: [input], signer });
```

**Withdraw to Core** - `addresses.withdraw`
*Withdraw Platform address credits to Dash Core*

Signature: `withdraw(options: wasm.AddressFundsWithdrawOptions): Promise<Map<string, wasm.PlatformAddressInfo>>`

Parameters:
- `options`: `wasm.AddressFundsWithdrawOptions` (required)
  - - Withdrawal options including inputs, output script, pooling, and signer
  - Type declarations: [`wasm.AddressFundsWithdrawOptions`](TYPE_REFERENCE.md#type-addressfundswithdrawoptions)
  - `inputs`: `PlatformAddressInput[]` (required)
    - Array of input addresses with amounts to withdraw.
Use PlatformAddressInput for typed inputs (nonces fetched automatically).
  - Type declarations: [`PlatformAddressInput`](TYPE_REFERENCE.md#type-platformaddressinput)
  - `changeOutput`: `PlatformAddressOutput` (optional)
    - Optional change output address and amount.
If provided, specifies where to send any change from the withdrawal.
  - Type declarations: [`PlatformAddressOutput`](TYPE_REFERENCE.md#type-platformaddressoutput)
  - `feeStrategy`: `FeeStrategyStep[]` (optional)
    - Fee strategy defining how transaction fees are paid.
Array of FeeStrategyStep, each specifying to deduct from an input or reduce an output.
  - Type declarations: [`FeeStrategyStep`](TYPE_REFERENCE.md#type-feestrategystep)
  - `coreFeePerByte`: `number` (required)
    - Core (L1) fee per byte for the withdrawal transaction.
This determines the mining fee for the Core blockchain transaction.
  - `pooling`: `Pooling` (required)
    - Pooling strategy for the withdrawal.
- Pooling.Never: Create individual withdrawal transaction
- Pooling.IfAvailable: Join pool if available, otherwise individual
- Pooling.Standard: Wait to join pool (may take longer)
  - Type declarations: [`Pooling`](TYPE_REFERENCE.md#type-pooling)
  - `outputScript`: `CoreScript` (required)
    - Core output script specifying the L1 destination address.
Use CoreScript.newP2PKH() or CoreScript.newP2SH() to create.
  - Type declarations: [`CoreScript`](TYPE_REFERENCE.md#type-corescript)
  - `signer`: `PlatformAddressSigner` (required)
    - Signer containing private keys for all input addresses.
Use PlatformAddressSigner to add keys before calling withdraw.
  - Type declarations: [`PlatformAddressSigner`](TYPE_REFERENCE.md#type-platformaddresssigner)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<Map<string, wasm.PlatformAddressInfo>>`
  - Type declarations: [`wasm.PlatformAddressInfo`](TYPE_REFERENCE.md#type-platformaddressinfo)

Example:
```javascript
import { PlatformAddressSigner, PrivateKey } from '@dashevo/evo-sdk';
const signer = new PlatformAddressSigner();
const senderAddress = signer.addKey(PrivateKey.fromWIF(addressPrivateKeyWif));
const addressInfo = await sdk.addresses.get(senderAddress);
if (!addressInfo) throw new Error('Platform Address is not funded');
const input = { address: senderAddress.toBech32m(network), amount: BigInt(amount) };
import { CoreScript, PoolingWasm, wallet } from '@dashevo/evo-sdk';
const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
async function coreScriptFromAddress(address) {
  if (!await wallet.validateAddress(address, network)) throw new Error('Dash Core address is invalid for the selected network');
  let value = 0n;
  for (const character of address) {
    value = value * 58n + BigInt(BASE58_ALPHABET.indexOf(character));
  }
  const decoded = [];
  while (value > 0n) { decoded.unshift(Number(value & 255n)); value >>= 8n; }
  for (const character of address) { if (character !== '1') break; decoded.unshift(0); }
  const payload = Uint8Array.from(decoded.slice(0, 21));
  const hash = payload.slice(1);
  if ([0x4c, 0x8c].includes(payload[0])) return CoreScript.fromP2PKH(hash);
  if ([0x10, 0x13].includes(payload[0])) return CoreScript.fromP2SH(hash);
  throw new Error('Unsupported Dash Core address version');
}
const outputScript = await coreScriptFromAddress(toAddress);
const parsedCoreFeePerByte = coreFeePerByte == null || coreFeePerByte === '' ? 1 : Number(coreFeePerByte);
if (!Number.isSafeInteger(parsedCoreFeePerByte) || parsedCoreFeePerByte < 0 || parsedCoreFeePerByte > 0xffffffff) throw new Error('Core fee per byte must be an unsigned 32-bit integer');
await sdk.addresses.withdraw({ inputs: [input], coreFeePerByte: parsedCoreFeePerByte, pooling: PoolingWasm.Never, outputScript, signer });
```

**Transfer from Identity to Address** - `addresses.transferFromIdentity`
*Transfer credits from an identity to Platform addresses*

Signature: `transferFromIdentity(options: wasm.IdentityTransferToAddressesOptions): Promise<wasm.IdentityTransferToAddressesResult>`

Parameters:
- `options`: `wasm.IdentityTransferToAddressesOptions` (required)
  - - Transfer options including identity ID, outputs, and signer
  - Type declarations: [`wasm.IdentityTransferToAddressesOptions`](TYPE_REFERENCE.md#type-identitytransfertoaddressesoptions)
  - `identity`: `Identity` (required)
    - The identity to transfer credits from.
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `outputs`: `PlatformAddressOutput[]` (required)
    - Array of output addresses with amounts to receive.
Use PlatformAddressOutput for typed outputs.
  - Type declarations: [`PlatformAddressOutput`](TYPE_REFERENCE.md#type-platformaddressoutput)
  - `signer`: `IdentitySigner` (required)
    - Signer containing the private key(s) for signing with identity transfer key(s).
Use IdentitySigner to add keys before calling transfer.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `signingTransferKeyId`: `number` (optional)
    - Optional key ID to use for signing.
If not specified, will auto-select a matching transfer key.
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.IdentityTransferToAddressesResult>`
  - Type declarations: [`wasm.IdentityTransferToAddressesResult`](TYPE_REFERENCE.md#type-identitytransfertoaddressesresult)

Example:
```javascript
import { IdentitySigner } from '@dashevo/evo-sdk';
const identity = await sdk.identities.fetch(identityId);
if (!identity) throw new Error('Identity not found');
const outputs = [{ address: recipientAddress, amount: BigInt(amount) }];
const signer = new IdentitySigner();
signer.addKeyFromWif(privateKeyWif);
await sdk.addresses.transferFromIdentity({ identity, outputs, signer });
```

**Fund Address from Asset Lock** - `addresses.fundFromAssetLock`
*Fund Platform addresses from an asset lock*

Signature: `fundFromAssetLock(options: wasm.AddressFundingFromAssetLockOptions): Promise<Map<string, wasm.PlatformAddressInfo>>`

Parameters:
- `options`: `wasm.AddressFundingFromAssetLockOptions` (required)
  - - Funding options including asset lock proof, outputs, and signer
  - Type declarations: [`wasm.AddressFundingFromAssetLockOptions`](TYPE_REFERENCE.md#type-addressfundingfromassetlockoptions)
  - `assetLockProof`: `AssetLockProof` (required)
    - Asset lock proof from the Core chain.
Use AssetLockProof.createInstantAssetLockProof() or AssetLockProof.createChainAssetLockProof().
  - Type declarations: [`AssetLockProof`](TYPE_REFERENCE.md#type-assetlockproof)
  - `assetLockPrivateKey`: `PrivateKey` (required)
    - Private key for signing the asset lock proof.
This is the private key that controls the asset lock output.
  - Type declarations: [`PrivateKey`](TYPE_REFERENCE.md#type-privatekey)
  - `outputs`: `PlatformAddressOutput[]` (required)
    - Array of output addresses with amounts to fund.
Use PlatformAddressOutput for typed outputs.
  - Type declarations: [`PlatformAddressOutput`](TYPE_REFERENCE.md#type-platformaddressoutput)
  - `signer`: `PlatformAddressSigner` (required)
    - Signer containing private keys for all output addresses.
Use PlatformAddressSigner to add keys before calling fund.
  - Type declarations: [`PlatformAddressSigner`](TYPE_REFERENCE.md#type-platformaddresssigner)
  - `feeStrategy`: `FeeStrategyStep[]` (optional)
    - Fee strategy defining how transaction fees are paid.
Array of FeeStrategyStep, each specifying to deduct from an input or reduce an output.
  - Type declarations: [`FeeStrategyStep`](TYPE_REFERENCE.md#type-feestrategystep)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<Map<string, wasm.PlatformAddressInfo>>`
  - Type declarations: [`wasm.PlatformAddressInfo`](TYPE_REFERENCE.md#type-platformaddressinfo)

Example:
```javascript
import { AssetLockProof, FeeStrategyStep, PlatformAddressSigner, PrivateKey } from '@dashevo/evo-sdk';
const assetLockProof = AssetLockProof.fromHex(assetLockProofHex);
const assetLockPrivateKey = PrivateKey.fromWIF(assetLockPrivateKeyWif);
const signer = new PlatformAddressSigner();
signer.addKey(PrivateKey.fromWIF(addressPrivateKeyWif));
const outputs = [{ address: recipientAddress }];
const feeStrategy = [FeeStrategyStep.reduceOutput(0)];
await sdk.addresses.fundFromAssetLock({ assetLockProof, assetLockPrivateKey, outputs, feeStrategy, signer });
```

**Create Identity from Address** - `addresses.createIdentity`
*Create a new identity funded from Platform addresses*

Signature: `createIdentity(options: wasm.IdentityCreateFromAddressesOptions): Promise<wasm.IdentityCreateFromAddressesResult>`

Parameters:
- `options`: `wasm.IdentityCreateFromAddressesOptions` (required)
  - - Creation options including identity, inputs, and signers
  - Type declarations: [`wasm.IdentityCreateFromAddressesOptions`](TYPE_REFERENCE.md#type-identitycreatefromaddressesoptions)
  - `identity`: `Identity` (required)
    - The identity to create (with public keys set up).
Use Identity.create() to build the identity structure first.
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `inputs`: `PlatformAddressInput[]` (required)
    - Array of input addresses with amounts to use for funding.
Use PlatformAddressInput for typed inputs (nonces fetched automatically).
  - Type declarations: [`PlatformAddressInput`](TYPE_REFERENCE.md#type-platformaddressinput)
  - `changeOutput`: `PlatformAddressOutput` (optional)
    - Optional change output address and amount.
If provided, remaining credits will be sent to this address.
  - Type declarations: [`PlatformAddressOutput`](TYPE_REFERENCE.md#type-platformaddressoutput)
  - `identitySigner`: `IdentitySigner` (required)
    - Signer containing private keys for the identity's public keys.
Use IdentitySigner to add keys for signing identity key proofs.
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `addressSigner`: `PlatformAddressSigner` (required)
    - Signer containing private keys for all input addresses.
Use PlatformAddressSigner to add keys for signing address inputs.
  - Type declarations: [`PlatformAddressSigner`](TYPE_REFERENCE.md#type-platformaddresssigner)
  - `settings`: `PutSettings` (optional)
    - Optional settings for the broadcast operation.
Includes retries, timeouts, userFeeIncrease, etc.
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.IdentityCreateFromAddressesResult>`
  - Type declarations: [`wasm.IdentityCreateFromAddressesResult`](TYPE_REFERENCE.md#type-identitycreatefromaddressesresult)

Example:
```javascript
import { Identifier, Identity, IdentityPublicKeyInCreation, IdentitySigner, KeyType, PlatformAddressSigner, PrivateKey, Purpose, SecurityLevel } from '@dashevo/evo-sdk';
const identityPrivateKey = PrivateKey.fromWIF(identityPrivateKeyWif);
const identity = new Identity(Identifier.fromBytes(crypto.getRandomValues(new Uint8Array(32))));
const identityPublicKey = new IdentityPublicKeyInCreation({ keyId: 0, purpose: Purpose.AUTHENTICATION, securityLevel: SecurityLevel.MASTER, keyType: KeyType.ECDSA_SECP256K1, data: identityPrivateKey.getPublicKey().toBytes() }).toIdentityPublicKey();
identity.addPublicKey(identityPublicKey);
const addressSigner = new PlatformAddressSigner();
const derivedAddress = addressSigner.addKey(PrivateKey.fromWIF(addressPrivateKeyWif));
const inputs = [{ address: derivedAddress.toBech32m(network), amount: BigInt(amount) }];
const identitySigner = new IdentitySigner();
identitySigner.addKey(identityPrivateKey);
await sdk.addresses.createIdentity({ identity, inputs, identitySigner, addressSigner });
```

#### Contract Moderation

**Ban User** - `contracts.banUser`
*Ban a target identity on a contract that enables bans. An active suspension is removed. Enter the acting identity in the shared Identity ID field and use its unbounded CRITICAL authentication key. Requires protocol 14.*

Signature: `banUser(options: wasm.ContractBanOptions): Promise<wasm.ContractModerationResult>`

Parameters:
- `options`: `wasm.ContractBanOptions` (required)
  - Type declarations: [`wasm.ContractBanOptions`](TYPE_REFERENCE.md#type-contractbanoptions)
  - `identity`: `Identity` (required)
    - The moderating identity: the contract owner or a named moderator
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `contractId`: `IdentifierLike` (required)
    - The moderated contract
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `identityId`: `IdentifierLike` (required)
    - The identity to moderate
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `signer`: `IdentitySigner` (required)
    - Signer holding a CRITICAL authentication key without contract bounds of the identity
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional broadcast settings
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)
  - `reason`: `ContractModerationReason` (required)
    - Why. Stored with the banlist entry, so anyone reading the list reads it.
  - Type declarations: [`ContractModerationReason`](TYPE_REFERENCE.md#type-contractmoderationreason)

Returns:

- `Promise<wasm.ContractModerationResult>`
  - Type declarations: [`wasm.ContractModerationResult`](TYPE_REFERENCE.md#type-contractmoderationresult)

Example:
```javascript
const result = await sdk.contracts.banUser({ identity, contractId, signer, identityId, reason });
```

**Unban User** - `contracts.unbanUser`
*Remove a target identity from a contract banlist. Enter the acting identity in the shared Identity ID field and use its unbounded CRITICAL authentication key. Requires protocol 14.*

Signature: `unbanUser(options: wasm.ContractModerationOptions): Promise<wasm.ContractModerationResult>`

Parameters:
- `options`: `wasm.ContractModerationOptions` (required)
  - Type declarations: [`wasm.ContractModerationOptions`](TYPE_REFERENCE.md#type-contractmoderationoptions)
  - `identity`: `Identity` (required)
    - The moderating identity: the contract owner or a named moderator
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `contractId`: `IdentifierLike` (required)
    - The moderated contract
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `identityId`: `IdentifierLike` (required)
    - The identity to moderate
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `signer`: `IdentitySigner` (required)
    - Signer holding a CRITICAL authentication key without contract bounds of the identity
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional broadcast settings
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.ContractModerationResult>`
  - Type declarations: [`wasm.ContractModerationResult`](TYPE_REFERENCE.md#type-contractmoderationresult)

Example:
```javascript
const result = await sdk.contracts.unbanUser({ identity, contractId, signer, identityId });
```

**Suspend User** - `contracts.suspendUser`
*Suspend a target identity until the specified block time. Enter the acting identity in the shared Identity ID field and use its unbounded CRITICAL authentication key. Requires protocol 14.*

Signature: `suspendUser(options: wasm.ContractSuspendOptions): Promise<wasm.ContractModerationResult>`

Parameters:
- `options`: `wasm.ContractSuspendOptions` (required)
  - Type declarations: [`wasm.ContractSuspendOptions`](TYPE_REFERENCE.md#type-contractsuspendoptions)
  - `identity`: `Identity` (required)
    - The moderating identity: the contract owner or a named moderator
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `contractId`: `IdentifierLike` (required)
    - The moderated contract
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `identityId`: `IdentifierLike` (required)
    - The identity to moderate
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `signer`: `IdentitySigner` (required)
    - Signer holding a CRITICAL authentication key without contract bounds of the identity
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional broadcast settings
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)
  - `until`: `bigint` (required)
    - The block time, in milliseconds, at which the suspension lapses
  - `reason`: `ContractModerationReason` (required)
    - Why. Stored with the suspension list entry, so anyone reading the list reads it.
  - Type declarations: [`ContractModerationReason`](TYPE_REFERENCE.md#type-contractmoderationreason)

Returns:

- `Promise<wasm.ContractModerationResult>`
  - Type declarations: [`wasm.ContractModerationResult`](TYPE_REFERENCE.md#type-contractmoderationresult)

Example:
```javascript
const result = await sdk.contracts.suspendUser({ identity, contractId, signer, identityId, until: BigInt(until), reason });
```

**Unsuspend User** - `contracts.unsuspendUser`
*End a target identity’s suspension on the contract. Enter the acting identity in the shared Identity ID field and use its unbounded CRITICAL authentication key. Requires protocol 14.*

Signature: `unsuspendUser(options: wasm.ContractModerationOptions): Promise<wasm.ContractModerationResult>`

Parameters:
- `options`: `wasm.ContractModerationOptions` (required)
  - Type declarations: [`wasm.ContractModerationOptions`](TYPE_REFERENCE.md#type-contractmoderationoptions)
  - `identity`: `Identity` (required)
    - The moderating identity: the contract owner or a named moderator
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `contractId`: `IdentifierLike` (required)
    - The moderated contract
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `identityId`: `IdentifierLike` (required)
    - The identity to moderate
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `signer`: `IdentitySigner` (required)
    - Signer holding a CRITICAL authentication key without contract bounds of the identity
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional broadcast settings
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.ContractModerationResult>`
  - Type declarations: [`wasm.ContractModerationResult`](TYPE_REFERENCE.md#type-contractmoderationresult)

Example:
```javascript
const result = await sdk.contracts.unsuspendUser({ identity, contractId, signer, identityId });
```

**Warn User** - `contracts.warnUser`
*Add a warning for a target identity on a contract that enables warnings. Enter the acting identity in the shared Identity ID field and use its unbounded CRITICAL authentication key. Requires protocol 14.*

Signature: `warnUser(options: wasm.ContractWarnOptions): Promise<wasm.ContractModerationResult>`

Parameters:
- `options`: `wasm.ContractWarnOptions` (required)
  - Type declarations: [`wasm.ContractWarnOptions`](TYPE_REFERENCE.md#type-contractwarnoptions)
  - `identity`: `Identity` (required)
    - The moderating identity: the contract owner or a named moderator
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `contractId`: `IdentifierLike` (required)
    - The moderated contract
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `identityId`: `IdentifierLike` (required)
    - The identity to moderate
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `signer`: `IdentitySigner` (required)
    - Signer holding a CRITICAL authentication key without contract bounds of the identity
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional broadcast settings
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)
  - `reason`: `ContractModerationReason` (required)
    - Why. Stored with the warning, so anyone reading the list reads it.
  - Type declarations: [`ContractModerationReason`](TYPE_REFERENCE.md#type-contractmoderationreason)

Returns:

- `Promise<wasm.ContractModerationResult>`
  - Type declarations: [`wasm.ContractModerationResult`](TYPE_REFERENCE.md#type-contractmoderationresult)

Example:
```javascript
const result = await sdk.contracts.warnUser({ identity, contractId, signer, identityId, reason });
```

**Clear User Warnings** - `contracts.clearUserWarnings`
*Clear all warnings for the target identity on the contract. Enter the acting identity in the shared Identity ID field and use its unbounded CRITICAL authentication key. Requires protocol 14.*

Signature: `clearUserWarnings(options: wasm.ContractModerationOptions): Promise<wasm.ContractModerationResult>`

Parameters:
- `options`: `wasm.ContractModerationOptions` (required)
  - Type declarations: [`wasm.ContractModerationOptions`](TYPE_REFERENCE.md#type-contractmoderationoptions)
  - `identity`: `Identity` (required)
    - The moderating identity: the contract owner or a named moderator
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `contractId`: `IdentifierLike` (required)
    - The moderated contract
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `identityId`: `IdentifierLike` (required)
    - The identity to moderate
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `signer`: `IdentitySigner` (required)
    - Signer holding a CRITICAL authentication key without contract bounds of the identity
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional broadcast settings
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.ContractModerationResult>`
  - Type declarations: [`wasm.ContractModerationResult`](TYPE_REFERENCE.md#type-contractmoderationresult)

Example:
```javascript
const result = await sdk.contracts.clearUserWarnings({ identity, contractId, signer, identityId });
```

**Moderator Delete Document** - `contracts.moderatorDeleteDocument`
*Delete a document within the document type’s moderator deletion window. Enter the acting identity in the shared Identity ID field and use its unbounded CRITICAL authentication key. Requires protocol 14.*

Signature: `moderatorDeleteDocument(options: wasm.ContractDeleteDocumentOptions): Promise<wasm.ContractDocumentRemovalResult | undefined>`

Parameters:
- `options`: `wasm.ContractDeleteDocumentOptions` (required)
  - Type declarations: [`wasm.ContractDeleteDocumentOptions`](TYPE_REFERENCE.md#type-contractdeletedocumentoptions)
  - `identity`: `Identity` (required)
    - The moderating identity: the contract owner or a named moderator
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `contractId`: `IdentifierLike` (required)
    - The moderated contract
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `documentTypeName`: `string` (required)
    - The document type of the document
  - `documentId`: `IdentifierLike` (required)
    - The document to delete
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `reason`: `ContractModerationReason` (optional)
    - Why. Stored with the removal record, so anyone reading the records reads it. Both of its
parts are optional for a deletion: left out, no code and an empty text are stored.
  - Type declarations: [`ContractModerationReason`](TYPE_REFERENCE.md#type-contractmoderationreason)
  - `signer`: `IdentitySigner` (required)
    - Signer holding a CRITICAL authentication key without contract bounds of the identity
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional broadcast settings
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.ContractDocumentRemovalResult | undefined>`
  - Type declarations: [`wasm.ContractDocumentRemovalResult`](TYPE_REFERENCE.md#type-contractdocumentremovalresult)

Example:
```javascript
const result = await sdk.contracts.moderatorDeleteDocument({ identity, contractId, signer, documentTypeName, documentId, reason });
```

**Moderator Propose Settled Document Deletion** - `contracts.moderatorDeleteSettledDocument`
*Propose a seated team action to delete a document past its moderator deletion window. The proposal counts as the first approval. Enter the acting identity in the shared Identity ID field and use its unbounded CRITICAL authentication key. Requires protocol 14.*

Signature: `moderatorDeleteSettledDocument(options: wasm.ContractDeleteSettledDocumentOptions): Promise<wasm.ContractTeamActionSignatureResult>`

Parameters:
- `options`: `wasm.ContractDeleteSettledDocumentOptions` (required)
  - Type declarations: [`wasm.ContractDeleteSettledDocumentOptions`](TYPE_REFERENCE.md#type-contractdeletesettleddocumentoptions)
  - `identity`: `Identity` (required)
    - The proposing identity: a member of the contract's seated moderation team
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `contractId`: `IdentifierLike` (required)
    - The moderated contract
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `documentTypeName`: `string` (required)
    - The document type of the document
  - `documentId`: `IdentifierLike` (required)
    - The settled document to delete
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `reason`: `ContractModerationReason` (required)
    - Why. Needed: it names a reason document the seated team's proposal lists (41203). Stored
with the team action and with the removal record the deletion leaves, so anyone reading
them reads it.
  - Type declarations: [`ContractModerationReason`](TYPE_REFERENCE.md#type-contractmoderationreason)
  - `signer`: `IdentitySigner` (required)
    - Signer holding a CRITICAL authentication key without contract bounds of the identity
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional broadcast settings
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.ContractTeamActionSignatureResult>`
  - Type declarations: [`wasm.ContractTeamActionSignatureResult`](TYPE_REFERENCE.md#type-contractteamactionsignatureresult)

Example:
```javascript
const result = await sdk.contracts.moderatorDeleteSettledDocument({ identity, contractId, signer, documentTypeName, documentId, reason });
```

**Moderator Approve Team Action** - `contracts.moderatorApproveTeamAction`
*Approve an open moderation team action. The final required approval executes the action. Enter the acting identity in the shared Identity ID field and use its unbounded CRITICAL authentication key. Requires protocol 14.*

Signature: `moderatorApproveTeamAction(options: wasm.ContractApproveTeamActionOptions): Promise<wasm.ContractTeamActionSignatureResult>`

Parameters:
- `options`: `wasm.ContractApproveTeamActionOptions` (required)
  - Type declarations: [`wasm.ContractApproveTeamActionOptions`](TYPE_REFERENCE.md#type-contractapproveteamactionoptions)
  - `identity`: `Identity` (required)
    - The approving identity: a member of the contract's seated moderation team
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `contractId`: `IdentifierLike` (required)
    - The moderated contract
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `actionId`: `IdentifierLike` (required)
    - The team action to approve, by the id its proposal returned
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `signer`: `IdentitySigner` (required)
    - Signer holding a CRITICAL authentication key without contract bounds of the identity
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional broadcast settings
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.ContractTeamActionSignatureResult>`
  - Type declarations: [`wasm.ContractTeamActionSignatureResult`](TYPE_REFERENCE.md#type-contractteamactionsignatureresult)

Example:
```javascript
const result = await sdk.contracts.moderatorApproveTeamAction({ identity, contractId, signer, actionId });
```

**Moderator Restore Document** - `contracts.moderatorRestoreDocument`
*Restore a document from its pre-deletion snapshot within one week of a moderator deletion that kept a removal record. Settled team deletions are permanent. Enter the acting identity in the shared Identity ID field and use its unbounded CRITICAL authentication key. Requires protocol 14.*

Signature: `moderatorRestoreDocument(options: wasm.ContractRestoreDocumentOptions): Promise<wasm.ContractDocumentRemovalResult>`

Parameters:
- `options`: `wasm.ContractRestoreDocumentOptions` (required)
  - Type declarations: [`wasm.ContractRestoreDocumentOptions`](TYPE_REFERENCE.md#type-contractrestoredocumentoptions)
  - `identity`: `Identity` (required)
    - The moderating identity: the contract owner or a named moderator
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `contractId`: `IdentifierLike` (required)
    - The moderated contract
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `documentTypeName`: `string` (required)
    - The document type of the document
  - `document`: `Document` (required)
    - The document to bring back, as it was when it was deleted: the document as fetched before
the deletion. It is serialized under the contract's current document type and must hash
to what its removal record holds.
  - Type declarations: [`Document`](TYPE_REFERENCE.md#type-document)
  - `signer`: `IdentitySigner` (required)
    - Signer holding a CRITICAL authentication key without contract bounds of the identity
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional broadcast settings
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.ContractDocumentRemovalResult>`
  - Type declarations: [`wasm.ContractDocumentRemovalResult`](TYPE_REFERENCE.md#type-contractdocumentremovalresult)

Example:
```javascript
const contract = await sdk.contracts.fetch(contractId);
const document = Document.fromBase64(documentSnapshot, contract, documentTypeName, sdk.version());
await sdk.contracts.moderatorRestoreDocument({ identity, contractId, signer, documentTypeName, document });
```

**Moderator Change Document Fields** - `contracts.moderatorChangeDocumentFields`
*Change top-level fields reserved for moderators by the document type. Enter the acting identity in the shared Identity ID field and use its unbounded CRITICAL authentication key. Requires protocol 14.*

Signature: `moderatorChangeDocumentFields(options: wasm.ContractChangeDocumentFieldsOptions): Promise<wasm.Document>`

Parameters:
- `options`: `wasm.ContractChangeDocumentFieldsOptions` (required)
  - Type declarations: [`wasm.ContractChangeDocumentFieldsOptions`](TYPE_REFERENCE.md#type-contractchangedocumentfieldsoptions)
  - `identity`: `Identity` (required)
    - The moderating identity: the contract owner, a named moderator or a seated team's member
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `contractId`: `IdentifierLike` (required)
    - The moderated contract
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `documentTypeName`: `string` (required)
    - The document type of the document
  - `documentId`: `IdentifierLike` (required)
    - The document to change
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `fields`: `Record<string, unknown>` (required)
    - Each field to set, by its top-level property name, `null` removing it. Values are read as
the document type's properties are: an identifier as a base58 string, bytes as base64.
  - `reason`: `ContractModerationReason` (optional)
    - Why. A seated team names a reason document its proposal lists; both parts are otherwise
optional, and left out, no code and an empty text are sent.
  - Type declarations: [`ContractModerationReason`](TYPE_REFERENCE.md#type-contractmoderationreason)
  - `signer`: `IdentitySigner` (required)
    - Signer holding a CRITICAL authentication key without contract bounds of the identity
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional broadcast settings
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.Document>`
  - Type declarations: [`wasm.Document`](TYPE_REFERENCE.md#type-document)

Example:
```javascript
const result = await sdk.contracts.moderatorChangeDocumentFields({ identity, contractId, signer, documentTypeName, documentId, fields, reason });
```

**Claim Contract Fees** - `contracts.claimFees`
*Claim an eligible contract fee pot once per epoch. Enter the acting identity in the shared Identity ID field and use its unbounded CRITICAL authentication key. Requires protocol 14.*

Signature: `claimFees(options: wasm.ContractClaimFeesOptions): Promise<wasm.ContractClaimFeesResult>`

Parameters:
- `options`: `wasm.ContractClaimFeesOptions` (required)
  - Type declarations: [`wasm.ContractClaimFeesOptions`](TYPE_REFERENCE.md#type-contractclaimfeesoptions)
  - `identity`: `Identity` (required)
    - The claiming identity
  - Type declarations: [`Identity`](TYPE_REFERENCE.md#type-identity)
  - `contractId`: `IdentifierLike` (required)
    - The contract whose pot is paid out
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `pot`: `ContractFeePotKind` (required)
    - The pot to pay out
  - Type declarations: [`ContractFeePotKind`](TYPE_REFERENCE.md#type-contractfeepotkind)
  - `signer`: `IdentitySigner` (required)
    - Signer holding a CRITICAL authentication key without contract bounds of the identity
  - Type declarations: [`IdentitySigner`](TYPE_REFERENCE.md#type-identitysigner)
  - `settings`: `PutSettings` (optional)
    - Optional broadcast settings
  - Type declarations: [`PutSettings`](TYPE_REFERENCE.md#type-putsettings)

Returns:

- `Promise<wasm.ContractClaimFeesResult>`
  - Type declarations: [`wasm.ContractClaimFeesResult`](TYPE_REFERENCE.md#type-contractclaimfeesresult)

Example:
```javascript
const result = await sdk.contracts.claimFees({ identity, contractId, signer, pot });
```

## Wallet Helpers

### Pattern
The `wallet` namespace is a package-level export, called without an SDK instance or platform connection — it runs locally in the WebAssembly runtime:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const result = await wallet.<method>(params);
```

### Available Wallet Helpers
#### Wallet Utilities

*Wallet helpers run locally in the WebAssembly runtime and never contact Dash Platform — no connection is created or required. Operations that take a network use the value selected in the site's network selector.*

**Generate Mnemonic** - `wallet.generateMnemonic`
*Generate a random BIP39 mnemonic seed phrase. Generated key material is for testing only — never use it to store real funds.*

Signature: `generateMnemonic(params?: wasm.GenerateMnemonicParams): Promise<string>`

Parameters:
- `params`: `wasm.GenerateMnemonicParams` (optional)
  - Type declarations: [`wasm.GenerateMnemonicParams`](TYPE_REFERENCE.md#type-generatemnemonicparams)
  - `wordCount`: `number` (optional)
  - `languageCode`: `string` (optional)

Returns:

- `Promise<string>`

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const mnemonic = await wallet.generateMnemonic({ wordCount: 12 });
```

**Validate Mnemonic** - `wallet.validateMnemonic`
*Check whether a BIP39 mnemonic seed phrase is valid. Select the matching language for non-English wordlists; the default check does not detect every language.*

Signature: `validateMnemonic(mnemonic: string, languageCode?: string): Promise<boolean>`

Parameters:
- `mnemonic`: `string` (required)

- `languageCode`: `string` (optional)

Returns:

- `Promise<boolean>`

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const isValid = await wallet.validateMnemonic('your seed phrase here …');
```

**Mnemonic to Seed** - `wallet.mnemonicToSeed`
*Derive the 64-byte BIP39 seed (hex-encoded) from a mnemonic seed phrase and optional passphrase.*

Signature: `mnemonicToSeed(mnemonic: string, passphrase?: string): Promise<Uint8Array>`

Parameters:
- `mnemonic`: `string` (required)

- `passphrase`: `string` (optional)

Returns:

- `Promise<Uint8Array>`

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const seedBytes = await wallet.mnemonicToSeed('your seed phrase here …');
```

**Generate Key Pair** - `wallet.generateKeyPair`
*Generate a random private key with its public key and address. The network comes from the site's network selector. Generated key material is for testing only — never use it to store real funds.*

Signature: `generateKeyPair(network: NetworkLike): Promise<wasm.KeyPair>`

Parameters:
- `network`: `NetworkLike` (required)
  - Type declarations: [`NetworkLike`](TYPE_REFERENCE.md#type-networklike)

Returns:

- `Promise<wasm.KeyPair>`
  - Type declarations: [`wasm.KeyPair`](TYPE_REFERENCE.md#type-keypair)

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const keyPair = await wallet.generateKeyPair('testnet');
```

**Generate Key Pairs** - `wallet.generateKeyPairs`
*Generate multiple random key pairs at once. The network comes from the site's network selector. Generated key material is for testing only — never use it to store real funds.*

Signature: `generateKeyPairs(network: NetworkLike, count: number): Promise<wasm.KeyPair[]>`

Parameters:
- `network`: `NetworkLike` (required)
  - Type declarations: [`NetworkLike`](TYPE_REFERENCE.md#type-networklike)

- `count`: `number` (required)

Returns:

- `Promise<wasm.KeyPair[]>`
  - Type declarations: [`wasm.KeyPair`](TYPE_REFERENCE.md#type-keypair)

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const keyPairs = await wallet.generateKeyPairs('testnet', 3);
```

**Key Pair from WIF** - `wallet.keyPairFromWif`
*Import a private key from WIF and show its public key and address. The WIF version prefix determines the network, so the site's network selector does not affect this operation.*

Signature: `keyPairFromWif(privateKeyWif: string): Promise<wasm.KeyPair>`

Parameters:
- `privateKeyWif`: `string` (required)

Returns:

- `Promise<wasm.KeyPair>`
  - Type declarations: [`wasm.KeyPair`](TYPE_REFERENCE.md#type-keypair)

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const keyPair = await wallet.keyPairFromWif('cYourTestnetPrivateKeyWif…');
```

**Key Pair from Hex** - `wallet.keyPairFromHex`
*Import a raw 32-byte private key (64 hex characters) and show its WIF, public key, and address. The network comes from the site's network selector.*

Signature: `keyPairFromHex(privateKeyHex: string, network: NetworkLike): Promise<wasm.KeyPair>`

Parameters:
- `privateKeyHex`: `string` (required)

- `network`: `NetworkLike` (required)
  - Type declarations: [`NetworkLike`](TYPE_REFERENCE.md#type-networklike)

Returns:

- `Promise<wasm.KeyPair>`
  - Type declarations: [`wasm.KeyPair`](TYPE_REFERENCE.md#type-keypair)

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const keyPair = await wallet.keyPairFromHex('c4bb… (64 hex chars)', 'testnet');
```

**Public Key to Address** - `wallet.pubkeyToAddress`
*Convert a compressed public key (hex) to a Dash address. The network comes from the site's network selector.*

Signature: `pubkeyToAddress(pubkeyHex: string, network: NetworkLike): Promise<string>`

Parameters:
- `pubkeyHex`: `string` (required)

- `network`: `NetworkLike` (required)
  - Type declarations: [`NetworkLike`](TYPE_REFERENCE.md#type-networklike)

Returns:

- `Promise<string>`

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const address = await wallet.pubkeyToAddress('0378d4…', 'testnet');
```

**Validate Address** - `wallet.validateAddress`
*Check whether a Dash address is valid for a network. The network comes from the site's network selector.*

Signature: `validateAddress(address: string, network: NetworkLike): Promise<boolean>`

Parameters:
- `address`: `string` (required)

- `network`: `NetworkLike` (required)
  - Type declarations: [`NetworkLike`](TYPE_REFERENCE.md#type-networklike)

Returns:

- `Promise<boolean>`

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const isValid = await wallet.validateAddress('yXSSUfQ8AFeWVionamYzedYSf3PANMazbw', 'testnet');
```

**Sign Message** - `wallet.signMessage`
*Sign an arbitrary message with a private key (WIF) using deterministic ECDSA. The message is signed exactly as entered.*

Signature: `signMessage(message: string, privateKeyWif: string): Promise<string>`

Parameters:
- `message`: `string` (required)

- `privateKeyWif`: `string` (required)

Returns:

- `Promise<string>`

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const signature = await wallet.signMessage('Hello Dash', 'cYourPrivateKeyWif…');
```

**Derive Key from Seed Phrase** - `wallet.deriveKeyFromSeedPhrase`
*Derive the seed-phrase key (the first 32 bytes of the BIP39 seed) with its WIF, public key, and address. The network comes from the site's network selector.*

Signature: `deriveKeyFromSeedPhrase(params: wasm.DeriveKeyFromSeedPhraseParams): Promise<wasm.SeedPhraseKeyInfo>`

Parameters:
- `params`: `wasm.DeriveKeyFromSeedPhraseParams` (required)
  - Type declarations: [`wasm.DeriveKeyFromSeedPhraseParams`](TYPE_REFERENCE.md#type-derivekeyfromseedphraseparams)
  - `mnemonic`: `string` (required)
  - `passphrase`: `string` (optional)
  - `network`: `string` (required)

Returns:

- `Promise<wasm.SeedPhraseKeyInfo>`
  - Type declarations: [`wasm.SeedPhraseKeyInfo`](TYPE_REFERENCE.md#type-seedphrasekeyinfo)

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const keyInfo = await wallet.deriveKeyFromSeedPhrase({ mnemonic: 'your seed phrase here …', network: 'testnet' });
```

**Derive Key from Seed with Path** - `wallet.deriveKeyFromSeedWithPath`
*Derive a key from a mnemonic along a BIP32 derivation path (hardened steps marked with '). The network comes from the site's network selector.*

Signature: `deriveKeyFromSeedWithPath(params: wasm.DeriveKeyFromSeedWithPathParams): Promise<wasm.PathDerivedKeyInfo>`

Parameters:
- `params`: `wasm.DeriveKeyFromSeedWithPathParams` (required)
  - Type declarations: [`wasm.DeriveKeyFromSeedWithPathParams`](TYPE_REFERENCE.md#type-derivekeyfromseedwithpathparams)
  - `mnemonic`: `string` (required)
  - `passphrase`: `string` (optional)
  - `path`: `string` (required)
  - `network`: `string` (required)

Returns:

- `Promise<wasm.PathDerivedKeyInfo>`
  - Type declarations: [`wasm.PathDerivedKeyInfo`](TYPE_REFERENCE.md#type-pathderivedkeyinfo)

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const keyInfo = await wallet.deriveKeyFromSeedWithPath({
  mnemonic: 'your seed phrase here …',
  path: "m/44'/1'/0'/0/0",
  network: 'testnet',
});
```

**Derive Key from Seed with Extended Path** - `wallet.deriveKeyFromSeedWithExtendedPath`
*Derive a key and its extended private/public keys along a DIP14 path that may contain 256-bit (0x-prefixed hex) indices. The network comes from the site's network selector.*

Signature: `deriveKeyFromSeedWithExtendedPath(params: wasm.DeriveKeyFromSeedWithExtendedPathParams): Promise<wasm.DerivedKeyInfo>`

Parameters:
- `params`: `wasm.DeriveKeyFromSeedWithExtendedPathParams` (required)
  - Type declarations: [`wasm.DeriveKeyFromSeedWithExtendedPathParams`](TYPE_REFERENCE.md#type-derivekeyfromseedwithextendedpathparams)
  - `mnemonic`: `string` (required)
  - `passphrase`: `string` (optional)
  - `path`: `string` (required)
  - `network`: `string` (required)

Returns:

- `Promise<wasm.DerivedKeyInfo>`
  - Type declarations: [`wasm.DerivedKeyInfo`](TYPE_REFERENCE.md#type-derivedkeyinfo)

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const keyInfo = await wallet.deriveKeyFromSeedWithExtendedPath({
  mnemonic: 'your seed phrase here …',
  path: "m/44'/1'/0'",
  network: 'testnet',
});
console.log(keyInfo.xpub);
```

**Derive DashPay Contact Key** - `wallet.deriveDashpayContactKey`
*Derive a DIP15 DashPay contact payment key for a sender/receiver identity pair. The network comes from the site's network selector.*

Signature: `deriveDashpayContactKey(params: wasm.DeriveDashpayContactKeyParams): Promise<wasm.DashpayContactKeyInfo>`

Parameters:
- `params`: `wasm.DeriveDashpayContactKeyParams` (required)
  - Type declarations: [`wasm.DeriveDashpayContactKeyParams`](TYPE_REFERENCE.md#type-derivedashpaycontactkeyparams)
  - `mnemonic`: `string` (required)
  - `passphrase`: `string` (optional)
  - `senderIdentityId`: `IdentifierLike` (required)
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `receiverIdentityId`: `IdentifierLike` (required)
  - Type declarations: [`IdentifierLike`](TYPE_REFERENCE.md#type-identifierlike)
  - `account`: `number` (required)
  - `addressIndex`: `number` (required)
  - `network`: `string` (required)

Returns:

- `Promise<wasm.DashpayContactKeyInfo>`
  - Type declarations: [`wasm.DashpayContactKeyInfo`](TYPE_REFERENCE.md#type-dashpaycontactkeyinfo)

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const contactKey = await wallet.deriveDashpayContactKey({
  mnemonic: 'your seed phrase here …',
  senderIdentityId: '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk',
  receiverIdentityId: 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec',
  account: 0,
  addressIndex: 0,
  network: 'testnet',
});
```

**BIP44 Derivation Path (Mainnet)** - `wallet.derivationPathBip44Mainnet`
*Build the BIP44 path m/44'/5'/account'/change/index. The coin type is fixed by the method; the network selector does not affect this operation.*

Signature: `derivationPathBip44Mainnet(account: number, change: number, index: number): Promise<wasm.DerivationPathInfo>`

Parameters:
- `account`: `number` (required)

- `change`: `number` (required)

- `index`: `number` (required)

Returns:

- `Promise<wasm.DerivationPathInfo>`
  - Type declarations: [`wasm.DerivationPathInfo`](TYPE_REFERENCE.md#type-derivationpathinfo)

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const pathInfo = await wallet.derivationPathBip44Mainnet(0, 0, 0);
```

**BIP44 Derivation Path (Testnet)** - `wallet.derivationPathBip44Testnet`
*Build the BIP44 path m/44'/1'/account'/change/index. The coin type is fixed by the method; the network selector does not affect this operation.*

Signature: `derivationPathBip44Testnet(account: number, change: number, index: number): Promise<wasm.DerivationPathInfo>`

Parameters:
- `account`: `number` (required)

- `change`: `number` (required)

- `index`: `number` (required)

Returns:

- `Promise<wasm.DerivationPathInfo>`
  - Type declarations: [`wasm.DerivationPathInfo`](TYPE_REFERENCE.md#type-derivationpathinfo)

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const pathInfo = await wallet.derivationPathBip44Testnet(0, 0, 0);
```

**DIP9 Derivation Path (Mainnet)** - `wallet.derivationPathDip9Mainnet`
*Build a DIP9 feature path m/9'/5'/featureType'/account/index. The coin type is fixed by the method; the network selector does not affect this operation.*

Signature: `derivationPathDip9Mainnet(featureType: number, account: number, index: number): Promise<wasm.DerivationPathInfo>`

Parameters:
- `featureType`: `number` (required)

- `account`: `number` (required)

- `index`: `number` (required)

Returns:

- `Promise<wasm.DerivationPathInfo>`
  - Type declarations: [`wasm.DerivationPathInfo`](TYPE_REFERENCE.md#type-derivationpathinfo)

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const pathInfo = await wallet.derivationPathDip9Mainnet(5, 0, 0);
```

**DIP9 Derivation Path (Testnet)** - `wallet.derivationPathDip9Testnet`
*Build a DIP9 feature path m/9'/1'/featureType'/account/index. The coin type is fixed by the method; the network selector does not affect this operation.*

Signature: `derivationPathDip9Testnet(featureType: number, account: number, index: number): Promise<wasm.DerivationPathInfo>`

Parameters:
- `featureType`: `number` (required)

- `account`: `number` (required)

- `index`: `number` (required)

Returns:

- `Promise<wasm.DerivationPathInfo>`
  - Type declarations: [`wasm.DerivationPathInfo`](TYPE_REFERENCE.md#type-derivationpathinfo)

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const pathInfo = await wallet.derivationPathDip9Testnet(5, 0, 0);
```

**DIP9/DIP13 Root Path (Mainnet)** - `wallet.derivationPathDip13Mainnet`
*Build the hardened prefix m/9'/5'/n'. The index fills the DIP9 feature slot, so 5 gives the DIP13 identity root m/9'/5'/5'; this is not a full identity key path (DIP13 identity authentication keys use m/9'/5'/5'/0'/key type'/identity index'/key index'). The coin type is fixed by the method; the network selector does not affect this operation.*

Signature: `derivationPathDip13Mainnet(account: number): Promise<wasm.Dip13DerivationPathInfo>`

Parameters:
- `account`: `number` (required)

Returns:

- `Promise<wasm.Dip13DerivationPathInfo>`
  - Type declarations: [`wasm.Dip13DerivationPathInfo`](TYPE_REFERENCE.md#type-dip13derivationpathinfo)

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const pathInfo = await wallet.derivationPathDip13Mainnet(0);
```

**DIP9/DIP13 Root Path (Testnet)** - `wallet.derivationPathDip13Testnet`
*Build the hardened prefix m/9'/1'/n'. The index fills the DIP9 feature slot, so 5 gives the DIP13 identity root m/9'/1'/5'; this is not a full identity key path (DIP13 identity authentication keys use m/9'/1'/5'/0'/key type'/identity index'/key index'). The coin type is fixed by the method; the network selector does not affect this operation.*

Signature: `derivationPathDip13Testnet(account: number): Promise<wasm.Dip13DerivationPathInfo>`

Parameters:
- `account`: `number` (required)

Returns:

- `Promise<wasm.Dip13DerivationPathInfo>`
  - Type declarations: [`wasm.Dip13DerivationPathInfo`](TYPE_REFERENCE.md#type-dip13derivationpathinfo)

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const pathInfo = await wallet.derivationPathDip13Testnet(0);
```

**Derive Child Public Key** - `wallet.deriveChildPublicKey`
*Derive a non-hardened child extended public key from an extended public key (xpub/tpub). Hardened children need the private key.*

Signature: `deriveChildPublicKey(xpub: string, index: number, hardened: boolean): Promise<string>`

Parameters:
- `xpub`: `string` (required)

- `index`: `number` (required)

- `hardened`: `boolean` (required)

Returns:

- `Promise<string>`

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const childXpub = await wallet.deriveChildPublicKey('tpubDC5FSnBiZDMm…', 0, false);
```

**Extended Private to Public Key** - `wallet.xprvToXpub`
*Convert an extended private key (xprv/tprv) to its extended public key (xpub/tpub).*

Signature: `xprvToXpub(xprv: string): Promise<string>`

Parameters:
- `xprv`: `string` (required)

Returns:

- `Promise<string>`

Example:
```javascript
import { wallet } from '@dashevo/evo-sdk';
const xpub = await wallet.xprvToXpub('tprv8fPDJN9UQqg6…');
```

## Common Patterns

### Error Handling
```javascript
try {
    const identity = await sdk.identities.fetch('5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk');
    console.log(identity);
} catch (error) {
    console.error('Query failed:', error);
}
```

### Working with Proofs
```javascript
const sdk = new EvoSDK({ network: 'testnet', trusted: true, proofs: true });
await sdk.connect();

const identityWithProof = await sdk.identities.fetchWithProof('5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk');
```

### Document Queries with Where/OrderBy
```javascript
const whereClause = JSON.stringify([
    ["normalizedParentDomainName", "==", "dash"],
    ["normalizedLabel", "startsWith", "alice"]
]);

const orderBy = JSON.stringify([
    ["normalizedLabel", "asc"]
]);

const documents = await sdk.documents.query({
    contractId: 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec',
    type: "domain",
    where: whereClause,
    orderBy,
    limit: 10
});
```

### Batch Operations
```javascript
const identityIds = [
    '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk',
    'H72iEt2zG4MEyoh3ZzCEMkYbDWqx1GvK1xHmpM8qH1yL'
];

const balances = await sdk.identities.balances(identityIds);
```

## Important Notes

1. **Network configuration**: Use `EvoSDK.testnetTrusted()` for a ready-to-use testnet client. When mainnet is available, switch to `EvoSDK.mainnetTrusted()` or instantiate `new EvoSDK({ network: "mainnet" })`.
2. **Identity format**: Identity identifiers are Base58-encoded strings. Signing keys are provided as WIF strings.
3. **Credits**: All platform fees are charged in credits (1000 credits = 1 satoshi equivalent). Ensure identities maintain sufficient balance.
4. **Nonces**: Evo SDK facades manage nonces automatically when you submit transitions. Use `sdk.identities.nonce(...)` for manual workflows.
5. **Proofs**: Pass `proofs: true` when constructing `EvoSDK` to validate GroveDB proofs and prefer `*WithProof` helpers.

## Troubleshooting

- **Connection errors**: Verify `await sdk.connect()` completes and that your network/trusted options match the target platform.
- **Invalid parameters**: Check that required fields are present and types align with the documented parameter metadata.
- **Authentication failures**: Confirm private keys are correct, funded, and permitted to sign the requested transition.
- **Query errors**: Ensure contract IDs, document types, and field names exist on the network you are querying.
