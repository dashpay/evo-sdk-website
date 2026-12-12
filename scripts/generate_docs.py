#!/usr/bin/env python3
"""
Documentation generator for Evo JS SDK.

This generator restores the legacy docs layout so that the generated
`public/docs.html` matches the markup and styling of the pre-migration
version while sourcing content from the Evo SDK definitions.
"""

from __future__ import annotations

import json
import hashlib
import re
import shutil
import subprocess
import textwrap
import zipfile
from datetime import datetime, timezone
from html import escape
from pathlib import Path
from typing import Callable, Iterable, List, Tuple

REPO_ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DIR = REPO_ROOT / 'public'
NODE_MODULES_DIR = REPO_ROOT / 'node_modules'
DEFAULT_TEST_IDENTITY = '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk'
TRANSITION_OPERATION_EXAMPLES: dict[str, str] = {}

def copy_node_modules_dist(package: str, destination: Path) -> bool:
    """Copy the /dist directory from node_modules if it exists."""
    package_path = NODE_MODULES_DIR
    for part in package.split('/'):
        package_path = package_path / part
    dist_path = package_path / 'dist'
    if not dist_path.exists():
        return False

    if destination.exists():
        shutil.rmtree(destination)
    shutil.copytree(dist_path, destination)
    return True


def rewrite_wasm_wrapper(wasm_file: Path) -> None:
    """Replace bare module specifiers with local relative paths for browser usage."""
    if not wasm_file.exists():
        return
    contents = wasm_file.read_text(encoding='utf-8')
    replacement = contents.replace("@dashevo/wasm-sdk/compressed", "./sdk.compressed.js")
    if replacement != contents:
        wasm_file.write_text(replacement, encoding='utf-8')

TESTNET_TEST_DATA = {
    'identity_id': DEFAULT_TEST_IDENTITY,
    'specialized_balance_id': 'AzaU7zqCT7X1kxh8yWxkT9PxAgNqWDu4Gz13emwcRyAT',
    'contract_id': 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec',
    'data_contract_id': 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec',
    'data_contract_history_id': 'HLY575cNazmc5824FxqaEMEBuzFeE4a98GDRNKbyJqCM',
    'token_contract_id': 'ALybvzfcCwMs7sinDwmtumw17NneuW7RgFtFHgjKmF3A',
    'group_contract_id': '49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N',
    'public_key_hash_unique': 'b7e904ce25ed97594e72f7af0e66f298031c1754',
    'public_key_hash_non_unique': '518038dc858461bcee90478fd994bba8057b7531',
    'pro_tx_hash': '143dcd6a6b7684fde01e88a10e5d65de9a29244c5ecd586d14a342657025f113',
    'token_id': 'Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv',
    'document_type': 'domain',
    'document_id': '7NYmEKQsYtniQRUmxwdPGeVcirMoPh5ZPyAKz8BWFy3r',
    # DashRate demo contract: review type has countable indices on
    # [resourceId] and [resourceId, rating] plus documentsKeepHistory.
    'aggregate_contract_id': 'BdgTqaTAPYMyhp1WdeWdcvYSgoD7AuJ7tVCaCSXyQgyP',
    'aggregate_document_type': 'review',
    'aggregate_resource_id': 'identities-names',
    'history_document_id': '2kWsepFc3PoHEee97xpJQTfbXtaDU9RHB4KdH52wk8f4',
    'username': 'alice',
    'epoch': 8635,
    'platform_address': 'tdash1krt0z5hrcaphyuraxmk2h2ff8nyv5fmncsgf7evf',
}

# Testnet fixtures for the SDK coverage read examples (QA data; prefer
# finished or stable records). Keep in sync with tests/e2e/fixtures/test-data.js.
SDK_COVERAGE_TEST_DATA = {
    'budget_identity_id': '2esYu1iWUUyF9cCidBBWDUYqpLBsw5afyJUKjATjLGkf',
    'ranked_contract_id': '5Kucw9g9TsiSRXbns2mPumXKVkYW7jwVrTdjFuFhMEwU',
    'top_post_id': '2jwhLDsxpLFUCAAHhFYY6bWNLu5wvMB9cEwMRnpYtCGU',
    'post_author_id': '4VPNH3S1rpCryznciAPJgFYVhcx6YiTKqSPxvos9iris',
    'tombstoned_name': 'qa-ka-t0mb-2611',
    'contract_group_id': '9P6sbYpXKLsCGYCnQn1EifqXJtE9aeYeQq4mtUx18cHP',
    'contract_group_member_id': 'GE83PfonUhL6H4q7hBNABEnkrJvwLPcbutWFG4gfBzeH',
    'banlist_contract_id': 'xYdwEvUCcKiPfhZMpjvUptReYR34DDgGNP9Ti4AFtHq',
    'banned_identity_id': '5T9NKrPoBWrEDgyGfSHqaqDSKeTkHMr3otusqaxGmbyP',
    'team_action_contract_id': 'DUQpJN25coBYRiH9f1eX3BRKq4tdFEAijeuYjwVcF5HD',
    'team_action_id': 'EQvrjC4rhCbjLnm6dVisYZQeLti31dC8Tu2ZfndZxgx6',
    'elected_contract_id': '2t8D4GKrixvbqCxRBLovAY8V64T4u4qgseTykM1pu7Pp',
    'elected_charter_id': '8aAqmttkkZQbsGvofp3JPWAntnXNvHMY8DJemZAcU9Um',
    'submitted_charter_id': 'r8fQCVxZjfja9RAYbYWekmjdcvQkXNkoXkA3pjEDtHn',
    'fee_pot_contract_id': '9Z5W23rzbMdwPBEn9e5pKKz6rmRVAkoCYDTWaqzLpWqS',
    'yes_no_proposal_id': 'EtVXH6bwz4ChrkAzo6VoQsUdGruLYkVuL2iPB4em91vW',
    'yes_no_owner_id': '2esYu1iWUUyF9cCidBBWDUYqpLBsw5afyJUKjATjLGkf',
    'multiple_choice_proposal_id': '9TLMC1UoUWvC7kEYhDaGtwgXprQQffyx5Gqw654dfEVy',
    'multiple_choice_owner_id': 'HTaFBYvWRR7mMmBktgsAWsuwsZircUKJk75XrDXRV9aJ',
    'private_contract_id': 'Bwr4WHCPz5rFVAD87RqTs3izo4zpzwsEdKPWUT1NS1C7',
}

# Namespaces exported at package level (not on the EvoSDK instance); their
# examples and reference strings use `wallet.method()` instead of
# `sdk.wallet.method()`. Keep in sync with NAMESPACE_FILES in
# scripts/extract_sdk_types.mjs.
PACKAGE_LEVEL_NAMESPACES = {'wallet'}

# Throwaway wallet fixtures (BIP39 reference vector + a derived test key).
# Deliberately public — never use for real funds.
WALLET_TEST_DATA = {
    'mnemonic': 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
    'private_key_hex': 'c4bbcb1fbec99d65bf59d85c8cb62ee2db963f0fe106f483d9afa73bd4e39a8a',
    'private_key_wif_testnet': 'cUB8G5cFtxc4usfgfovqRgCo8qTQUJtctLV8t6YYNfULg3GtehdX',
    'public_key_hex': '0378d430274f8c5ec1321338151e9f27f4c676a008bdf8638d07c0b6be9ab35c71',
    'address_testnet': 'yXSSUfQ8AFeWVionamYzedYSf3PANMazbw',
}


# docs.html examples that run entirely in the browser's wasm runtime. Their Run
# button uses a never-connected EvoSDK instance, so they work even when
# Platform is unreachable; every other `sdk` example waits for the connected
# client. Package-level namespace examples (wallet) are always local. Keep in
# sync with LOCAL_QUERIES in public/src/definitions-data.js —
# tests/unit/docs-examples.test.js enforces it and executes every local
# example against the real SDK without a connection.
LOCAL_EXAMPLES = {
    'calculateTokenId',
    'encryptDocumentProperty',
    'decryptDocumentProperty',
    'getEncryptedPropertyEnvelope',
}


def is_local_example(item_key: str, item: dict) -> bool:
    sdk_namespace = str(item.get('sdk_method') or '').rpartition('.')[0]
    return item_key in LOCAL_EXAMPLES or sdk_namespace in PACKAGE_LEVEL_NAMESPACES


# Shared setup for the runnable encryptedFor examples: DashPay's contactRequest
# declares `encryptedFor` on encryptedAccountLabel. The contract is embedded
# (trimmed to the properties the examples touch) instead of fetched, so the
# examples need no Platform connection; fresh throwaway keys stand in for the
# sender ENCRYPTION and recipient DECRYPTION keys. The setup lines start at the
# example's indentation so example() dedents them with the body.
ENCRYPTED_FOR_SETUP = """
            const { DataContract, Document, IdentityPublicKey, PlatformVersion, PrivateKey } = await import('./dist/evo-sdk.module.js')
            // DashPay contactRequest, trimmed to the fields used here.
            const encryptedFor = { recipient: 'toUserId', recipientKey: 'recipientKeyIndex', senderKey: 'senderKeyIndex', scheme: 'ecdh-secp256k1-aes256-cbc' }
            const dataContract = DataContract.fromJSON({
                $formatVersion: '1', id: 'Bwr4WHCPz5rFVAD87RqTs3izo4zpzwsEdKPWUT1NS1C7', ownerId: '11111111111111111111111111111111', version: 3,
                documentSchemas: { contactRequest: {
                    type: 'object', additionalProperties: false, required: ['toUserId', 'senderKeyIndex', 'recipientKeyIndex'],
                    properties: {
                        toUserId: { type: 'array', byteArray: true, minItems: 32, maxItems: 32, contentMediaType: 'application/x.dash.dpp.identifier', position: 0 },
                        senderKeyIndex: { type: 'integer', minimum: 0, maximum: 4294967295, position: 1 },
                        recipientKeyIndex: { type: 'integer', minimum: 0, maximum: 4294967295, position: 2 },
                        encryptedAccountLabel: { type: 'array', byteArray: true, minItems: 48, maxItems: 80, encryptedFor, position: 3 }
                    }
                } }
            }, true, PlatformVersion.latest())
            const [sender, recipient] = await wallet.generateKeyPairs('testnet', 2)
            const toBase64 = hex => btoa(String.fromCharCode(...hex.match(/../g).map(b => parseInt(b, 16))))
            const key = (id, purpose, pair) => IdentityPublicKey.fromJSON({
                $formatVersion: '0', id, purpose, securityLevel: 2, type: 0, readOnly: false, data: toBase64(pair.publicKey)
            }, PlatformVersion.latest())
            const senderKey = key(2, 1, sender)
            const recipientKey = key(1, 2, recipient)
            const properties = await sdk.encryptedFor.encrypt({
                dataContract, documentTypeName: 'contactRequest', property: 'encryptedAccountLabel',
                // 16-31 UTF-8 bytes: the label's schema requires a 48-80 byte ciphertext.
                plaintext: 'Savings for the holidays', senderKey, senderPrivateKey: PrivateKey.fromWIF(sender.privateKeyWif), recipientKey
            })
            const document = new Document({
                properties: { ...properties, toUserId: 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec' },
                documentTypeName: 'contactRequest',
                dataContractId: 'Bwr4WHCPz5rFVAD87RqTs3izo4zpzwsEdKPWUT1NS1C7',
                ownerId: 'HccabTZZpMEDAqU4oQFk3PE47kS6jDDmCjoxR88gFttA'
            })"""

def example(text: str) -> str:
    return textwrap.dedent(text).strip()


def load_api_definitions(api_definitions_file: Path) -> tuple[dict, dict]:
    with open(api_definitions_file, 'r', encoding='utf-8') as f:
        api_data = json.load(f)
    return api_data.get('queries', {}), api_data.get('transitions', {})


def load_sdk_type_metadata(api_definitions_file: Path) -> dict:
    """Extract the operation catalog from declarations shipped by the installed Evo SDK."""
    extractor = REPO_ROOT / 'scripts' / 'extract_sdk_types.mjs'
    completed = subprocess.run(
        ['node', str(extractor), '--api', str(api_definitions_file)],
        cwd=REPO_ROOT,
        check=True,
        capture_output=True,
        text=True,
    )
    return json.loads(completed.stdout)


def load_transition_operation_examples() -> dict[str, str]:
    """Render examples from the browser transition-operation registry."""
    renderer = REPO_ROOT / 'scripts' / 'render_transition_examples.mjs'
    completed = subprocess.run(
        ['node', str(renderer)],
        cwd=REPO_ROOT,
        check=True,
        stdout=subprocess.PIPE,
        text=True,
    )
    return json.loads(completed.stdout)


