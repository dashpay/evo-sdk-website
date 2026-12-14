import { prepareAuthenticationSigning, renderAuthenticationSigning } from '../transition-auth.js';
import { hasValue, required, unsignedBigInt } from './inputs.js';

const methods = {
  dpnsRegister: 'registerName',
  dpnsDeleteName: 'deleteName',
  dpnsTombstoneName: 'tombstoneName',
};

export const dpnsTransitionOperations = Object.fromEntries(Object.entries(methods).map(([key, method]) => {
  const register = method === 'registerName';
  const tombstone = method === 'tombstoneName';
  return [key, {
    sdkMethod: `dpns.${method}`,
    async prepare(values, sdk) {
      const options = register
        ? { label: required(values.label, 'Username') }
        : { name: required(values.name, 'DPNS name') };
      if (tombstone && values.confirmTombstone !== true) {
        throw new Error('Confirm that you want to permanently tombstone this name');
      }
      if (register && hasValue(values.contestFund)) {
        options.contestFund = unsignedBigInt(values.contestFund, 'Contest fund');
      }
      const identityId = required(values.identityId, 'Identity ID');
      const { identity, identityKey, signer } = await prepareAuthenticationSigning(
        sdk, identityId, values.privateKeyWif, values.keyId,
      );
      if (register || tombstone) options.identity = identity;
      return { options: { ...options, identityKey, signer } };
    },
    async execute({ options }, sdk) {
      return sdk.dpns[method](options);
    },
    renderCode(values) {
      const lines = [
        "import { IdentitySigner, PrivateKey } from '@dashevo/evo-sdk';",
        ...renderAuthenticationSigning(JSON.stringify(values.identityId || '<identityId>'), values.keyId),
        '',
      ];
      if (tombstone) lines.push('// Irreversible. This deletes the name and blocks re-registration.');
      const args = register ? 'label, identity, identityKey, signer' : 'name, identityKey, signer';
      if (register) {
        lines.push('const maxContestFund = contestFund == null || contestFund === "" ? undefined : BigInt(contestFund);');
        lines.push(`await sdk.dpns.${method}({ ${args}, contestFund: maxContestFund });`);
      } else {
        lines.push(`await sdk.dpns.${method}({ ${args}${tombstone ? ', identity' : ''} });`);
      }
      return lines.join('\n');
    },
  }];
}));
