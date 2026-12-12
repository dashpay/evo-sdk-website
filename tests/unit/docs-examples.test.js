import fs from 'node:fs';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOCAL_QUERIES } from '../../public/src/definitions-data.js';

// Executes the runnable docs.html examples that are marked data-local (see
// LOCAL_EXAMPLES in scripts/generate_docs.py) the way the page's Run button
// does — as an async function body with `sdk` and `wallet` in scope — against
// the real SDK on a client that is never connected. Any network request fails
// the test, so these examples are proven to work when Platform is unreachable.

const docs = fs.readFileSync(new URL('../../public/docs.html', import.meta.url), 'utf8');

const BUNDLE_IMPORT = "import('./dist/evo-sdk.module.js')";

function decodeHtml(text) {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&');
}

function extractExamples() {
  const examples = new Map();
  const pattern = /<div class="example-code" id="code-([A-Za-z0-9]+)"( data-local="true")?>([\s\S]*?)<\/div>/g;
  for (const [, key, local, code] of docs.matchAll(pattern)) {
    examples.set(key, { local: Boolean(local), code: decodeHtml(code) });
  }
  return examples;
}

const examples = extractExamples();
const localExamples = [...examples].filter(([, example]) => example.local);
const walletKeys = localExamples.map(([key]) => key).filter((key) => key.startsWith('wallet'));

// Expected results for the platform-namespace local examples (wallet examples
// only need to run and return a value).
const EXPECTATIONS = {
  calculateTokenId: (output) => {
    expect(output).toBe('Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv');
  },
  encryptDocumentProperty: (output) => {
    expect(output.encryptedAccountLabel).toBeInstanceOf(Uint8Array);
    expect(output.encryptedAccountLabel.length).toBeGreaterThanOrEqual(48);
    expect(output.encryptedAccountLabel.length).toBeLessThanOrEqual(80);
    expect(output).toMatchObject({ senderKeyIndex: 2, recipientKeyIndex: 1 });
  },
  decryptDocumentProperty: (output) => {
    expect(output).toBe('Savings for the holidays');
  },
  getEncryptedPropertyEnvelope: (output) => {
    expect(output).toEqual({
      recipientId: 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec',
      recipientKeyId: 1,
      senderId: 'HccabTZZpMEDAqU4oQFk3PE47kS6jDDmCjoxR88gFttA',
      senderKeyId: 2,
    });
  },
};

