import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { clearSecretFields, isSecretDefinition, markSecretControl, SECRET_FIELD_SELECTOR } from '../../public/src/secret-fields.js';

// Minimal stand-in for a form control: records attributes and exposes a value.
function fakeControl(initial = {}) {
  const attributes = {};
  return {
    value: '',
    dataset: {},
    attributes,
    setAttribute(name, value) { attributes[name] = String(value); },
    ...initial,
  };
}

describe('isSecretDefinition', () => {
  it('treats password inputs and explicit secret flags as secret', () => {
    expect(isSecretDefinition('password', {})).toBe(true);
    expect(isSecretDefinition('text', { secret: true })).toBe(true);
    expect(isSecretDefinition('textarea', { secret: true })).toBe(true);
  });

  it('does not flag ordinary inputs', () => {
    expect(isSecretDefinition('text', { name: 'identityId' })).toBe(false);
    expect(isSecretDefinition('number')).toBe(false);
  });
});

describe('markSecretControl', () => {
  it('disables autocomplete/autofill and tags the control for clearing', () => {
    const control = markSecretControl(fakeControl());
    expect(control.attributes.autocomplete).toBe('off');
    expect(control.attributes.autocapitalize).toBe('off');
    expect(control.attributes.autocorrect).toBe('off');
    expect(control.attributes.spellcheck).toBe('false');
    expect(control.dataset.secret).toBe('true');
  });
});

describe('clearSecretFields', () => {
  it('queries password and data-secret controls and empties them', () => {
    const a = fakeControl({ value: 'L1privatekeywif' });
    const b = fakeControl({ value: 'word word word' });
    const empty = fakeControl({ value: '' });
    const root = { querySelectorAll: vi.fn(() => [a, b, empty]) };
    expect(clearSecretFields(root)).toBe(2);
    expect(root.querySelectorAll).toHaveBeenCalledWith(SECRET_FIELD_SELECTOR);
    expect([a.value, b.value, empty.value]).toEqual(['', '', '']);
  });

  it('selects both password inputs and data-secret controls', () => {
    expect(SECRET_FIELD_SELECTOR).toContain('input[type="password"]');
    expect(SECRET_FIELD_SELECTOR).toContain('[data-secret="true"]');
  });
});

// Real createControl / handleNetworkChange, run against a stubbed document.
const staticSecret = fakeControl({ value: 'static-wif', type: 'password' });
const dynamicSecret = fakeControl({ value: 'dynamic mnemonic', type: 'password' });
const plain = fakeControl({ value: 'identity-id', type: 'text' });
const radios = [
  { name: 'network', value: 'mainnet', checked: true },
  { name: 'network', value: 'testnet', checked: false },
];
let createControl;
let handleNetworkChange;
let state;

beforeAll(async () => {
  vi.stubGlobal('document', {
    getElementById: () => null,
    createElement: () => fakeControl(),
    querySelectorAll: selector => {
      if (selector === 'input[name="network"]') return radios;
      if (selector === SECRET_FIELD_SELECTOR) return [staticSecret, dynamicSecret];
      return [];
    },
  });
  ({ createControl } = await import('../../public/src/form/render.js'));
  ({ handleNetworkChange } = await import('../../public/src/sdk-client.js'));
  ({ state } = await import('../../public/src/state.js'));
});

describe('generated form controls', () => {
  it('marks password controls as secret', () => {
    const control = createControl('password', { name: 'privateKeyWif', label: 'Private Key (WIF)' });
    expect(control.type).toBe('password');
    expect(control.attributes.autocomplete).toBe('off');
    expect(control.dataset.secret).toBe('true');
  });

  it('marks an explicitly secret text control, and leaves ordinary text alone', () => {
    const secret = createControl('text', { name: 'token', secret: true });
    expect(secret.attributes.autocomplete).toBe('off');
    expect(secret.dataset.secret).toBe('true');

    const ordinary = createControl('text', { name: 'identityId' });
    expect(ordinary.attributes.autocomplete).toBeUndefined();
    expect(ordinary.dataset.secret).toBeUndefined();
  });

  it('marks every password input declared in the API definitions and wallet definitions', async () => {
    const api = JSON.parse(readFileSync(new URL('../../public/api-definitions.json', import.meta.url), 'utf8'));
    const definitionsData = await import('../../public/src/definitions-data.js');
    const found = [];
    const walk = node => {
      if (Array.isArray(node)) return node.forEach(walk);
      if (node && typeof node === 'object') {
        if (typeof node.name === 'string' && node.type === 'password') found.push(node);
        Object.values(node).forEach(walk);
      }
    };
    walk(api);
    walk(definitionsData);
    expect(found.length).toBeGreaterThan(20);
    for (const def of found) {
      const control = createControl('password', def);
      expect(control.attributes.autocomplete, def.name).toBe('off');
      expect(control.dataset.secret, def.name).toBe('true');
    }
  });

  it('declares autocomplete="off" on the static private key input', () => {
    const html = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
    const tag = html.match(/<input[^>]*id="privateKey"[^>]*>/s)[0];
    expect(tag).toMatch(/type="password"/);
    expect(tag).toMatch(/autocomplete="off"/);
    expect(tag).toMatch(/data-secret="true"/);
  });

  it('leaves no password input in any static page without autocomplete="off"', () => {
    for (const page of ['index.html', 'playground.html']) {
      const html = readFileSync(new URL(`../../public/${page}`, import.meta.url), 'utf8');
      for (const tag of html.match(/<input[^>]*type="password"[^>]*>/gs) || []) {
        expect(tag, page).toMatch(/autocomplete="off"/);
      }
    }
  });
});

describe('network switch', () => {
  beforeEach(() => {
    staticSecret.value = 'static-wif';
    dynamicSecret.value = 'dynamic mnemonic';
    plain.value = 'identity-id';
    state.clientKey = 'connected-client';
  });

  it('clears every secret field and drops the connected client', () => {
    radios[0].checked = false;
    radios[1].checked = true;
    handleNetworkChange();
    expect(staticSecret.value).toBe('');
    expect(dynamicSecret.value).toBe('');
    expect(state.clientKey).toBeNull();
  });

  it('does not touch non-secret fields', () => {
    handleNetworkChange();
    expect(plain.value).toBe('identity-id');
  });
});