def attach_sdk_metadata(query_defs: dict, transition_defs: dict, type_metadata: dict) -> None:
    methods = type_metadata.get('methods', {})
    operation_count = 0
    for definitions, entries_key in ((query_defs, 'queries'), (transition_defs, 'transitions')):
        for category in definitions.values():
            for item in (category.get(entries_key) or {}).values():
                operation_count += 1
                sdk_method = item.get('sdk_method')
                metadata = methods.get(sdk_method)
                if not metadata or not metadata.get('returnType'):
                    raise ValueError(f'Missing extracted return type for {sdk_method}')
                item['_return_type'] = metadata['returnType']
                item['_return_references'] = metadata.get('returnReferences', [])
                item['_sdk_parameters'] = metadata.get('parameters', [])
                item['_sdk_signature'] = metadata.get('signature', '')
    extracted_operation_count = len(type_metadata.get('operations', []))
    if operation_count != extracted_operation_count:
        raise ValueError(
            f'Documented operation count ({operation_count}) does not match extracted metadata '
            f'({extracted_operation_count})'
        )


def type_anchor(reference: str) -> str:
    return 'type-' + re.sub(r'[^a-z0-9]+', '-', reference.replace('wasm.', '').lower()).strip('-')


def render_type_expression_html(type_expression: str, references: List[str]) -> str:
    """Render a type expression, linking referenced identifiers in place."""
    reference_by_name = {}
    for reference in references:
        reference_by_name[reference] = reference
        reference_by_name[reference.removeprefix('wasm.')] = reference

    if not reference_by_name:
        return safe_value(type_expression)

    pattern = re.compile(r'\b(?:' + '|'.join(
        re.escape(name) for name in sorted(reference_by_name, key=len, reverse=True)
    ) + r')\b')
    parts = []
    cursor = 0
    for match in pattern.finditer(type_expression):
        parts.append(safe_value(type_expression[cursor:match.start()]))
        reference = reference_by_name[match.group(0)]
        parts.append(
            f'<a class="param-type-link" href="TYPE_REFERENCE.html#{type_anchor(reference)}">'
            f'{safe_value(match.group(0))}</a>'
        )
        cursor = match.end()
    parts.append(safe_value(type_expression[cursor:]))
    return ''.join(parts)


def render_type_links_markdown(references: List[str]) -> str:
    if not references:
        return ''
    links = ', '.join(
        f'[`{reference}`](TYPE_REFERENCE.md#{type_anchor(reference)})'
        for reference in references
    )
    return f'  - Type declarations: {links}'


def generate_type_reference_md(type_metadata: dict) -> str:
    sdk = type_metadata['sdk']
    lines = [
        '# Evo SDK Type Reference',
        '',
        f"Generated from `{sdk['name']}@{sdk['version']}` published TypeScript declarations under `{sdk['declarationRoot']}/`.",
        '',
        'Named types reachable from documented method inputs and outputs are included recursively.',
        '',
    ]
    for name, metadata in type_metadata.get('types', {}).items():
        lines.extend([
            f'<a id="{type_anchor(name)}"></a>',
            f'## `{name}`',
            '',
            f"Source declaration: `{metadata['source']}`",
            '',
            '```typescript',
            metadata['declaration'].strip(),
            '```',
            '',
        ])
    return '\n'.join(lines)


def generate_type_reference_html(type_metadata: dict) -> str:
    sdk = type_metadata['sdk']
    sidebar = '\n'.join(
        f'            <li><a href="#{type_anchor(name)}">{safe_value(name)}</a></li>'
        for name in type_metadata.get('types', {})
    )
    declarations = '\n'.join(
        f'''        <section class="category type-declaration" id="{type_anchor(name)}">
            <h2><code>{safe_value(name)}</code></h2>
            <p class="description">Source declaration: <code>{safe_value(metadata['source'])}</code></p>
            <pre class="code-example"><code>{safe_value(metadata['declaration'].strip())}</code></pre>
        </section>'''
        for name, metadata in type_metadata.get('types', {}).items()
    )
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Evo SDK Type Reference</title>
    <link rel="stylesheet" href="docs.css">
</head>
<body>
    <div class="sidebar">
        <h2>Types</h2>
        <ul>
{sidebar}
        </ul>
    </div>
    <main class="main-content">
        <nav class="nav"><ul>
            <li><a href="docs.html">← Documentation</a></li>
            <li><a href="AI_REFERENCE.md">AI Reference</a></li>
            <li><a href="TYPE_REFERENCE.md">Markdown Type Reference</a></li>
        </ul></nav>
        <h1>Evo SDK Type Reference</h1>
        <p>Generated from <code>{safe_value(sdk['name'])}@{safe_value(sdk['version'])}</code> published TypeScript declarations under <code>{safe_value(sdk['declarationRoot'])}/</code>.</p>
        <p class="description">Named types reachable from documented method inputs and outputs are included recursively.</p>
{declarations}
    </main>
