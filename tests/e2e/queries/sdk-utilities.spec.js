const { test, expect } = require('@playwright/test');
const { EvoSdkPage } = require('../utils/sdk-page');
const { testData } = require('../fixtures/test-data');

/**
 * SDK utilities that never broadcast.
 *
 * Local helpers (token ID, encrypted fields) run entirely in the browser's
 * wasm runtime and must not contact Platform. The contest fund lookup and
 * private contact request helpers read testnet (protocol version 15).
 * All key material is throwaway fixture data.
 */

const fixtures = testData.sdkUtilities;

async function runQuery(evoSdkPage, category, operation, parameters = {}) {
  await evoSdkPage.setupQuery(category, operation, parameters);
  return evoSdkPage.executeQueryAndGetResult();
}

function parseResult({ result, hasError }, label) {
  expect(hasError, `${label} failed: ${result}`).toBe(false);
  return JSON.parse(result);
}

// Record (and abort) every non-local request; call reset() right before the
// operation under test executes so page-level traffic is not misattributed.
async function recordExternalRequests(page) {
  const requests = [];
  await page.route(/.*/, route => {
    const url = new URL(route.request().url());
    if (!['localhost', '127.0.0.1'].includes(url.hostname)) {
      requests.push(url.href);
      return route.abort();
    }
    return route.continue();
  });
  return { requests, reset: () => { requests.length = 0; } };
}

