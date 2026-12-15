import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// executeSelected() must run the operation that was selected when Execute was
// clicked, even if the user switches operations while the client is still
// connecting.

const callEvo = vi.fn(async () => ({ ok: true }));
const ensureClient = vi.fn();
const getLocalClient = vi.fn(() => ({ local: true }));
const collectArgs = vi.fn(definition => ({ collectedFor: definition.label }));
const collectAuthArgs = vi.fn(auth => ({ authFor: auth?.id }));
const setStatus = vi.fn();
let selectedNetwork = 'testnet';
const getSelectedNetwork = vi.fn(() => selectedNetwork);

vi.mock('../../public/src/operations.js', () => ({ callEvo: (...args) => callEvo(...args) }));
vi.mock('../../public/src/sdk-client.js', () => ({
  ensureClient: (...args) => ensureClient(...args),
  getLocalClient: (...args) => getLocalClient(...args),
  getSelectedNetwork: (...args) => getSelectedNetwork(...args),
}));
vi.mock('../../public/src/form/collect.js', () => ({ collectArgs: (...args) => collectArgs(...args) }));
vi.mock('../../public/src/auth.js', () => ({ collectAuthArgs: (...args) => collectAuthArgs(...args) }));
vi.mock('../../public/src/ui.js', () => ({ setStatus: (...args) => setStatus(...args) }));
vi.mock('../../public/src/definitions.js', () => ({
  LOCAL_QUERIES: new Set(['localOp']),
  getTypeConfig: type => ({ allowProof: type === 'queries' }),
}));

function selection(operationKey, overrides = {}) {
  return {
    type: 'queries',
    categoryKey: `${operationKey}Category`,
    operationKey,
    definition: { label: operationKey, inputs: [{ name: `${operationKey}Input` }] },
    auth: { id: `${operationKey}Auth` },
    ...overrides,
  };
}

function deferred() {
  let resolve;
  const promise = new Promise(res => { resolve = res; });
  return { promise, resolve };
}

let executeSelected;
let state;
let elements;

beforeAll(async () => {
  const content = { classList: { add() {}, remove() {} }, textContent: '' };
  vi.stubGlobal('document', {
    getElementById: id => (id === 'identityInfo' ? content : null),
    querySelectorAll: () => [],
  });
  ({ elements, state } = await import('../../public/src/state.js'));
  ({ executeSelected } = await import('../../public/src/execute.js'));
  elements.proofToggleContainer = { style: { display: '' } };
  elements.proofToggle = { checked: false };
});

beforeEach(() => {
  vi.clearAllMocks();
  state.selected = null;
  selectedNetwork = 'testnet';
});

describe('executeSelected', () => {
  it('runs the operation selected at click time when the selection changes mid-connect', async () => {
    const connecting = deferred();
    ensureClient.mockReturnValue(connecting.promise);
    const original = selection('getIdentity');
    state.selected = original;

    const run = executeSelected();
    // The user switches operations while the SDK is still connecting.
    state.selected = selection('getDataContract', { type: 'transitions' });
    connecting.resolve({ client: true });
    await run;

    expect(callEvo).toHaveBeenCalledTimes(1);
    expect(callEvo).toHaveBeenCalledWith(
      { client: true },
      'getIdentityCategory',
      'getIdentity',
      original.definition.inputs,
      { collectedFor: 'getIdentity' },
      false,
      { authFor: 'getIdentityAuth' },
    );
    expect(setStatus).toHaveBeenCalledWith('Running getIdentity...', 'loading');
    expect(setStatus).not.toHaveBeenCalledWith(expect.stringContaining('getDataContract'), expect.anything());
  });

  it('is unaffected when state.selected is cleared mid-connect', async () => {
    const connecting = deferred();
    ensureClient.mockReturnValue(connecting.promise);
    state.selected = selection('getIdentity');

    const run = executeSelected();
    state.selected = null;
    connecting.resolve({ client: true });
    await run;

    expect(callEvo).toHaveBeenCalledTimes(1);
    expect(callEvo.mock.calls[0][2]).toBe('getIdentity');
    expect(setStatus).toHaveBeenLastCalledWith('Completed', 'success');
  });

  it('keeps the proof choice made at click time', async () => {
    const connecting = deferred();
    ensureClient.mockReturnValue(connecting.promise);
    state.selected = selection('getIdentity');
    elements.proofToggle.checked = true;

    const run = executeSelected();
    elements.proofToggle.checked = false;
    connecting.resolve({ client: true });
    await run;

    expect(callEvo.mock.calls[0][5]).toBe(true);
    elements.proofToggle.checked = false;
  });

  it('does not connect a platform client for wallet helpers and still uses the original selection', async () => {
    state.selected = selection('deriveKey', { type: 'wallet' });
    await executeSelected();
    expect(ensureClient).not.toHaveBeenCalled();
    expect(callEvo.mock.calls[0][0]).toBeNull();
    expect(callEvo.mock.calls[0][2]).toBe('deriveKey');
  });

  it('does not run with already-collected credentials when the network changes mid-connect', async () => {
    const connecting = deferred();
    ensureClient.mockReturnValue(connecting.promise);
    state.selected = selection('identityCreditTransfer', { type: 'transitions' });

    const run = executeSelected();
    // The user switches networks while the SDK is still connecting.
    selectedNetwork = 'mainnet';
    connecting.resolve({ client: true });
    await run;

    expect(callEvo).not.toHaveBeenCalled();
    expect(setStatus).toHaveBeenLastCalledWith(
      expect.stringContaining('Network changed to mainnet while connecting'),
      'error',
    );
  });

  it('does nothing without a selection', async () => {
    await executeSelected();
    expect(callEvo).not.toHaveBeenCalled();
  });
});
