const { test, expect } = require('@playwright/test');
const { EvoSdkPage } = require('../utils/sdk-page');
const { ParameterInjector } = require('../utils/parameter-injector');
const { getTestParameters } = require('../fixtures/test-data');

/**
 * Helper function to execute a query with proof toggle enabled
 * @param {EvoSdkPage} evoSdkPage - The page object instance
 * @param {ParameterInjector} parameterInjector - The parameter injector instance
 * @param {string} category - Query category (e.g., 'identity', 'documents')
 * @param {string} queryName - Query name (e.g., 'getIdentity')
 * @param {string} network - Network to use ('testnet' or 'mainnet')
 * @returns {Promise<Object>} - The query result object
 */
async function executeQueryWithProof(
  evoSdkPage,
  parameterInjector,
  category,
  queryName,
  network = 'testnet',
  options = {}
) {
  const operationType = options.operationType || 'queries';
  const parameterCategory = options.parameterCategory || category;

  await evoSdkPage.setupQuery(category, queryName, {}, { operationType });

  // Enable proof info if available
  const proofEnabled = await evoSdkPage.enableProofInfo();

  // If proof was enabled, wait for the toggle to be actually checked
  if (proofEnabled) {
    const proofToggle = evoSdkPage.page.locator('#proofToggle');
    await expect(proofToggle).toBeChecked();
  }

  const success = await parameterInjector.injectParameters(parameterCategory, queryName, network);
  expect(success).toBe(true);

  const result = await evoSdkPage.executeQueryAndGetResult();

  return { result, proofEnabled };
}

/**
 * Helper function to parse balance/nonce responses that may contain large numbers
 * @param {string} resultStr - The raw result string from the query
 * @param {string} propertyName - The property name to extract (e.g., 'balance', 'nonce')
 * @returns {number} - The parsed number value
 */
function parseNumericResult(resultStr, propertyName = 'balance') {
  const trimmedStr = resultStr.trim();

  // Try to parse as JSON first (in case it's a JSON response)
  let numericValue;
  try {
    const parsed = JSON.parse(trimmedStr);

    // Check if it's a JSON object with the expected property
    if (typeof parsed === 'object' && parsed[propertyName] !== undefined) {
      numericValue = Number(parsed[propertyName]);
    } else if (typeof parsed === 'number') {
      numericValue = parsed;
    } else {
      numericValue = Number(parsed);
    }
  } catch {
    // If not JSON, try parsing directly as number
    numericValue = Number(trimmedStr);

    // If Number() fails, log the issue
    if (isNaN(numericValue)) {
      console.error(`Failed to parse ${propertyName}:`, trimmedStr, 'type:', typeof trimmedStr);
    }
  }

  return numericValue;
}

/**
 * Helper function to validate basic query result properties
 * @param {Object} result - The query result object
 */
function validateBasicQueryResult(result) {
  expect(result.success).toBe(true);
  expect(result.result).toBeDefined();
  expect(result.hasError).toBe(false);
  expect(result.result).not.toContain('Error executing query');
  expect(result.result).not.toContain('not found');
  expect(result.result).not.toContain('invalid');
}

/**
 * Helper function to validate basic query result properties for DPNS queries
 * (allows "not found" as valid response)
 * @param {Object} result - The query result object
 */
function validateBasicDpnsQueryResult(result) {
  expect(result.success).toBe(true);
  expect(result.result).toBeDefined();
  expect(result.hasError).toBe(false);
  expect(result.result).not.toContain('Error executing query');
  expect(result.result).not.toContain('invalid');
}

/**
 * Helper function to validate proof content contains expected fields
 * @param {Object} resultData - The parsed JSON result containing proof fields
 */
function validateProofContent(resultData) {
  expect(resultData).toBeDefined();
  expect(resultData).toHaveProperty('proof');
  expect(resultData.proof).toHaveProperty('grovedbProof');
  expect(resultData.proof).toHaveProperty('quorumHash');
  expect(resultData.proof).toHaveProperty('signature');
  expect(resultData.proof).toHaveProperty('round');
  expect(resultData.proof).toHaveProperty('blockIdHash');
  expect(resultData.proof).toHaveProperty('quorumType');
}

/**
 * Helper function to validate result with proof
 * @param {Object} result - The query result object
 * @param {Object} [options]
 * @param {boolean} [options.allowNullData] - Accept data: null (for queries
 *   declared ProofMetadataResponseTyped<T | null>); proof metadata is still
 *   validated in full.
 */
function validateResultWithProof(result, { allowNullData = false } = {}) {
  expect(result.success).toBe(true);
  expect(result.result).toBeDefined();

  // Parse the result as JSON to check the format
  const resultData = JSON.parse(result.result);
  // All proof responses must have a data property
  expect(resultData).toHaveProperty('data');
  if (!allowNullData) {
    expect(resultData.data).not.toBeNull();
  }
  expect(resultData.data).toBeDefined();
  expect(resultData).toHaveProperty('metadata');
  expect(resultData).toHaveProperty('proof');

  // Validate metadata structure
  expect(resultData.metadata).toHaveProperty('height');
  expect(resultData.metadata).toHaveProperty('coreChainLockedHeight');
  expect(resultData.metadata).toHaveProperty('timeMs');
  expect(resultData.metadata).toHaveProperty('protocolVersion');

  // Validate proof structure
  validateProofContent(resultData);
}

/**
 * Helper function to validate result without proof
 * @param {Object} result - The query result object
 */
function validateResultWithoutProof(result) {
  expect(result.success).toBe(true);
  expect(result.result).toBeDefined();

  // For queries without proof, try to parse as JSON, but handle plain strings too
  try {
    const resultData = JSON.parse(result.result);
    // If it's a JSON object, ensure no proof field exists
    if (typeof resultData === 'object' && resultData !== null && resultData.hasOwnProperty('data')) {
      expect(resultData).not.toHaveProperty('proof');
      expect(resultData).toHaveProperty('data');
    }
  } catch {
    // If it's not valid JSON (like a plain string), that's also valid for non-proof queries
    expect(typeof result.result).toBe('string');
  }
}

/**
 * Helper function to validate data contract result
 * DataContract now has toJSON() so we just validate it's valid JSON
 * @param {string} resultStr - The raw result string containing contract data
 */
function validateContractResult(resultStr) {
  const contractData = JSON.parse(resultStr);
  expect(contractData).toBeDefined();
  expect(typeof contractData).toBe('object');
  // Contract must have data - empty {} is not acceptable
  expect(Object.keys(contractData).length).toBeGreaterThan(0);
  // Check contract structure
  expect(contractData.id || contractData.$id).toBeDefined();
  expect(contractData).toHaveProperty('ownerId');
  expect(contractData).toHaveProperty('version');
  expect(contractData).toHaveProperty('documentSchemas');
  // Validate types
  expect(typeof (contractData.id || contractData.$id)).toBe('string');
  expect(typeof contractData.ownerId).toBe('string');
  expect(typeof contractData.version).toBe('number');
  expect(typeof contractData.documentSchemas).toBe('object');
}

/**
 * Helper function to validate a single document has required fields
 * @param {object} doc - The document object to validate
 */
function validateSingleDocument(doc) {
  expect(doc.$id).toBeDefined();
  expect(doc.$ownerId).toBeDefined();
  expect(doc.$revision).toBeDefined();
  expect(doc.$type).toBeDefined();
}

/**
 * Helper function to validate document result
 * @param {string} resultStr - The raw result string containing document data
 */
function validateDocumentResult(resultStr) {
  expect(() => JSON.parse(resultStr)).not.toThrow();
  const documentData = JSON.parse(resultStr);
  expect(documentData).toBeDefined();
  // Documents can be arrays, single objects, or Map-like objects (keyed by document ID)
  if (Array.isArray(documentData)) {
    expect(documentData.length).toBeGreaterThan(0);
    documentData.forEach(doc => validateSingleDocument(doc));
  } else if (documentData && typeof documentData === 'object') {
    expect(Object.keys(documentData).length).toBeGreaterThan(0);
    // Could be a single document or Map-like object keyed by ID
    if (documentData.$id) {
      // Single document
      validateSingleDocument(documentData);
    } else {
      // Map-like object keyed by document ID (from getDocuments)
      Object.values(documentData).forEach(doc => validateSingleDocument(doc));
    }
  }
}

/**
 * Helper function to validate numeric results and ensure they're valid
 * @param {string} resultStr - The raw result string
 * @param {string} propertyName - The property name to extract
 * @returns {number|null} - The validated numeric value or null if not available
 */
function validateNumericResult(resultStr, propertyName = 'balance') {
  // First check if it's an empty object - SDK may return {} for non-existent data
  try {
    const parsed = JSON.parse(resultStr.trim());
    if (typeof parsed === 'object' && parsed !== null && Object.keys(parsed).length === 0) {
      // Empty object is valid - means no data found (e.g., identity has 0 balance or doesn't exist)
      return null;
    }
  } catch {
    // Continue to normal parsing
  }

  const numericValue = parseNumericResult(resultStr, propertyName);
  expect(numericValue).not.toBeNaN();
  expect(numericValue).toBeGreaterThanOrEqual(0);
  return numericValue;
}

/**
 * Specific validation functions for parameterized tests
 * Identity now has toJSON() so we just validate it's valid JSON with expected structure
 */
function validateIdentityResult(resultStr) {
  const identityData = JSON.parse(resultStr);
  expect(identityData).toBeDefined();
  expect(typeof identityData).toBe('object');
  // Identity must have data - empty {} is not acceptable
  expect(Object.keys(identityData).length).toBeGreaterThan(0);
  // Check identity structure
  expect(identityData.id).toBeDefined();
  expect(identityData).toHaveProperty('publicKeys');
  expect(identityData).toHaveProperty('balance');
  expect(identityData).toHaveProperty('revision');
  // Validate public keys array
  expect(Array.isArray(identityData.publicKeys)).toBe(true);
  expect(identityData.publicKeys.length).toBeGreaterThan(0);
  // Validate balance is numeric
  expect(typeof identityData.balance).toBe('number');
  expect(identityData.balance).toBeGreaterThanOrEqual(0);
}

/**
 * Validation functions for DPNS queries
 */

function validateBooleanResult(resultStr) {
  expect(() => JSON.parse(resultStr)).not.toThrow();
  const booleanData = JSON.parse(resultStr);
  expect(booleanData).toBeDefined();
  expect(typeof booleanData).toBe('boolean');
}


function validateKeysResult(resultStr) {
  const keysData = JSON.parse(resultStr);
  expect(keysData).toBeDefined();
  // Keys should be an array
  expect(Array.isArray(keysData)).toBe(true);
  // If there are keys, check their structure
  if (keysData.length > 0) {
    const firstKey = keysData[0];
    // Key must have properties (not empty {})
    expect(Object.keys(firstKey).length).toBeGreaterThan(0);
    expect(firstKey).toHaveProperty('id');
    expect(firstKey).toHaveProperty('type');
    expect(firstKey).toHaveProperty('purpose');
    expect(firstKey).toHaveProperty('securityLevel');
    expect(firstKey).toHaveProperty('data');
    // Validate types
    expect(typeof firstKey.id).toBe('number');
    expect(typeof firstKey.type).toBe('number');
  }
}

function validateIdentitiesContractKeysResult(resultStr) {
  const contractKeysData = JSON.parse(resultStr);
  expect(contractKeysData).toBeDefined();
  expect(Array.isArray(contractKeysData)).toBe(true);
  // Must have at least one identity with keys
  expect(contractKeysData.length).toBeGreaterThan(0);

  // Validate first identity's contract keys structure
  const firstEntry = contractKeysData[0];
  expect(firstEntry).toHaveProperty('identityId');
  expect(firstEntry).toHaveProperty('keys');
  expect(Array.isArray(firstEntry.keys)).toBe(true);
  expect(firstEntry.keys.length).toBeGreaterThan(0);

  // Reuse validateKeysResult for the keys array
  validateKeysResult(JSON.stringify(firstEntry.keys));
}

