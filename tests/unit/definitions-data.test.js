import fs from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  DPNS_CATEGORY_DEFINITIONS,
  getTypeConfig,
  filterDefinitions,
  PENDING_OPERATIONS,
  PENDING_SDK_METHODS,
  PROOF_CAPABLE,
  SUPPORTED_QUERIES,
  SUPPORTED_TRANSITIONS,
  TRANSITION_AUTH_REQUIREMENTS,
  WALLET_CATEGORY_DEFINITIONS,
} from '../../public/src/definitions-data.js';

const catalog = JSON.parse(
  fs.readFileSync(new URL('../../public/sdk-operation-catalog.json', import.meta.url), 'utf8'),
);

function operationKeys(categories) {
  return Object.values(categories).flatMap(category => Object.keys(category.operations || {}));
}

describe('SDK operation UI coverage', () => {
  const supported = {
    queries: new Set([
      ...SUPPORTED_QUERIES,
      ...operationKeys(DPNS_CATEGORY_DEFINITIONS),
      ...operationKeys(WALLET_CATEGORY_DEFINITIONS),
    ]),
    transitions: SUPPORTED_TRANSITIONS,
  };

  it.each(['queries', 'transitions'])('classifies every catalog %s operation', group => {
    const catalogKeys = catalog.operations
      .filter(operation => operation.group === group)
      .map(operation => operation.key);
    const pendingKeys = Object.keys(PENDING_OPERATIONS[group]);
    const classified = new Set([...supported[group], ...pendingKeys]);

    expect(catalogKeys.filter(key => !classified.has(key))).toEqual([]);
    expect([...classified].filter(key => !catalogKeys.includes(key))).toEqual([]);
    expect(pendingKeys.filter(key => supported[group].has(key))).toEqual([]);
  });

  it('records a useful reason for every pending operation', () => {
    for (const reason of Object.values(PENDING_SDK_METHODS)) {
      expect(reason.trim().length).toBeGreaterThan(10);
    }
    for (const pending of Object.values(PENDING_OPERATIONS)) {
      for (const reason of Object.values(pending)) {
        expect(reason.trim().length).toBeGreaterThan(10);
      }
    }
  });
});

describe('Group action status options', () => {
  const definitions = JSON.parse(fs.readFileSync(new URL('../../public/api-definitions.json', import.meta.url), 'utf8'));
  // The values GroupActionStatusFilter accepts, read from its declaration.
  const declared = [...catalog.types.GroupActionStatusFilter.declaration.matchAll(/'([^']+)'/g)].map(match => match[1]);

  it.each(['getGroupActions', 'getGroupActionSigners'])('%s offers exactly the SDK status values', key => {
    const status = definitions.queries.group.queries[key].inputs.find(input => input.name === 'status');
    expect(declared).toEqual(['ACTIVE', 'CLOSED']);
    expect(status.options.map(option => option.value)).toEqual(declared);
  });
});

function readSourceTree(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).map(entry => {
    const target = new URL(`${entry.name}${entry.isDirectory() ? '/' : ''}`, dir);
    if (entry.isDirectory()) return readSourceTree(target);
    return entry.name.endsWith('.js') ? fs.readFileSync(target, 'utf8') : '';
  }).join('\n');
}