test.describe('SDK utilities', () => {
  let evoSdkPage;

  test.beforeEach(async ({ page }) => {
    evoSdkPage = new EvoSdkPage(page);
    await evoSdkPage.initialize('testnet');
  });

  test.describe('local utilities (no platform connection)', () => {
    test('calculateTokenId derives the token ID offline', async ({ page }) => {
      const external = await recordExternalRequests(page);
      await evoSdkPage.setupQuery('token', 'calculateTokenId', {
        contractId: fixtures.tokenId.contractId,
        tokenPosition: fixtures.tokenId.tokenPosition
      });
      await expect(page.locator('#proofToggleContainer')).toBeHidden();
      external.reset();
      const { result, hasError } = await evoSdkPage.executeQueryAndGetResult();
      expect(hasError).toBe(false);
      expect(result.replace(/^"|"$/g, '').trim()).toBe(fixtures.tokenId.expectedTokenId);
      expect(external.requests).toEqual([]);
    });

    test('calculateTokenId rejects positions outside u16 instead of wrapping', async () => {
      const { result, hasError } = await runQuery(evoSdkPage, 'token', 'calculateTokenId', {
        contractId: fixtures.tokenId.contractId,
        tokenPosition: 65536
      });
      expect(hasError).toBe(true);
      expect(result).toContain('Token position must be an integer from 0 to 65535');
    });

    test('encryptedFor round trip: encrypt, envelope, decrypt as recipient and as sender', async ({ page }) => {
      const enc = fixtures.encryptedFor;
      const contractJson = JSON.stringify(enc.contract);
      const external = await recordExternalRequests(page);

      await evoSdkPage.setupQuery('encryptedFor', 'encryptDocumentProperty', {
        dataContract: contractJson,
        documentTypeName: enc.documentTypeName,
        property: enc.property,
        plaintext: enc.plaintext,
        senderKey: JSON.stringify(enc.senderKey),
        senderPrivateKeyWif: enc.senderPrivateKeyWif,
        recipientKey: JSON.stringify(enc.recipientKey)
      });
      await expect(page.locator('[data-input-name="senderPrivateKeyWif"]')).toHaveAttribute('type', 'password');
      external.reset();
      const encrypted = parseResult(await evoSdkPage.executeQueryAndGetResult(), 'encrypt');
      expect(encrypted.senderKeyIndex).toBe(enc.senderKey.id);
      expect(encrypted.recipientKeyIndex).toBe(enc.recipientKey.id);
      // 16-byte IV + AES-256-CBC blocks
      expect(encrypted.message.length % 16).toBe(0);
      expect(encrypted.message.length).toBeGreaterThanOrEqual(32);
      // Neither the plaintext nor the WIF is echoed into the result.
      expect(JSON.stringify(encrypted)).not.toContain(enc.senderPrivateKeyWif);
      expect(JSON.stringify(encrypted)).not.toContain(enc.plaintext.trim());

      const documentJson = JSON.stringify({
        $id: enc.documentId,
        $ownerId: enc.senderId,
        $dataContractId: enc.contract.id,
        $type: enc.documentTypeName,
        $revision: 1,
        recipientId: enc.recipientId,
        ...encrypted
      });

      const envelope = parseResult(await runQuery(evoSdkPage, 'encryptedFor', 'getEncryptedPropertyEnvelope', {
        dataContract: contractJson,
        document: documentJson,
        property: enc.property
      }), 'envelope');
      expect(envelope).toEqual({
        recipientId: enc.recipientId,
        recipientKeyId: enc.recipientKey.id,
        senderId: enc.senderId,
        senderKeyId: enc.senderKey.id
      });

      const asRecipient = parseResult(await runQuery(evoSdkPage, 'encryptedFor', 'decryptDocumentProperty', {
        dataContract: contractJson,
        document: documentJson,
        property: enc.property,
        recipientPrivateKeyWif: enc.recipientPrivateKeyWif,
        senderKey: JSON.stringify(enc.senderKey)
      }), 'decrypt as recipient');
      // Whitespace and non-ASCII survive the textarea -> wasm -> UTF-8 trip.
      expect(asRecipient.utf8).toBe(enc.plaintext);

      const asSender = parseResult(await runQuery(evoSdkPage, 'encryptedFor', 'decryptDocumentProperty', {
        dataContract: contractJson,
        document: documentJson,
        property: enc.property,
        recipientPrivateKeyWif: enc.senderPrivateKeyWif,
        senderKey: JSON.stringify(enc.recipientKey)
      }), 'decrypt as sender');
      expect(asSender.utf8).toBe(enc.plaintext);

      expect(external.requests).toEqual([]);
    });

    test('encryptedFor reports an invalid WIF without echoing it', async () => {
      const enc = fixtures.encryptedFor;
      const badWif = 'cNotAValidWifButStillSecretLooking';
      const { result, hasError } = await runQuery(evoSdkPage, 'encryptedFor', 'encryptDocumentProperty', {
        dataContract: JSON.stringify(enc.contract),
        documentTypeName: enc.documentTypeName,
        property: enc.property,
        plaintext: 'hello',
        senderKey: JSON.stringify(enc.senderKey),
        senderPrivateKeyWif: badWif,
        recipientKey: JSON.stringify(enc.recipientKey)
      });
      expect(hasError).toBe(true);
      expect(result).toContain('Invalid Sender private key');
      expect(result).not.toContain(badWif);
    });
  });

  test.describe('helpers reading testnet', () => {
    test('getDocumentContestFundToJoin prices a contested DPNS label and skips an uncontested one', async () => {
      const fund = fixtures.contestFund;
      const base = { dataContractId: fund.dataContractId, documentTypeName: fund.documentTypeName, ownerId: fund.ownerId };
      const contested = parseResult(await runQuery(evoSdkPage, 'document', 'getDocumentContestFundToJoin', {
        ...base,
        properties: JSON.stringify(fund.contestedProperties)
      }), 'contested');
      expect(contested).toEqual({ indexName: fund.expectedIndexName, credits: fund.expectedCredits });

      const uncontested = await runQuery(evoSdkPage, 'document', 'getDocumentContestFundToJoin', {
        ...base,
        properties: JSON.stringify(fund.uncontestedProperties)
      });
      expect(uncontested.hasError).toBe(false);
      expect(uncontested.result.trim()).toBe('null');
    });

    test('sealPrivateContactRequest seals an entry for synthetic identities', async ({ page }) => {
      const cr = fixtures.contactRequest;
      await evoSdkPage.setupQuery('privateDocuments', 'sealPrivateContactRequest', {
        senderIdentity: JSON.stringify(cr.senderIdentity),
        senderEncryptionKeyId: cr.senderEncryptionKeyId,
        senderEncryptionPrivateKeyWif: cr.senderEncryptionPrivateKeyWif,
        signingPrivateKeyWif: cr.signingPrivateKeyWif,
        recipientIdentity: JSON.stringify(cr.recipientIdentity),
        recipientKeyId: cr.recipientKeyId,
        accountReference: cr.accountReference,
        extendedPublicKey: cr.extendedPublicKeyHex,
        accountLabel: 'E2E'
      });
      await expect(page.locator('[data-input-name="signingPrivateKeyWif"]')).toHaveAttribute('type', 'password');
      const sealed = parseResult(await evoSdkPage.executeQueryAndGetResult(), 'seal');
      expect(sealed.size).toBe(cr.expectedEntrySize);
      expect(sealed.hex).toHaveLength(cr.expectedEntrySize * 2);
      expect(JSON.stringify(sealed)).not.toContain(cr.signingPrivateKeyWif);
    });

    test('scanPrivateContactRequests reads a page and validates key bundles', async () => {
      const page = parseResult(await runQuery(evoSdkPage, 'privateDocuments', 'scanPrivateContactRequests', {
        startPosition: '0'
      }), 'scan');
      expect(page.received).toEqual([]);
      expect(page.sent).toEqual([]);
      expect(Array.isArray(page.rejected)).toBe(true);
      expect(BigInt(page.totalCount)).toBeGreaterThanOrEqual(0n);
      expect(BigInt(page.nextPosition)).toBeGreaterThanOrEqual(0n);
      expect(typeof page.isComplete).toBe('boolean');

      const partial = await runQuery(evoSdkPage, 'privateDocuments', 'scanPrivateContactRequests', {
        startPosition: '0',
        recipientIdentityId: fixtures.contactRequest.recipientIdentity.id
      });
      expect(partial.hasError).toBe(true);
      expect(partial.result).toContain('provide the identity ID, key ID and private key together');
    });
  });
});