function validateIdentitiesResult(resultStr) {
  const identitiesData = JSON.parse(resultStr);
  expect(identitiesData).toBeDefined();
  // Should be an array or object of identities
  if (Array.isArray(identitiesData)) {
    expect(identitiesData.length).toBeGreaterThan(0);
    // Check first identity
    const firstIdentity = identitiesData[0];
    expect(firstIdentity.id || firstIdentity.$id).toBeDefined();
    expect(firstIdentity).toHaveProperty('publicKeys');
    expect(firstIdentity).toHaveProperty('balance');
  } else {
    expect(typeof identitiesData).toBe('object');
    expect(Object.keys(identitiesData).length).toBeGreaterThan(0);
  }
}

function validateBalancesResult(resultStr) {
  const balancesData = JSON.parse(resultStr);
  expect(balancesData).toBeDefined();
  expect(typeof balancesData).toBe('object');
  // Should have identity IDs as keys with balance values
  expect(Object.keys(balancesData).length).toBeGreaterThan(0);
  // Check first balance is a valid value (can be number or string for BigInt)
  const firstBalance = Object.values(balancesData)[0];
  expect(firstBalance !== null && firstBalance !== undefined).toBe(true);
  // Balance should be convertible to a number >= 0
  const numBalance = Number(firstBalance);
  expect(numBalance).toBeGreaterThanOrEqual(0);
}

function validateBalanceAndRevisionResult(resultStr) {
  const data = JSON.parse(resultStr);
  expect(data).toBeDefined();
  expect(typeof data).toBe('object');
  // Check required structure
  expect(data).toHaveProperty('balance');
  expect(data).toHaveProperty('revision');
  // Validate types
  expect(typeof data.balance).toBe('number');
  expect(data.balance).toBeGreaterThanOrEqual(0);
  expect(typeof data.revision).toBe('number');
  expect(data.revision).toBeGreaterThanOrEqual(0);
}

function validateTokenBalanceResult(resultStr) {
  const tokenData = JSON.parse(resultStr);
  expect(tokenData).toBeDefined();
  expect(typeof tokenData).toBe('object');
  // Token balances should have token IDs as keys with balance values
  if (Object.keys(tokenData).length > 0) {
    const firstBalance = Object.values(tokenData)[0];
    // Balance can be a number or BigInt string
    expect(firstBalance !== null && firstBalance !== undefined).toBe(true);
  }
}

function validateTokenInfoResult(resultStr) {
  const tokenInfoData = JSON.parse(resultStr);
  expect(tokenInfoData).toBeDefined();
  expect(typeof tokenInfoData).toBe('object');
  // Token info should have identity/token IDs as keys with info objects containing frozen status
  expect(Object.keys(tokenInfoData).length).toBeGreaterThan(0);
  Object.values(tokenInfoData).forEach(tokenInfo => {
    expect(tokenInfo).toHaveProperty('isFrozen');
    expect(typeof tokenInfo.isFrozen).toBe('boolean');
  });
}