describe('SDK facade surface coverage', () => {
  const surface = Object.entries(catalog.surface).flatMap(([namespace, entry]) =>
    entry.methods.map(method => ({ namespace, method, key: `${namespace}.${method}` })));
  const referenced = new Set(catalog.operations.map(operation => operation.sdkMethod));
  const source = readSourceTree(new URL('../../public/src/', import.meta.url));
  // A proof variant counts as wired only when an enabled operation for its base
  // method offers the proof toggle and the site calls the variant by its fully
  // qualified facade path (so `group.infoWithProof` cannot stand in for
  // `contractGroups.infoWithProof`).
  const isProofVariantOfExposed = ({ namespace, method }) => {
    if (!method.endsWith('WithProof')) return false;
    const base = `${namespace}.${method.slice(0, -'WithProof'.length)}`;
    return catalog.operations.some(operation => operation.sdkMethod === base
      && !operation.disabled && PROOF_CAPABLE.has(operation.key))
      && source.includes(`.${namespace}.${method}(`);
  };

  it('enumerates the installed SDK facades, including nested facades', () => {
    expect(Object.keys(catalog.surface)).toEqual(expect.arrayContaining(['identities', 'documents', 'wallet']));
    expect(surface.length).toBeGreaterThan(100);
  });

  it('classifies every public SDK method as exposed or pending', () => {
    const unclassified = surface
      .filter(item => !referenced.has(item.key) && !isProofVariantOfExposed(item) && !(item.key in PENDING_SDK_METHODS))
      .map(item => item.key);
    expect(unclassified).toEqual([]);
  });

  it('lists only real, still-unexposed SDK methods as pending', () => {
    const surfaceKeys = new Set(surface.map(item => item.key));
    const stale = Object.keys(PENDING_SDK_METHODS).filter(key => !surfaceKeys.has(key) || referenced.has(key)
      || isProofVariantOfExposed({ namespace: key.slice(0, key.lastIndexOf('.')), method: key.slice(key.lastIndexOf('.') + 1) }));
    expect(stale).toEqual([]);
  });

  it('wires the proof variant whenever an exposed method has one', () => {
    const unwired = surface
      .filter(({ namespace, method }) => method.endsWith('WithProof')
        && referenced.has(`${namespace}.${method.slice(0, -'WithProof'.length)}`)
        && !isProofVariantOfExposed({ namespace, method })
        && !(`${namespace}.${method}` in PENDING_SDK_METHODS))
      .map(item => item.key);
    expect(unwired).toEqual([]);
  });
});

describe('Transition auth fields', () => {
  const definitions = JSON.parse(
    fs.readFileSync(new URL('../../public/api-definitions.json', import.meta.url), 'utf8'),
  );

  // A parameter filled from the shared auth inputs (Identity ID, private key,
  // asset lock proof) must not also be declared as an operation form input.
  // Otherwise the form shows two fields for it and validates its own,
  // possibly empty, copy before the auth value is merged in.
  it('never declares a form input that a shared auth field already fills', () => {
    const duplicates = [];
    for (const category of Object.values(definitions.transitions)) {
      for (const [operationKey, definition] of Object.entries(category.transitions || {})) {
        const auth = TRANSITION_AUTH_REQUIREMENTS[operationKey];
        if (!auth) continue;
        const authTargets = new Set([
          ...(auth.identity?.targets || []),
          ...(auth.privateKey?.targets || []),
          auth.privateKey?.target,
          auth.privateKey?.keyIdTarget,
          auth.assetLockProof?.target,
        ].filter(Boolean));
        for (const input of definition.inputs || []) {
          if (authTargets.has(input.name)) duplicates.push(`${operationKey}.${input.name}`);
        }
      }
    }
    expect(duplicates).toEqual([]);
  });
});

// Characterization tests: pin the CURRENT behavior of the pure definition
// helpers so refactors that change behavior fail loudly.

describe('getTypeConfig', () => {
  it('returns the queries config (proof allowed)', () => {
    expect(getTypeConfig('queries')).toEqual({ definitionKey: 'queries', itemsKey: 'queries', allowProof: true });
  });

  it('returns the transitions config (proof not allowed)', () => {
    expect(getTypeConfig('transitions')).toEqual({ definitionKey: 'transitions', itemsKey: 'transitions', allowProof: false });
  });

  it('returns the dpns config (operations itemsKey)', () => {
    expect(getTypeConfig('dpns')).toEqual({ definitionKey: 'dpns', itemsKey: 'operations', allowProof: true });
  });

  it('returns the wallet config (operations itemsKey, proof not allowed)', () => {
    expect(getTypeConfig('wallet')).toEqual({ definitionKey: 'wallet', itemsKey: 'operations', allowProof: false });
  });

  it('returns null for an unknown type', () => {
    expect(getTypeConfig('teleporter')).toBeNull();
    expect(getTypeConfig(undefined)).toBeNull();
  });
});

