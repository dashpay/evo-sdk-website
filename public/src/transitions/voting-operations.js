import {
  IdentityPublicKey, IdentitySigner, KeyType, PrivateKey, Purpose, ResourceVoteChoice, SecurityLevel, VotePoll,
} from '../sdk-types.js';
import { required } from './inputs.js';

const DPNS_CONTRACT_ID = 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec';

function prepareVoter(values) {
  const masternodeProTxHash = required(values.masternodeProTxHash, 'Masternode ProTxHash');
  const privateKey = PrivateKey.fromWIF(required(values.votingKeyWif, 'Masternode voting key WIF'));
  const hash = privateKey.getPublicKeyHash();
  const data = Uint8Array.from(hash.match(/../g), byte => Number.parseInt(byte, 16));
  const votingKey = new IdentityPublicKey({
    keyId: 0,
    purpose: Purpose.VOTING,
    securityLevel: SecurityLevel.HIGH,
    keyType: KeyType.ECDSA_HASH160,
    isReadOnly: true,
    data,
  });
  const signer = new IdentitySigner();
  signer.addKey(privateKey);
  return { masternodeProTxHash, votingKey, signer };
}

function renderVoter(values, resourceVote = false) {
  return [
    `import { IdentityPublicKey, IdentitySigner, KeyType, PrivateKey, Purpose, SecurityLevel${resourceVote ? ', ResourceVoteChoice, VotePoll' : ''} } from '@dashevo/evo-sdk';`,
    `const masternodeProTxHash = ${JSON.stringify(values.masternodeProTxHash || '<masternodeProTxHash>')};`,
    'const privateKey = PrivateKey.fromWIF(votingKeyWif);',
    'const hash = privateKey.getPublicKeyHash();',
    'const data = Uint8Array.from(hash.match(/../g), byte => Number.parseInt(byte, 16));',
    'const votingKey = new IdentityPublicKey({',
    '  keyId: 0, purpose: Purpose.VOTING, securityLevel: SecurityLevel.HIGH,',
    '  keyType: KeyType.ECDSA_HASH160, isReadOnly: true, data,',
    '});',
    'const signer = new IdentitySigner();',
    'signer.addKey(privateKey);',
    '',
  ];
}

function resourceChoice(values) {
  switch (values.voteChoice) {
    case 'abstain': return ResourceVoteChoice.Abstain();
    case 'lock': return ResourceVoteChoice.Lock();
    case 'towardsIdentity': return ResourceVoteChoice.TowardsIdentity(required(values.targetIdentity, 'Target Identity ID'));
    default: throw new Error('Select a contested resource vote choice');
  }
}

async function dpnsPoll(values, sdk) {
  const label = required(values.contestedUsername, 'Contested username').replace(/\.dash$/i, '');
  const normalizedLabel = await sdk.dpns.convertToHomographSafe(required(label, 'Contested username'));
  return new VotePoll({
    contractId: DPNS_CONTRACT_ID,
    documentTypeName: 'domain',
    indexName: 'parentNameAndLabel',
    indexValues: ['dash', normalizedLabel],
  });
}

function contestedPoll(values) {
  const selected = values.contestedResourceDropdown || {};
  const contractId = required(values.contractId || selected.contractId, 'Data Contract ID');
  if (selected.contractId && selected.contractId !== contractId) {
    throw new Error('The Data Contract ID changed. Fetch and select a contested resource again.');
  }
  const documentTypeName = required(values.documentTypeName || selected.documentTypeName, 'Document Type');
  const indexName = required(values.indexName || selected.indexName, 'Contested Index Name');
  const indexValues = values.indexValues ?? selected.indexValues;
  if (!Array.isArray(indexValues) || !indexValues.length) throw new Error('Index values must be a non-empty JSON array');
  return new VotePoll({ contractId, documentTypeName, indexName, indexValues });
}

function resourceVoteOperation(dpns) {
  return {
    sdkMethod: 'voting.masternodeVote',
    async prepare(values, sdk) {
      const voteChoice = resourceChoice(values);
      const votePoll = dpns ? await dpnsPoll(values, sdk) : contestedPoll(values);
      return { options: { ...prepareVoter(values), votePoll, voteChoice } };
    },
    async execute({ options }, sdk) {
      return sdk.voting.masternodeVote(options);
    },
    renderCode(values) {
      const lines = renderVoter(values, true);
      if (dpns) {
        lines.push(
          `const label = ${JSON.stringify(values.contestedUsername || '<contestedUsername>')}.replace(/\\.dash$/i, '');`,
          'const normalizedLabel = await sdk.dpns.convertToHomographSafe(label);',
          'const votePoll = new VotePoll({',
          `  contractId: '${DPNS_CONTRACT_ID}', documentTypeName: 'domain',`,
          "  indexName: 'parentNameAndLabel', indexValues: ['dash', normalizedLabel],",
          '});',
        );
      } else {
        lines.push(
          'const { contractId, documentTypeName, indexName, indexValues } = contestedResourceDropdown;',
          'const votePoll = new VotePoll({ contractId, documentTypeName, indexName, indexValues });',
        );
      }
      const choices = {
        abstain: 'ResourceVoteChoice.Abstain()',
        lock: 'ResourceVoteChoice.Lock()',
        towardsIdentity: `ResourceVoteChoice.TowardsIdentity(${JSON.stringify(values.targetIdentity || '<targetIdentity>')})`,
      };
      lines.push(`const voteChoice = ${Object.hasOwn(choices, values.voteChoice) ? choices[values.voteChoice] : choices.abstain};`);
      lines.push('await sdk.voting.masternodeVote({ masternodeProTxHash, votePoll, voteChoice, votingKey, signer });');
      return lines.join('\n');
    },
  };
}

function proposalVoteOperation(multipleChoice) {
  const choices = multipleChoice ? ['choice', 'abstain', 'noneOfTheChoices'] : ['yes', 'no', 'abstain'];
  const sdkMethod = multipleChoice ? 'decisionProposals.multipleChoice.vote' : 'decisionProposals.vote';
  return {
    sdkMethod,
    async prepare(values) {
      if (!choices.includes(values.voteChoice)) throw new Error('Select a proposal vote choice');
      const voteChoice = values.voteChoice === 'choice'
        ? { choiceId: required(values.choiceId, 'Choice Document ID') }
        : values.voteChoice;
      const proposalId = required(values.proposalId, 'Proposal ID');
      return { options: { ...prepareVoter(values), proposalId, voteChoice } };
    },
    async execute({ options }, sdk) {
      return multipleChoice ? sdk.decisionProposals.multipleChoice.vote(options) : sdk.decisionProposals.vote(options);
    },
    renderCode(values) {
      const voteChoice = multipleChoice && (!values.voteChoice || values.voteChoice === 'choice')
        ? `{ choiceId: ${JSON.stringify(values.choiceId || '<choiceId>')} }`
        : JSON.stringify(choices.includes(values.voteChoice) ? values.voteChoice : '<voteChoice>');
      return [
        ...renderVoter(values),
        `const proposalId = ${JSON.stringify(values.proposalId || '<proposalId>')};`,
        `const voteChoice = ${voteChoice};`,
        `await sdk.${sdkMethod}({ masternodeProTxHash, proposalId, voteChoice, votingKey, signer });`,
      ].join('\n');
    },
  };
}

export const votingTransitionOperations = {
  masternodeVote: resourceVoteOperation(false),
  dpnsUsername: resourceVoteOperation(true),
  decisionProposalVote: proposalVoteOperation(false),
  multipleChoiceProposalVote: proposalVoteOperation(true),
};