test.describe('Evo SDK Query Execution Tests', () => {
  let evoSdkPage;
  let parameterInjector;

  test.beforeEach(async ({ page }) => {
    evoSdkPage = new EvoSdkPage(page);
    parameterInjector = new ParameterInjector(evoSdkPage);
    await evoSdkPage.initialize('testnet');
  });

  test.describe('Data Contract Queries', () => {
    test('should execute getDataContract query', async () => {
      await evoSdkPage.setupQuery('dataContract', 'getDataContract');
      await evoSdkPage.disableProofInfo();

      const success = await parameterInjector.injectParameters('dataContract', 'getDataContract', 'testnet');
      expect(success).toBe(true);

      const result = await evoSdkPage.executeQueryAndGetResult();

      // Use helper functions for validation
      validateBasicQueryResult(result);
      validateResultWithoutProof(result);
      validateContractResult(result.result);
    });

    test('should execute getDataContracts query for multiple contracts', async () => {
      await evoSdkPage.setupQuery('dataContract', 'getDataContracts');
      await evoSdkPage.disableProofInfo();

      const success = await parameterInjector.injectParameters('dataContract', 'getDataContracts', 'testnet');
      expect(success).toBe(true);

      const result = await evoSdkPage.executeQueryAndGetResult();

      // Use helper functions for validation
      validateBasicQueryResult(result);
      validateResultWithoutProof(result);

      // Multiple contracts result should be valid JSON
      expect(() => JSON.parse(result.result)).not.toThrow();
      const contractsData = JSON.parse(result.result);
      expect(contractsData).toBeDefined();
      expect(typeof contractsData).toBe('object');

      // Validate each contract using validateContractResult
      Object.values(contractsData).forEach(contract => {
        validateContractResult(JSON.stringify(contract));
      });
    });

    test('should execute getDataContractHistory query', async () => {
      await evoSdkPage.setupQuery('dataContract', 'getDataContractHistory');
      await evoSdkPage.disableProofInfo();

      const success = await parameterInjector.injectParameters('dataContract', 'getDataContractHistory', 'testnet');
      expect(success).toBe(true);

      const result = await evoSdkPage.executeQueryAndGetResult();

      // Use helper functions for validation
      validateBasicQueryResult(result);
      validateResultWithoutProof(result);

      // Contract history should be valid JSON (array of contract versions)
      expect(() => JSON.parse(result.result)).not.toThrow();
      const historyData = JSON.parse(result.result);
      expect(historyData).toBeDefined();
      expect(Array.isArray(historyData) || typeof historyData === 'object').toBe(true);
    });

    test('should execute getDataContract query with proof info', async () => {
      const { result, proofEnabled } = await executeQueryWithProof(
        evoSdkPage,
        parameterInjector,
        'dataContract',
        'getDataContract',
        'testnet'
      );

      // Validate basic result
      validateBasicQueryResult(result);

      // If proof was enabled, verify proof present
      if (proofEnabled) {
        validateResultWithProof(result);
        // Extract data field for validation when in proof mode
        const resultData = JSON.parse(result.result);
        const contract = resultData.data;
        validateContractResult(JSON.stringify(contract));
      } else {
        validateResultWithoutProof(result);
        validateContractResult(result.result);
      }
    });

    test('should execute getDataContracts query with proof info', async () => {
      const { result, proofEnabled } = await executeQueryWithProof(
        evoSdkPage,
        parameterInjector,
        'dataContract',
        'getDataContracts',
        'testnet'
      );

      // Validate basic result
      validateBasicQueryResult(result);

      // If proof was enabled, verify new format with proof
      if (proofEnabled) {
        validateResultWithProof(result);
        // Extract data field for validation when in proof mode
        const resultData = JSON.parse(result.result);
        const contractsData = resultData.data;
        expect(contractsData).toBeDefined();
        expect(typeof contractsData).toBe('object');

        // Validate each contract using validateContractResult
        Object.values(contractsData).forEach(contract => {
          validateContractResult(JSON.stringify(contract));
        });
      } else {
        validateResultWithoutProof(result);
        // Multiple contracts result should be valid JSON
        expect(() => JSON.parse(result.result)).not.toThrow();
        const contractsData = JSON.parse(result.result);
        expect(contractsData).toBeDefined();
        expect(typeof contractsData).toBe('object');

        // Validate each contract using validateContractResult
        Object.values(contractsData).forEach(contract => {
          validateContractResult(JSON.stringify(contract));
        });
      }
    });

    test('should execute getDataContractHistory query with proof info', async () => {
      const { result, proofEnabled } = await executeQueryWithProof(
        evoSdkPage,
        parameterInjector,
        'dataContract',
        'getDataContractHistory',
        'testnet'
      );

      // Validate basic result
      validateBasicQueryResult(result);

      // If proof was enabled, verify proof
      if (proofEnabled) {
        validateResultWithProof(result);
        // Extract data field for validation when in proof mode
        const resultData = JSON.parse(result.result);
        const historyData = resultData.data;
        expect(historyData).toBeDefined();
        expect(Array.isArray(historyData) || typeof historyData === 'object').toBe(true);
      } else {
        validateResultWithoutProof(result);
        // Contract history should be valid JSON
        expect(() => JSON.parse(result.result)).not.toThrow();
        const historyData = JSON.parse(result.result);
        expect(historyData).toBeDefined();
        expect(Array.isArray(historyData) || typeof historyData === 'object').toBe(true);
      }
    });
  });

  test.describe('Document Queries', () => {
    test('should execute getDocuments query', async () => {
      await evoSdkPage.setupQuery('document', 'getDocuments');
      await evoSdkPage.disableProofInfo();

      const success = await parameterInjector.injectParameters('document', 'getDocuments', 'testnet');
      expect(success).toBe(true);

      const result = await evoSdkPage.executeQueryAndGetResult();

      // Use helper functions for validation
      validateBasicQueryResult(result);
      validateResultWithoutProof(result);
      validateDocumentResult(result.result);
    });

    test('should execute getDocument query for specific document', async () => {
      await evoSdkPage.setupQuery('document', 'getDocument');
      await evoSdkPage.disableProofInfo();

      const success = await parameterInjector.injectParameters('document', 'getDocument', 'testnet');
      expect(success).toBe(true);

      const result = await evoSdkPage.executeQueryAndGetResult();

      // Use helper functions for validation
      validateBasicQueryResult(result);
      validateResultWithoutProof(result);
      validateDocumentResult(result.result);
    });

    test('should execute getDocuments query with proof info', async () => {
      const { result, proofEnabled } = await executeQueryWithProof(
        evoSdkPage,
        parameterInjector,
        'document',
        'getDocuments',
        'testnet'
      );

      // Validate basic result
      validateBasicQueryResult(result);

      // If proof was enabled, verify proof
      if (proofEnabled) {
        validateResultWithProof(result);
        // Extract data field for validation when in proof mode
        const resultData = JSON.parse(result.result);
        validateDocumentResult(JSON.stringify(resultData.data));
      } else {
        validateResultWithoutProof(result);
        validateDocumentResult(result.result);
      }
    });

    test('should execute getDocument query with proof info', async () => {
      const { result, proofEnabled } = await executeQueryWithProof(
        evoSdkPage,
        parameterInjector,
        'document',
        'getDocument',
        'testnet'
      );

      // Validate basic result
      validateBasicQueryResult(result);

      // If proof was enabled, verify proof
      if (proofEnabled) {
        validateResultWithProof(result);
        // Extract data field for validation when in proof mode
        const resultData = JSON.parse(result.result);
        validateDocumentResult(JSON.stringify(resultData.data));
      } else {
        validateResultWithoutProof(result);
        validateDocumentResult(result.result);
      }
    });

    // Aggregate and history queries run against the DashRate demo contract
    // (countable indices on [resourceId] and [resourceId, rating], plus
    // documentsKeepHistory on the review type).
    const documentAggregateQueries = [
      {
        name: 'getDocumentCount',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result, isProofMode = false) => {
          const parsed = JSON.parse(result);
          // Map of group key to count; bigint counts serialize as strings.
          // The fixture omits groupBy, so exactly one aggregate entry comes back.
          const counts = isProofMode ? parsed.data : parsed;
          expect(typeof counts === 'object').toBe(true);
          const values = Object.values(counts);
          expect(values).toHaveLength(1);
          for (const count of values) {
            expect(count).toMatch(/^\d+$/);
          }
        }
      },
      {
        // sum/average need an index declaring `summable` for the property; no
        // known testnet contract has one (see dashpay/platform#3960).
        name: 'getDocumentSum',
        skip: true,
        hasProofSupport: true,
        needsParameters: true,
        validateFn: () => {}
      },
      {
        name: 'getDocumentAverage',
        skip: true,
        hasProofSupport: true,
        needsParameters: true,
        validateFn: () => {}
      },
      {
        name: 'getDocumentHistory',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result, isProofMode = false) => {
          const parsed = JSON.parse(result);
          // DocumentHistoryResult: { entries: [{ timeMs, revision, document }], lifecycle }
          const history = isProofMode ? parsed.data : parsed;
          expect(Object.keys(history).sort()).toEqual(['entries', 'lifecycle']);
          expect(history.entries.length).toBeGreaterThan(0);
          for (const entry of history.entries) {
            expect(Object.keys(entry).sort()).toEqual(['document', 'revision', 'timeMs']);
            expect(entry.timeMs).toMatch(/^\d+$/);
            expect(entry.revision).toMatch(/^\d+$/);
            validateSingleDocument(entry.document);
          }
          expect(['ACTIVE', 'DELETED', 'ERASING', 'ABSENT']).toContain(history.lifecycle.state);
        }
      }
    ];

    documentAggregateQueries.forEach(({ name, hasProofSupport, needsParameters, skip, validateFn }) => {
      test.describe(`${name} query (parameterized)`, () => {
        if (skip) {
          test.skip('without proof info', async () => {
            // Requires a testnet contract with a summable index
          });
          test.skip('with proof info', async () => {
            // Requires a testnet contract with a summable index
          });
          return;
        }

        test('without proof info', async () => {
          await evoSdkPage.setupQuery('document', name);
          await evoSdkPage.disableProofInfo();

          if (needsParameters) {
            const success = await parameterInjector.injectParameters('document', name, 'testnet');
            expect(success).toBe(true);
          }

          const result = await evoSdkPage.executeQueryAndGetResult();
          validateBasicQueryResult(result);
          validateResultWithoutProof(result);
          validateFn(result.result, false);
        });

        if (hasProofSupport) {
          test('with proof info', async () => {
            const { result, proofEnabled } = await executeQueryWithProof(
              evoSdkPage,
              parameterInjector,
              'document',
              name,
              'testnet'
            );

            validateBasicQueryResult(result);

            if (proofEnabled) {
              validateResultWithProof(result);
              validateFn(result.result, true);
            } else {
              validateResultWithoutProof(result);
              validateFn(result.result, false);
            }
          });
        }
      });
    });
  });

  test.describe('System Queries', () => {
    const systemQueries = [
      {
        name: 'getStatus',
        hasProofSupport: false, // No proof function in SDK
        needsParameters: false,
        validateFn: (result) => {
          expect(result).toBeDefined();
          const parsed = JSON.parse(result);
          // Check top-level structure
          expect(parsed).toHaveProperty('version');
          expect(parsed).toHaveProperty('node');
          expect(parsed).toHaveProperty('chain');
          expect(parsed).toHaveProperty('network');
          expect(parsed).toHaveProperty('stateSync');
          expect(parsed).toHaveProperty('time');
          // Check version structure
          expect(parsed.version).toHaveProperty('software');
          expect(parsed.version).toHaveProperty('protocol');
          expect(parsed.version.software).toHaveProperty('dapi');
          expect(parsed.version.software).toHaveProperty('drive');
          expect(parsed.version.software).toHaveProperty('tenderdash');
          // Check chain structure
          expect(parsed.chain).toHaveProperty('isCatchingUp');
          expect(parsed.chain).toHaveProperty('latestBlockHash');
          expect(parsed.chain).toHaveProperty('latestBlockHeight');
          // Check time structure
          expect(parsed.time).toHaveProperty('local');
          expect(parsed.time).toHaveProperty('block');
        }
      },
      {
        name: 'getTotalCreditsInPlatform',
        hasProofSupport: true,
        needsParameters: false,
        validateFn: (result) => {
          expect(result).toBeDefined();
          // Result should be a numeric string representing total credits
          // Handle both plain strings and JSON-stringified strings
          let creditsValue = result;
          // If result is a JSON-stringified string (has extra quotes), parse it
          if (result.startsWith('"') && result.endsWith('"')) {
            creditsValue = JSON.parse(result);
          }
          const credits = BigInt(creditsValue);
          expect(credits).toBeGreaterThanOrEqual(0n);
        }
      },
      {
        name: 'getCurrentQuorumsInfo',
        hasProofSupport: false, // No proof function in SDK
        needsParameters: false,
        validateFn: (result) => {
          expect(result).toBeDefined();
          const parsed = JSON.parse(result);
          // Check top-level structure
          expect(parsed).toHaveProperty('quorums');
          expect(parsed).toHaveProperty('height');
          // Check quorums array
          expect(Array.isArray(parsed.quorums)).toBe(true);
          expect(parsed.quorums.length).toBeGreaterThan(0);
          // Check first quorum structure
          const firstQuorum = parsed.quorums[0];
          expect(firstQuorum).toHaveProperty('quorumHash');
          expect(firstQuorum).toHaveProperty('quorumType');
          expect(firstQuorum).toHaveProperty('memberCount');
          expect(firstQuorum).toHaveProperty('threshold');
          expect(firstQuorum).toHaveProperty('isVerified');
          // Validate types
          expect(typeof firstQuorum.quorumHash).toBe('string');
          expect(typeof firstQuorum.quorumType).toBe('string');
          expect(typeof firstQuorum.memberCount).toBe('number');
          expect(typeof firstQuorum.threshold).toBe('number');
          expect(typeof firstQuorum.isVerified).toBe('boolean');
        }
      },
      {
        name: 'getPrefundedSpecializedBalance',
        // getPrefundedSpecializedBalance fails due to upstream issue: https://github.com/dashpay/platform/issues/2986
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          const parsed = JSON.parse(result);
          // Check structure when balance exists
          expect(parsed).toHaveProperty('identityId');
          expect(parsed).toHaveProperty('balance');
          expect(typeof parsed.identityId).toBe('string');
          // Balance should be a valid number (BigInt compatible)
          const balance = BigInt(parsed.balance);
          expect(balance).toBeGreaterThanOrEqual(0n);
        }
      },
      {
        name: 'getPathElements',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          // Result is an array of path elements from GroveDB
          expect(() => JSON.parse(result)).not.toThrow();
          const elements = JSON.parse(result);
          expect(elements).toBeDefined();
          expect(Array.isArray(elements)).toBe(true);
        }
      }
    ];

    systemQueries.forEach(({ name, hasProofSupport, needsParameters, validateFn }) => {
      test.describe(`${name} query (parameterized)`, () => {
        test('without proof info', async () => {
          await evoSdkPage.setupQuery('system', name);
          await evoSdkPage.disableProofInfo();

          if (needsParameters) {
            const success = await parameterInjector.injectParameters('system', name, 'testnet');
            expect(success).toBe(true);
          }

          const result = await evoSdkPage.executeQueryAndGetResult();
          validateBasicQueryResult(result);
          validateResultWithoutProof(result);
          validateFn(result.result);
        });

        if (hasProofSupport) {
          // TODO: Re-enable getPrefundedSpecializedBalance proof test when upstream bug is fixed
          // https://github.com/dashpay/platform/issues/2986
          if (name === 'getPrefundedSpecializedBalance') {
            test.skip('with proof info', async () => {});
          } else {
            test('with proof info', async () => {
              const { result, proofEnabled } = await executeQueryWithProof(
                evoSdkPage,
                parameterInjector,
                'system',
                name,
                'testnet'
              );

              validateBasicQueryResult(result);

              if (proofEnabled) {
                validateResultWithProof(result);
                // Extract data field for validation when in proof mode
                const resultData = JSON.parse(result.result);
                validateFn(JSON.stringify(resultData.data));
              } else {
                validateResultWithoutProof(result);
                validateFn(result.result);
              }
            });
          }
        }
        // No proof test for queries that will never have proof support
      });
    });
  });

  test.describe('Epoch & Block Queries', () => {
    const epochQueries = [
      {
        name: 'getCurrentEpoch',
        hasProofSupport: true,
        needsParameters: false,
        validateFn: (result, isProofMode = false) => {
          expect(result).toBeDefined();
          const parsed = JSON.parse(result);
          // In proof mode, data is wrapped in { data, metadata, proof }
          const epochInfo = isProofMode && parsed.data ? parsed.data : parsed;
          // evo-sdk 3.1+ returns a flat camelCase epoch object (no V0 wrapper).
          expect(epochInfo).toHaveProperty('index');
          expect(epochInfo).toHaveProperty('firstBlockTime');
          expect(epochInfo).toHaveProperty('firstBlockHeight');
          expect(epochInfo).toHaveProperty('firstCoreBlockHeight');
          expect(epochInfo).toHaveProperty('feeMultiplierPermille');
          expect(typeof epochInfo.index).toBe('number');
          expect(epochInfo.index).toBeGreaterThanOrEqual(0);
        }
      },
      {
        name: 'getEpochsInfo',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result, isProofMode = false) => {
          const parsed = JSON.parse(result);
          expect(parsed).toBeDefined();
          // In proof mode, data is wrapped in { data, metadata, proof }
          const epochData = isProofMode && parsed.data ? parsed.data : parsed;
          // Should be an object with epoch numbers as keys
          expect(typeof epochData).toBe('object');
          const keys = Object.keys(epochData);
          expect(keys.length).toBeGreaterThan(0);
          // evo-sdk 3.1+ returns flat camelCase per-epoch objects (no V0 wrapper).
          const firstKey = keys[0];
          const epochInfo = epochData[firstKey];
          expect(epochInfo).toHaveProperty('index');
          expect(epochInfo).toHaveProperty('firstBlockTime');
          expect(epochInfo).toHaveProperty('firstBlockHeight');
          expect(epochInfo).toHaveProperty('firstCoreBlockHeight');
          expect(epochInfo).toHaveProperty('feeMultiplierPermille');
        }
      },
      {
        name: 'getFinalizedEpochInfos',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result, isProofMode = false) => {
          const parsed = JSON.parse(result);
          expect(parsed).toBeDefined();
          // In proof mode, data is wrapped in { data, metadata, proof }
          const epochData = isProofMode && parsed.data ? parsed.data : parsed;
          // Should be an object with epoch numbers as keys
          expect(typeof epochData).toBe('object');
          const keys = Object.keys(epochData);
          // Can be empty if no finalized epochs in range
          if (keys.length > 0) {
            // evo-sdk 3.1+ returns flat camelCase per-epoch objects (no V0 wrapper).
            const firstKey = keys[0];
            const epochInfo = epochData[firstKey];
            expect(epochInfo).toHaveProperty('firstBlockTime');
            expect(epochInfo).toHaveProperty('firstBlockHeight');
            expect(epochInfo).toHaveProperty('firstCoreBlockHeight');
            expect(epochInfo).toHaveProperty('feeMultiplierPermille');
          }
        }
      },
      {
        name: 'getEvonodesProposedEpochBlocksByIds',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          expect(() => JSON.parse(result)).not.toThrow();
          const blockData = JSON.parse(result);
          expect(blockData).toBeDefined();
          expect(typeof blockData === 'object').toBe(true);
        }
      },
      {
        name: 'getEvonodesProposedEpochBlocksByRange',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          expect(() => JSON.parse(result)).not.toThrow();
          const blockData = JSON.parse(result);
          expect(blockData).toBeDefined();
          expect(typeof blockData === 'object').toBe(true);
        }
      }
    ];

    epochQueries.forEach(({ name, hasProofSupport, needsParameters, validateFn }) => {
      test.describe(`${name} query (parameterized)`, () => {
        test.fixme(
          name === 'getCurrentEpoch',
          'Platform v4.1.0 intentionally rejects proved current-epoch queries without an explicit start (DS-CAND-374); fixed for v4.2 by platform#4231'
        );

        test('without proof info', async () => {
          await evoSdkPage.setupQuery('epoch', name);
          await evoSdkPage.disableProofInfo();

          if (needsParameters) {
            const success = await parameterInjector.injectParameters('epoch', name, 'testnet');
            expect(success).toBe(true);
          }

          const result = await evoSdkPage.executeQueryAndGetResult();
          validateBasicQueryResult(result);
          validateResultWithoutProof(result);
          validateFn(result.result);
        });

        if (hasProofSupport) {
          test('with proof info', async () => {
            const { result, proofEnabled } = await executeQueryWithProof(
              evoSdkPage,
              parameterInjector,
              'epoch',
              name,
              'testnet'
            );

            validateBasicQueryResult(result);

            if (proofEnabled) {
              validateResultWithProof(result);
              // For epoch queries, pass the full result for validation since
              // getCurrentEpoch has epoch in metadata, not in data
              validateFn(result.result, true);
            } else {
              validateResultWithoutProof(result);
              validateFn(result.result, false);
            }
          });
        } else {
          test.skip('with proof info', async () => {
            // Proof support not yet implemented for this query
          });
        }
      });
    });
  });

  test.describe('Token Queries', () => {
    const tokenQueries = [
      {
        name: 'getTokenStatuses',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          expect(() => JSON.parse(result)).not.toThrow();
          const tokenStatuses = JSON.parse(result);
          expect(tokenStatuses).toBeDefined();
          expect(typeof tokenStatuses === 'object').toBe(true);
          // Token statuses may return empty objects {} if token has no special status
          // Only validate isPaused if the property exists
          const entries = Array.isArray(tokenStatuses) ? tokenStatuses : Object.values(tokenStatuses);
          entries.forEach(token => {
            if (token && Object.keys(token).length > 0 && 'isPaused' in token) {
              expect(typeof token.isPaused).toBe('boolean');
            }
          });
        }
      },
      {
        name: 'getTokenDirectPurchasePrices',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          expect(() => JSON.parse(result)).not.toThrow();
          const priceData = JSON.parse(result);
          expect(priceData).toBeDefined();
          expect(typeof priceData === 'object').toBe(true);
          // Price data may return empty objects {} if token has no price set
          // Only validate basePrice if the property exists
          const entries = Array.isArray(priceData) ? priceData : Object.values(priceData);
          entries.forEach(token => {
            if (token && Object.keys(token).length > 0 && 'basePrice' in token) {
              expect(typeof token.basePrice).toBeDefined();
            }
          });
        }
      },
      {
        name: 'getTokenContractInfo',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          expect(() => JSON.parse(result)).not.toThrow();
          const contractInfo = JSON.parse(result);
          expect(contractInfo).toBeDefined();
          expect(typeof contractInfo === 'object').toBe(true);
          expect(contractInfo).toHaveProperty('contractId');
        }
      },
      {
        name: 'getTokenPerpetualDistributionLastClaim',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          expect(() => JSON.parse(result)).not.toThrow();
          const claimData = JSON.parse(result);
          expect(claimData).toBeDefined();
          expect(typeof claimData === 'object').toBe(true);
        }
      // Note: getTokenPriceByContract requires a token contract with specific pricing configuration.
      // As of now, no tokens on testnet have pricing configured, so this test is skipped.
      // Error: "No pricing schedule found for token at contract ... position 0"
      },
      {
        name: 'getTokenTotalSupply',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          expect(() => JSON.parse(result)).not.toThrow();
          const supplyData = JSON.parse(result);
          expect(supplyData).toBeDefined();
          expect(typeof supplyData === 'object').toBe(true);
          expect(supplyData).toHaveProperty('totalSupply');
        }
      },
      {
        name: 'getTokenBalancesForIdentity',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          expect(() => JSON.parse(result)).not.toThrow();
          // Map keyed by token ID with bigint balances serialized as strings.
          // The requested token must be present (proof-mode keys are base58 too).
          const balances = JSON.parse(result);
          expect(typeof balances === 'object').toBe(true);
          const { tokenIds } = getTestParameters('token', 'getTokenBalancesForIdentity', 'testnet');
          expect(Object.keys(balances)).toContain(tokenIds[0]);
          for (const balance of Object.values(balances)) {
            expect(typeof balance).toBe('string');
            expect(balance).toMatch(/^\d+$/);
          }
        }
      }
    ];

    tokenQueries.forEach(({ name, hasProofSupport, needsParameters, validateFn }) => {
      test.describe(`${name} query (parameterized)`, () => {
        test('without proof info', async () => {
          await evoSdkPage.setupQuery('token', name);
          await evoSdkPage.disableProofInfo();

          if (needsParameters) {
            const success = await parameterInjector.injectParameters('token', name, 'testnet');
            expect(success).toBe(true);
          }

          const result = await evoSdkPage.executeQueryAndGetResult();
          validateBasicQueryResult(result);
          validateResultWithoutProof(result);
          validateFn(result.result);
        });

        if (hasProofSupport) {
          test('with proof info', async () => {
            const { result, proofEnabled } = await executeQueryWithProof(
              evoSdkPage,
              parameterInjector,
              'token',
              name,
              'testnet'
            );

            validateBasicQueryResult(result);

            if (proofEnabled) {
              validateResultWithProof(result);
              // Extract data field for validation when in proof mode
              const resultData = JSON.parse(result.result);
              validateFn(JSON.stringify(resultData.data));
            } else {
              validateResultWithoutProof(result);
              validateFn(result.result);
            }
          });
        } else {
          test.skip('with proof info', async () => {
            // Proof support not yet implemented for this query
          });
        }
      });
    });
  });

  test.describe('Voting & Contested Resources Queries', () => {
    const votingQueries = [
      {
        name: 'getContestedResources',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          expect(() => JSON.parse(result)).not.toThrow();
          const contestedData = JSON.parse(result);
          expect(contestedData).toBeDefined();
          expect(typeof contestedData === 'object').toBe(true);
        }
      },
      {
        name: 'getContestedResourceVoteState',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          expect(() => JSON.parse(result)).not.toThrow();
          const voteStateData = JSON.parse(result);
          expect(voteStateData).toBeDefined();
          expect(typeof voteStateData === 'object').toBe(true);
          // The vote state must render its fields, not an empty object
          expect(Array.isArray(voteStateData.contenders)).toBe(true);
        }
      },
      {
        name: 'getContestedResourceVotersForIdentity',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          expect(() => JSON.parse(result)).not.toThrow();
          const votersData = JSON.parse(result);
          expect(votersData).toBeDefined();
          expect(typeof votersData === 'object').toBe(true);
        }
      },
      {
        name: 'getContestedResourceIdentityVotes',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          expect(() => JSON.parse(result)).not.toThrow();
          const identityVotesData = JSON.parse(result);
          expect(identityVotesData).toBeDefined();
          expect(typeof identityVotesData === 'object').toBe(true);
          // Map of vote poll ID to ResourceVoteWithCount
          for (const value of Object.values(identityVotesData)) {
            expect(Object.keys(value).sort()).toEqual(['resourceVote', 'voteCount']);
            expect(typeof value.voteCount).toBe('number');
            expect(typeof value.resourceVote).toBe('object');
            expect(value.resourceVote).not.toBeNull();
          }
        }
      },
      {
        name: 'getVotePollsByEndDate',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          expect(() => JSON.parse(result)).not.toThrow();
          const pollsData = JSON.parse(result);
          expect(Array.isArray(pollsData)).toBe(true);
          for (const entry of pollsData) {
            expect(entry.timestampMs).toMatch(/^\d+$/);
            expect(Array.isArray(entry.votePolls)).toBe(true);
            expect(entry.votePolls.length).toBeGreaterThan(0);
            for (const poll of entry.votePolls) {
              expect(typeof poll.$type).toBe('string');
            }
          }
        }
      }
    ];

    votingQueries.forEach(({ name, hasProofSupport, needsParameters, validateFn }) => {
      test.describe(`${name} query (parameterized)`, () => {
        test('without proof info', async () => {
          await evoSdkPage.setupQuery('voting', name);
          await evoSdkPage.disableProofInfo();

          if (needsParameters) {
            const success = await parameterInjector.injectParameters('voting', name, 'testnet');
            expect(success).toBe(true);
          }

          const result = await evoSdkPage.executeQueryAndGetResult();
          validateBasicQueryResult(result);
          validateResultWithoutProof(result);
          validateFn(result.result);
        });

        if (hasProofSupport) {
          test('with proof info', async () => {
            const { result, proofEnabled } = await executeQueryWithProof(
              evoSdkPage,
              parameterInjector,
              'voting',
              name,
              'testnet'
            );

            validateBasicQueryResult(result);

            if (proofEnabled) {
              validateResultWithProof(result);
              // Extract data field for validation when in proof mode
              const resultData = JSON.parse(result.result);
              validateFn(JSON.stringify(resultData.data));
            } else {
              validateResultWithoutProof(result);
              validateFn(result.result);
            }
          });
        } else {
          test.skip('with proof info', async () => {
            // Proof support not yet implemented for this query
          });
        }
      });
    });
  });

  test.describe('Group Queries', () => {
    // Known testnet facts behind these checks: data contract
    // 49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N defines exactly one group,
    // at position 0, with members 5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk
    // and HccabTZZpMEDAqU4oQFk3PE47kS6jDDmCjoxR88gFttA (power 1 each) and
    // required power 2. A contract's groups cannot change after it is
    // created. Contract GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec defines no
    // groups. Each validateFn is self-contained (IDs inline) so it can move
    // unchanged. Powers read as numbers inside a group's members map but as
    // strings in members/signers results (bigints, serialised by the UI).
    const groupQueries = [
      {
        name: 'getGroupInfo',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          const groupInfo = JSON.parse(result);
          expect(typeof groupInfo.$formatVersion).toBe('string');
          expect(groupInfo.members).toEqual({
            '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk': 1,
            HccabTZZpMEDAqU4oQFk3PE47kS6jDDmCjoxR88gFttA: 1
          });
          expect(groupInfo.requiredPower).toBe(2);
        }
      },
      {
        name: 'getGroupInfos',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          const groupInfos = JSON.parse(result);
          // Keyed by group position; the contract has only the group at 0.
          expect(Object.keys(groupInfos)).toEqual(['0']);
          expect(typeof groupInfos['0'].$formatVersion).toBe('string');
          expect(groupInfos['0'].members).toEqual({
            '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk': 1,
            HccabTZZpMEDAqU4oQFk3PE47kS6jDDmCjoxR88gFttA: 1
          });
          expect(groupInfos['0'].requiredPower).toBe(2);
        }
      },
      {
        name: 'getGroupActions',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          const groupActions = JSON.parse(result);
          const members = [
            '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk',
            'HccabTZZpMEDAqU4oQFk3PE47kS6jDDmCjoxR88gFttA'
          ];
          // Keyed by action ID. Group members can propose new actions, so
          // only a range is asserted for the count (fixture limit is 10).
          const actionIds = Object.keys(groupActions);
          expect(actionIds.length).toBeGreaterThanOrEqual(1);
          expect(actionIds.length).toBeLessThanOrEqual(10);
          for (const action of Object.values(groupActions)) {
            expect(action.contract_id).toBe('49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N');
            expect(members).toContain(action.proposer_id);
            expect(typeof action.event.$kind).toBe('string');
          }
          // The known active action: a mint of 100 tokens proposed and
          // signed by 5DbL... only. It stays ACTIVE until the second member
          // signs it, which would be a deliberate testnet change (and would
          // also break the getGroupActionSigners fixture).
          expect(groupActions['6XJzL6Qb8Zhwxt4HFwh8NAn7q1u4dwdoUf8EmgzDudFZ']).toMatchObject({
            contract_id: '49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N',
            proposer_id: '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk',
            token_contract_position: 0,
            event: {
              $kind: 'tokenEvent',
              $type: 'mint',
              amount: 100,
              recipient: '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk'
            }
          });
        }
      },
      {
        name: 'getGroupActionSigners',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          const actionSigners = JSON.parse(result);
          // Signer ID -> power. Only the proposer has signed the active
          // action; a second signature would execute it (required power 2),
          // so the ACTIVE signer set cannot grow without closing the action.
          expect(actionSigners).toEqual({
            '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk': '1'
          });
        }
      },
      {
        name: 'getGroupMembers',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          const members = JSON.parse(result);
          // Member ID -> power, for every member of the group.
          expect(members).toEqual({
            '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk': '1',
            HccabTZZpMEDAqU4oQFk3PE47kS6jDDmCjoxR88gFttA: '1'
          });
        }
      },
      {
        name: 'getGroupsDataContracts',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          const groupsData = JSON.parse(result);
          // Contract ID -> (group position -> group), one key per requested
          // contract, including a contract with no groups.
          expect(Object.keys(groupsData).sort()).toEqual([
            '49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N',
            'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec'
          ]);
          const groups = groupsData['49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N'];
          expect(Object.keys(groups)).toEqual(['0']);
          expect(groups['0'].members).toEqual({
            '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk': 1,
            HccabTZZpMEDAqU4oQFk3PE47kS6jDDmCjoxR88gFttA: 1
          });
          expect(groups['0'].requiredPower).toBe(2);
          expect(groupsData.GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec).toEqual({});
        }
      },
      {
        name: 'getIdentityGroups',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          const identityGroups = JSON.parse(result);
          // The identity's membership in the one group of the contract named
          // in memberDataContracts.
          expect(identityGroups).toEqual([
            {
              dataContractId: '49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N',
              groupContractPosition: 0,
              role: 'member',
              power: '1'
            }
          ]);
        }
      }
    ];

    groupQueries.forEach(({ name, hasProofSupport, needsParameters, validateFn }) => {
      test.describe(`${name} query (parameterized)`, () => {
        test('without proof info', async () => {
          await evoSdkPage.setupQuery('group', name);
          await evoSdkPage.disableProofInfo();

          if (needsParameters) {
            const success = await parameterInjector.injectParameters('group', name, 'testnet');
            expect(success).toBe(true);
          }

          const result = await evoSdkPage.executeQueryAndGetResult();
          validateBasicQueryResult(result);
          validateResultWithoutProof(result);
          validateFn(result.result);
        });

        if (hasProofSupport) {
          test('with proof info', async () => {
            const { result, proofEnabled } = await executeQueryWithProof(
              evoSdkPage,
              parameterInjector,
              'group',
              name,
              'testnet'
            );

            validateBasicQueryResult(result);

            if (proofEnabled) {
              validateResultWithProof(result);
              // Extract data field for validation when in proof mode
              const resultData = JSON.parse(result.result);
              validateFn(JSON.stringify(resultData.data));
            } else {
              validateResultWithoutProof(result);
              validateFn(result.result);
            }
          });
        } else {
          test.skip('with proof info', async () => {
            // Proof support not yet implemented for this query
          });
        }
      });
    });

    // The Start At cursors are JSON objects (GroupInfosStartAt,
    // GroupActionsStartAt), and CLOSED is the only status besides ACTIVE.
    // Same known testnet data as the checks above.
    test.describe('cursors and status', () => {
      const contractId = '49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N';
      const actionId = '6XJzL6Qb8Zhwxt4HFwh8NAn7q1u4dwdoUf8EmgzDudFZ';

      async function run(name, parameters) {
        await evoSdkPage.setupQuery('group', name);
        await evoSdkPage.disableProofInfo();
        for (const [key, value] of Object.entries(parameters)) {
          await evoSdkPage.fillParameterByName(key, typeof value === 'object' ? JSON.stringify(value) : value);
        }
        const result = await evoSdkPage.executeQueryAndGetResult();
        validateBasicQueryResult(result);
        return JSON.parse(result.result);
      }

      test('getGroupInfos starts at an included position', async () => {
        const infos = await run('getGroupInfos', { dataContractId: contractId, startAtInfo: { position: 0, included: true } });
        expect(Object.keys(infos)).toEqual(['0']);
      });

      test('getGroupInfos starts after an excluded position', async () => {
        const infos = await run('getGroupInfos', { dataContractId: contractId, startAtInfo: { position: 0, included: false } });
        expect(infos).toEqual({});
      });

      test('getGroupActions starts at an included action', async () => {
        const actions = await run('getGroupActions', {
          dataContractId: contractId, groupContractPosition: 0, status: 'ACTIVE', startAtInfo: { actionId, included: true }
        });
        expect(Object.keys(actions)).toContain(actionId);
      });

      test('getGroupActions starts after an excluded action', async () => {
        const actions = await run('getGroupActions', {
          dataContractId: contractId, groupContractPosition: 0, status: 'ACTIVE', startAtInfo: { actionId, included: false }
        });
        expect(Object.keys(actions)).not.toContain(actionId);
      });

      test('getGroupActions accepts the CLOSED status', async () => {
        const actions = await run('getGroupActions', { dataContractId: contractId, groupContractPosition: 0, status: 'CLOSED' });
        // The known mint action is still ACTIVE, so it is not among them.
        expect(Object.keys(actions)).not.toContain(actionId);
      });

      test('getGroupActions runs with the default status', async () => {
        const actions = await run('getGroupActions', { dataContractId: contractId, groupContractPosition: 0 });
        expect(Object.keys(actions)).toContain(actionId);
      });
    });
  });

  test.describe('Platform Address Queries', () => {
    const addressQueries = [
      {
        name: 'getPlatformAddress',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result, isProofMode = false) => {
          expect(result).toBeDefined();
          const parsed = JSON.parse(result);
          const addrData = isProofMode && parsed.data ? parsed.data : parsed;
          expect(addrData).toHaveProperty('address');
          expect(addrData).toHaveProperty('nonce');
          expect(addrData).toHaveProperty('balance');
          expect(typeof addrData.address).toBe('string');
          expect(typeof addrData.nonce).toBe('number');
          expect(typeof addrData.balance).toBe('number');
        }
      },
      {
        name: 'getPlatformAddresses',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result, isProofMode = false) => {
          expect(result).toBeDefined();
          const parsed = JSON.parse(result);
          const addrMap = isProofMode && parsed.data ? parsed.data : parsed;
          expect(typeof addrMap).toBe('object');
          const keys = Object.keys(addrMap);
          expect(keys.length).toBeGreaterThan(0);
          const first = addrMap[keys[0]];
          expect(first).toHaveProperty('address');
          expect(first).toHaveProperty('nonce');
          expect(first).toHaveProperty('balance');
          if (isProofMode) {
            // Proof response returns address as byte array and balance as string
            expect(Array.isArray(first.address)).toBe(true);
            expect(typeof first.nonce).toBe('number');
            expect(typeof first.balance).toBe('string');
          } else {
            expect(typeof first.address).toBe('string');
            expect(typeof first.nonce).toBe('number');
            expect(typeof first.balance).toBe('number');
          }
        }
      }
    ];

    addressQueries.forEach(({ name, hasProofSupport, needsParameters, skipNonProof, skip, validateFn }) => {
      test.describe(`${name} query (parameterized)`, () => {
        if (skip) {
          test.skip('without proof info', async () => {
            // Test requires valid platform addresses
          });
          test.skip('with proof info', async () => {
            // Test requires valid platform addresses
          });
          return;
        }
        if (skipNonProof) {
          test.skip('without proof info', async () => {
            // Server doesn't support non-proof query for this operation
          });
        } else {
          test('without proof info', async () => {
            await evoSdkPage.setupQuery('address', name);
            await evoSdkPage.disableProofInfo();

            if (needsParameters) {
              const success = await parameterInjector.injectParameters('address', name, 'testnet');
              expect(success).toBe(true);
            }

            const result = await evoSdkPage.executeQueryAndGetResult();
            validateBasicQueryResult(result);
            validateResultWithoutProof(result);
            validateFn(result.result);
          });
        }

        if (hasProofSupport) {
          test('with proof info', async () => {
            const { result, proofEnabled } = await executeQueryWithProof(
              evoSdkPage,
              parameterInjector,
              'address',
              name,
              'testnet'
            );

            validateBasicQueryResult(result);

            if (proofEnabled) {
              validateResultWithProof(result);
              validateFn(result.result, true);
            } else {
              validateResultWithoutProof(result);
              validateFn(result.result, false);
            }
          });
        } else {
          test.skip('with proof info', async () => {
            // Proof support not yet implemented for this query
          });
        }
      });
    });
  });

  test.describe('Shielded Queries', () => {
    // Shielded pool data on testnet may be sparse; validators accept legitimate
    // empty responses ("Completed (no result returned)") for the nullable queries.
    const NO_RESULT = 'Completed (no result returned)';
    // Non-proof scalar results render as the bare formatted string
    // (result-format.js returns top-level strings verbatim); proof results are
    // a JSON object whose `data` field carries the converted value. Validators
    // receive the raw result text plus the mode and assert the exact shape.
    const shieldedQueries = [
      {
        name: 'getShieldedPoolState',
        hasProofSupport: true,
        needsParameters: false,
        // Declared as ProofMetadataResponseTyped<bigint | null>: null when the pool is empty
        allowsNullData: true,
        validateFn: (result, isProofMode = false) => {
          expect(result).toBeDefined();
          if (isProofMode) {
            // Balance is a bigint, serialized as a decimal string in data
            const parsed = JSON.parse(result);
            if (parsed.data === null) return; // empty pool
            expect(typeof parsed.data).toBe('string');
            expect(parsed.data).toMatch(/^\d+$/);
          } else {
            if (result === NO_RESULT) return; // empty pool
            expect(result).toMatch(/^\d+$/);
          }
        }
      },
      {
        name: 'getShieldedEncryptedNotes',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result, isProofMode = false) => {
          const parsed = JSON.parse(result);
          const notes = isProofMode ? parsed.data : parsed;
          expect(Array.isArray(notes)).toBe(true);
          for (const note of notes) {
            // ShieldedEncryptedNote.toJSON(): base64-encoded byte fields
            expect(typeof note.cmx).toBe('string');
            expect(typeof note.nullifier).toBe('string');
            expect(typeof note.cvNet).toBe('string');
            expect(typeof note.encryptedNote).toBe('string');
          }
        }
      },
      {
        name: 'getShieldedAnchors',
        hasProofSupport: true,
        needsParameters: false,
        validateFn: (result, isProofMode = false) => {
          const parsed = JSON.parse(result);
          const anchors = isProofMode ? parsed.data : parsed;
          // The site hex-encodes each 32-byte anchor in both modes
          expect(Array.isArray(anchors)).toBe(true);
          for (const anchor of anchors) {
            expect(anchor).toMatch(/^[0-9a-f]{64}$/);
          }
        }
      },
      {
        name: 'getShieldedMostRecentAnchor',
        hasProofSupport: true,
        needsParameters: false,
        // Declared as ProofMetadataResponseTyped<Uint8Array | null>: null when no anchor exists
        allowsNullData: true,
        validateFn: (result, isProofMode = false) => {
          expect(result).toBeDefined();
          if (isProofMode) {
            const parsed = JSON.parse(result);
            if (parsed.data === null) return; // no anchor yet
            expect(parsed.data).toMatch(/^[0-9a-f]{64}$/);
          } else {
            if (result === NO_RESULT) return; // no anchor yet
            expect(result).toMatch(/^[0-9a-f]{64}$/);
          }
        }
      },
      {
        name: 'getShieldedNullifiers',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result, isProofMode = false) => {
          const parsed = JSON.parse(result);
          const statuses = isProofMode ? parsed.data : parsed;
          expect(Array.isArray(statuses)).toBe(true);
          expect(statuses.length).toBeGreaterThan(0);
          for (const status of statuses) {
            // ShieldedNullifierStatus.toJSON(): base64 nullifier + spent flag
            expect(typeof status.nullifier).toBe('string');
            expect(typeof status.isSpent).toBe('boolean');
          }
        }
      }
    ];

    shieldedQueries.forEach(({ name, hasProofSupport, needsParameters, allowsNullData, validateFn }) => {
      test.describe(`${name} query (parameterized)`, () => {
        test('without proof info', async () => {
          await evoSdkPage.setupQuery('shielded', name);
          await evoSdkPage.disableProofInfo();

          if (needsParameters) {
            const success = await parameterInjector.injectParameters('shielded', name, 'testnet');
            expect(success).toBe(true);
          }

          const result = await evoSdkPage.executeQueryAndGetResult();
          validateBasicQueryResult(result);
          validateResultWithoutProof(result);
          validateFn(result.result, false);
        });

        if (hasProofSupport) {
          test('with proof info', async () => {
            const { result, proofEnabled } = await executeQueryWithProof(
              evoSdkPage,
              parameterInjector,
              'shielded',
              name,
              'testnet'
            );

            validateBasicQueryResult(result);

            if (proofEnabled) {
              validateResultWithProof(result, { allowNullData: allowsNullData });
              validateFn(result.result, true);
            } else {
              validateResultWithoutProof(result);
              validateFn(result.result, false);
            }
          });
        }
      });
    });
  });

  test.describe('Error Handling', () => {
    test('should handle invalid identity ID gracefully', async () => {
      await evoSdkPage.setupQuery('identity', 'getIdentity');

      // Fill with invalid ID (contains invalid base58 characters '0', 'O', 'I', 'l')
      await evoSdkPage.fillQueryParameters({ id: 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4SOIl0' });

      const outcome = await evoSdkPage.executeQueryAndGetResult();

      const statusText = outcome.statusText || '';
      const resultText = outcome.result || '';

      const indicator = outcome.hasError
        || statusText.toLowerCase().includes('error')
        || /error|invalid|null/i.test(resultText);

      expect(indicator).toBe(true);
      expect(statusText).toBeTruthy();
    });

    test('should handle empty required fields', async () => {
      await evoSdkPage.setupQuery('identity', 'getIdentity');

      // Don't fill any parameters, try to execute
      const executeButton = evoSdkPage.page.locator('#executeQuery');
      await executeButton.click();

      // Wait for status banner to show error
      const statusBanner = evoSdkPage.page.locator('#statusBanner');
      await statusBanner.waitFor({ state: 'visible', timeout: 5000 });
      await evoSdkPage.page.waitForFunction(
        () => {
          const banner = document.getElementById('statusBanner');
          return banner && banner.classList.contains('error');
        },
        { timeout: 5000 }
      );

      // Check for error status
      const statusClass = await statusBanner.getAttribute('class');
      const statusText = await evoSdkPage.getStatusBannerText();

      // Should show error or validation message
      expect(statusClass).toContain('error');
      expect(statusText).toContain('required');
    });
  });


  test.describe('Network Switching', () => {
    test('should execute queries on mainnet', async () => {
      // Switch to mainnet
      await evoSdkPage.setNetwork('mainnet');

      await evoSdkPage.setupQuery('system', 'getStatus');

      const result = await evoSdkPage.executeQueryAndGetResult();

      // Verify query executed successfully
      expect(result.success).toBe(true);
      expect(result.result).toBeDefined();

      // Verify the result is not an error message
      expect(result.hasError).toBe(false);
      expect(result.result).not.toContain('Error executing query');
      expect(result.result).not.toContain('not found');

      // Result should be valid JSON - may be empty {} if no status data available
      expect(() => JSON.parse(result.result)).not.toThrow();
      const statusData = JSON.parse(result.result);
      expect(typeof statusData === 'object').toBe(true);

    });
  });

  test.describe('Protocol & Version Queries', () => {
    const protocolQueries = [
      {
        name: 'getProtocolVersionUpgradeState',
        hasProofSupport: true,
        needsParameters: false,
        validateFn: (result) => {
          expect(result).toBeDefined();
          const stateData = JSON.parse(result);
          expect(typeof stateData).toBe('object');
          // Check required structure
          expect(stateData).toHaveProperty('currentProtocolVersion');
          expect(stateData).toHaveProperty('nextProtocolVersion');
          expect(stateData).toHaveProperty('voteCount');
          expect(typeof stateData.currentProtocolVersion).toBe('number');
          expect(
            stateData.nextProtocolVersion === null ||
            typeof stateData.nextProtocolVersion === 'number'
          ).toBe(true);
          expect(
            stateData.voteCount === null ||
            typeof stateData.voteCount === 'string' ||
            typeof stateData.voteCount === 'number'
          ).toBe(true);
        }
      },
      {
        name: 'getProtocolVersionUpgradeVoteStatus',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          const voteData = JSON.parse(result);
          expect(voteData).toBeDefined();
          expect(typeof voteData).toBe('object');
          // Vote status can have various structures depending on state
          expect(Object.keys(voteData).length).toBeGreaterThanOrEqual(0);
        }
      }
    ];

    protocolQueries.forEach(({ name, hasProofSupport, needsParameters, validateFn }) => {
      test.describe(`${name} query (parameterized)`, () => {
        test('without proof info', async () => {
          await evoSdkPage.setupQuery('protocol', name);
          await evoSdkPage.disableProofInfo();

          if (needsParameters) {
            const success = await parameterInjector.injectParameters('protocol', name, 'testnet');
            expect(success).toBe(true);
          }

          const result = await evoSdkPage.executeQueryAndGetResult();
          validateBasicQueryResult(result);
          validateResultWithoutProof(result);
          validateFn(result.result);
        });

        if (hasProofSupport) {
          test('with proof info', async () => {
            const { result, proofEnabled } = await executeQueryWithProof(
              evoSdkPage,
              parameterInjector,
              'protocol',
              name,
              'testnet'
            );

            validateBasicQueryResult(result);

            if (proofEnabled) {
              validateResultWithProof(result);
              // Extract data field for validation when in proof mode
              const resultData = JSON.parse(result.result);
              validateFn(JSON.stringify(resultData.data));
            } else {
              validateResultWithoutProof(result);
              validateFn(result.result);
            }
          });
        } else {
          test.skip('with proof info', async () => {
            // Proof support not yet implemented for this query
          });
        }
      });
    });
  });

  test.describe('DPNS Queries', () => {
    const dpnsQueries = [
      {
        category: 'lookup',
        name: 'getDpnsUsername',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          expect(result).toBeDefined();
          // Can be a string username or "null" as a string
          if (result === 'null') {
            expect(result).toBe('null');
          } else {
            expect(typeof result).toBe('string');
            expect(result.length).toBeGreaterThan(0);
          }
        }
      },
      {
        category: 'lookup',
        name: 'getDpnsUsernames',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          expect(() => JSON.parse(result)).not.toThrow();
          const usernamesData = JSON.parse(result);
          expect(usernamesData).toBeDefined();
          expect(Array.isArray(usernamesData)).toBe(true);
          // Each item should be a plain string username
          usernamesData.forEach(username => {
            expect(typeof username).toBe('string');
            expect(username.length).toBeGreaterThan(0);
          });
        }
      },
      {
        category: 'lookup',
        name: 'getDpnsUsernameByName',
        hasProofSupport: true,
        needsParameters: true,
        validateFn: (result) => {
          expect(result).toBeDefined();
          // Can be a string username or "null" as a string
          if (result === 'null') {
            expect(result).toBe('null');
          } else {
            expect(typeof result).toBe('string');
            expect(result.length).toBeGreaterThan(0);
          }
        }
      },
      {
        category: 'lookup',
        name: 'dpnsResolve',
        hasProofSupport: false,  // Proof support not yet implemented in SDK
        needsParameters: true,
        validateFn: (result) => {
          expect(result).toBeDefined();
          // dpnsResolve returns a plain string identity ID or "null" if not found
          if (result === 'null') {
            expect(result).toBe('null');
          } else {
            expect(typeof result).toBe('string');
            expect(result.length).toBeGreaterThan(0);
            // Should look like an identity ID (base58 string)
            expect(result).toMatch(/^[1-9A-HJ-NP-Za-km-z]+$/);
          }
        }
      },
      {
        category: 'validation',
        name: 'dpnsCheckAvailability',
        hasProofSupport: false,  // Proof support not yet implemented in SDK
        needsParameters: true,
        validateFn: validateBooleanResult
      },
      {
        category: 'validation',
        name: 'dpnsConvertToHomographSafe',
        hasProofSupport: false,  // Utility function, no proof needed
        needsParameters: true,
        validateFn: (result) => {
          expect(result).toBeDefined();
          expect(typeof result).toBe('string');
          expect(result.length).toBeGreaterThan(0);
        }
      },
      {
        category: 'validation',
        name: 'dpnsIsValidUsername',
        hasProofSupport: false,  // Utility function, no proof needed
        needsParameters: true,
        validateFn: validateBooleanResult
      },
      {
        category: 'validation',
        name: 'dpnsIsContestedUsername',
        hasProofSupport: false,  // Proof support not yet implemented in SDK
        needsParameters: true,
        validateFn: validateBooleanResult
      },
      // TODO: re-enable if the WASM SDK method is implemented it js-evo-sdk
      // {
      //   name: 'dpnsSearch', 
      //   hasProofSupport: true, 
      //   needsParameters: true,
      //   validateFn: (result) => {
      //     expect(() => JSON.parse(result)).not.toThrow();
      //     const searchData = JSON.parse(result);
      //     expect(searchData).toBeDefined();
      //     if (Array.isArray(searchData)) {
      //       expect(searchData.length).toBeGreaterThanOrEqual(0);
      //       searchData.forEach(result => {
      //         expect(result).toHaveProperty('username');
      //       });
      //     }
      //   }
      // }
    ];

    dpnsQueries.forEach(({ category, name, hasProofSupport, needsParameters, validateFn }) => {
      test.describe(`${name} query (parameterized)`, () => {
        test('without proof info', async () => {
          await evoSdkPage.setupQuery(category, name, {}, { operationType: 'dpns' });
          await evoSdkPage.disableProofInfo();

          if (needsParameters) {
            const success = await parameterInjector.injectParameters('dpns', name, 'testnet');
            expect(success).toBe(true);
          }

          const result = await evoSdkPage.executeQueryAndGetResult();
          validateBasicDpnsQueryResult(result);
          validateResultWithoutProof(result);
          validateFn(result.result);
        });

        if (hasProofSupport) {
          test('with proof info', async () => {
            const { result, proofEnabled } = await executeQueryWithProof(
              evoSdkPage,
              parameterInjector,
              category,
              name,
              'testnet',
              { operationType: 'dpns', parameterCategory: 'dpns' }
            );

            validateBasicDpnsQueryResult(result);

            if (proofEnabled) {
              validateResultWithProof(result);
              // Extract data field for validation when in proof mode
              const resultData = JSON.parse(result.result);
              validateFn(JSON.stringify(resultData.data));
            } else {
              validateResultWithoutProof(result);
              validateFn(result.result);
            }
          });
        }
        // No proof test for utility functions or queries without proof support
      });
    });
  });

  // Test Identity Queries
  test.describe('Identity Queries', () => {
    // Complete set of all available identity queries with correct proof support
    const testQueries = [
      { name: 'getIdentity', hasProofSupport: true, validateFn: validateIdentityResult },
      { name: 'getIdentityBalance', hasProofSupport: true, validateFn: (result) => validateNumericResult(result, 'balance') },
      { name: 'getIdentityKeys', hasProofSupport: true, validateFn: validateKeysResult },
      { name: 'getIdentityNonce', hasProofSupport: true, validateFn: (result) => validateNumericResult(result, 'nonce') },
      { name: 'getIdentityContractNonce', hasProofSupport: true, validateFn: (result) => validateNumericResult(result, 'nonce') },
      { name: 'getIdentityByPublicKeyHash', hasProofSupport: true, validateFn: validateIdentityResult },
      // getIdentitiesContractKeys fails due to upstream issue: https://github.com/dashpay/platform/issues/3028
      { name: 'getIdentitiesContractKeys', hasProofSupport: true, validateFn: validateIdentitiesContractKeysResult },
      { name: 'getIdentitiesBalances', hasProofSupport: true, validateFn: validateBalancesResult },
      { name: 'getIdentityBalanceAndRevision', hasProofSupport: true, validateFn: validateBalanceAndRevisionResult },
      { name: 'getIdentityByNonUniquePublicKeyHash', hasProofSupport: true, validateFn: validateIdentitiesResult },
      { name: 'getIdentityTokenBalances', hasProofSupport: true, validateFn: validateTokenBalanceResult },
      { name: 'getIdentitiesTokenBalances', hasProofSupport: true, validateFn: validateTokenBalanceResult },
      { name: 'getIdentityTokenInfos', hasProofSupport: true, validateFn: validateTokenInfoResult },
      { name: 'getIdentitiesTokenInfos', hasProofSupport: true, validateFn: validateTokenInfoResult }
    ];

    testQueries.forEach(({ name, hasProofSupport, validateFn }) => {
      test.describe(`${name} query (parameterized)`, () => {
        // TODO: Re-enable getIdentitiesContractKeys tests when upstream bug is fixed
        // https://github.com/dashpay/platform/issues/3028
        if (name === 'getIdentitiesContractKeys') {
          test.skip('without proof info', async () => {});
          test.skip('with proof info', async () => {});
          return;
        }

        test('without proof info', async () => {
          await evoSdkPage.setupQuery('identity', name);
          await evoSdkPage.disableProofInfo();

          const success = await parameterInjector.injectParameters('identity', name, 'testnet');
          expect(success).toBe(true);

          const result = await evoSdkPage.executeQueryAndGetResult();
          validateBasicQueryResult(result);
          expect(result.result.length).toBeGreaterThan(0);
          validateResultWithoutProof(result);
          validateFn(result.result);
        });

        if (hasProofSupport) {
          test('with proof info', async () => {
            const { result, proofEnabled } = await executeQueryWithProof(
              evoSdkPage,
              parameterInjector,
              'identity',
              name,
              'testnet'
            );

            validateBasicQueryResult(result);
            expect(result.result.length).toBeGreaterThan(0);

            if (proofEnabled) {
              validateResultWithProof(result);
              // Extract data field for validation when in proof mode
              const resultData = JSON.parse(result.result);
              validateFn(JSON.stringify(resultData.data));
            } else {
              validateResultWithoutProof(result);
              validateFn(result.result);
            }
          });
        } else {
          test.skip('with proof info', async () => {
            // Proof support not yet implemented in SDK for this query
          });
        }
      });
    });

    // getIdentityUnproved - no proof support and will never be implemented (by design)
    test('getIdentityUnproved query', async () => {
      await evoSdkPage.setupQuery('identity', 'getIdentityUnproved');
      await evoSdkPage.disableProofInfo();

      const success = await parameterInjector.injectParameters('identity', 'getIdentityUnproved', 'testnet');
      expect(success).toBe(true);

      const result = await evoSdkPage.executeQueryAndGetResult();
      validateBasicQueryResult(result);
      expect(result.result.length).toBeGreaterThan(0);
      validateResultWithoutProof(result);
      validateIdentityResult(result.result);
    });
  });

  // Read-only SDK coverage queries. Fixtures are testnet QA data chosen to be
  // stable (finished proposals, settled moderation records); validators assert
  // the exact rendered shape, including the site's result-format conversions.
  test.describe('SDK Coverage Read Queries', () => {
    const NO_RESULT = 'Completed (no result returned)';
    const BASE58_ID = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
    const UINT_STRING = /^\d+$/;
    const YES_NO_PROPOSAL = 'EtVXH6bwz4ChrkAzo6VoQsUdGruLYkVuL2iPB4em91vW';
    const MC_PROPOSAL = '9TLMC1UoUWvC7kEYhDaGtwgXprQQffyx5Gqw654dfEVy';
    const MC_KEPT_CHOICE = 'BKNTZRNbjQGbVoiHmpSKkto4K6R9QUUYV613DF6BEgWD';
    const TOP_POST = '2jwhLDsxpLFUCAAHhFYY6bWNLu5wvMB9cEwMRnpYtCGU';
    const CONTRACT_GROUP = '9P6sbYpXKLsCGYCnQn1EifqXJtE9aeYeQq4mtUx18cHP';
    const SUBMITTED_CHARTER = 'r8fQCVxZjfja9RAYbYWekmjdcvQkXNkoXkA3pjEDtHn';
    const ELECTED_CHARTER = '8aAqmttkkZQbsGvofp3JPWAntnXNvHMY8DJemZAcU9Um';

    const expectDocumentMap = (data, type) => {
      expect(typeof data).toBe('object');
      expect(Array.isArray(data)).toBe(false);
      const entries = Object.entries(data);
      expect(entries.length).toBeGreaterThan(0);
      for (const [id, doc] of entries) {
        validateSingleDocument(doc);
        expect(doc.$id).toBe(id);
        expect(doc.$type).toBe(type);
      }
      return data;
    };
    const expectNoResult = (result) => expect(result).toBe(NO_RESULT);

    // validateFn receives the rendered text (the proof response's `data`
    // re-serialized in proof mode).
    const coverageQueries = [
      {
        category: 'identity',
        name: 'getIdentityKeysRemainingBudgets',
        hasProofSupport: true,
        validateFn: (result) => {
          const budgets = JSON.parse(result);
          expect(Object.keys(budgets)).toEqual(['6']);
          expect(budgets['6']).toMatch(UINT_STRING);
        }
      },
      {
        category: 'dataContract',
        name: 'getDataContractsByRange',
        hasProofSupport: true,
        validateFn: (result) => {
          // idsOnly renders as a plain list of contract IDs, not {}
          const ids = JSON.parse(result);
          expect(Array.isArray(ids)).toBe(true);
          expect(ids).toHaveLength(3);
          for (const id of ids) expect(id).toMatch(BASE58_ID);
        }
      },
      {
        category: 'dataContract',
        name: 'getDataContractsLatestVersions',
        hasProofSupport: true,
        validateFn: (result) => {
          const versions = JSON.parse(result);
          expect(Object.keys(versions).sort()).toEqual([
            'ALybvzfcCwMs7sinDwmtumw17NneuW7RgFtFHgjKmF3A',
            'EETVvWgohFDKtbB3ejEzBcDRMNYkc9TtgXY6y8hzP3Ta',
            'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec',
          ]);
          expect(versions.EETVvWgohFDKtbB3ejEzBcDRMNYkc9TtgXY6y8hzP3Ta).toBeNull();
          for (const id of ['ALybvzfcCwMs7sinDwmtumw17NneuW7RgFtFHgjKmF3A', 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec']) {
            expect(Object.keys(versions[id])).toEqual(['version']);
            expect(Number.isInteger(versions[id].version)).toBe(true);
            expect(versions[id].version).toBeGreaterThanOrEqual(1);
          }
        }
      },
      {
        category: 'document',
        name: 'getDocumentsRanked',
        hasProofSupport: true,
        validateFn: (result) => {
          const ranked = JSON.parse(result);
          expect(ranked.aggregate).toBe('count');
          expect(ranked.groupBy).toBe('postId');
          expect(ranked.entries).toHaveLength(3);
          ranked.entries.forEach((entry, index) => {
            expect(entry.groupValue).toMatch(BASE58_ID);
            expect(entry.groupKeyHex).toMatch(/^[0-9a-f]{64}$/);
            expect(entry.value).toMatch(UINT_STRING);
            expect(entry.rank).toBe(String(Number(ranked.startingRank) + index));
            if (index > 0) {
              expect(entry.valueAsNumber).toBeLessThanOrEqual(ranked.entries[index - 1].valueAsNumber);
            }
          });
        }
      },
      {
        category: 'document',
        name: 'getDocumentsHaving',
        hasProofSupport: true,
        validateFn: (result) => {
          const having = JSON.parse(result);
          expect(having.entries.length).toBeGreaterThan(0);
          expect(having.entries.length).toBeLessThanOrEqual(10);
          for (const entry of having.entries) {
            expect(entry.groupValue).toMatch(BASE58_ID);
            expect(entry.valueAsNumber).toBeGreaterThanOrEqual(2);
          }
        }
      },
      {
        category: 'document',
        name: 'getDocumentsChained',
        hasProofSupport: true,
        validateFn: (result) => {
          const chained = JSON.parse(result);
          expect(chained.innerDocuments.length).toBeGreaterThan(0);
          expect(chained.innerDocuments.length).toBeLessThanOrEqual(5);
          for (const like of chained.innerDocuments) {
            expect(like.$type).toBe('like');
            expect(like.postId).toBe(TOP_POST);
          }
          expect(chained.outerDocuments).toHaveLength(1);
          expect(chained.outerDocuments[0].$id).toBe(TOP_POST);
          expect(chained.outerDocuments[0].$type).toBe('post');
          expect(chained.missingOuterIds).toEqual([]);
        }
      },
      {
        category: 'document',
        name: 'getDocumentsComposite',
        hasProofSupport: true,
        validateFn: (result) => {
          const composite = JSON.parse(result);
          expect(composite.pageDocuments.length).toBeGreaterThan(0);
          expect(composite.pageDocuments.length).toBeLessThanOrEqual(3);
          for (const post of composite.pageDocuments) {
            validateSingleDocument(post);
            expect(post.$type).toBe('post');
            expect(post.$ownerId).toBe('4VPNH3S1rpCryznciAPJgFYVhcx6YiTKqSPxvos9iris');
          }
          expect(composite.subResults).toHaveLength(1);
          expect(composite.subResults[0].kind).toBe('counts');
          const pageIds = composite.pageDocuments.map(post => post.$id);
          for (const [postId, count] of Object.entries(composite.subResults[0].counts)) {
            expect(pageIds).toContain(postId);
            expect(count).toMatch(UINT_STRING);
          }
        }
      },
      {
        category: 'validation',
        operationType: 'dpns',
        parameterCategory: 'dpns',
        name: 'dpnsIsNameTombstoned',
        hasProofSupport: false,
        validateFn: (result) => expect(result).toBe('true')
      },
      {
        category: 'voting',
        name: 'getYesNoVotePollState',
        hasProofSupport: true,
        validateFn: (result) => {
          const state = JSON.parse(result);
          expect(state.votePoll.$type).toBe('yesNoVotePoll');
          expect(state.votePoll.purpose.documentId).toBe(YES_NO_PROPOSAL);
          expect(state.status).toBe('finished');
          expect(typeof state.result.passed).toBe('boolean');
          expect(state.result.finalizationBlock.height).toMatch(UINT_STRING);
        }
      },
      {
        category: 'voting',
        name: 'getMasternodeYesNoVote',
        hasProofSupport: true,
        // The fixture masternode has not voted: empty without proof, a
        // verified absence (data: null) with proof.
        allowsNullData: true,
        validateFn: (result) => expect([NO_RESULT, 'null']).toContain(result)
      },
      {
        category: 'contractGroups',
        name: 'getContractGroupInfo',
        hasProofSupport: true,
        validateFn: (result) => {
          const info = JSON.parse(result);
          expect(info.ownerId).toMatch(BASE58_ID);
          expect(Array.isArray(info.adminIds)).toBe(true);
          expect(info.name).toBe('dash-forge');
        }
      },
      {
        category: 'contractGroups',
        name: 'getContractGroupMembers',
        hasProofSupport: true,
        validateFn: (result) => {
          const members = JSON.parse(result);
          expect(members.kind).toBe('contracts');
          expect(members.contracts.length).toBeGreaterThan(0);
          expect(members.contracts.length).toBeLessThanOrEqual(3);
          for (const id of members.contracts) expect(id).toMatch(BASE58_ID);
        }
      },
      {
        category: 'contractGroups',
        name: 'getContractGroupsForContract',
        hasProofSupport: true,
        validateFn: (result) => {
          const groups = JSON.parse(result);
          expect(groups.contract).toContain(CONTRACT_GROUP);
          expect(typeof groups.documentTypes).toBe('object');
          expect(typeof groups.tokens).toBe('object');
        }
      },
      {
        category: 'contractModeration',
        name: 'getContractModerationStatus',
        hasProofSupport: true,
        validateFn: (result) => {
          const status = JSON.parse(result);
          expect(status.banned).toBe(true);
          expect(typeof status.banReason.text).toBe('string');
          expect(status.lists).toContain('banlist');
        }
      },
      {
        category: 'contractModeration',
        name: 'getContractModerationEntries',
        hasProofSupport: true,
        validateFn: (result) => {
          const page = JSON.parse(result);
          expect(page.entries.map(entry => entry.identityId)).toContain('5T9NKrPoBWrEDgyGfSHqaqDSKeTkHMr3otusqaxGmbyP');
          for (const entry of page.entries) expect(typeof entry.reason).toBe('object');
        }
      },
      {
        category: 'contractModeration',
        name: 'getContractDocumentRemovals',
        hasProofSupport: true,
        validateFn: (result) => {
          const page = JSON.parse(result);
          expect(page.removals.length).toBeGreaterThan(0);
          for (const removal of page.removals) {
            expect(removal.documentId).toMatch(BASE58_ID);
            expect(removal.moderatorId).toMatch(BASE58_ID);
          }
        }
      },
      {
        category: 'contractModeration',
        name: 'getContractTeamActions',
        hasProofSupport: true,
        validateFn: (result) => {
          const page = JSON.parse(result);
          const action = page.actions.find(item => item.actionId === 'EQvrjC4rhCbjLnm6dVisYZQeLti31dC8Tu2ZfndZxgx6');
          expect(action).toBeDefined();
          expect(action.proposerId).toMatch(BASE58_ID);
          expect(action.approvalCount).toBeGreaterThanOrEqual(1);
        }
      },
      {
        category: 'contractModeration',
        name: 'getContractTeamActionSigners',
        hasProofSupport: true,
        validateFn: (result) => {
          const signers = JSON.parse(result);
          expect(signers.signerIds.length).toBeGreaterThan(0);
          for (const id of signers.signerIds) expect(id).toMatch(BASE58_ID);
        }
      },
      {
        category: 'contractModeration',
        name: 'getContractModerationActionCounts',
        hasProofSupport: true,
        validateFn: (result) => {
          const { counts } = JSON.parse(result);
          expect(counts.length).toBeGreaterThan(0);
          for (const entry of counts) {
            expect(entry.identityId).toMatch(BASE58_ID);
            expect(Number.isInteger(entry.count)).toBe(true);
          }
        }
      },
      {
        category: 'contractModeration',
        name: 'getContractFeePots',
        hasProofSupport: true,
        validateFn: (result) => {
          const pots = JSON.parse(result);
          expect(pots.owner.credits).toMatch(UINT_STRING);
          expect(pots.moderators.credits).toMatch(UINT_STRING);
          expect(pots.moderators.lastClaimantId).toMatch(BASE58_ID);
        }
      },
      {
        category: 'decisionProposals',
        name: 'getDecisionProposal',
        hasProofSupport: false,
        validateFn: (result) => {
          const proposal = JSON.parse(result);
          validateSingleDocument(proposal);
          expect(proposal.$id).toBe(YES_NO_PROPOSAL);
          expect(proposal.$type).toBe('proposal');
        }
      },
      {
        category: 'decisionProposals',
        name: 'getDecisionProposalsByEndDate',
        hasProofSupport: false,
        validateFn: (result) => expectDocumentMap(JSON.parse(result), 'proposal')
      },
      {
        category: 'decisionProposals',
        name: 'getDecisionProposalsByOwner',
        hasProofSupport: false,
        validateFn: (result) => {
          const proposals = expectDocumentMap(JSON.parse(result), 'proposal');
          expect(Object.keys(proposals)).toContain(YES_NO_PROPOSAL);
        }
      },
      {
        category: 'decisionProposals',
        name: 'getDecisionProposals',
        hasProofSupport: false,
        validateFn: (result) => {
          const proposals = expectDocumentMap(JSON.parse(result), 'proposal');
          expect(Object.keys(proposals)).toContain(YES_NO_PROPOSAL);
        }
      },
      {
        category: 'decisionProposals',
        name: 'getDecisionProposalPollState',
        hasProofSupport: false,
        validateFn: (result) => {
          const state = JSON.parse(result);
          expect(state.votePoll.purpose.documentId).toBe(YES_NO_PROPOSAL);
          expect(state.status).toBe('finished');
          expect(state.result.requiredVotingPower).toBeGreaterThan(0);
        }
      },
      {
        category: 'decisionProposals',
        name: 'getDecisionProposalMasternodeVote',
        hasProofSupport: false,
        validateFn: expectNoResult
      },
      {
        category: 'decisionProposals',
        name: 'getMultipleChoiceProposal',
        hasProofSupport: false,
        validateFn: (result) => {
          const proposal = JSON.parse(result);
          validateSingleDocument(proposal);
          expect(proposal.$id).toBe(MC_PROPOSAL);
          expect(proposal.$type).toBe('multipleChoiceProposal');
        }
      },
      {
        category: 'decisionProposals',
        name: 'getMultipleChoiceProposalsByOwner',
        hasProofSupport: false,
        validateFn: (result) => {
          const proposals = expectDocumentMap(JSON.parse(result), 'multipleChoiceProposal');
          expect(Object.keys(proposals)).toContain(MC_PROPOSAL);
        }
      },
      {
        category: 'decisionProposals',
        name: 'getMultipleChoiceProposals',
        hasProofSupport: false,
        validateFn: (result) => {
          const proposals = expectDocumentMap(JSON.parse(result), 'multipleChoiceProposal');
          expect(Object.keys(proposals)).toContain(MC_PROPOSAL);
        }
      },
      {
        category: 'decisionProposals',
        name: 'getMultipleChoiceProposalVotePoll',
        hasProofSupport: false,
        validateFn: (result) => {
          const poll = JSON.parse(result);
          expect(poll).toEqual({
            $type: 'contestedDocumentResourceVotePoll',
            contractId: '3iNyoNwjCTkb7XS3RHyWUtLx7pgC6AFAEQNNDHzxqngF',
            documentTypeName: 'choice',
            indexName: 'byProposal',
            indexValues: [MC_PROPOSAL],
          });
        }
      },
      {
        category: 'decisionProposals',
        name: 'getMultipleChoiceProposalVoteState',
        hasProofSupport: false,
        validateFn: (result) => {
          const state = JSON.parse(result);
          expect(Object.keys(state.choices)).toContain(MC_KEPT_CHOICE);
          expect(state.result.keptChoiceId).toBe(MC_KEPT_CHOICE);
          expect(state.result.finalizationBlock.height).toMatch(UINT_STRING);
        }
      },
      {
        category: 'decisionProposals',
        name: 'getMultipleChoiceProposalKeptChoice',
        hasProofSupport: false,
        validateFn: (result) => {
          const choice = JSON.parse(result);
          validateSingleDocument(choice);
          expect(choice.$id).toBe(MC_KEPT_CHOICE);
          expect(choice.$type).toBe('choice');
        }
      },
      {
        category: 'decisionProposals',
        name: 'getMultipleChoiceProposalMasternodeVote',
        hasProofSupport: false,
        validateFn: expectNoResult
      },
      {
        category: 'moderationCharters',
        name: 'getModerationSeatedCharter',
        hasProofSupport: false,
        validateFn: (result) => {
          const charter = JSON.parse(result);
          validateSingleDocument(charter);
          expect(charter.$id).toBe(ELECTED_CHARTER);
          expect(charter.$type).toBe('electedCharter');
        }
      },
      {
        category: 'moderationCharters',
        name: 'getModerationSubmittedCharter',
        hasProofSupport: false,
        validateFn: (result) => {
          const charter = JSON.parse(result);
          validateSingleDocument(charter);
          expect(charter.$id).toBe(SUBMITTED_CHARTER);
          expect(charter.$type).toBe('submittedCharter');
        }
      },
      {
        category: 'moderationCharters',
        name: 'getModerationTeam',
        hasProofSupport: false,
        validateFn: (result) => {
          // ModerationTeam has no toJSON; the site must not render it as {}
          const team = JSON.parse(result);
          expect(team.leaderId).toMatch(BASE58_ID);
          expect(team.members.length).toBeGreaterThan(0);
          for (const id of [...team.members, ...team.electedMembers]) expect(id).toMatch(BASE58_ID);
          expect(team.electedCharterId).toBe(ELECTED_CHARTER);
          expect(team.submittedCharterId).toBe(SUBMITTED_CHARTER);
        }
      },
      {
        category: 'moderationCharters',
        name: 'getModerationSubmittedCharters',
        hasProofSupport: false,
        validateFn: (result) => {
          const charters = expectDocumentMap(JSON.parse(result), 'submittedCharter');
          expect(Object.keys(charters)).toContain(SUBMITTED_CHARTER);
        }
      },
      {
        category: 'moderationCharters',
        name: 'getModerationJoinRequests',
        hasProofSupport: false,
        validateFn: (result) => expectDocumentMap(JSON.parse(result), 'joinRequest')
      },
      {
        category: 'moderationCharters',
        name: 'getModerationPendingResignationRequests',
        hasProofSupport: false,
        validateFn: (result) => {
          const requests = JSON.parse(result);
          expect(Array.isArray(requests)).toBe(true);
          for (const request of requests) expect(request.$type).toBe('resignationRequest');
        }
      },
      {
        category: 'privateDocuments',
        name: 'getPrivateDocumentEntries',
        hasProofSupport: false,
        validateFn: (result) => {
          const page = JSON.parse(result);
          expect(page.totalCount).toMatch(UINT_STRING);
          expect(page.entries.length).toBeGreaterThan(0);
          expect(page.entries[0].position).toBe('5');
          for (const entry of page.entries) {
            expect(entry.position).toMatch(UINT_STRING);
            expect(entry.blockHeight).toMatch(UINT_STRING);
            // Encrypted payloads render as hex, not byte arrays
            expect(entry.data).toMatch(/^([0-9a-f]{2})+$/);
          }
        }
      },
    ];

    coverageQueries.forEach(({ category, name, hasProofSupport, validateFn, allowsNullData = false, operationType = 'queries', parameterCategory = category }) => {
      test.describe(`${name} query (parameterized)`, () => {
        test('without proof info', async () => {
          await evoSdkPage.setupQuery(category, name, {}, { operationType });
          const proofToggleShown = await evoSdkPage.disableProofInfo();
          // The toggle is offered exactly when a *WithProof variant exists
          expect(proofToggleShown).toBe(hasProofSupport);

          const success = await parameterInjector.injectParameters(parameterCategory, name, 'testnet');
          expect(success).toBe(true);

          const result = await evoSdkPage.executeQueryAndGetResult();
          expect(result.success).toBe(true);
          expect(result.hasError).toBe(false);
          validateResultWithoutProof(result);
          validateFn(result.result);
        });

        if (hasProofSupport) {
          test('with proof info', async () => {
            const { result, proofEnabled } = await executeQueryWithProof(
              evoSdkPage,
              parameterInjector,
              category,
              name,
              'testnet',
              { operationType, parameterCategory }
            );

            expect(proofEnabled).toBe(true);
            expect(result.hasError).toBe(false);
            validateResultWithProof(result, { allowNullData: allowsNullData });
            validateFn(JSON.stringify(JSON.parse(result.result).data));
          });
        }
      });
    });
  });
});
