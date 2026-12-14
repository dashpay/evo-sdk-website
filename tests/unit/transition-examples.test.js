import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

const docs = fs.readFileSync(new URL('../../public/docs.html', import.meta.url), 'utf8');
const aiReference = fs.readFileSync(new URL('../../public/AI_REFERENCE.md', import.meta.url), 'utf8');

describe('generated state transition examples', () => {
  it('uses the Evo SDK payload and signer call shape', () => {
    expect(aiReference).toContain('sdk.documents.create({ document, identityKey, signer })');
    expect(aiReference).toContain('sdk.contracts.publish({ dataContract, identityKey, signer })');
    expect(aiReference).toContain('sdk.identities.topUp({ identity, assetLockProof, assetLockPrivateKey })');
    expect(aiReference).toContain('await sdk.tokens.burn({');
    expect(aiReference).toContain('dataContractId: Identifier.fromBase58(contractId)');
    expect(aiReference).toContain('tokenPosition: Number(tokenPosition)');
  });

  it('does not pass WIF strings directly to transition methods', () => {
    const legacyTransitionCall = /await sdk\.(?:identities|contracts|documents|tokens|dpns|voting|addresses)\.[^(]+\(\{[^{}]*\b(?:privateKeyWif|assetLockPrivateKeyWif|votingKeyWif)\b/;

    expect(aiReference).not.toMatch(legacyTransitionCall);
    expect(docs).not.toMatch(legacyTransitionCall);
    expect(aiReference).not.toContain('{ ...params, privateKeyWif }');
  });

  it('renders multiline transition examples as valid snippets', () => {
    expect(docs).not.toMatch(/\breturn\s+(?:const|let|var|\/\/)/);
    expect(aiReference).not.toMatch(/const result =\s*import\b/);
  });

  it('publishes the typed examples for the restored and nested transition methods', () => {
    for (const reference of [docs, aiReference]) {
      expect(reference).toContain('sdk.dpns.registerName({ label, identity, identityKey, signer })');
      expect(reference).toContain('sdk.voting.masternodeVote({ masternodeProTxHash, votePoll, voteChoice, votingKey, signer })');
      expect(reference).toContain('sdk.decisionProposals.multipleChoice.vote({');
      expect(reference).toContain('Document.fromBase64(documentSnapshot, contract, documentTypeName, sdk.version())');
      expect(reference).toContain('TokenConfigurationChangeItem.MintingAllowChoosingDestinationItem(allowChoosingDestination)');
    }
  });
});