describe('docs.html local example markers', () => {
  it('marks exactly the local platform operations and every wallet helper', () => {
    const platformLocal = localExamples.map(([key]) => key).filter((key) => !key.startsWith('wallet'));
    expect(new Set(platformLocal)).toEqual(LOCAL_QUERIES);
    const walletExamples = [...examples.keys()].filter((key) => key.startsWith('wallet'));
    expect(walletExamples.length).toBeGreaterThan(0);
    expect(walletKeys).toEqual(walletExamples);
  });

  it('keeps network examples on the connected client', () => {
    for (const key of ['getDocumentContestFundToJoin', 'sealPrivateContactRequest', 'getStatus']) {
      expect(examples.get(key), key).toMatchObject({ local: false });
    }
  });

  it('runs data-local examples on a client that is never connected', () => {
    expect(docs).toContain("codeElement.dataset.local === 'true'");
    expect(docs).toMatch(/function getLocalClient\(\) \{[\s\S]*?new EvoSDK\(\{ network: 'testnet', trusted: true \}\)/);
    expect(docs).not.toMatch(/function getLocalClient\(\) \{[^}]*connect\(/);
    // The eager page-load connect must not raise the blocking preloader.
    expect(docs).toContain('getClient({ background: true })');
  });

  it('does not fetch data in local examples', () => {
    for (const [key, { code }] of localExamples) {
      expect(code, key).not.toMatch(/\bsdk\.(contracts|documents|identities)\.fetch|\.connect\(/);
    }
  });
});

// Runs the page's own generated runExample()/getLocalClient() source with a
// stubbed DOM and a getClient() that never settles (Platform unreachable), so
// a change that makes local Runs wait for the connection fails here.
describe('docs.html Run button routing', () => {
  function extractSource(start, end) {
    const from = docs.indexOf(start);
    expect(from, start).toBeGreaterThan(-1);
    const to = docs.indexOf(end, from);
    expect(to, end).toBeGreaterThan(from);
    return docs.slice(from, to + end.length);
  }

  function loadRunner(getClientImpl = () => new Promise(() => {})) {
    const runExampleSource = extractSource('window.runExample = async function(exampleId) {', '\n        };\n');
    const getLocalClientSource = extractSource('function getLocalClient() {', '\n        }\n');
    const elements = new Map();
    const element = () => ({ style: {}, dataset: {}, disabled: false, innerHTML: '', textContent: '', className: '' });
    const addExample = (id, code, local) => {
      const codeElement = element();
      codeElement.textContent = code;
      if (local) codeElement.dataset.local = 'true';
      elements.set(`code-${id}`, codeElement);
      elements.set(`run-${id}`, element());
      elements.set(`result-${id}`, element());
    };
    const getClient = vi.fn(getClientImpl);
    class EvoSDK {
      constructor(options) {
        this.options = options;
        this.kind = 'local';
      }
    }
    const window = {};
    const document = { getElementById: (id) => elements.get(id) ?? null };
    const wallet = { kind: 'wallet' };
    new Function(
      'window', 'document', 'EvoSDK', 'getClient', 'wallet', 'formatResult',
      `let client = null; let localClient = null;\n${getLocalClientSource}\n${runExampleSource}`,
    )(window, document, EvoSDK, getClient, wallet, (output) => JSON.stringify(output));
    return { runExample: window.runExample, addExample, getClient };
  }

  it('runs a data-local example without waiting for the connection', async () => {
    const { runExample, addExample, getClient } = loadRunner();
    addExample('localOp', 'return { kind: sdk.kind, network: sdk.options.network }', true);
    await expect(runExample('localOp')).resolves.toEqual({ success: true, output: { kind: 'local', network: 'testnet' } });
    expect(getClient).not.toHaveBeenCalled();
  });

  it('runs an example that never mentions sdk without a client', async () => {
    const { runExample, addExample, getClient } = loadRunner();
    addExample('walletOp', 'return wallet.kind', false);
    await expect(runExample('walletOp')).resolves.toEqual({ success: true, output: 'wallet' });
    expect(getClient).not.toHaveBeenCalled();
  });

  it('makes a network example wait for the connected client, then run on it', async () => {
    let connect;
    const connection = new Promise((resolve) => { connect = resolve; });
    const { runExample, addExample, getClient } = loadRunner(() => connection);
    addExample('networkOp', 'return sdk.kind', false);
    const settled = vi.fn();
    const run = runExample('networkOp').then((outcome) => { settled(); return outcome; });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(getClient).toHaveBeenCalledTimes(1);
    expect(settled).not.toHaveBeenCalled();
    connect({ kind: 'connected' });
    await expect(run).resolves.toEqual({ success: true, output: 'connected' });
  });
});

describe('docs.html local examples run offline against the real SDK', () => {
  let sdkModule;
  let sdk;
  let networkCalls;

  beforeAll(async () => {
    // Same bundle the page imports (public/dist is a copy of this package's dist).
    sdkModule = await import('@dashevo/evo-sdk');
  }, 60_000);

  beforeEach(() => {
    networkCalls = [];
    const block = (kind) => (...args) => {
      networkCalls.push(`${kind} ${String(args[0]?.url ?? args[0])}`);
      return new Error(`network access is not allowed in local examples (${kind})`);
    };
    const refuse = (kind) => (...args) => { throw block(kind)(...args); };
    vi.stubGlobal('fetch', vi.fn(async (...args) => { throw block('fetch')(...args); }));
    vi.stubGlobal('XMLHttpRequest', vi.fn(refuse('XMLHttpRequest')));
    vi.stubGlobal('WebSocket', vi.fn(refuse('WebSocket')));
    // Mirrors getLocalClient() in the docs page script.
    sdk = new sdkModule.EvoSDK({ network: 'testnet', trusted: true });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function runExample(code) {
    expect(code.includes(BUNDLE_IMPORT) || !code.includes('import(')).toBe(true);
    const body = code.split(BUNDLE_IMPORT).join('loadBundle()');
    const fn = new Function('sdk', 'wallet', 'loadBundle', `return (async () => { ${body} })();`);
    return fn(sdk, sdkModule.wallet, async () => sdkModule);
  }

  it.each(localExamples.filter(([key]) => !key.startsWith('wallet')))(
    '%s',
    async (key, { code }) => {
      const output = await runExample(code);
      EXPECTATIONS[key](output);
      expect(networkCalls).toEqual([]);
      expect(sdk.isConnected).toBe(false);
    },
    15_000,
  );

  it.each(localExamples.filter(([key]) => key.startsWith('wallet')))(
    '%s',
    async (key, { code }) => {
      const output = await runExample(code);
      expect(output, key).not.toBeUndefined();
      expect(networkCalls).toEqual([]);
    },
    15_000,
  );
});
