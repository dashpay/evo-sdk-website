import { collectAuthArgs } from './auth.js';
import { LOCAL_QUERIES, getTypeConfig } from './definitions.js';
import { collectArgs } from './form/collect.js';
import { callEvo } from './operations.js';
import { formatResult } from './result-format.js';
import { ensureClient, getLocalClient, getSelectedNetwork } from './sdk-client.js';
import { elements, state } from './state.js';
import { setStatus } from './ui.js';

export async function executeSelected() {
  if (!state.selected) return;
  // Snapshot everything the run needs before the first await. Connecting can
  // take seconds, and the user can switch operations (or category/type) in
  // that window; state.selected and the form DOM then describe a different
  // operation than the one whose arguments were collected here.
  const { operationKey, categoryKey, type, definition, auth } = state.selected;
  try {
    if (elements.executeButton) {
      elements.executeButton.disabled = true;
    }
    const args = collectArgs(definition);
    const authArgs = collectAuthArgs(auth);
    const typeConfig = getTypeConfig(type);
    const useProof = Boolean(typeConfig?.allowProof
      && elements.proofToggleContainer.style.display !== 'none'
      && elements.proofToggle.checked);
    // Wallet helpers run locally in the wasm runtime — never create or
    // connect a platform client for them. Local queries (LOCAL_QUERIES) get a
    // client instance whose facades they call, but no platform connection.
    let client = null;
    if (type !== 'wallet') {
      if (LOCAL_QUERIES.has(operationKey)) {
        client = getLocalClient();
      } else {
        // A network switch while connecting clears the secret fields, but the
        // credentials collected above would still be submitted on the network
        // the user just left. Refuse to run instead.
        const network = getSelectedNetwork();
        client = await ensureClient();
        if (getSelectedNetwork() !== network) {
          throw new Error(`Network changed to ${getSelectedNetwork()} while connecting; ${operationKey} was not run. Re-enter any keys and execute again.`);
        }
      }
    }
    setStatus(`Running ${operationKey}${useProof ? ' (proof)' : ''}...`, 'loading');
    const result = await callEvo(
      client,
      categoryKey,
      operationKey,
      definition.inputs || [],
      args,
      useProof,
      authArgs,
    );
    const formatted = formatResult(result);
    elements.resultContent.classList.remove('empty', 'error');
    elements.resultContent.textContent = formatted;
    state.currentResult = formatted;
    setStatus('Completed', 'success');
  } catch (error) {
    const message = error?.message || String(error);
    elements.resultContent.classList.remove('empty');
    elements.resultContent.classList.add('error');
    elements.resultContent.textContent = `Error: ${message}`;
    state.currentResult = null;
    setStatus(`Error: ${message}`, 'error');
  } finally {
    if (elements.executeButton) {
      elements.executeButton.disabled = false;
    }
  }
}

export function clearResults() {
  if (!elements.resultContent) return;
  elements.resultContent.textContent = '';
  elements.resultContent.classList.add('empty');
  elements.resultContent.classList.remove('error');
  state.currentResult = null;
}

export function copyResults() {
  const content = state.currentResult ?? elements.resultContent?.textContent ?? '';
  if (!content) return;
  navigator.clipboard.writeText(content).then(() => {
    if (!elements.copyButton) return;
    const original = elements.copyButton.textContent;
    elements.copyButton.textContent = 'Copied!';
    setTimeout(() => { elements.copyButton.textContent = original; }, 2000);
  }).catch(() => {
    setStatus('Unable to copy result', 'error');
  });
}

export async function clearCache() {
  if (!elements.clearCacheButton) return;
  const button = elements.clearCacheButton;
  const original = button.textContent;
  button.disabled = true;
  button.textContent = 'Clearing...';
  try {
    // Drop any service worker an earlier version of the site registered
    // (service-worker-simple.js unregisters itself too; this covers the page
    // that is open right now).
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map(registration => registration.unregister()));
    }

    if ('caches' in window) {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map(name => caches.delete(name)));
    }

    button.textContent = 'Cache Cleared!';
    setTimeout(() => window.location.reload(true), 1000);
  } catch (error) {
    console.error('Failed to clear cache:', error);
    button.textContent = 'Failed';
    setStatus('Failed to clear cache', 'error');
    setTimeout(() => {
      button.textContent = original;
      button.disabled = false;
    }, 2000);
  }
}