</body>
</html>
'''


def evo_example_for_query(key: str, inputs: List[dict]):
    data = TESTNET_TEST_DATA
    examples = {
        'getIdentity': example(f"""
            return await sdk.identities.fetch('{data['identity_id']}')
        """),
        'getIdentityUnproved': example(f"""
            return await sdk.identities.fetchUnproved('{data['identity_id']}')
        """),
        'getIdentityKeys': example(f"""
            return await sdk.identities.getKeys({{
                identityId: '{data['identity_id']}',
                request: {{ type: 'all' }},
                limit: 10,
                offset: 0
            }})
        """),
        'getIdentitiesContractKeys': example(f"""
            return await sdk.identities.contractKeys({{
                identityIds: ['{data['identity_id']}'],
                contractId: '{data['data_contract_id']}'
            }})
        """),
        'getDataContract': example(f"""
            return await sdk.contracts.fetch('{data['data_contract_id']}')
        """),
        'getDataContractHistory': example(f"""
            return await sdk.contracts.getHistory({{
                dataContractId: '{data['data_contract_history_id']}',
                limit: 10,
                startAtMs: 0
            }})
        """),
        'getDataContracts': example(f"""
            return await sdk.contracts.getMany([
                '{data['data_contract_id']}',
                '{data['token_contract_id']}'
            ])
        """),
        'getDocuments': example(f"""
            return await sdk.documents.query({{
                dataContractId: '{data['data_contract_id']}',
                documentTypeName: '{data['document_type']}',
                where: [["normalizedParentDomainName", "==", "dash"]],
                orderBy: [["normalizedLabel", "asc"]],
                limit: 10
            }})
        """),
        'getDocument': example(f"""
            return await sdk.documents.get(
                '{data['data_contract_id']}',
                '{data['document_type']}',
                '{data['document_id']}'
            )
        """),
        'getDocumentCount': example(f"""
            // Requires an index declaring countable on the queried properties.
            return await sdk.documents.count({{
                dataContractId: '{data['aggregate_contract_id']}',
                documentTypeName: '{data['aggregate_document_type']}',
                where: [["resourceId", "==", "{data['aggregate_resource_id']}"]],
                orderBy: [["resourceId", "asc"]]
            }})
        """),
        'getDocumentSum': example(f"""
            // The second argument names the numeric document property to sum.
            // Requires an index declaring summable for that property; no known
            // testnet contract has one yet, so this call shape is illustrative
            // and the server will reject it against this contract.
            return await sdk.documents.sum({{
                dataContractId: '{data['aggregate_contract_id']}',
                documentTypeName: '{data['aggregate_document_type']}',
                where: [["resourceId", "==", "{data['aggregate_resource_id']}"]],
                orderBy: [["resourceId", "asc"]]
            }}, 'rating')
        """),
        'getDocumentAverage': example(f"""
            // Returns {{ count, sum }} per entry - divide sum by count for the average.
            // Requires an index declaring summable for the aggregated property; no
            // known testnet contract has one yet, so this call shape is illustrative
            // and the server will reject it against this contract.
            return await sdk.documents.average({{
                dataContractId: '{data['aggregate_contract_id']}',
                documentTypeName: '{data['aggregate_document_type']}',
                where: [["resourceId", "==", "{data['aggregate_resource_id']}"]],
                orderBy: [["resourceId", "asc"]]
            }}, 'rating')
        """),
        'getDocumentHistory': example(f"""
            // Requires a document type with history retention (documentsKeepHistory).
            return await sdk.documents.history({{
                dataContractId: '{data['aggregate_contract_id']}',
                documentTypeName: '{data['aggregate_document_type']}',
                documentId: '{data['history_document_id']}',
                limit: 10
            }})
        """),
        'getDpnsUsername': example(f"""
            return await sdk.dpns.username('{data['identity_id']}')
        """),
        'getDpnsUsernames': example(f"""
            return await sdk.dpns.usernames({{ identityId: '{data['identity_id']}', limit: 10 }})
        """),
        'getDpnsUsernameByName': example("""
            return await sdk.dpns.getUsernameByName('alice.dash')
        """),
        'dpnsCheckAvailability': example("""
            return await sdk.dpns.isNameAvailable('alice')
        """),
        'dpnsResolve': example("""
            return await sdk.dpns.resolveName('alice.dash')
        """),
        'dpnsConvertToHomographSafe': example("""
            return await sdk.dpns.convertToHomographSafe('ąlice')
        """),
        'dpnsIsValidUsername': example("""
            return sdk.dpns.isValidUsername('alice')
        """),
        'dpnsIsContestedUsername': example("""
            return sdk.dpns.isContestedUsername('alice')
        """),
        'getContestedResources': example(f"""
            return await sdk.group.contestedResources({{
                dataContractId: '{data['data_contract_id']}',
                documentTypeName: 'domain',
                indexName: 'parentNameAndLabel',
                startAtValue: null,
                limit: 10,
                orderAscending: true
            }})
        """),
        'getContestedResourceVoteState': example(f"""
            return await sdk.voting.contestedResourceVoteState({{
                dataContractId: '{data['data_contract_id']}',
                documentTypeName: 'domain',
                indexName: 'parentNameAndLabel',
                indexValues: ['dash', 'alice'],
                resultType: 'documents',
                limit: 10,
                orderAscending: true
            }})
        """),
        'getContestedResourceVotersForIdentity': example(f"""
            return await sdk.group.contestedResourceVotersForIdentity({{
                dataContractId: '{data['data_contract_id']}',
                documentTypeName: 'domain',
                indexName: 'parentNameAndLabel',
                indexValues: ['dash', 'alice'],
                contestantId: '{data['identity_id']}',
                limit: 10,
                orderAscending: true
            }})
        """),
        'getContestedResourceIdentityVotes': example(f"""
            return await sdk.voting.contestedResourceIdentityVotes({{
                identityId: '{data['identity_id']}',
                limit: 10,
                orderAscending: true
            }})
        """),
        'getVotePollsByEndDate': example("""
            return await sdk.voting.votePollsByEndDate({
                startTimeMs: null,
                endTimeMs: null,
                limit: 10,
                orderAscending: true,
            })
        """),
        'getProtocolVersionUpgradeState': example("""
            return await sdk.protocol.versionUpgradeState()
        """),
        'getProtocolVersionUpgradeVoteStatus': example(f"""
            return await sdk.protocol.versionUpgradeVoteStatus('{data['pro_tx_hash']}', 10)
        """),
        'getEpochsInfo': example(f"""
            return await sdk.epoch.epochsInfo({{
                startEpoch: {data['epoch']},
                count: 5,
                ascending: true
            }})
        """),
        'getCurrentEpoch': example("""
            return await sdk.epoch.current()
        """),
        'getFinalizedEpochInfos': example(f"""
            return await sdk.epoch.finalizedInfos({{
                startEpoch: {data['epoch']},
                count: 5,
                ascending: true
            }})
        """),
        'getEvonodesProposedEpochBlocksByIds': example(f"""
            return await sdk.epoch.evonodesProposedBlocksByIds(
                {data['epoch']},
                ['{data['pro_tx_hash']}']
            )
        """),
        'getEvonodesProposedEpochBlocksByRange': example(f"""
            return await sdk.epoch.evonodesProposedBlocksByRange({{
                epoch: {data['epoch']},
                limit: 5
            }})
        """),
        'calculateTokenId': example(f"""
            return await sdk.tokens.calculateId('{data['token_contract_id']}', 0)
        """),
        'getTokenStatuses': example(f"""
            return await sdk.tokens.statuses([
                '{data['token_id']}',
                'H7FRpZJqZK933r9CzZMsCuf1BM34NT5P2wSJyjDkprqy'
            ])
        """),
        'getTokenDirectPurchasePrices': example(f"""
            return await sdk.tokens.directPurchasePrices([
                '{data['token_id']}'
            ])
        """),
        'getTokenContractInfo': example(f"""
            return await sdk.tokens.contractInfo('{data['token_contract_id']}')
        """),
        'getTokenPriceByContract': example(f"""
            return await sdk.tokens.priceByContract('{data['token_contract_id']}', 0)
        """),
        'getTokenPerpetualDistributionLastClaim': example(f"""
            return await sdk.tokens.perpetualDistributionLastClaim(
                '{data['identity_id']}',
                '{data['token_id']}'
            )
        """),
        'getTokenTotalSupply': example(f"""
            return await sdk.tokens.totalSupply('{data['token_id']}')
        """),
        'getTokenBalancesForIdentity': example(f"""
            // The result map is keyed by token ID.
            return await sdk.tokens.identityBalances('{data['identity_id']}', ['{data['token_id']}'])
        """),
        'getGroupInfo': example(f"""
            return await sdk.group.info('{data['group_contract_id']}', 0)
        """),
        'getGroupInfos': example(f"""
            return await sdk.group.infos({{ dataContractId: '{data['group_contract_id']}', startAt: null, limit: 10 }})
        """),
        'getGroupMembers': example(f"""
            return await sdk.group.members({{ dataContractId: '{data['group_contract_id']}', groupContractPosition: 0, limit: 10 }})
        """),
        'getGroupActions': example(f"""
            return await sdk.group.actions({{ dataContractId: '{data['group_contract_id']}', groupContractPosition: 0, status: 'ACTIVE', limit: 10 }})
        """),
        'getGroupActionSigners': example(f"""
            return await sdk.group.actionSigners({{ dataContractId: '{data['group_contract_id']}', groupContractPosition: 0, status: 'ACTIVE', actionId: '6XJzL6Qb8Zhwxt4HFwh8NAn7q1u4dwdoUf8EmgzDudFZ' }})
        """),
        'getIdentityGroups': example(f"""
            return await sdk.group.identityGroups({{ identityId: '{data['identity_id']}' }})
        """),
        'getGroupsDataContracts': example(f"""
            return await sdk.group.groupsDataContracts(['{data['data_contract_id']}'])
        """),
        'getStatus': example("""
            return await sdk.system.status()
        """),
        'getCurrentQuorumsInfo': example("""
            return await sdk.system.currentQuorumsInfo()
        """),
        'getPrefundedSpecializedBalance': example(f"""
            return await sdk.system.prefundedSpecializedBalance('{data['specialized_balance_id']}')
        """),
        'getTotalCreditsInPlatform': example("""
            return await sdk.system.totalCreditsInPlatform()
        """),
        'getPathElements': example(f"""
            return await sdk.system.pathElements(['96'], ['{data['identity_id']}'])
        """),
        'waitForStateTransitionResult': example("""
            return await sdk.stateTransitions.waitForStateTransitionResult('0000000000000000000000000000000000000000000000000000000000000000')
        """),
        # Platform Addresses
        'getPlatformAddress': example(f"""
            return await sdk.addresses.get('{data['platform_address']}')
        """),
        'getPlatformAddresses': example(f"""
            return await sdk.addresses.getMany(['{data['platform_address']}'])
        """),
        'getIdentityTokenBalances': example(f"""
            return await sdk.identities.tokenBalances('{data['identity_id']}', ['{data['token_id']}'])
        """),
        'getIdentitiesTokenBalances': example(f"""
            return await sdk.tokens.balances(['{data['identity_id']}'], '{data['token_id']}')
        """),
        'getIdentityTokenInfos': example(f"""
            return await sdk.tokens.identityTokenInfos('{data['identity_id']}', ['{data['token_id']}'], {{ limit: 10, offset: 0 }})
        """),
        'getIdentitiesTokenInfos': example(f"""
            return await sdk.tokens.identitiesTokenInfos(['{data['identity_id']}'], '{data['token_id']}')
        """),
        'getIdentityNonce': example(f"""
            return await sdk.identities.nonce('{data['identity_id']}')
        """),
        'getIdentityContractNonce': example(f"""
            return await sdk.identities.contractNonce('{data['identity_id']}', '{data['data_contract_id']}')
        """),
        'getIdentityBalance': example(f"""
            return await sdk.identities.balance('{data['identity_id']}')
        """),
        'getIdentitiesBalances': example(f"""
            return await sdk.identities.balances(['{data['identity_id']}'])
        """),
        'getIdentityBalanceAndRevision': example(f"""
            return await sdk.identities.balanceAndRevision('{data['identity_id']}')
        """),
        'getIdentityByPublicKeyHash': example(f"""
            return await sdk.identities.byPublicKeyHash('{data['public_key_hash_unique']}')
        """),
        'getIdentityByNonUniquePublicKeyHash': example(f"""
            return await sdk.identities.byNonUniquePublicKeyHash('{data['public_key_hash_non_unique']}')
        """),
        # Shielded pool
        'getShieldedPoolState': example("""
            // Total shielded pool balance in credits (undefined if the pool is empty).
            return await sdk.shielded.poolState()
        """),
        'getShieldedEncryptedNotes': example("""
            return await sdk.shielded.encryptedNotes(0n, 10)
        """),
        'getShieldedAnchors': example("""
            // Each anchor is a 32-byte Uint8Array.
            return await sdk.shielded.anchors()
        """),
        'getShieldedMostRecentAnchor': example("""
            // 32-byte Uint8Array, or undefined if no anchor exists yet.
            return await sdk.shielded.mostRecentAnchor()
        """),
        'getShieldedNullifiers': example("""
            // Each nullifier must be exactly 32 bytes.
            const nullifier = new Uint8Array(32);
            return await sdk.shielded.nullifiers([nullifier])
        """),
        # SDK coverage reads. Fixture IDs are testnet QA data; see
        # tests/e2e/fixtures/test-data.js for the matching E2E parameters.
        'getIdentityKeysRemainingBudgets': example(f"""
            // Map of key ID -> remaining budget in credits (null = no budget limit).
            return await sdk.identities.keysRemainingBudgets('{SDK_COVERAGE_TEST_DATA['budget_identity_id']}', [6])
        """),
        'getDataContractsByRange': example("""
            // With idsOnly every map value is undefined; the keys are the contract IDs.
            const contracts = await sdk.contracts.getByRange({ limit: 5, idsOnly: true })
            return [...contracts.keys()]
        """),
        'getDataContractsLatestVersions': example(f"""
            const versions = await sdk.contracts.getLatestVersions({{
                contractIds: ['{data['data_contract_id']}', '{data['token_contract_id']}']
            }})
            // Each value is a DataContractLatestVersion (undefined for an unknown ID).
            return Object.fromEntries([...versions].map(([id, latest]) => [id, latest ? latest.version : null]))
        """),
        'getDocumentsRanked': example(f"""
            // Most-liked posts: rank 'like' documents grouped by postId.
            return await sdk.documents.ranked({{
                dataContractId: '{SDK_COVERAGE_TEST_DATA['ranked_contract_id']}',
                documentTypeName: 'like',
                groupBy: 'postId',
                aggregate: {{ type: 'count' }},
                direction: 'desc',
                limit: 3
            }})
        """),
        'getDocumentsHaving': example(f"""
            // Posts with at least two likes.
            return await sdk.documents.having({{
                dataContractId: '{SDK_COVERAGE_TEST_DATA['ranked_contract_id']}',
                documentTypeName: 'like',
                groupBy: 'postId',
                aggregate: {{ type: 'count' }},
                having: {{ operator: '>=', value: 2 }},
                direction: 'desc',
                limit: 10
            }})
        """),
        'getDocumentsChained': example(f"""
            // The likes of one post (inner), joined to the post they refer to (outer).
            return await sdk.documents.chained({{
                dataContractId: '{SDK_COVERAGE_TEST_DATA['ranked_contract_id']}',
                innerDocumentType: 'like',
                where: [['postId', '==', '{SDK_COVERAGE_TEST_DATA['top_post_id']}']],
                innerLimit: 5,
                joinProperty: 'postId',
                outerDocumentType: 'post'
            }})
        """),
        'getDocumentsComposite': example(f"""
            // A page of one author's posts plus a like count per post.
            return await sdk.documents.composite({{
                dataContractId: '{SDK_COVERAGE_TEST_DATA['ranked_contract_id']}',
                documentType: 'post',
                where: [['live', '==', 1], ['mod', '==', null], ['$ownerId', '==', '{SDK_COVERAGE_TEST_DATA['post_author_id']}']],
                orderBy: [['$createdAt', 'desc']],
                limit: 3,
                subQueries: [{{ documentType: 'like', kind: 'counts', bind: {{ sourceProperty: '$id', field: 'postId' }} }}]
            }})
        """),
        'dpnsIsNameTombstoned': example(f"""
            return await sdk.dpns.isNameTombstoned('{SDK_COVERAGE_TEST_DATA['tombstoned_name']}')
        """),
        'getYesNoVotePollState': example(f"""
            // Takes a VotePoll instance: either VotePoll.fromJSON({{ $type: 'yesNoVotePoll', ... }})
            // or, as here, the votePoll of a decision proposal's poll state.
            const {{ votePoll }} = await sdk.decisionProposals.pollState('{SDK_COVERAGE_TEST_DATA['yes_no_proposal_id']}')
            return await sdk.voting.yesNoVotePollState(votePoll)
        """),
        'getMasternodeYesNoVote': example(f"""
            // undefined when the masternode has not voted in this poll.
            const {{ votePoll }} = await sdk.decisionProposals.pollState('{SDK_COVERAGE_TEST_DATA['yes_no_proposal_id']}')
            return await sdk.voting.masternodeYesNoVote('{data['pro_tx_hash']}', votePoll)
        """),
        'getContractGroupInfo': example(f"""
            return await sdk.contractGroups.info('{SDK_COVERAGE_TEST_DATA['contract_group_id']}')
        """),
        'getContractGroupMembers': example(f"""
            return await sdk.contractGroups.members({{
                contractGroupId: '{SDK_COVERAGE_TEST_DATA['contract_group_id']}',
                kind: 'contracts',
                limit: 10
            }})
        """),
        'getContractGroupsForContract': example(f"""
            return await sdk.contractGroups.forContract('{SDK_COVERAGE_TEST_DATA['contract_group_member_id']}')
        """),
        'getContractModerationStatus': example(f"""
            // The contract must be moderated.
            return await sdk.contracts.moderationStatus({{
                contractId: '{SDK_COVERAGE_TEST_DATA['banlist_contract_id']}',
                identityId: '{SDK_COVERAGE_TEST_DATA['banned_identity_id']}'
            }})
        """),
        'getContractModerationEntries': example(f"""
            return await sdk.contracts.moderationEntries({{
                contractId: '{SDK_COVERAGE_TEST_DATA['banlist_contract_id']}',
                list: 'banlist',
                limit: 10
            }})
        """),
        'getContractDocumentRemovals': example(f"""
            return await sdk.contracts.documentRemovals({{
                contractId: '{SDK_COVERAGE_TEST_DATA['team_action_contract_id']}',
                documentTypeName: 'post',
                limit: 10
            }})
        """),
        'getContractTeamActions': example(f"""
            return await sdk.contracts.teamActions({{
                contractId: '{SDK_COVERAGE_TEST_DATA['team_action_contract_id']}',
                status: 'closed',
                limit: 10
            }})
        """),
        'getContractTeamActionSigners': example(f"""
            return await sdk.contracts.teamActionSigners({{
                contractId: '{SDK_COVERAGE_TEST_DATA['team_action_contract_id']}',
                status: 'closed',
                actionId: '{SDK_COVERAGE_TEST_DATA['team_action_id']}'
            }})
        """),
        'getContractModerationActionCounts': example(f"""
            // The contract must be moderated by an elected team.
            return await sdk.contracts.moderationActionCounts('{SDK_COVERAGE_TEST_DATA['elected_contract_id']}')
        """),
        'getContractFeePots': example(f"""
            return await sdk.contracts.feePots('{SDK_COVERAGE_TEST_DATA['fee_pot_contract_id']}')
        """),
        'getDecisionProposal': example(f"""
            return await sdk.decisionProposals.get('{SDK_COVERAGE_TEST_DATA['yes_no_proposal_id']}')
        """),
        'getDecisionProposalsByEndDate': example("""
            // Proposals still open: end date from now onwards.
            return await sdk.decisionProposals.byEndDate({ endDateFrom: Date.now(), limit: 10 })
        """),
        'getDecisionProposalsByOwner': example(f"""
            return await sdk.decisionProposals.byOwner({{ ownerId: '{SDK_COVERAGE_TEST_DATA['yes_no_owner_id']}', limit: 10 }})
        """),
        'getDecisionProposals': example("""
            return await sdk.decisionProposals.byCreatedAt({ limit: 10 })
        """),
        'getDecisionProposalPollState': example(f"""
            return await sdk.decisionProposals.pollState('{SDK_COVERAGE_TEST_DATA['yes_no_proposal_id']}')
        """),
        'getDecisionProposalMasternodeVote': example(f"""
            // undefined when the masternode has not voted.
            return await sdk.decisionProposals.masternodeVote(
                '{data['pro_tx_hash']}',
                '{SDK_COVERAGE_TEST_DATA['yes_no_proposal_id']}'
            )
        """),
        'getMultipleChoiceProposal': example(f"""
            return await sdk.decisionProposals.multipleChoice.get('{SDK_COVERAGE_TEST_DATA['multiple_choice_proposal_id']}')
        """),
        'getMultipleChoiceProposalsByOwner': example(f"""
            return await sdk.decisionProposals.multipleChoice.byOwner({{
                ownerId: '{SDK_COVERAGE_TEST_DATA['multiple_choice_owner_id']}',
                limit: 10
            }})
        """),
        'getMultipleChoiceProposals': example("""
            return await sdk.decisionProposals.multipleChoice.byCreatedAt({ limit: 10 })
        """),
        'getMultipleChoiceProposalVotePoll': example(f"""
            // Derived locally; feed it to the contested resource queries.
            return await sdk.decisionProposals.multipleChoice.votePoll('{SDK_COVERAGE_TEST_DATA['multiple_choice_proposal_id']}')
        """),
        'getMultipleChoiceProposalVoteState': example(f"""
            return await sdk.decisionProposals.multipleChoice.voteState('{SDK_COVERAGE_TEST_DATA['multiple_choice_proposal_id']}')
        """),
        'getMultipleChoiceProposalKeptChoice': example(f"""
            return await sdk.decisionProposals.multipleChoice.keptChoice('{SDK_COVERAGE_TEST_DATA['multiple_choice_proposal_id']}')
        """),
        'getMultipleChoiceProposalMasternodeVote': example(f"""
            // undefined when the masternode has not voted.
            return await sdk.decisionProposals.multipleChoice.masternodeVote(
                '{data['pro_tx_hash']}',
                '{SDK_COVERAGE_TEST_DATA['multiple_choice_proposal_id']}'
            )
        """),
        'getModerationSeatedCharter': example(f"""
            return await sdk.moderationCharters.seatedCharter('{SDK_COVERAGE_TEST_DATA['elected_contract_id']}')
        """),
        'getModerationSubmittedCharter': example(f"""
            return await sdk.moderationCharters.submittedCharter('{SDK_COVERAGE_TEST_DATA['submitted_charter_id']}')
        """),
        'getModerationTeam': example(f"""
            const team = await sdk.moderationCharters.team('{SDK_COVERAGE_TEST_DATA['elected_contract_id']}')
            return team && {{
                leaderId: team.leaderId.toString(),
                members: team.members.map((id) => id.toString()),
                electedMembers: team.electedMembers.map((id) => id.toString()),
                electedCharterId: team.electedCharterId.toString(),
                submittedCharterId: team.submittedCharterId.toString()
            }}
        """),
        'getModerationSubmittedCharters': example(f"""
            return await sdk.moderationCharters.submittedCharters({{
                targetContractId: '{SDK_COVERAGE_TEST_DATA['elected_contract_id']}',
                limit: 10
            }})
        """),
        'getModerationJoinRequests': example(f"""
            return await sdk.moderationCharters.joinRequests({{
                submittedCharterId: '{SDK_COVERAGE_TEST_DATA['submitted_charter_id']}',
                limit: 10
            }})
        """),
        'getModerationPendingResignationRequests': example(f"""
            return await sdk.moderationCharters.pendingResignationRequests('{SDK_COVERAGE_TEST_DATA['elected_charter_id']}')
        """),
        'getPrivateDocumentEntries': example(f"""
            // startPosition is a bigint; each entry's data is encrypted bytes (shown as hex).
            const page = await sdk.privateDocuments.entries(
                '{SDK_COVERAGE_TEST_DATA['private_contract_id']}',
                'privateContactRequest',
                0n
            )
            const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
            return {{ ...page, entries: page.entries.map((entry) => ({{ ...entry, data: toHex(entry.data) }})) }}
        """),
        # SDK utilities (no broadcast). Examples that
        # need SDK classes load them from the page's own bundle with a dynamic
        # import, since the Run button only provides `sdk` and `wallet`.
        'getDocumentContestFundToJoin': example(f"""
            const {{ Document }} = await import('./dist/evo-sdk.module.js')
            const document = new Document({{
                properties: {{ label: 'alice', parentDomainName: 'dash' }},
                documentTypeName: 'domain',
                dataContractId: '{data['data_contract_id']}',
                ownerId: '{data['identity_id']}'
            }})
            const fund = await sdk.documents.contestFundToJoin(document)
            return fund ? {{ indexName: fund.indexName, credits: fund.credits }} : null
        """),
        'encryptDocumentProperty': example(ENCRYPTED_FOR_SETUP + """
            return properties
        """),
        'decryptDocumentProperty': example(ENCRYPTED_FOR_SETUP + """
            const bytes = await sdk.encryptedFor.decrypt({
                dataContract, document, property: 'encryptedAccountLabel',
                recipientPrivateKey: PrivateKey.fromWIF(recipient.privateKeyWif),
                senderKey
            })
            return new TextDecoder().decode(bytes)
        """),
        'getEncryptedPropertyEnvelope': example(ENCRYPTED_FOR_SETUP + """
            const envelope = await sdk.encryptedFor.envelope({ dataContract, document, property: 'encryptedAccountLabel' })
            return {
                recipientId: envelope.recipientId.toString(),
                recipientKeyId: envelope.recipientKeyId,
                senderId: envelope.senderId.toString(),
                senderKeyId: envelope.senderKeyId
            }
        """),
        'sealPrivateContactRequest': example("""
            // Throwaway, unregistered identities built from fresh keys.
            const { Identity, IdentitySigner, PrivateKey } = await import('./dist/evo-sdk.module.js')
            const toBase64 = hex => btoa(String.fromCharCode(...hex.match(/../g).map(b => parseInt(b, 16))))
            const key = (id, purpose, securityLevel, pair) => ({
                $formatVersion: '0', id, purpose, securityLevel, type: 0, readOnly: false, data: toBase64(pair.publicKey)
            })
            const [auth, enc, dec] = await wallet.generateKeyPairs('testnet', 3)
            const senderIdentity = Identity.fromJSON({ $formatVersion: '0', id: 'HccabTZZpMEDAqU4oQFk3PE47kS6jDDmCjoxR88gFttA',
                balance: 0, revision: 0, publicKeys: [key(0, 0, 0, auth), key(1, 0, 2, auth), key(2, 1, 2, enc)] })
            const recipientIdentity = Identity.fromJSON({ $formatVersion: '0', id: 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec',
                balance: 0, revision: 0, publicKeys: [key(0, 0, 0, auth), key(1, 2, 2, dec)] })
            const signer = new IdentitySigner()
            signer.addKeyFromWif(auth.privateKeyWif)
            const entry = await sdk.privateDocuments.sealContactRequest({
                senderIdentity, senderEncryptionKeyId: 2, senderEncryptionPrivateKey: PrivateKey.fromWIF(enc.privateKeyWif),
                signer, recipientIdentity, recipientKeyId: 1,
                request: { accountReference: 0, extendedPublicKey: new Uint8Array(69) }
            })
            return { size: entry.length }
        """),
        'scanPrivateContactRequests': example("""
            // With no keys the scan only reports the store position and count.
            return await sdk.privateDocuments.scanContactRequests({ startPosition: 0n })
        """),
        # Wallet helpers: package-level `wallet` namespace, runs locally in
        # wasm without a platform connection. Key material shown here is a
        # throwaway test fixture — never use it for real funds.
        # These are the RUNNABLE docs.html variants (no import line — the Run
        # button executes them as a function body with `wallet` in scope); the
        # standalone-module form lives in each op's sdk_example in
        # api-definitions.json and feeds AI_REFERENCE.md. Keep both in sync.
        'walletGenerateMnemonic': example("""
            return await wallet.generateMnemonic({ wordCount: 12 })
        """),
        'walletValidateMnemonic': example(f"""
            return await wallet.validateMnemonic('{WALLET_TEST_DATA['mnemonic']}')
        """),
        'walletMnemonicToSeed': example(f"""
            // Returns the 64-byte BIP39 seed as a Uint8Array.
            return await wallet.mnemonicToSeed('{WALLET_TEST_DATA['mnemonic']}')
        """),
        'walletGenerateKeyPair': example("""
            return await wallet.generateKeyPair('testnet')
        """),
        'walletGenerateKeyPairs': example("""
            return await wallet.generateKeyPairs('testnet', 3)
        """),
        'walletKeyPairFromWif': example(f"""
            return await wallet.keyPairFromWif('{WALLET_TEST_DATA['private_key_wif_testnet']}')
        """),
        'walletKeyPairFromHex': example(f"""
            return await wallet.keyPairFromHex('{WALLET_TEST_DATA['private_key_hex']}', 'testnet')
        """),
        'walletPubkeyToAddress': example(f"""
            return await wallet.pubkeyToAddress('{WALLET_TEST_DATA['public_key_hex']}', 'testnet')
        """),
        'walletValidateAddress': example(f"""
            return await wallet.validateAddress('{WALLET_TEST_DATA['address_testnet']}', 'testnet')
        """),
        'walletSignMessage': example(f"""
            return await wallet.signMessage('Hello Dash', '{WALLET_TEST_DATA['private_key_wif_testnet']}')
        """),
        'walletDeriveKeyFromSeedPhrase': example(f"""
            return await wallet.deriveKeyFromSeedPhrase({{ mnemonic: '{WALLET_TEST_DATA['mnemonic']}', network: 'testnet' }})
        """),
        'walletDeriveKeyFromSeedWithPath': example(f"""
            return await wallet.deriveKeyFromSeedWithPath({{
                mnemonic: '{WALLET_TEST_DATA['mnemonic']}',
                path: "m/44'/1'/0'/0/0",
                network: 'testnet'
            }})
        """),
        'walletDeriveKeyFromSeedWithExtendedPath': example(f"""
            return await wallet.deriveKeyFromSeedWithExtendedPath({{
                mnemonic: '{WALLET_TEST_DATA['mnemonic']}',
                path: "m/44'/1'/0'",
                network: 'testnet'
            }})
        """),
        'walletDeriveDashpayContactKey': example(f"""
            return await wallet.deriveDashpayContactKey({{
                mnemonic: '{WALLET_TEST_DATA['mnemonic']}',
                senderIdentityId: '5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk',
                receiverIdentityId: 'GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec',
                account: 0,
                addressIndex: 0,
                network: 'testnet'
            }})
        """),
        'walletDerivationPathBip44Mainnet': example("""
            return await wallet.derivationPathBip44Mainnet(0, 0, 0)
        """),
        'walletDerivationPathBip44Testnet': example("""
            return await wallet.derivationPathBip44Testnet(0, 0, 0)
        """),
        'walletDerivationPathDip9Mainnet': example("""
            return await wallet.derivationPathDip9Mainnet(5, 0, 0)
        """),
        'walletDerivationPathDip9Testnet': example("""
            return await wallet.derivationPathDip9Testnet(5, 0, 0)
        """),
        'walletDerivationPathDip13Mainnet': example("""
            return await wallet.derivationPathDip13Mainnet(0)
        """),
        'walletDerivationPathDip13Testnet': example("""
            return await wallet.derivationPathDip13Testnet(0)
        """),
        'walletDeriveChildPublicKey': example(f"""
            const {{ xpub }} = await wallet.deriveKeyFromSeedWithExtendedPath({{
                mnemonic: '{WALLET_TEST_DATA['mnemonic']}', path: "m/44'/1'/0'", network: 'testnet'
            }})
            return await wallet.deriveChildPublicKey(xpub, 0, false)
        """),
        'walletXprvToXpub': example(f"""
            const {{ xprv }} = await wallet.deriveKeyFromSeedWithExtendedPath({{
                mnemonic: '{WALLET_TEST_DATA['mnemonic']}', path: "m/44'/1'/0'", network: 'testnet'
            }})
            return await wallet.xprvToXpub(xprv)
        """),
    }
    return examples.get(key)


def evo_example_for_transition(key: str):
    if key in TRANSITION_OPERATION_EXAMPLES:
        return TRANSITION_OPERATION_EXAMPLES[key]
    m = {
        # Identities
        # 'identityCreate' - example in api-definitions.json
        # 'identityTopUp' - example in api-definitions.json
        'identityCreditTransfer': "await client.identities.creditTransfer({ identity, recipientId, amount: BigInt(amount), signer, signingKey: identityKey })",
        'identityCreditWithdrawal': "await client.identities.creditWithdrawal({ identity, amount: BigInt(amount), toAddress, coreFeePerByte, signer, signingKey: identityKey })",
        'identityUpdate': "await client.identities.update({ identity, addPublicKeys, disablePublicKeys, signer })",
        'dataContractCreate': "await client.contracts.publish({ dataContract, identityKey, signer })",
        'dataContractUpdate': "await client.contracts.update({ dataContract, identityKey, signer })",
        # Documents
        'documentCreate': "await client.documents.create({ document, identityKey, signer })",
        'documentReplace': "await client.documents.replace({ document, identityKey, signer })",
        'documentDelete': "await client.documents.delete({ document, identityKey, signer })",
        'documentTransfer': "await client.documents.transfer({ document, recipientId, identityKey, signer })",
        'documentPurchase': "await client.documents.purchase({ document, buyerId, price: BigInt(price), identityKey, signer })",
        'documentSetPrice': "await client.documents.setPrice({ document, price: BigInt(price), identityKey, signer })",
        # Tokens
        'tokenMint': "await client.tokens.mint({ dataContractId, tokenPosition, amount: BigInt(amount), identityId, recipientId, publicNote, identityKey, signer })",
        'tokenBurn': "await client.tokens.burn({ dataContractId, tokenPosition, amount: BigInt(amount), identityId, publicNote, identityKey, signer })",
        'tokenTransfer': "await client.tokens.transfer({ dataContractId, tokenPosition, amount: BigInt(amount), senderId, recipientId, publicNote, identityKey, signer })",
        'tokenFreeze': "await client.tokens.freeze({ dataContractId, tokenPosition, authorityId, frozenIdentityId, publicNote, identityKey, signer })",
        'tokenUnfreeze': "await client.tokens.unfreeze({ dataContractId, tokenPosition, authorityId, frozenIdentityId, publicNote, identityKey, signer })",
        'tokenDestroyFrozen': "await client.tokens.destroyFrozen({ dataContractId, tokenPosition, authorityId, frozenIdentityId, publicNote, identityKey, signer })",
        'tokenSetPriceForDirectPurchase': "await client.tokens.setPrice({ dataContractId, tokenPosition, authorityId, price: BigInt(price), publicNote, identityKey, signer })",
        'tokenDirectPurchase': "await client.tokens.directPurchase({ dataContractId, tokenPosition, buyerId, amount: BigInt(amount), maxTotalCost: BigInt(maxTotalCost), identityKey, signer })",
        'tokenClaim': "await client.tokens.claim({ dataContractId, tokenPosition, distributionType, identityId, publicNote, identityKey, signer })",
        'tokenEmergencyAction': "await client.tokens.emergencyAction({ dataContractId, tokenPosition, authorityId, action, publicNote, identityKey, signer })",
        # Voting
        'dpnsUsername': "await client.voting.masternodeVote({ masternodeProTxHash, votePoll, voteChoice, votingKey, signer })",
        'masternodeVote': "await client.voting.masternodeVote({ masternodeProTxHash, votePoll, voteChoice, votingKey, signer })",
        'dpnsRegister': "await client.dpns.registerName({ label, identity, identityKey, signer, preorderCallback })",
        # Platform Addresses
        'addressTransfer': "await client.addresses.transfer({ inputs, outputs, signer })",
        'addressTopUpIdentity': "await client.addresses.topUpIdentity({ identity, inputs, signer })",
        'addressWithdraw': "await client.addresses.withdraw({ inputs, coreFeePerByte, pooling, outputScript, signer })",
        'addressTransferFromIdentity': "await client.addresses.transferFromIdentity({ identity, outputs, signer })",
        'addressFundFromAssetLock': "await client.addresses.fundFromAssetLock({ assetLockProof, assetLockPrivateKey, outputs, signer })",
        'addressCreateIdentity': "await client.addresses.createIdentity({ identity, inputs, identitySigner, addressSigner })",
    }
    return m.get(key)


def safe_value(text) -> str:
    if text is None:
        return ''
    return escape(str(text), quote=False)


def render_description_html(text, css_class: str = 'parameter-description') -> str:
    """Render the small Markdown subset used by declaration JSDoc."""
    if not text:
        return ''

    def render_inline(value: str) -> str:
        escaped = safe_value(value)
        return re.sub(r'`([^`]+)`', r'<code>\1</code>', escaped)

    blocks: List[str] = []
    paragraph: List[str] = []
    list_items: List[List[str]] = []

    def flush_paragraph() -> None:
        if paragraph:
            blocks.append(f'<p class="{css_class}">{render_inline(" ".join(paragraph))}</p>')
            paragraph.clear()

    def flush_list() -> None:
        if list_items:
            items = ''.join(
                f'<li>{render_inline(" ".join(item))}</li>'
                for item in list_items
            )
            blocks.append(f'<ul class="{css_class}-list">{items}</ul>')
            list_items.clear()

    for raw_line in str(text).splitlines():
        line = raw_line.strip()
        if not line:
            flush_paragraph()
            flush_list()
        elif line.startswith('- '):
            flush_paragraph()
            list_items.append([line[2:].strip()])
        elif list_items:
            list_items[-1].append(line)
        else:
            paragraph.append(line)

    flush_paragraph()
    flush_list()
    return '\n'.join(blocks)


def render_parameter(param: dict) -> str:
    name = safe_value(param.get('name') or 'Parameter')
    param_type = str(param.get('type', 'text'))
    references = param.get('references') or []
    param_type_html = render_type_expression_html(param_type, references)
    required = not bool(param.get('optional'))
    requirement_class = 'param-required' if required else 'param-optional'
    requirement_text = 'Required' if required else 'Optional'

    lines = [
        '                <div class="parameter">',
        '                    <div class="parameter-heading">',
        f'                        <span class="param-name">{name}</span>',
        f'                        <code class="param-type">{param_type_html}</code>',
        f'                        <span class="param-requirement {requirement_class}">{requirement_text}</span>',
        '                    </div>',
    ]

    description = param.get('description')
    if description:
        lines.append(textwrap.indent(render_description_html(description), '                    '))

    properties = param.get('properties') or []
    if properties:
        lines.append('                    <div class="parameter-properties">')
        for prop in properties:
            prop_optional = bool(prop.get('optional'))
            prop_requirement = 'Optional' if prop_optional else 'Required'
            prop_class = 'param-optional' if prop_optional else 'param-required'
            prop_type_html = render_type_expression_html(
                str(prop.get('type', 'text')),
                prop.get('references') or [],
            )
            lines.extend([
                '                        <div class="parameter-property">',
                '                            <div class="parameter-heading">',
                f'                                <span class="param-name">{safe_value(prop.get("name"))}</span>',
                f'                                <code class="param-type">{prop_type_html}</code>',
                f'                                <span class="param-requirement {prop_class}">{prop_requirement}</span>',
                '                            </div>',
            ])
            if prop.get('description'):
                lines.append(textwrap.indent(render_description_html(prop['description']), '                            '))
            lines.append('                        </div>')
        lines.append('                    </div>')

    lines.append('                </div>')
    return '\n'.join(lines)


def render_parameters(params: List[dict]) -> str:
    if not params:
        return '                <p class="param-optional">No parameters required</p>'
    return '\n'.join(render_parameter(param) for param in params)


def render_method_signature_html(signature: str, params: List[dict], return_type: str) -> str:
    """Render the simple SDK method signature with lightweight token coloring."""
    method_name = signature.split('(', 1)[0] if '(' in signature else signature
    rendered_params = []
    for param in params:
        prefix = '...' if param.get('rest') else ''
        suffix = '?' if param.get('optional') else ''
        rendered_params.append(
            f'<span class="signature-param">{prefix}{safe_value(param.get("name"))}{suffix}</span>: '
            f'<span class="signature-param-type">{safe_value(param.get("type"))}</span>'
        )
    return (
        f'<span class="signature-method">{safe_value(method_name)}</span>'
        f'({", ".join(rendered_params)}): '
        f'<span class="signature-return">{safe_value(return_type)}</span>'
    )


def format_example(code: str, header: str, add_return: bool) -> str:
    formatted = (code or '').replace('\\n', '\n').strip()
    if not formatted:
        return header

    body_lines = formatted.split('\n')
    if add_return and body_lines:
        # Skip leading comment lines so the return lands on the expression.
        first_index = 0
        while first_index < len(body_lines) and (
            not body_lines[first_index].strip() or body_lines[first_index].lstrip().startswith('//')
        ):
            first_index += 1
        if first_index < len(body_lines):
            first_line = body_lines[first_index].lstrip()
            if first_line and not first_line.startswith(('return', 'const ', 'let ', 'var ', 'import ')):
                body_lines[first_index] = f'return {first_line}'

    def replace_client(line: str) -> str:
        return line.replace('client', 'sdk')

    processed = [replace_client(line) for line in body_lines]
    lines = [header]
    lines.extend(processed)
    return '\n'.join(lines).rstrip()


def render_operation(
    prefix: str,
    item_key: str,
    item: dict,
    example_code: str,
    header: str,
    include_run_button: bool,
) -> str:
    label = safe_value(item.get('label', item_key))
    description = safe_value(item.get('description', 'No description available'))
    params = item.get('_sdk_parameters', [])
    params_html = render_parameters(params)
    raw_return_type = str(item.get('_return_type') or '')
    signature_html = render_method_signature_html(
        str(item.get('_sdk_signature') or ''),
        params,
        raw_return_type,
    )
    example_html = safe_value(format_example(example_code, header, include_run_button))
    return_type = render_type_expression_html(
        raw_return_type,
        item.get('_return_references', []),
    )
    status_html = ''
    if item.get('disabled'):
        status_html = f'            <p class="description"><strong>Disabled:</strong> {safe_value(item["disabled"])}</p>\n'

    if include_run_button:
        # data-local examples run on a never-connected client (see LOCAL_EXAMPLES).
        local_attr = ' data-local="true"' if is_local_example(item_key, item) else ''
        run_section = (
            f"                <div class=\"example-code\" id=\"code-{item_key}\"{local_attr}>{example_html}</div>\n"
            f"                <button class=\"run-button\" id=\"run-{item_key}\" onclick=\"runExample('{item_key}')\">Run</button>\n"
            f"                <div class=\"example-result\" id=\"result-{item_key}\"></div>"
        )
    else:
        run_section = f"                <div class=\"example-code\">{example_html}</div>"

    sdk_method = str(item.get('sdk_method') or '')
    sdk_namespace, separator, sdk_method_name = sdk_method.rpartition('.')
    if separator:
        # Package-level namespaces are imported directly, not reached through
        # an EvoSDK instance, so they get no `sdk.` prefix.
        instance_prefix = '' if sdk_namespace in PACKAGE_LEVEL_NAMESPACES else 'sdk.'
        sdk_path_html = (
            f'<span>{instance_prefix}{safe_value(sdk_namespace)}.</span>'
            f'<strong>{safe_value(sdk_method_name)}</strong>'
        )
    else:
        sdk_path_html = f'<strong>sdk.{safe_value(sdk_method)}</strong>'

    operation_id = f'{prefix}-{item_key}'
    return f'''        <div class="operation" id="{operation_id}">
            <div class="operation-kicker">{sdk_path_html}</div>
            <h4><a class="operation-anchor" href="#{operation_id}">{label}</a></h4>
            <p class="description">{description}</p>
{status_html}
            <pre class="method-signature" aria-label="{safe_value(item.get('_sdk_signature'))}"><code>{signature_html}</code></pre>
            
            <div class="parameters">
                <h5>Parameters</h5>
{params_html}
            </div>

            <div class="returns">
                <h5>Returns</h5>
                <code class="return-type">{return_type}</code>
            </div>
            
            <div class="example-container">
                <h5>Example</h5>
{run_section}
            </div>
        </div>'''


def collect_sections(definitions: dict, entries_key: str, example_resolver: Callable[[str, dict], str | None]) -> List[Tuple[str, dict, List[Tuple[str, dict, str]]]]:
    sections: List[Tuple[str, dict, List[Tuple[str, dict, str]]]] = []
    for cat_key, category in definitions.items():
        items = []
        for item_key, item in (category.get(entries_key) or {}).items():
            example = example_resolver(item_key, item)
            if example:
                items.append((item_key, item, example))
        if items:
            sections.append((cat_key, category, items))
    return sections


def build_sidebar_entries(sections: Iterable[Tuple[str, dict, List[Tuple[str, dict, str]]]], prefix: str) -> str:
    lines: List[str] = []
    for cat_key, category, items in sections:
        label = safe_value(category.get('label', cat_key))
        lines.append(f'            <li class="category">{label}</li>')
        for item_key, item, _example in items:
            item_label = safe_value(item.get('label', item_key))
            lines.append(f'            <li style="margin-left: 20px;"><a href="#{prefix}-{item_key}">{item_label}</a></li>')
    return '\n'.join(lines)


def render_categories(
    sections: Iterable[Tuple[str, dict, List[Tuple[str, dict, str]]]],
    prefix: str,
    header: str,
    include_run_button: bool,
) -> str:
    blocks: List[str] = []
    for cat_key, category, items in sections:
        label = safe_value(category.get('label', cat_key))
        category_id = f'{prefix}-category-{cat_key}'
        category_note = ''
        if category.get('description'):
            category_note = f'\n        <p class="description">{safe_value(category["description"])}</p>'
        operations = '\n'.join(
            render_operation(prefix, item_key, item, example, header, include_run_button)
            for item_key, item, example in items
        )
        blocks.append(f'''    <div class="category operation-category">
        <h3 id="{category_id}"><a class="category-anchor" href="#{category_id}">{label}</a></h3>{category_note}
{operations}
    </div>''')
    return '\n'.join(blocks)


def generate_docs_script() -> str:
    script = """
        import { EvoSDK, wallet } from './dist/evo-sdk.module.js';

        let client = null;
        let clientPromise = null;

        function updateProgress(percent, text) {
            const progressFill = document.getElementById('progressFill');
            const progressPercent = document.getElementById('progressPercent');
            const preloaderText = document.getElementById('preloaderText');

            if (progressFill) progressFill.style.width = `${percent}%`;
            if (progressPercent) progressPercent.textContent = `${percent}%`;
            if (preloaderText && text) preloaderText.textContent = text;
        }

        function showPreloader(message = 'Initializing Evo SDK...') {
            const preloader = document.getElementById('preloader');
            if (preloader) {
                preloader.classList.add('preloader--visible');
            }
            updateProgress(5, message);
        }

        function hidePreloader() {
            const preloader = document.getElementById('preloader');
            if (preloader) {
                setTimeout(() => preloader.classList.remove('preloader--visible'), 200);
            }
        }

        // The eager page-load connect passes { background: true } so its
        // full-screen preloader does not block the page (and local-only Runs)
        // while Platform is slow or unreachable; a Run that needs the
        // connection shows the preloader while it waits.
        async function getClient({ background = false } = {}) {
            if (client && client.isConnected !== false) {
                return client;
            }
            if (clientPromise) {
                if (!background) {
                    showPreloader('Connecting to Dash Platform...');
                }
                return clientPromise;
            }

            clientPromise = (async () => {
                if (!background) {
                    showPreloader();
                }
                try {
                    updateProgress(20, 'Creating Evo SDK client...');
                    let instance;
                    if (typeof EvoSDK.testnetTrusted === 'function') {
                        instance = EvoSDK.testnetTrusted();
                    } else {
                        instance = new EvoSDK({ network: 'testnet', trusted: true });
                    }

                    if (instance && typeof instance.connect === 'function') {
                        updateProgress(45, 'Connecting to Dash Platform...');
                        await instance.connect();
                    }

                    client = instance;
                    window.evoDocsClient = client;
                    updateProgress(100, 'Ready!');
                    hidePreloader();
                    return client;
                } catch (error) {
                    console.error('Failed to initialize Evo SDK client for docs:', error);
                    updateProgress(0, 'Initialization failed');
                    hidePreloader();
                    throw error;
                } finally {
                    clientPromise = null;
                }
            })();

            return clientPromise;
        }

        // Local-only examples (data-local) need no Platform connection. Reuse
        // the connected client when it is ready, otherwise use an instance
        // that is never connected so these Runs neither wait for nor depend on
        // the background connect.
        let localClient = null;

        function getLocalClient() {
            if (client && client.isConnected !== false) {
                return client;
            }
            if (!localClient) {
                localClient = new EvoSDK({ network: 'testnet', trusted: true });
            }
            return localClient;
        }

        function formatResult(output) {
            if (typeof output === 'undefined') {
                return 'Completed (no result returned)';
            }
            if (output === null) {
                return 'null';
            }
            if (typeof output === 'string') {
                return output;
            }

            const seen = new WeakSet();

            // Check if object is a WASM object (has __wbg_ptr and getter methods)
            const isWasmObject = (val) => {
                return val && typeof val === 'object' && '__wbg_ptr' in val;
            };

            // Try to extract meaningful data from WASM object
            const extractWasmData = (val) => {
                // Try toJSON first (works for Identity, DataContract, Document, ProofMetadataResponse, etc.)
                if (typeof val.toJSON === 'function') {
                    try { return val.toJSON(); } catch (_) {}
                }
                // Try toObject
                if (typeof val.toObject === 'function') {
                    try { return val.toObject(); } catch (_) {}
                }
                // Fallback: try toString
                if (typeof val.toString === 'function' && val.toString !== Object.prototype.toString) {
                    const str = val.toString();
                    if (str && str !== '[object Object]') return str;
                }
                return null;
            };

            const toSerializable = (val) => {
                if (val === undefined) return undefined;
                if (val === null) return null;
                const t = typeof val;
                if (t === 'string' || t === 'number' || t === 'boolean') return val;
                if (t === 'bigint') return val.toString();
                if (t === 'function') return undefined;
                if (t !== 'object') return String(val);

                if (seen.has(val)) return '[Circular]';
                seen.add(val);

                // Handle WASM objects specially
                if (isWasmObject(val)) {
                    const extracted = extractWasmData(val);
                    if (extracted !== null) return toSerializable(extracted);
                }

                if (typeof val.toJSON === 'function') {
                    try { return toSerializable(val.toJSON()); } catch (_) {}
                }
                if (typeof val.toObject === 'function') {
                    try { return toSerializable(val.toObject()); } catch (_) {}
                }

                if (val instanceof Map) {
                    const obj = {};
                    for (const [k, v] of val.entries()) {
                        // Handle WASM Identifier keys
                        let key;
                        if (isWasmObject(k) && typeof k.toString === 'function') {
                            key = k.toString();
                        } else if (k && typeof k.toString === 'function') {
                            key = k.toString();
                        } else {
                            key = String(k);
                        }
                        obj[key] = toSerializable(v);
                    }
                    return obj;
                }

                if (Array.isArray(val)) {
                    return val.map(toSerializable);
                }

                if (ArrayBuffer.isView(val)) {
                    return Array.from(val);
                }

                const result = {};
                for (const [k, v] of Object.entries(val)) {
                    if (k === '__wbg_ptr') continue; // Skip WASM pointer
                    result[k] = toSerializable(v);
                }
                return result;
            };

            try {
                return JSON.stringify(toSerializable(output), null, 2);
            } catch (error) {
                return String(output);
            }
        }

        window.runExample = async function(exampleId) {
            const button = document.getElementById(`run-${exampleId}`);
            const result = document.getElementById(`result-${exampleId}`);
            const codeElement = document.getElementById(`code-${exampleId}`);

            if (!button || !result || !codeElement) {
                return { success: false, error: 'Example not found.' };
            }

            button.disabled = true;
            button.innerHTML = '<span class="loading"></span> Running...';
            result.style.display = 'none';

            try {
                const code = codeElement.textContent;
                // Wallet helper examples never touch `sdk`; local-only examples
                // get a disconnected client; the rest wait for the connection.
                const usesSdk = /\\bsdk\\b/.test(code);
                const local = codeElement.dataset.local === 'true';
                const sdk = !usesSdk ? null : local ? getLocalClient() : await getClient();
                const fn = new Function('EvoSDK', 'getClient', 'sdk', 'wallet', 'return (async () => { ' + code + ' })();');
                const output = await fn(EvoSDK, getClient, sdk, wallet);
                result.className = 'example-result success';
                result.textContent = formatResult(output);
                return { success: true, output };
            } catch (error) {
                result.className = 'example-result error';
                result.textContent = error?.message || String(error);
                return { success: false, error: error?.message || String(error) };
            } finally {
                result.style.display = 'block';
                button.disabled = false;
                button.innerHTML = 'Run';
            }
        };

        let testRunner = null;
        let testRunnerRefs = null;

        function ensureTestRunner() {
            if (testRunner) {
                return testRunnerRefs;
            }

            const wrapper = document.createElement('div');
            wrapper.id = 'test-runner';
            wrapper.style.cssText = 'display:none; position:fixed; top:50%; left:50%; transform:translate(-50%, -50%); max-width:80%; max-height:80%; overflow:auto; background:#fff; border:2px solid #3498db; border-radius:10px; padding:20px; box-shadow:0 4px 20px rgba(0,0,0,0.3); z-index:10000; font-family:inherit; color:#2c3e50;';

            wrapper.innerHTML = `
                <button id="testRunnerClose" style="position:absolute; top:10px; right:10px; background:#e74c3c; color:#fff; border:none; padding:6px 12px; border-radius:4px; cursor:pointer;">✕</button>
                <h2 style="margin-top:0;">Evo SDK Docs Test Runner</h2>
                <p style="margin:8px 0 20px; color:#4a5568;">Runs all query examples sequentially using the embedded Evo SDK client.</p>
                <button id="testRunnerRunAll" style="background:#3498db; color:#fff; border:none; padding:10px 18px; border-radius:5px; cursor:pointer; font-size:15px;">Run All Tests</button>
                <div id="testRunnerProgress" style="margin-top:18px; font-weight:600;"></div>
                <div id="testRunnerSummary" style="margin-top:12px; display:flex; gap:18px;"></div>
                <div id="testRunnerResults" style="margin-top:16px; font-size:14px; line-height:1.5;"></div>
            `;

            document.body.appendChild(wrapper);

            const closeBtn = wrapper.querySelector('#testRunnerClose');
            const runAllBtn = wrapper.querySelector('#testRunnerRunAll');
            const progress = wrapper.querySelector('#testRunnerProgress');
            const summary = wrapper.querySelector('#testRunnerSummary');
            const results = wrapper.querySelector('#testRunnerResults');

            closeBtn.addEventListener('click', hideTestRunner);
            runAllBtn.addEventListener('click', runAllTests);

            document.addEventListener('keydown', (event) => {
                if (event.key === 'Escape' && testRunner && testRunner.style.display !== 'none') {
                    hideTestRunner();
                }
            });

            testRunner = wrapper;
            testRunnerRefs = { closeBtn, runAllBtn, progress, summary, results };
            return testRunnerRefs;
        }

        function showTestRunner() {
            const refs = ensureTestRunner();
            if (!testRunner) {
                return;
            }
            refs.progress.textContent = '';
            refs.summary.innerHTML = '';
            refs.results.innerHTML = '';
            testRunner.style.display = 'block';
            document.body.style.overflow = 'hidden';
        }

        function hideTestRunner() {
            if (!testRunner) {
                return;
            }
            testRunner.style.display = 'none';
            document.body.style.overflow = '';
        }

        async function runAllTests() {
            const refs = ensureTestRunner();
            const runButtons = Array.from(document.querySelectorAll('.run-button'));
            const total = runButtons.length;

            if (!total) {
                refs.progress.textContent = 'No runnable examples found.';
                refs.summary.innerHTML = '';
                refs.results.innerHTML = '';
                return;
            }

            const originalLabel = refs.runAllBtn.textContent;
            refs.runAllBtn.disabled = true;
            refs.runAllBtn.textContent = 'Running…';

            try {
                refs.progress.textContent = `Running ${total} tests...`;
                refs.summary.innerHTML = '';
                refs.results.innerHTML = '';

                let passed = 0;
                let failed = 0;
                const resultItems = [];

                for (let index = 0; index < total; index += 1) {
                    const button = runButtons[index];
                    const exampleId = button.id.replace('run-', '');
                    refs.progress.textContent = `Running ${exampleId} (${index + 1}/${total})...`;

                    const outcome = await runExample(exampleId);
                    if (outcome?.success) {
                        passed += 1;
                        resultItems.push(`<div style=\"color:#27ae60; margin:4px 0;\">✅ ${exampleId}: PASSED</div>`);
                    } else {
                        failed += 1;
                        let msg = outcome?.error || 'Unknown error';
                        if (!/^error/i.test(msg)) {
                            msg = `Error: ${msg}`;
                        }
                        resultItems.push(`<div style=\"color:#e74c3c; margin:4px 0;\">❌ ${exampleId}: FAILED - ${msg}</div>`);
                    }

                    refs.results.innerHTML = resultItems.join('');
                }

                refs.progress.textContent = 'All tests completed.';
                const successRate = ((passed / total) * 100).toFixed(1);
                refs.summary.innerHTML = `
                    <div>Total: ${total}</div>
                    <div style="color:#27ae60;">Passed: ${passed}</div>
                    <div style="color:#e74c3c;">Failed: ${failed}</div>
                    <div>Success Rate: ${successRate}%</div>
                `;
                refs.results.innerHTML = resultItems.join('');
            } finally {
                refs.runAllBtn.disabled = false;
                refs.runAllBtn.textContent = originalLabel;
            }
        }

        function setupTestRunnerShortcut() {
            const queriesHeader = document.querySelector('.sidebar .section-header');
            if (!queriesHeader) {
                return;
            }

            let clickCount = 0;
            let timer = null;

            queriesHeader.addEventListener('click', () => {
                clickCount += 1;

                if (timer) {
                    clearTimeout(timer);
                }

                timer = setTimeout(() => {
                    clickCount = 0;
                }, 500);

                if (clickCount === 3) {
                    clickCount = 0;
                    clearTimeout(timer);
                    timer = null;
                    showTestRunner();
                }
            });
        }

        window.addEventListener('DOMContentLoaded', () => {
            const searchInput = document.getElementById('sidebar-search');
            const sidebar = document.getElementById('docs-sidebar');
            const mobileNavToggle = document.getElementById('mobile-nav-toggle');
            const mobileSidebarBackdrop = document.getElementById('mobile-sidebar-backdrop');
            const sidebarItems = Array.from(document.querySelectorAll('.sidebar li'));
            const categories = Array.from(document.querySelectorAll('.sidebar .category'));
            const sectionHeaders = Array.from(document.querySelectorAll('.sidebar .section-header'));
            const noResults = document.getElementById('no-results');

            const closeMobileSidebar = () => {
                sidebar?.classList.remove('mobile-open');
                mobileSidebarBackdrop?.classList.remove('mobile-open');
                document.body.classList.remove('mobile-sidebar-open');
                mobileNavToggle?.setAttribute('aria-expanded', 'false');
                if (mobileNavToggle) mobileNavToggle.textContent = '☰ Docs';
            };

            mobileNavToggle?.addEventListener('click', () => {
                const willOpen = !sidebar?.classList.contains('mobile-open');
                sidebar?.classList.toggle('mobile-open', willOpen);
                mobileSidebarBackdrop?.classList.toggle('mobile-open', willOpen);
                document.body.classList.toggle('mobile-sidebar-open', willOpen);
                mobileNavToggle.setAttribute('aria-expanded', String(willOpen));
                mobileNavToggle.textContent = willOpen ? 'Close' : '☰ Docs';
            });
            mobileSidebarBackdrop?.addEventListener('click', closeMobileSidebar);
            sidebar?.querySelectorAll('a').forEach((link) => {
                link.addEventListener('click', closeMobileSidebar);
            });
            document.addEventListener('keydown', (event) => {
                if (event.key === 'Escape') closeMobileSidebar();
            });

            if (searchInput) {
                searchInput.addEventListener('input', (event) => {
                    const term = event.target.value.trim().toLowerCase();
                    let hasResults = false;

                    categories.forEach(cat => {
                        cat.style.display = term ? 'none' : 'block';
                    });
                    sectionHeaders.forEach(header => {
                        header.style.display = term ? 'none' : 'block';
                    });

                    sidebarItems.forEach(item => {
                        const link = item.querySelector('a');
                        if (!link) {
                            return;
                        }
                        const matches = term === '' || link.textContent.toLowerCase().includes(term);
                        if (matches) {
                            item.classList.remove('hidden');
                            hasResults = true;

                            if (term) {
                                let prev = item.previousElementSibling;
                                while (prev) {
                                    if (prev.classList && prev.classList.contains('category')) {
                                        prev.style.display = 'block';
                                        break;
                                    }
                                    prev = prev.previousElementSibling;
                                }
                            }
                        } else {
                            item.classList.add('hidden');
                        }
                    });

                    if (noResults) {
                        noResults.style.display = hasResults ? 'none' : 'block';
                    }
                });
            }

            getClient({ background: true }).catch((error) => {
                const consoleMessage = error?.message || error;
                console.error('Evo SDK docs client failed to initialize:', consoleMessage);
            });

            setupTestRunnerShortcut();
        });

        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/service-worker-simple.js').catch((error) => {
                console.warn('Service worker registration failed:', error);
            });
        }
    """
    return textwrap.dedent(script).strip()


def split_package_level_defs(query_defs: dict) -> tuple[dict, dict]:
    """Split package-level namespace categories (wallet) out of the query
    definitions so they can be rendered as their own top-level docs section
    instead of trailing the platform queries."""
    platform = {key: value for key, value in query_defs.items() if key not in PACKAGE_LEVEL_NAMESPACES}
    package_level = {key: value for key, value in query_defs.items() if key in PACKAGE_LEVEL_NAMESPACES}
    return platform, package_level


def generate_docs_html(query_defs: dict, transition_defs: dict, type_metadata: dict) -> str:
    platform_query_defs, wallet_defs = split_package_level_defs(query_defs)
    # Deliberately NOT `item.get('sdk_example') or …` (unlike the AI
    # reference): docs.html examples are runnable function bodies executed via
    # `new Function(...)` by the page's Run button, so they must not contain
    # import statements — sdk_example snippets are standalone modules that do.
    # Runnable variants live in evo_example_for_query; keep the two in sync
    # when editing either.
    runnable_example = lambda key, item: evo_example_for_query(key, item.get('inputs', []))
    query_sections = collect_sections(platform_query_defs, 'queries', runnable_example)
    wallet_sections = collect_sections(wallet_defs, 'queries', runnable_example)
    transition_sections = collect_sections(
        transition_defs,
        'transitions',
        lambda key, item: item.get('sdk_example') or evo_example_for_transition(key)
    )

    sidebar_queries = build_sidebar_entries(query_sections, 'query')
    sidebar_wallet = build_sidebar_entries(wallet_sections, 'wallet')
    sidebar_transitions = build_sidebar_entries(transition_sections, 'transition')

    query_content = render_categories(query_sections, 'query', '// Evo SDK example', True) if query_sections else ''
    wallet_content = render_categories(wallet_sections, 'wallet', '// Evo SDK example', True) if wallet_sections else ''
    transition_content = render_categories(transition_sections, 'transition', '// Evo SDK example (requires keys/funding)', False) if transition_sections else ''

    # Wallet helpers render as their own top-level section below transitions.
    sidebar_wallet_block = ''
    wallet_section_block = ''
    if wallet_sections:
        sidebar_wallet_block = f'''
        <div class="section-header">Wallet Helpers</div>
        <ul>
{textwrap.indent(sidebar_wallet, '            ')}
        </ul>