describe('filterDefinitions', () => {
  // A known-allowed query name to use in fixtures.
  const allowed = 'getIdentity';

  it('returns {} for null/undefined/empty source', () => {
    expect(filterDefinitions(null, 'queries', SUPPORTED_QUERIES)).toEqual({});
    expect(filterDefinitions(undefined, 'queries', SUPPORTED_QUERIES)).toEqual({});
    expect(filterDefinitions({}, 'queries', SUPPORTED_QUERIES)).toEqual({});
  });

  it('drops operations whose key is not in the allow-set', () => {
    const src = { identity: { queries: { notARealQuery: { inputs: [] } } } };
    expect(filterDefinitions(src, 'queries', SUPPORTED_QUERIES)).toEqual({});
  });

  it('keeps an allowed operation that has no inputs array (treated as supported)', () => {
    const src = { identity: { queries: { [allowed]: { label: 'X' } } } };
    const out = filterDefinitions(src, 'queries', SUPPORTED_QUERIES);
    expect(out.identity.queries[allowed]).toEqual({ label: 'X' });
  });

  it('keeps an allowed operation whose inputs all use supported types', () => {
    const src = { identity: { queries: { [allowed]: { inputs: [{ type: 'text' }, { type: 'number' }] } } } };
    const out = filterDefinitions(src, 'queries', SUPPORTED_QUERIES);
    expect(out.identity.queries[allowed]).toBeDefined();
  });

  it('accepts a "string" input type (a currently supported type)', () => {
    // Note: 'string' is in SUPPORTED_INPUT_TYPES directly, so this only checks
    // that 'string' is accepted — it does NOT prove the normalization path.
    // The empty/omitted-type cases below prove normalization.
    const src = { identity: { queries: { [allowed]: { inputs: [{ type: 'string' }] } } } };
    const out = filterDefinitions(src, 'queries', SUPPORTED_QUERIES);
    expect(out.identity.queries[allowed]).toBeDefined();
  });

  it('accepts an empty input type via normalization (normalizeType("") -> "text")', () => {
    // '' is NOT in SUPPORTED_INPUT_TYPES; it only survives because the filter
    // normalizes the type first. A filter that checked the raw type would drop
    // this, so the test fails if normalization is removed.
    const src = { identity: { queries: { [allowed]: { inputs: [{ type: '' }] } } } };
    const out = filterDefinitions(src, 'queries', SUPPORTED_QUERIES);
    expect(out.identity.queries[allowed]).toBeDefined();
  });

  it('accepts an omitted input type via normalization (undefined -> "text")', () => {
    const src = { identity: { queries: { [allowed]: { inputs: [{ name: 'x' }] } } } };
    const out = filterDefinitions(src, 'queries', SUPPORTED_QUERIES);
    expect(out.identity.queries[allowed]).toBeDefined();
  });

  it('drops an allowed operation if ANY input uses an unsupported type', () => {
    const src = { identity: { queries: { [allowed]: { inputs: [{ type: 'text' }, { type: 'wormhole' }] } } } };
    expect(filterDefinitions(src, 'queries', SUPPORTED_QUERIES)).toEqual({});
  });

  it('omits a group entirely when none of its operations survive', () => {
    const src = { identity: { queries: { notAllowed: { inputs: [] } } } };
    expect(filterDefinitions(src, 'queries', SUPPORTED_QUERIES)).toEqual({});
  });

  it('skips a group that has no entriesKey member', () => {
    const src = { identity: { somethingElse: {} } };
    expect(filterDefinitions(src, 'queries', SUPPORTED_QUERIES)).toEqual({});
  });

  it('preserves other group properties alongside the filtered entries', () => {
    const src = { identity: { label: 'Identity', queries: { [allowed]: { inputs: [] }, bad: { inputs: [] } } } };
    const out = filterDefinitions(src, 'queries', SUPPORTED_QUERIES);
    expect(out.identity.label).toBe('Identity');
    expect(Object.keys(out.identity.queries)).toEqual([allowed]);
  });
});