'''
        wallet_section_block = f'''
        <h2 id="wallet-helpers"><a class="section-anchor" href="#wallet-helpers">Wallet Helpers</a></h2>
        <p class="description">Package-level helpers (<code>import {{ wallet }} from '@dashevo/evo-sdk'</code>) that run locally in the WebAssembly runtime — no SDK instance or platform connection required.</p>
{wallet_content}
'''

    docs_script = generate_docs_script()

    overview_block = f'''        <div class="category" id="overview">
            <h2>Overview</h2>
            <p>The Dash Platform Evo JS SDK exposes a modern JavaScript interface for interacting with platform data and submitting state transitions.\n            This documentation mirrors the legacy layout so you can quickly find queries and transitions while using the Evo SDK.</p>

            <h3>Key Concepts</h3>
            <ul>
                <li><strong>Queries</strong>: Read-only operations that fetch data from Dash Platform</li>
                <li><strong>State Transitions</strong>: Mutating operations that require properly authorized identities</li>
                <li><strong>Proofs</strong>: Many queries can return cryptographic proofs for verification</li>
                <li><strong>Credits</strong>: Platform fees are collected in credits; keep balances funded before submitting transitions</li>
                <li><strong>Default Limits</strong>: Optional limit arguments default to a maximum of 100 items unless specified</li>
            </ul>

            <p><strong>Tip:</strong> Examples below execute against Dash Platform Testnet via the Evo SDK client. Click "Run" to invoke any example.</p>

            <div style="background-color: #e3f2fd; padding: 15px; border-radius: 5px; margin-top: 15px;">
                <strong>Test Identity:</strong> Examples use the testnet identity <code style="background-color: #fff; padding: 2px 6px; border-radius: 3px;">{DEFAULT_TEST_IDENTITY}</code><br>
                This identity has activity on testnet and is safe to use for read-only demonstrations.
            </div>
        </div>'''

    html = f"""<!DOCTYPE html>
<html lang=\"en\">
<head>
    <meta charset=\"UTF-8\">
    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">
    <title>Dash Platform Evo JS SDK Documentation</title>
    <link rel=\"icon\" type=\"image/svg+xml\" href=\"https://media.dash.org/wp-content/uploads/blue-d.svg\">
    <link rel=\"alternate icon\" type=\"image/png\" href=\"https://media.dash.org/wp-content/uploads/blue-d-250.png\">
    <link rel=\"stylesheet\" href=\"docs.css\">
    <script type=\"module\">
{textwrap.indent(docs_script, '        ')}
    </script>
</head>
<body>
    <div id=\"preloader\">
        <div class=\"preloader-content\">
            <div class=\"preloader-text\" id=\"preloaderText\">Initializing Evo SDK...</div>
            <div class=\"preloader-progress\">
                <div class=\"progress-bar\">
                    <div class=\"progress-fill\" id=\"progressFill\"></div>
                </div>
                <div class=\"progress-percent\" id=\"progressPercent\">0%</div>
            </div>
        </div>
    </div>

    <button id=\"mobile-nav-toggle\" class=\"mobile-nav-toggle\" type=\"button\" aria-controls=\"docs-sidebar\" aria-expanded=\"false\">☰ Docs</button>
    <div id=\"mobile-sidebar-backdrop\" class=\"mobile-sidebar-backdrop\"></div>

    <div id=\"docs-sidebar\" class=\"sidebar\">
        <h2>Table of Contents</h2>
        <div class=\"search-container\">
            <input type=\"text\" id=\"sidebar-search\" class=\"search-input\" placeholder=\"Search queries and transitions...\">
        </div>
        <div id=\"no-results\" class=\"no-results\">No results found</div>
        <ul>
            <li><a href=\"#overview\">Overview</a></li>
        </ul>

        <div class=\"section-header\">Queries</div>
        <ul>
{textwrap.indent(sidebar_queries, '            ')}
        </ul>

        <div class=\"section-header state-transitions\">State Transitions</div>
        <ul>
{textwrap.indent(sidebar_transitions, '            ')}
        </ul>
{sidebar_wallet_block}    </div>

    <div class=\"main-content\">
        <nav class=\"nav\">
            <ul>
                <li><a href=\"index.html\">← Back to SDK</a></li>
                <li><a href=\"playground.html\">Playground</a></li>
                <li><a href=\"AI_REFERENCE.md\">AI Reference</a></li>
                <li><a href=\"https://github.com/dashpay/evo-sdk-website\" target=\"_blank\">GitHub</a></li>
            </ul>
        </nav>

        <h1>Dash Platform Evo JS SDK Documentation</h1>
        <p class="description">Return types generated from <code>{safe_value(type_metadata['sdk']['name'])}@{safe_value(type_metadata['sdk']['version'])}</code> published declarations. <a href="TYPE_REFERENCE.html">Return type declarations</a>.</p>

{overview_block}

        <h2 id=\"queries\"><a class=\"section-anchor\" href=\"#queries\">Queries</a></h2>
{query_content}

        <h2 id=\"state-transitions\"><a class=\"section-anchor\" href=\"#state-transitions\">State Transitions</a></h2>
        <p class=\"description\">Evo SDK state transitions accept constructed payload objects plus the appropriate public key and signer object. Build an <code>IdentitySigner</code> with <code>addKeyFromWif</code>; do not pass a WIF string directly in a transition call. Identity creation and asset-lock top ups instead take typed <code>AssetLockProof</code> and <code>PrivateKey</code> objects.</p>
{transition_content}
{wallet_section_block}    </div>
</body>
</html>
"""
    return html


def format_ai_example_block(code: str | None, item_key: str) -> str:
    snippet = (code or '').replace('\\n', '\n').strip()
    if not snippet:
        return f"// Example currently unavailable for `{item_key}`"

    raw_lines = snippet.split('\n')
    processed = [line.replace('client', 'sdk') for line in raw_lines]

    first_index = 0
    while first_index < len(processed) and processed[first_index].strip().startswith('//'):
        first_index += 1

    if first_index >= len(processed):
        result_only = '\n'.join(processed).rstrip()
        if not result_only.endswith(';'):
            result_only += ';'
        return result_only

    first_line = processed[first_index]
    stripped = first_line.lstrip()
    indent = first_line[: len(first_line) - len(stripped)]

    # Multi-statement operation examples begin with imports/declarations and already
    # contain their final SDK call. Only expression-style examples need a result binding.
    already_has_declaration = (
        stripped.startswith('import ') or
        stripped.startswith('export ') or
        stripped.startswith('const ') or
        stripped.startswith('let ') or
        stripped.startswith('var ') or
        'const result' in snippet
    )

    if not already_has_declaration:
        if stripped.startswith('return '):
            stripped = stripped[len('return ') :].lstrip()
        processed[first_index] = f"{indent}const result = {stripped}"

    joined = '\n'.join(processed).rstrip()
    if not joined.endswith(';'):
        joined += ';'
    return joined


def generate_ai_reference_md(query_defs: dict, transition_defs: dict, type_metadata: dict) -> str:
    platform_query_defs, wallet_defs = split_package_level_defs(query_defs)
    identity_sample = TESTNET_TEST_DATA['identity_id']
    contract_sample = TESTNET_TEST_DATA['data_contract_id']

    lines: List[str] = [
        '# Evo SDK - AI Reference',
        '',
        f"Return types: generated from `{type_metadata['sdk']['name']}@{type_metadata['sdk']['version']}` published declarations under `{type_metadata['sdk']['declarationRoot']}/`. See [named return type declarations](TYPE_REFERENCE.md).",
        '',
        '## Overview',
        'The Evo SDK is a thin TypeScript wrapper around the Dash Platform WASM runtime. '
        'It exposes ergonomic namespaces (identities, documents, contracts, tokens, and more) '
        'optimized for automation and AI-assisted workflows.',
        '',
        '## Quick Setup',
        '```javascript',
        "import { EvoSDK, IdentitySigner } from '@dashevo/evo-sdk';",
        '',
        '// Create a trusted testnet client and connect',
        'const sdk = EvoSDK.testnetTrusted();',
        'await sdk.connect();',
        '',
        "// Optional: customize connection or enable proofs",
        "// const sdk = new EvoSDK({ network: 'testnet', trusted: true, proofs: true });",
        '```',
        '',
        '## Authentication',
        'Evo SDK state transitions accept typed payload objects and signer objects. Fetch the '
        'identity, select the public key that matches your private key, and keep production keys '
        'out of source control:',
        '```javascript',
        f"const identityId = '{identity_sample}';",
        "const privateKeyWif = 'L1ExamplePrivateKeyWifGoesHere';",
        'const keyId = 2;',
        '',
        'const identity = await sdk.identities.fetch(identityId);',
        "if (!identity) throw new Error('Identity not found');",
        'const identityKey = identity.getPublicKeyById(keyId);',
        "if (!identityKey) throw new Error('Identity key not found');",
        '',
        'const signer = new IdentitySigner();',
        'signer.addKeyFromWif(privateKeyWif);',
        '```',
        '',
        '## Query Operations',
        '',
        '### Pattern',
        'All queries follow this pattern:',
        '```javascript',
        'const result = await sdk.<namespace>.<method>(params);',
        '```',
        '',
        '### Available Queries',
    ]

    def append_param_section(target: List[str], params: List[dict]) -> None:
        if not params:
            target.append('No parameters required.')
            target.append('')
            return

        target.append('Parameters:')
        for param in params:
            name = param.get('name', 'unknown')
            param_type = param.get('type', 'unknown')
            required = 'optional' if param.get('optional') else 'required'
            target.append(f"- `{name}`: `{param_type}` ({required})")
            if param.get('description'):
                target.append(f"  - {param['description']}")
            references = render_type_links_markdown(param.get('references', []))
            if references:
                target.append(references)
            for prop in param.get('properties') or []:
                prop_required = 'optional' if prop.get('optional') else 'required'
                target.append(f"  - `{prop['name']}`: `{prop['type']}` ({prop_required})")
                if prop.get('description'):
                    target.append(f"    - {prop['description']}")
                prop_links = render_type_links_markdown(prop.get('references', []))
                if prop_links:
                    target.append(f"  {prop_links.strip()}")

            target.append('')

    def append_query_sections(definitions: dict) -> None:
        for cat_key, category in definitions.items():
            queries = category.get('queries') or {}
            if not queries:
                continue

            lines.append(f"#### {category.get('label', cat_key)}")
            lines.append('')
            if category.get('description'):
                lines.append(f"*{category['description']}*")
                lines.append('')

            for query_key, query in queries.items():
                label = query.get('label', query_key)
                description = query.get('description', 'No description available')
                example_code = query.get('sdk_example') or evo_example_for_query(query_key, query.get('inputs', []))

                # Use sdk_method field from api-definitions.json if available, otherwise fall back to query_key
                sdk_method = query.get('sdk_method', query_key)

                lines.append(f"**{label}** - `{sdk_method}`")
                lines.append(f"*{description}*")
                lines.append('')
                if query.get('disabled'):
                    lines.append(f"**Disabled:** {query['disabled']}")
                    lines.append('')
                lines.append(f"Signature: `{query['_sdk_signature']}`")
                lines.append('')

                append_param_section(lines, query.get('_sdk_parameters', []))

                lines.append('Returns:')
                lines.append('')
                lines.append(f"- `{query['_return_type']}`")
                type_links = render_type_links_markdown(query.get('_return_references', []))
                if type_links:
                    lines.append(type_links)
                lines.append('')

                lines.append('Example:')
                lines.append('```javascript')
                lines.append(format_ai_example_block(example_code, query_key))
                lines.append('```')
                lines.append('')

    append_query_sections(platform_query_defs)

    lines.extend([
        '## State Transition Operations',
        '',
        '### Pattern',
        'State transition signatures and option objects below are generated from the installed SDK declarations. '
        'Example variables such as identities, keys, signers, and contracts are prerequisites prepared by the caller:',
        '```javascript',
        'const result = await sdk.<namespace>.<transition>(options);',
        '```',
        '',
        '### Available State Transitions',
    ])

    for cat_key, category in transition_defs.items():
        transitions = category.get('transitions') or {}
        if not transitions:
            continue

        lines.append(f"#### {category.get('label', cat_key)}")
        lines.append('')

        for transition_key, transition in transitions.items():
            label = transition.get('label', transition_key)
            description = transition.get('description', 'No description available')
            example_code = transition.get('sdk_example') or evo_example_for_transition(transition_key)
            # Use sdk_method field from api-definitions.json if available, otherwise fall back to transition_key
            sdk_method = transition.get('sdk_method', transition_key)

            lines.append(f"**{label}** - `{sdk_method}`")
            lines.append(f"*{description}*")
            lines.append('')
            if transition.get('disabled'):
                lines.append(f"**Disabled:** {transition['disabled']}")
                lines.append('')
            lines.append(f"Signature: `{transition['_sdk_signature']}`")
            lines.append('')

            append_param_section(lines, transition.get('_sdk_parameters', []))

            lines.append('Returns:')
            lines.append('')
            lines.append(f"- `{transition['_return_type']}`")
            type_links = render_type_links_markdown(transition.get('_return_references', []))
            if type_links:
                lines.append(type_links)
            lines.append('')

            lines.append('Example:')
            lines.append('```javascript')
            lines.append(format_ai_example_block(example_code, transition_key))
            lines.append('```')
            lines.append('')

    if wallet_defs:
        lines.extend([
            '## Wallet Helpers',
            '',
            '### Pattern',
            'The `wallet` namespace is a package-level export, called without an SDK instance '
            'or platform connection — it runs locally in the WebAssembly runtime:',
            '```javascript',
            "import { wallet } from '@dashevo/evo-sdk';",
            'const result = await wallet.<method>(params);',
            '```',
            '',
            '### Available Wallet Helpers',
        ])
        append_query_sections(wallet_defs)

    lines.extend([
        '## Common Patterns',
        '',
        '### Error Handling',
        '```javascript',
        'try {',
        f"    const identity = await sdk.identities.fetch('{identity_sample}');",
        '    console.log(identity);',
        '} catch (error) {',
        '    console.error(\'Query failed:\', error);',
        '}',
        '```',
        '',
        '### Working with Proofs',
        '```javascript',
        "const sdk = new EvoSDK({ network: 'testnet', trusted: true, proofs: true });",
        'await sdk.connect();',
        '',
        f"const identityWithProof = await sdk.identities.fetchWithProof('{identity_sample}');",
        '```',
        '',
        '### Document Queries with Where/OrderBy',
        '```javascript',
        'const whereClause = JSON.stringify([',
        '    ["normalizedParentDomainName", "==", "dash"],',
        '    ["normalizedLabel", "startsWith", "alice"]',
        ']);',
        '',
        'const orderBy = JSON.stringify([',
        '    ["normalizedLabel", "asc"]',
        ']);',
        '',
        'const documents = await sdk.documents.query({',
        f"    contractId: '{contract_sample}',",
        '    type: "domain",',
        '    where: whereClause,',
        '    orderBy,',
        '    limit: 10',
        '});',
        '```',
        '',
        '### Batch Operations',
        '```javascript',
        'const identityIds = [',
        f"    '{identity_sample}',",
        "    'H72iEt2zG4MEyoh3ZzCEMkYbDWqx1GvK1xHmpM8qH1yL'",
        '];',
        '',
        'const balances = await sdk.identities.balances(identityIds);',
        '```',
        '',
        '## Important Notes',
        '',
        '1. **Network configuration**: Use `EvoSDK.testnetTrusted()` for a ready-to-use testnet client. '
        'When mainnet is available, switch to `EvoSDK.mainnetTrusted()` or instantiate `new EvoSDK({ network: \"mainnet\" })`.',
        '2. **Identity format**: Identity identifiers are Base58-encoded strings. Signing keys are provided as WIF strings.',
        '3. **Credits**: All platform fees are charged in credits (1000 credits = 1 satoshi equivalent). Ensure identities maintain sufficient balance.',
        '4. **Nonces**: Evo SDK facades manage nonces automatically when you submit transitions. Use `sdk.identities.nonce(...)` for manual workflows.',
        '5. **Proofs**: Pass `proofs: true` when constructing `EvoSDK` to validate GroveDB proofs and prefer `*WithProof` helpers.',
        '',
        '## Troubleshooting',
        '',
        '- **Connection errors**: Verify `await sdk.connect()` completes and that your network/trusted options match the target platform.',
        '- **Invalid parameters**: Check that required fields are present and types align with the documented parameter metadata.',
        '- **Authentication failures**: Confirm private keys are correct, funded, and permitted to sign the requested transition.',
        '- **Query errors**: Ensure contract IDs, document types, and field names exist on the network you are querying.',
    ])

    return '\n'.join(lines) + '\n'


def generate_version_info() -> dict:
    """Generate version information for the website."""
    version_info = {}

    # Get SDK version from package.json
    sdk_package_path = NODE_MODULES_DIR / '@dashevo' / 'evo-sdk' / 'package.json'
    if sdk_package_path.exists():
        with open(sdk_package_path, 'r', encoding='utf-8') as f:
            sdk_package = json.load(f)
            version_info['sdkVersion'] = sdk_package.get('version', 'unknown')
    else:
        version_info['sdkVersion'] = 'unknown'

    # Get git commit hash
    try:
        commit_hash = subprocess.run(
            ['git', 'rev-parse', '--short', 'HEAD'],
            capture_output=True, text=True, cwd=REPO_ROOT
        ).stdout.strip()
        version_info['commitHash'] = commit_hash
    except Exception as e:
        print(f'Warning: Could not get git information: {e}')
        version_info['commitHash'] = 'unknown'

    # Add build timestamp
    version_info['buildTime'] = datetime.now(timezone.utc).isoformat()

    return version_info


def main() -> None:
    global TRANSITION_OPERATION_EXAMPLES
    api_file = PUBLIC_DIR / 'api-definitions.json'
    if not api_file.exists():
        raise SystemExit(f'api-definitions.json not found at {api_file}')

    # Transition modules import the browser SDK bundle through sdk-types.js, so
    # prepare public/dist before rendering examples on a clean checkout.
    public_dist = PUBLIC_DIR / 'dist'
    if copy_node_modules_dist('@dashevo/evo-sdk', public_dist):
        print('Copied Evo SDK dist from node_modules into public/dist')
        rewrite_wasm_wrapper(public_dist / 'wasm.js')
    else:
        raise SystemExit('Evo SDK dist not found; install dependencies before generating documentation.')

    queries, transitions = load_api_definitions(api_file)
    TRANSITION_OPERATION_EXAMPLES = load_transition_operation_examples()
    type_metadata = load_sdk_type_metadata(api_file)
    attach_sdk_metadata(queries, transitions, type_metadata)

    (PUBLIC_DIR / 'sdk-operation-catalog.json').write_text(
        json.dumps(type_metadata, indent=2) + '\n', encoding='utf-8'
    )

    docs_html = generate_docs_html(queries, transitions, type_metadata)
    (PUBLIC_DIR / 'docs.html').write_text(docs_html, encoding='utf-8')

    ai_md = generate_ai_reference_md(queries, transitions, type_metadata)
    (PUBLIC_DIR / 'AI_REFERENCE.md').write_text(ai_md, encoding='utf-8')

    type_reference_md = generate_type_reference_md(type_metadata)
    (PUBLIC_DIR / 'TYPE_REFERENCE.md').write_text(type_reference_md, encoding='utf-8')

    type_reference_html = generate_type_reference_html(type_metadata)
    (PUBLIC_DIR / 'TYPE_REFERENCE.html').write_text(type_reference_html, encoding='utf-8')

    # Generate version info
    version_info = generate_version_info()
    (PUBLIC_DIR / 'version-info.json').write_text(json.dumps(version_info, indent=2), encoding='utf-8')
    print(f'Generated version info: SDK {version_info["sdkVersion"]}, commit {version_info["commitHash"]}')

    generated_files = ['docs.html', 'AI_REFERENCE.md', 'TYPE_REFERENCE.md', 'TYPE_REFERENCE.html', 'sdk-operation-catalog.json']
    manifest = {
        'generated_at': datetime.now(timezone.utc).isoformat(),
        'source_api': 'api-definitions.json',
        'operation_catalog': {'file': 'sdk-operation-catalog.json', 'schema_version': type_metadata['schemaVersion']},
        'sdk_types': type_metadata['sdk'],
        'documented_operations': len(type_metadata['operations']),
        'resolved_sdk_methods': len(type_metadata['methods']),
        'files': generated_files + ['version-info.json'],
        'content_sha256': {
            name: hashlib.sha256((PUBLIC_DIR / name).read_bytes()).hexdigest()
            for name in generated_files
        },
    }
    (PUBLIC_DIR / 'docs_manifest.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
    print('Generated: docs.html, AI_REFERENCE.md, TYPE_REFERENCE.md, TYPE_REFERENCE.html, sdk-operation-catalog.json, docs_manifest.json, version-info.json')


if __name__ == '__main__':
    main()
