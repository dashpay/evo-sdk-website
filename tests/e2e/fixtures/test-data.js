/**
 * Test data extracted from existing WASM SDK test parameters
 * Based on update_inputs.py and existing test files
 */

// Load environment variables for sensitive test data
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const testData = {
  // Known testnet identity IDs for testing (from WASM SDK docs and tests)
  identityIds: {
    testnet: [
      "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk",  // Used in docs.html and multiple test files
      "5RG84o6KsTaZudDqS8ytbaRB8QP4YYQ2uwzb6Hj8cfjX"   // Used in docs.html
    ],
    mainnet: [
      // Add mainnet IDs when available
    ]
  },

  // Data contract IDs (from WASM SDK files and update_inputs.py)
  dataContracts: {
    testnet: {
      dpns: "GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec",  // Used in index.html as DPNS_CONTRACT_ID
      dashpay: "ALybvzfcCwMs7sinDwmtumw17NneuW7RgFtFHgjKmF3A",
      sample: "HLY575cNazmc5824FxqaEMEBuzFeE4a98GDRNKbyJqCM",
      tokenPricing: "H7FRpZJqZK933r9CzZMsCuf1BM34NT5P2wSJyjDkprqy",  // Used in test-token-pricing-complete.html
      tokenContract: "EETVvWgohFDKtbB3ejEzBcDRMNYkc9TtgXY6y8hzP3Ta", // Used in update_inputs.py
      postCreate: "9nzpvjVSStUrhkEs3eNHw2JYpcNoLh1MjmqW45QiyjSa"      // Used in test_post_create.html
    },
    mainnet: {
      // Add mainnet contract IDs when available
    }
  },

  // Public key hashes for testing
  publicKeyHashes: {
    testnet: [
      "b7e904ce25ed97594e72f7af0e66f298031c1754",
      "518038dc858461bcee90478fd994bba8057b7531"
    ]
  },

  // Token IDs for testing
  tokenIds: {
    testnet: [
      "Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv",
      "HEv1AYWQfwCffXQgmuzmzyzUo9untRTmVr67n4e4PSWa", // Used in docs.html (last claim)
      "4tyvbA2ZGFLvjXLnJRCacSoMbFfpmBwGRrAZsVwnfYri", // Identity 5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk frozen
    ]
  },

  // ProTx hashes for epoch testing
  proTxHashes: {
    testnet: [
      "143dcd6a6b7684fde01e88a10e5d65de9a29244c5ecd586d14a342657025f113"
    ]
  },

  // Document IDs
  documentIds: {
    testnet: {
      dpnsDomain: "7NYmEKQsYtniQRUmxwdPGeVcirMoPh5ZPyAKz8BWFy3r"
    }
  },

  // Specialized balance IDs
  specializedBalanceIds: {
    testnet: [
      "AzaU7zqCT7X1kxh8yWxkT9PxAgNqWDu4Gz13emwcRyAT"
    ]
  },

  // Query test parameters organized by category
  queryParameters: {
    identity: {
      getIdentity: {
        testnet: [
          { id: "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk" },
          { id: "4Aaj6bQz3jx1DdPvRewRzGX2m1nwWUR43WCyrcExEFXp" }
        ]
      },
      getIdentityKeys: {
        testnet: [
          {
            identityId: "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk",
            requestType: "all"
          },
          {
            identityId: "5RG84o6KsTaZudDqS8ytbaRB8QP4YYQ2uwzb6Hj8cfjX",
            requestType: "specific",
            specificKeyIds: ["1", "2"]
          }
        ]
      },
      getIdentityBalance: {
        testnet: [
          { identityId: "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk" }
        ]
      },
      getIdentityByPublicKeyHash: {
        testnet: [
          { publicKeyHash: "b7e904ce25ed97594e72f7af0e66f298031c1754" }
        ]
      },
      getIdentitiesContractKeys: {
        testnet: [
          {
            identityIds: [
              "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk",
              "5RG84o6KsTaZudDqS8ytbaRB8QP4YYQ2uwzb6Hj8cfjX"
            ],
            contractId: "GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec",
            purposes: ["0", "3"] // Authentication and Transfer
          }
        ]
      },
      getIdentityNonce: {
        testnet: [
          { identityId: "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk" }
        ]
      },
      getIdentityContractNonce: {
        testnet: [
          {
            identityId: "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk",
            contractId: "GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec"
          }
        ]
      },
      getIdentitiesBalances: {
        testnet: [
          {
            identityIds: [
              "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk",
              "5RG84o6KsTaZudDqS8ytbaRB8QP4YYQ2uwzb6Hj8cfjX"
            ]
          }
        ]
      },
      getIdentityBalanceAndRevision: {
        testnet: [
          { identityId: "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk" }
        ]
      },
      getIdentityByNonUniquePublicKeyHash: {
        testnet: [
          { publicKeyHash: "518038dc858461bcee90478fd994bba8057b7531" }
        ]
      },
      getIdentityTokenBalances: {
        testnet: [
          {
            identityId: "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk",
            tokenIds: [
              "Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv",
              "HEv1AYWQfwCffXQgmuzmzyzUo9untRTmVr67n4e4PSWa"
            ]
          }
        ]
      },
      getIdentitiesTokenBalances: {
        testnet: [
          {
            identityIds: [
              "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk",
              "5RG84o6KsTaZudDqS8ytbaRB8QP4YYQ2uwzb6Hj8cfjX"
            ],
            tokenId: "Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv"
          }
        ]
      },
      getIdentityTokenInfos: {
        testnet: [
          {
            identityId: "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk",
            tokenIds: [
              "Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv",
              "4tyvbA2ZGFLvjXLnJRCacSoMbFfpmBwGRrAZsVwnfYri"
            ]
          }
        ]
      },
      getIdentitiesTokenInfos: {
        testnet: [
          {
            identityIds: [
              "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk",
              "5RG84o6KsTaZudDqS8ytbaRB8QP4YYQ2uwzb6Hj8cfjX"
            ],
            tokenId: "4tyvbA2ZGFLvjXLnJRCacSoMbFfpmBwGRrAZsVwnfYri"
          }
        ]
      },
      getIdentityUnproved: {
        testnet: [
          { id: "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk" }
        ]
      },
      // Key 6 of this identity has a spending budget (testnet QA data)
      getIdentityKeysRemainingBudgets: {
        testnet: [
          {
            identityId: "2esYu1iWUUyF9cCidBBWDUYqpLBsw5afyJUKjATjLGkf",
            keyIds: [6]
          }
        ]
      }
    },

    dataContract: {
      getDataContract: {
        testnet: [
          { id: "GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec" },
          { id: "ALybvzfcCwMs7sinDwmtumw17NneuW7RgFtFHgjKmF3A" }
        ]
      },
      getDataContracts: {
        testnet: [
          {
            ids: [
              "GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec",
              "ALybvzfcCwMs7sinDwmtumw17NneuW7RgFtFHgjKmF3A"
            ]
          }
        ]
      },
      getDataContractHistory: {
        testnet: [
          {
            dataContractId: "HLY575cNazmc5824FxqaEMEBuzFeE4a98GDRNKbyJqCM",
            limit: 10,
            startAtMs: 0
          }
        ]
      },
      getDataContractsByRange: {
        testnet: [
          {
            limit: 3,
            idsOnly: true
          }
        ]
      },
      // DPNS and DashPay exist; EETVvW... is not a deployed contract, so it
      // must come back as null rather than being dropped from the result.
      getDataContractsLatestVersions: {
        testnet: [
          {
            contractIds: [
              "GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec",
              "ALybvzfcCwMs7sinDwmtumw17NneuW7RgFtFHgjKmF3A",
              "EETVvWgohFDKtbB3ejEzBcDRMNYkc9TtgXY6y8hzP3Ta"
            ]
          }
        ]
      }
    },

    document: {
      getDocuments: {
        testnet: [
          {
            dataContractId: "GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec",
            documentTypeName: "domain",
            limit: 10,
            where: '[["normalizedParentDomainName", "==", "dash"], ["normalizedLabel", "startsWith", "test"]]',
            orderBy: '[["normalizedLabel", "asc"]]'
          }
        ]
      },
      getDocument: {
        testnet: [
          {
            dataContractId: "GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec",
            documentTypeName: "domain",
            documentId: "7NYmEKQsYtniQRUmxwdPGeVcirMoPh5ZPyAKz8BWFy3r"
          }
        ]
      },
      // DashRate demo contract: review type has countable indices on
      // [resourceId] and [resourceId, rating] plus documentsKeepHistory.
      getDocumentCount: {
        testnet: [
          {
            dataContractId: "BdgTqaTAPYMyhp1WdeWdcvYSgoD7AuJ7tVCaCSXyQgyP",
            documentTypeName: "review",
            where: '[["resourceId", "==", "identities-names"]]',
            orderBy: '[["resourceId", "asc"]]'
          }
        ]
      },
      // sum/average require an index declaring `summable` for the property;
      // no known testnet contract has one (see dashpay/platform#3960), so the
      // spec skips these until such a contract exists.
      getDocumentSum: {
        testnet: [
          {
            dataContractId: "BdgTqaTAPYMyhp1WdeWdcvYSgoD7AuJ7tVCaCSXyQgyP",
            documentTypeName: "review",
            where: '[["resourceId", "==", "identities-names"]]',
            orderBy: '[["resourceId", "asc"]]',
            sumProperty: "rating"
          }
        ]
      },
      getDocumentAverage: {
        testnet: [
          {
            dataContractId: "BdgTqaTAPYMyhp1WdeWdcvYSgoD7AuJ7tVCaCSXyQgyP",
            documentTypeName: "review",
            where: '[["resourceId", "==", "identities-names"]]',
            orderBy: '[["resourceId", "asc"]]',
            averageProperty: "rating"
          }
        ]
      },
      getDocumentHistory: {
        testnet: [
          {
            dataContractId: "BdgTqaTAPYMyhp1WdeWdcvYSgoD7AuJ7tVCaCSXyQgyP",
            documentTypeName: "review",
            documentId: "2kWsepFc3PoHEee97xpJQTfbXtaDU9RHB4KdH52wk8f4",
            limit: 5
          }
        ]
      },
      // Yappr-style contract: indexOnly "like" documents reference "post"
      // documents through postId (testnet QA data).
      getDocumentsRanked: {
        testnet: [
          {
            dataContractId: "5Kucw9g9TsiSRXbns2mPumXKVkYW7jwVrTdjFuFhMEwU",
            documentTypeName: "like",
            groupBy: "postId",
            aggregateType: "count",
            limit: 3,
            direction: "desc"
          }
        ]
      },
      getDocumentsHaving: {
        testnet: [
          {
            dataContractId: "5Kucw9g9TsiSRXbns2mPumXKVkYW7jwVrTdjFuFhMEwU",
            documentTypeName: "like",
            groupBy: "postId",
            aggregateType: "count",
            havingOperator: ">=",
            havingValue: "2",
            limit: 10,
            direction: "desc"
          }
        ]
      },
      getDocumentsChained: {
        testnet: [
          {
            dataContractId: "5Kucw9g9TsiSRXbns2mPumXKVkYW7jwVrTdjFuFhMEwU",
            innerDocumentType: "like",
            where: '[["postId", "==", "2jwhLDsxpLFUCAAHhFYY6bWNLu5wvMB9cEwMRnpYtCGU"]]',
            innerLimit: 5,
            joinProperty: "postId",
            outerDocumentType: "post"
          }
        ]
      },
      getDocumentsComposite: {
        testnet: [
          {
            dataContractId: "5Kucw9g9TsiSRXbns2mPumXKVkYW7jwVrTdjFuFhMEwU",
            documentType: "post",
            where: '[["live", "==", 1], ["mod", "==", null], ["$ownerId", "==", "4VPNH3S1rpCryznciAPJgFYVhcx6YiTKqSPxvos9iris"]]',
            orderBy: '[["$createdAt", "desc"]]',
            limit: 3,
            subQueries: '[{"documentType": "like", "kind": "counts", "bind": {"sourceProperty": "$id", "field": "postId"}}]'
          }
        ]
      }
    },

    system: {
      getStatus: {
        testnet: [{}] // No parameters needed
      },
      getTotalCreditsInPlatform: {
        testnet: [{}]
      },
      getCurrentQuorumsInfo: {
        testnet: [{}] // No parameters needed
      },
      getPrefundedSpecializedBalance: {
        testnet: [
          { identityId: "AzaU7zqCT7X1kxh8yWxkT9PxAgNqWDu4Gz13emwcRyAT" }
        ]
      },
      getPathElements: {
        testnet: [
          {
            // Query total system credits from Misc tree (104) with key "D"
            path: ["104"],
            keys: ["D"]
          }
        ]
      }
    },

    protocol: {
      getProtocolVersionUpgradeState: {
        testnet: [{}] // No parameters needed
      },
      getProtocolVersionUpgradeVoteStatus: {
        testnet: [
          {
            startProTxHash: "143dcd6a6b7684fde01e88a10e5d65de9a29244c5ecd586d14a342657025f113",
            count: 100
          }
        ]
      }
    },

    epoch: {
      getCurrentEpoch: {
        testnet: [{}]
      },
      getEpochsInfo: {
        testnet: [
          {
            startEpoch: 1000,
            count: 100,
            ascending: true
          }
        ]
      },
      getFinalizedEpochInfos: {
        testnet: [
          {
            startEpoch: 8635,
            count: 5,
            ascending: true
          }
        ]
      },
      getEvonodesProposedEpochBlocksByIds: {
        testnet: [
          {
            epoch: 8635,
            ids: ["143dcd6a6b7684fde01e88a10e5d65de9a29244c5ecd586d14a342657025f113"]
          }
        ]
      },
      getEvonodesProposedEpochBlocksByRange: {
        testnet: [
          {
            epoch: 8635,
            limit: 10,
            startAfter: "143dcd6a6b7684fde01e88a10e5d65de9a29244c5ecd586d14a342657025f113",
            orderAscending: true
          }
        ]
      }
    },

    dpns: {
      getDpnsUsername: {
        testnet: [
          {
            identityId: "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk"
          }
        ]
      },
      getDpnsUsernames: {
        testnet: [
          {
            identityId: "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk",
            limit: 10
          },
          {
            identityId: "5RG84o6KsTaZudDqS8ytbaRB8QP4YYQ2uwzb6Hj8cfjX",
            limit: 5
          }
        ]
      },
      getDpnsUsernameByName: {
        testnet: [
          { username: "therea1s11mshaddy5.dash" }
        ]
      },
      dpnsResolve: {
        testnet: [
          { name: "therea1s11mshaddy5" },
          { name: "alice.dash" },
          { name: "test-name" }
        ]
      },
      dpnsCheckAvailability: {
        testnet: [
          { label: "alice" },
          { label: "test-username" },
          { label: "available-name" }
        ]
      },
      dpnsConvertToHomographSafe: {
        testnet: [
          { name: "ąlice" },
          { name: "tëst" },
          { name: "ñame" }
        ]
      },
      dpnsIsValidUsername: {
        testnet: [
          { label: "alice" },
          { label: "test123" },
          { label: "valid-name" },
          { label: "a" }, // Edge case: single character
          { label: "invalid space" } // Edge case: invalid format
        ]
      },
      dpnsIsContestedUsername: {
        testnet: [
          { label: "alice" },
          { label: "contested" },
          { label: "available" }
        ]
      },
      dpnsSearch: {
        testnet: [
          {
            prefix: "the",
            limit: 10
          },
          {
            prefix: "test",
            limit: 5
          }
        ]
      },
      // A deleted (tombstoned) DPNS name (testnet QA data)
      dpnsIsNameTombstoned: {
        testnet: [
          { name: "qa-ka-t0mb-2611" }
        ]
      }
    },

    token: {
      getTokenStatuses: {
        testnet: [
          {
            tokenIds: ["Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv", "H7FRpZJqZK933r9CzZMsCuf1BM34NT5P2wSJyjDkprqy"]
          }
        ]
      },
      getTokenDirectPurchasePrices: {
        testnet: [
          {
            tokenIds: ["H7FRpZJqZK933r9CzZMsCuf1BM34NT5P2wSJyjDkprqy"]
          }
        ]
      },
      getTokenContractInfo: {
        testnet: [
          {
            contractId: "H7FRpZJqZK933r9CzZMsCuf1BM34NT5P2wSJyjDkprqy"
          }
        ]
      },
      getTokenPerpetualDistributionLastClaim: {
        testnet: [
          {
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            tokenId: "Bu2749WKcP5HFNm8v3k5kshRKDSVyfsJMqoWnXmK4q7h"
          }
        ]
      },
      getTokenTotalSupply: {
        testnet: [
          {
            tokenId: "Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv"
          }
        ]
      },
      getTokenBalancesForIdentity: {
        testnet: [
          {
            identityId: "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk",
            tokenIds: ["Hqyu8WcRwXCTwbNxdga4CN5gsVEGc67wng4TFzceyLUv"]
          }
        ]
      },
      getTokenPriceByContract: {
        testnet: [
          {
            // Using the same contract ID as in the UI placeholder
            contractId: "ALybvzfcCwMs7sinDwmtumw17NneuW7RgFtFHgjKmF3A",
            tokenPosition: 0
          }
        ]
      }
    },

    voting: {
      getContestedResources: {
        testnet: [
          {
            documentTypeName: "domain",
            dataContractId: "GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec",
            indexName: "parentNameAndLabel",
            limit: 10,
            orderAscending: true
          }
        ]
      },
      getContestedResourceVoteState: {
        testnet: [
          {
            dataContractId: "GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec",
            documentTypeName: "domain",
            indexName: "parentNameAndLabel",
            indexValues: ["dash", "alice"],
            resultType: "documentsAndVoteTally",
            includeLockedAndAbstaining: false,
            limit: 10,
            orderAscending: true
          }
        ]
      },
      getContestedResourceVotersForIdentity: {
        testnet: [
          {
            dataContractId: "GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec",
            documentTypeName: "domain",
            indexName: "parentNameAndLabel",
            indexValues: ["dash", "alice"],
            contestantId: "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk",
            limit: 10,
            orderAscending: true
          }
        ]
      },
      getContestedResourceIdentityVotes: {
        testnet: [
          {
            identityId: "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk",
            limit: 10,
            orderAscending: true
          }
        ]
      },
      getVotePollsByEndDate: {
        testnet: [
          {
            limit: 10,
            offset: 0,
            orderAscending: true
          }
        ]
      },
      // Poll of a finished yes/no decision proposal (stable result)
      getYesNoVotePollState: {
        testnet: [
          {
            votePoll: '{"$type":"yesNoVotePoll","purpose":{"$type":"decisionProposal","documentId":"EtVXH6bwz4ChrkAzo6VoQsUdGruLYkVuL2iPB4em91vW"},"supermajorityNumerator":60,"supermajorityDenominator":100,"minimumVotingPower":{"$type":"fractionOfTotal","numerator":10,"denominator":100,"rounding":"up"}}'
          }
        ]
      },
      // The fixture masternode has not voted in this finished poll, so the
      // result is empty; the query still runs (and verifies, in proof mode).
      getMasternodeYesNoVote: {
        testnet: [
          {
            proTxHash: "143dcd6a6b7684fde01e88a10e5d65de9a29244c5ecd586d14a342657025f113",
            votePoll: '{"$type":"yesNoVotePoll","purpose":{"$type":"decisionProposal","documentId":"EtVXH6bwz4ChrkAzo6VoQsUdGruLYkVuL2iPB4em91vW"},"supermajorityNumerator":60,"supermajorityDenominator":100,"minimumVotingPower":{"$type":"fractionOfTotal","numerator":10,"denominator":100,"rounding":"up"}}'
          }
        ]
      }
    },

    group: {
      getGroupInfo: {
        testnet: [
          {
            dataContractId: "49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N",
            groupContractPosition: 0
          }
        ]
      },
      getGroupInfos: {
        testnet: [
          {
            dataContractId: "49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N",
            count: 100
          }
        ]
      },
      getGroupActions: {
        testnet: [
          {
            dataContractId: "49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N",
            groupContractPosition: 0,
            status: "ACTIVE",
            count: 10
          }
        ]
      },
      getGroupActionSigners: {
        testnet: [
          {
            dataContractId: "49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N",
            groupContractPosition: 0,
            status: "ACTIVE",
            actionId: "6XJzL6Qb8Zhwxt4HFwh8NAn7q1u4dwdoUf8EmgzDudFZ"
          }
        ]
      },
      getGroupMembers: {
        testnet: [
          {
            dataContractId: "49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N",
            groupContractPosition: 0,
            count: 100
          }
        ]
      },
      getGroupsDataContracts: {
        testnet: [
          {
            dataContractIds: [
              "49PJEnNx7ReCitzkLdkDNr4s6RScGsnNexcdSZJ1ph5N",
              "GWRSAVFMjXx8HpQFaNJMqBV7MBgMK4br5UESsB4S31Ec"
            ]
          }
        ]
      },
      getIdentityGroups: {
        testnet: [
          {
            identityId: "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk",
            count: 100
          }
        ]
      }
    },

    address: {
      getPlatformAddress: {
        testnet: [
          {
            // Valid bech32m platform address (tdash prefix for testnet)
            address: "tdash1krt0z5hrcaphyuraxmk2h2ff8nyv5fmncsgf7evf"
          }
        ]
      },
      getPlatformAddresses: {
        testnet: [
          {
            // Valid bech32m platform addresses (tdash prefix for testnet)
            addresses: ["tdash1krt0z5hrcaphyuraxmk2h2ff8nyv5fmncsgf7evf"]
          }
        ]
      }
    },

    shielded: {
      getShieldedPoolState: {
        testnet: [{}] // No parameters needed
      },
      getShieldedEncryptedNotes: {
        testnet: [
          {
            startIndex: "0",
            count: 5
          }
        ]
      },
      getShieldedAnchors: {
        testnet: [{}]
      },
      getShieldedMostRecentAnchor: {
        testnet: [{}]
      },
      getShieldedNullifiers: {
        testnet: [
          {
            // Any well-formed 32-byte value works; unspent ones return isSpent: false
            nullifiers: ["0000000000000000000000000000000000000000000000000000000000000000"]
          }
        ]
      }
    },

    // Testnet QA fixtures for the SDK coverage reads. Moderation reads error
    // on the wrong kind of contract, so each one uses the contract that keeps
    // the data it asks for.
    contractGroups: {
      getContractGroupInfo: {
        testnet: [
          { contractGroupId: "9P6sbYpXKLsCGYCnQn1EifqXJtE9aeYeQq4mtUx18cHP" }
        ]
      },
      getContractGroupMembers: {
        testnet: [
          {
            contractGroupId: "9P6sbYpXKLsCGYCnQn1EifqXJtE9aeYeQq4mtUx18cHP",
            kind: "contracts",
            limit: 3
          }
        ]
      },
      getContractGroupsForContract: {
        testnet: [
          { contractId: "GE83PfonUhL6H4q7hBNABEnkrJvwLPcbutWFG4gfBzeH" }
        ]
      }
    },

    contractModeration: {
      // Appointed-moderation contract whose ban list holds 5T9NKr...
      getContractModerationStatus: {
        testnet: [
          {
            contractId: "xYdwEvUCcKiPfhZMpjvUptReYR34DDgGNP9Ti4AFtHq",
            identityId: "5T9NKrPoBWrEDgyGfSHqaqDSKeTkHMr3otusqaxGmbyP"
          }
        ]
      },
      getContractModerationEntries: {
        testnet: [
          {
            contractId: "xYdwEvUCcKiPfhZMpjvUptReYR34DDgGNP9Ti4AFtHq",
            list: "banlist",
            limit: 10
          }
        ]
      },
      // Elected-moderation contract with a removed post and a closed team action
      getContractDocumentRemovals: {
        testnet: [
          {
            contractId: "DUQpJN25coBYRiH9f1eX3BRKq4tdFEAijeuYjwVcF5HD",
            documentTypeName: "post",
            limit: 10
          }
        ]
      },
      getContractTeamActions: {
        testnet: [
          {
            contractId: "DUQpJN25coBYRiH9f1eX3BRKq4tdFEAijeuYjwVcF5HD",
            status: "closed",
            limit: 5
          }
        ]
      },
      getContractTeamActionSigners: {
        testnet: [
          {
            contractId: "DUQpJN25coBYRiH9f1eX3BRKq4tdFEAijeuYjwVcF5HD",
            status: "closed",
            actionId: "EQvrjC4rhCbjLnm6dVisYZQeLti31dC8Tu2ZfndZxgx6"
          }
        ]
      },
      // Elected-moderation contract with a seated charter
      getContractModerationActionCounts: {
        testnet: [
          { contractId: "2t8D4GKrixvbqCxRBLovAY8V64T4u4qgseTykM1pu7Pp" }
        ]
      },
      getContractFeePots: {
        testnet: [
          { contractId: "9Z5W23rzbMdwPBEn9e5pKKz6rmRVAkoCYDTWaqzLpWqS" }
        ]
      }
    },

    decisionProposals: {
      // Finished yes/no proposal (stable) and its owner
      getDecisionProposal: {
        testnet: [
          { proposalId: "EtVXH6bwz4ChrkAzo6VoQsUdGruLYkVuL2iPB4em91vW" }
        ]
      },
      getDecisionProposalsByEndDate: {
        testnet: [
          { limit: 10 }
        ]
      },
      getDecisionProposalsByOwner: {
        testnet: [
          {
            ownerId: "2esYu1iWUUyF9cCidBBWDUYqpLBsw5afyJUKjATjLGkf",
            limit: 10
          }
        ]
      },
      getDecisionProposals: {
        testnet: [
          { limit: 10 }
        ]
      },
      getDecisionProposalPollState: {
        testnet: [
          { proposalId: "EtVXH6bwz4ChrkAzo6VoQsUdGruLYkVuL2iPB4em91vW" }
        ]
      },
      // This masternode has not voted on the proposal: an empty result
      getDecisionProposalMasternodeVote: {
        testnet: [
          {
            proTxHash: "143dcd6a6b7684fde01e88a10e5d65de9a29244c5ecd586d14a342657025f113",
            proposalId: "EtVXH6bwz4ChrkAzo6VoQsUdGruLYkVuL2iPB4em91vW"
          }
        ]
      },
      // Finished multiple-choice proposal whose kept choice is BKNTZR...
      getMultipleChoiceProposal: {
        testnet: [
          { proposalId: "9TLMC1UoUWvC7kEYhDaGtwgXprQQffyx5Gqw654dfEVy" }
        ]
      },
      getMultipleChoiceProposalsByOwner: {
        testnet: [
          {
            ownerId: "HTaFBYvWRR7mMmBktgsAWsuwsZircUKJk75XrDXRV9aJ",
            limit: 10
          }
        ]
      },
      getMultipleChoiceProposals: {
        testnet: [
          { limit: 10 }
        ]
      },
      getMultipleChoiceProposalVotePoll: {
        testnet: [
          { proposalId: "9TLMC1UoUWvC7kEYhDaGtwgXprQQffyx5Gqw654dfEVy" }
        ]
      },
      getMultipleChoiceProposalVoteState: {
        testnet: [
          { proposalId: "9TLMC1UoUWvC7kEYhDaGtwgXprQQffyx5Gqw654dfEVy" }
        ]
      },
      getMultipleChoiceProposalKeptChoice: {
        testnet: [
          { proposalId: "9TLMC1UoUWvC7kEYhDaGtwgXprQQffyx5Gqw654dfEVy" }
        ]
      },
      getMultipleChoiceProposalMasternodeVote: {
        testnet: [
          {
            proTxHash: "143dcd6a6b7684fde01e88a10e5d65de9a29244c5ecd586d14a342657025f113",
            proposalId: "9TLMC1UoUWvC7kEYhDaGtwgXprQQffyx5Gqw654dfEVy"
          }
        ]
      }
    },

    moderationCharters: {
      // Elected contract 2t8D4G... seats electedCharter 8aAqmt..., which was
      // submitted as r8fQCV...
      getModerationSeatedCharter: {
        testnet: [
          { targetContractId: "2t8D4GKrixvbqCxRBLovAY8V64T4u4qgseTykM1pu7Pp" }
        ]
      },
      getModerationSubmittedCharter: {
        testnet: [
          { submittedCharterId: "r8fQCVxZjfja9RAYbYWekmjdcvQkXNkoXkA3pjEDtHn" }
        ]
      },
      getModerationTeam: {
        testnet: [
          { targetContractId: "2t8D4GKrixvbqCxRBLovAY8V64T4u4qgseTykM1pu7Pp" }
        ]
      },
      getModerationSubmittedCharters: {
        testnet: [
          {
            targetContractId: "2t8D4GKrixvbqCxRBLovAY8V64T4u4qgseTykM1pu7Pp",
            limit: 10
          }
        ]
      },
      getModerationJoinRequests: {
        testnet: [
          {
            submittedCharterId: "r8fQCVxZjfja9RAYbYWekmjdcvQkXNkoXkA3pjEDtHn",
            limit: 10
          }
        ]
      },
      // No resignation requests exist on testnet: an empty list
      getModerationPendingResignationRequests: {
        testnet: [
          { electedCharterId: "8aAqmttkkZQbsGvofp3JPWAntnXNvHMY8DJemZAcU9Um" }
        ]
      }
    },

    privateDocuments: {
      // DashPay private contact request store (9 entries on testnet)
      getPrivateDocumentEntries: {
        testnet: [
          {
            dataContractId: "Bwr4WHCPz5rFVAD87RqTs3izo4zpzwsEdKPWUT1NS1C7",
            documentTypeName: "privateContactRequest",
            startPosition: "5"
          }
        ]
      }
    }
  },

  // State transition test parameters organized by category
  stateTransitionParameters: {
    identity: {
      identityCreate: {
        testnet: [
          {
            seedPhrase: process.env.TEST_SEED_PHRASE_1 || "placeholder seed phrase",
            identityIndex: 0,
            keySelectionMode: "simple",
            assetLockProof: "a914b7e904ce25ed97594e72f7af0e66f298031c175487",
            privateKey: process.env.TEST_PRIVATE_KEY_IDENTITY_1 || "PLACEHOLDER_IDENTITY_KEY_1",
            expectedKeys: 2,
            description: "Test identity creation with standard seed phrase"
          }
        ]
      },
      identityTopUp: {
        testnet: [
          {
            identityId: "5DbLwAxGBzUzo81VewMUwn4b5P4bpv9FNFybi25XB5Bk",
            assetLockProof: "a914b7e904ce25ed97594e72f7af0e66f298031c175487",
            privateKey: process.env.TEST_PRIVATE_KEY_IDENTITY_1 || "PLACEHOLDER_IDENTITY_KEY_1",
            description: "Top up existing identity with credits"
          }
        ]
      },
      identityCreditTransfer: {
        testnet: [
          {
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            recipientId: "HJDxtN6FJF3U3T9TMLWCqudfJ5VRkaUrxTsRp36djXAG",
            amount: 100000, // 0.000001 DASH in credits
            privateKey: process.env.TEST_PRIVATE_KEY_TRANSFER || "PLACEHOLDER_TRANSFER_KEY", // Transfer key
            description: "Transfer credits between identities"
          }
        ]
      },
      identityCreditWithdrawal: {
        testnet: [
          {
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            toAddress: "yQW6TmUFef5CDyhEYwjoN8aUTMmKLYYNDm",
            amount: 1190000, // minimum at coreFeePerByte 1: 1,000,000 floor + 190,000 Core fee (protocol v14)
            privateKey: process.env.TEST_PRIVATE_KEY_TRANSFER || "PLACEHOLDER_TRANSFER_KEY",
            description: "Withdraw credits to Dash address"
          }
        ]
      },
      identityUpdate: {
        testnet: [
          {
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            // Add a new ECDSA_SECP256K1 authentication key
            addPublicKeys: JSON.stringify([
              {
                type: "ECDSA_SECP256K1",
                purpose: "AUTHENTICATION",
                securityLevel: "MEDIUM",
                readOnly: false,
                data: "A0/VT8kvYxk9BeXCE8BC7AiidDe5bVJfXNJLvmZzNNxb"
              }
            ]),
            privateKey: process.env.TEST_PRIVATE_KEY_IDENTITY_1 || "PLACEHOLDER_IDENTITY_KEY_1", // Master key required
            description: "Add a new authentication key to identity"
          }
        ]
      }
    },
    dataContract: {
      dataContractCreate: {
        testnet: [
          {
            canBeDeleted: false,
            readonly: false,
            keepsHistory: false,
            documentSchemas: '{"note": {"type": "object", "properties": {"message": {"type": "string", "position": 0, "description": "Evo SDK site contract create test"}}, "additionalProperties": false}}',
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            privateKey: process.env.TEST_PRIVATE_KEY_CONTRACT || "PLACEHOLDER_CONTRACT_KEY",
            description: "Create simple test data contract with document schema"
          }
        ]
      },
      dataContractUpdate: {
        testnet: [
          {
            dataContractId: "5kMgvQ9foEQ9TzDhz5jvbJ9Lhv5qqBpUeYEezHNEa6Ti", // Sample contract ID
            newDocumentSchemas: '{"note": {"type": "object", "properties": {"message": {"type": "string", "position": 0, "description": "Evo SDK site contract update test"}, "author": {"type": "string", "position": 1}}, "additionalProperties": false}}',
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            privateKey: process.env.TEST_PRIVATE_KEY_CONTRACT || "PLACEHOLDER_CONTRACT_KEY",
            description: "Update existing note document schema to add author field"
          }
        ]
      }
    },
    document: {
      documentCreate: {
        testnet: [
          {
            dataContractId: "5kMgvQ9foEQ9TzDhz5jvbJ9Lhv5qqBpUeYEezHNEa6Ti", // Use simple note contract (will be created by dataContractCreate test)
            documentTypeName: "note",
            documentFields: {
              message: "Document created for Evo SDK website UI testing"
            },
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            privateKey: process.env.TEST_PRIVATE_KEY_CONTRACT || "PLACEHOLDER_CONTRACT_KEY",
            description: "Create test note document with simple schema"
          }
        ]
      },
      documentReplace: {
        testnet: [
          {
            dataContractId: "5kMgvQ9foEQ9TzDhz5jvbJ9Lhv5qqBpUeYEezHNEa6Ti", // Use simple note contract
            documentTypeName: "note",
            documentId: "Dy19ZeYPpqbEDcpsPcLwkviY5GZqT7yJL2EY4YfxTYjn", // Persistent testnet document
            documentFields: {
              message: "Updated document message for automation testing"
            },
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            privateKey: process.env.TEST_PRIVATE_KEY_CONTRACT || "PLACEHOLDER_CONTRACT_KEY",
            description: "Replace existing note document"
          }
        ]
      },
      documentDelete: {
        testnet: [
          {
            dataContractId: "5kMgvQ9foEQ9TzDhz5jvbJ9Lhv5qqBpUeYEezHNEa6Ti", // Use simple note contract
            documentTypeName: "note",
            documentId: "PLACEHOLDER_DOCUMENT_ID", // Will be set dynamically
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            privateKey: process.env.TEST_PRIVATE_KEY_CONTRACT || "PLACEHOLDER_CONTRACT_KEY",
            description: "Delete existing note document"
          }
        ]
      },
      documentTransfer: {
        testnet: [
          {
            identityId: "HJDxtN6FJF3U3T9TMLWCqudfJ5VRkaUrxTsRp36djXAG", // Current owner
            privateKey: process.env.TEST_PRIVATE_KEY_SECONDARY || "PLACEHOLDER_CONTRACT_KEY",
            dataContractId: "HdRFTcxgwPSVgzdy6MTYutDLJdbpfLMXwuBaYLYKMVHv", // Use NFT contract
            documentTypeName: "card",
            documentId: "EypPkQLgT6Jijht7NYs4jmK5TGzkNd1Z4WrQdH1hND59", // Existing trading card document
            recipientId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC", // Transfer recipient
            description: "Transfer trading card ownership to secondary identity"
          }
        ]
      },
      documentPurchase: {
        testnet: [
          {
            identityId: "HJDxtN6FJF3U3T9TMLWCqudfJ5VRkaUrxTsRp36djXAG", // Buyer identity
            privateKey: process.env.TEST_PRIVATE_KEY_SECONDARY || "PLACEHOLDER_SECONDARY_KEY",
            dataContractId: "HdRFTcxgwPSVgzdy6MTYutDLJdbpfLMXwuBaYLYKMVHv", // Use NFT contract
            documentTypeName: "card",
            documentId: "EypPkQLgT6Jijht7NYs4jmK5TGzkNd1Z4WrQdH1hND59", // Existing trading card document
            price: 1000, // Price in credits
            description: "Purchase a priced trading card with secondary identity"
          }
        ]
      },
      documentSetPrice: {
        testnet: [
          {
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC", // Primary identity owns card after creation
            privateKey: process.env.TEST_PRIVATE_KEY_CONTRACT || "PLACEHOLDER_CONTRACT_KEY",
            dataContractId: "HdRFTcxgwPSVgzdy6MTYutDLJdbpfLMXwuBaYLYKMVHv", // Use NFT contract
            documentTypeName: "card",
            documentId: "EypPkQLgT6Jijht7NYs4jmK5TGzkNd1Z4WrQdH1hND59", // Existing trading card document
            price: 1000, // Price in credits
            description: "Set price for a trading card"
          }
        ]
      }
    },
    token: {
      tokenMint: {
        testnet: [
          {
            contractId: "Afk9QSj9UDE14K1y9y3iSx6kUSm5LLmhbdAvPvWL4P2i",
            tokenPosition: 0,
            amount: "2",
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            privateKey: process.env.TEST_PRIVATE_KEY_CONTRACT || "PLACEHOLDER_CONTRACT_KEY",
            // issuedToIdentityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            publicNote: "Token mint test",
            description: "Mint new tokens (may fail without permissions)"
          }
        ]
      },
      tokenTransfer: {
        testnet: [
          {
            contractId: "Afk9QSj9UDE14K1y9y3iSx6kUSm5LLmhbdAvPvWL4P2i",
            tokenPosition: 0,
            amount: "1",
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            privateKey: process.env.TEST_PRIVATE_KEY_CONTRACT || "PLACEHOLDER_CONTRACT_KEY",
            recipientId: "HJDxtN6FJF3U3T9TMLWCqudfJ5VRkaUrxTsRp36djXAG",
            publicNote: "Token transfer test",
            description: "Transfer tokens between identities"
          }
        ]
      },
      tokenBurn: {
        testnet: [
          {
            contractId: "Afk9QSj9UDE14K1y9y3iSx6kUSm5LLmhbdAvPvWL4P2i",
            tokenPosition: 0,
            amount: "1",
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            privateKey: process.env.TEST_PRIVATE_KEY_CONTRACT || "PLACEHOLDER_CONTRACT_KEY",
            publicNote: "Token burn test",
            description: "Burn tokens from identity balance"
          }
        ]
      },
      tokenFreeze: {
        testnet: [
          {
            contractId: "Afk9QSj9UDE14K1y9y3iSx6kUSm5LLmhbdAvPvWL4P2i",
            tokenPosition: 0,
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            identityToFreeze: "HJDxtN6FJF3U3T9TMLWCqudfJ5VRkaUrxTsRp36djXAG",
            privateKey: process.env.TEST_PRIVATE_KEY_CONTRACT || "PLACEHOLDER_CONTRACT_KEY",
            publicNote: "Token freeze test",
            description: "Freeze tokens for an identity"
          }
        ]
      },
      tokenDestroyFrozen: {
        testnet: [
          {
            contractId: "Afk9QSj9UDE14K1y9y3iSx6kUSm5LLmhbdAvPvWL4P2i",
            tokenPosition: 0,
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            frozenIdentityId: "HJDxtN6FJF3U3T9TMLWCqudfJ5VRkaUrxTsRp36djXAG",
            privateKey: process.env.TEST_PRIVATE_KEY_CONTRACT || "PLACEHOLDER_CONTRACT_KEY",
            publicNote: "Destroy frozen tokens test",
            description: "Destroy frozen tokens from an identity"
          }
        ]
      },
      tokenUnfreeze: {
        testnet: [
          {
            contractId: "Afk9QSj9UDE14K1y9y3iSx6kUSm5LLmhbdAvPvWL4P2i",
            tokenPosition: 0,
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            identityToUnfreeze: "HJDxtN6FJF3U3T9TMLWCqudfJ5VRkaUrxTsRp36djXAG",
            privateKey: process.env.TEST_PRIVATE_KEY_CONTRACT || "PLACEHOLDER_CONTRACT_KEY",
            publicNote: "Token unfreeze test",
            description: "Unfreeze tokens for an identity"
          }
        ]
      },
      tokenClaim: {
        testnet: [
          {
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            privateKey: process.env.TEST_PRIVATE_KEY_CONTRACT || "PLACEHOLDER_CONTRACT_KEY",
            contractId: "Afk9QSj9UDE14K1y9y3iSx6kUSm5LLmhbdAvPvWL4P2i",
            tokenPosition: 0,
            distributionType: "perpetual",
            publicNote: "Token claim test",
            description: "Claim tokens from distribution"
          }
        ]
      },
      tokenSetPriceForDirectPurchase: {
        testnet: [
          {
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            privateKey: process.env.TEST_PRIVATE_KEY_CONTRACT || "PLACEHOLDER_CONTRACT_KEY",
            contractId: "Afk9QSj9UDE14K1y9y3iSx6kUSm5LLmhbdAvPvWL4P2i",
            tokenPosition: 0,
            priceType: "single",
            priceData: "10",
            publicNote: "Set token price test",
            description: "Set price for direct token purchases"
          }
        ]
      },
      tokenDirectPurchase: {
        testnet: [
          {
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            privateKey: process.env.TEST_PRIVATE_KEY_CONTRACT || "PLACEHOLDER_CONTRACT_KEY",
            contractId: "Afk9QSj9UDE14K1y9y3iSx6kUSm5LLmhbdAvPvWL4P2i",
            tokenPosition: 0,
            amount: "1",
            totalAgreedPrice: "10",
            description: "Direct purchase of tokens at configured price"
          }
        ]
      },
      // Note: tokenConfigUpdate was inadvertently removed in SDK 3.0 but will return in the next release
      tokenConfigUpdate: {
        testnet: [
          {
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            privateKey: process.env.TEST_PRIVATE_KEY_CONTRACT || "PLACEHOLDER_CONTRACT_KEY",
            contractId: "Afk9QSj9UDE14K1y9y3iSx6kUSm5LLmhbdAvPvWL4P2i",
            tokenPosition: 0,
            configItemType: "max_supply",
            configValue: "1000000",
            publicNote: "Update max supply test",
            description: "Update token configuration max supply"
          }
        ]
      },      
      tokenEmergencyAction: {
        testnet: [
          {
            identityId: "7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC",
            privateKey: process.env.TEST_PRIVATE_KEY_CONTRACT || "PLACEHOLDER_CONTRACT_KEY",
            contractId: "Afk9QSj9UDE14K1y9y3iSx6kUSm5LLmhbdAvPvWL4P2i",
            tokenPosition: 0,
            actionType: "pause",
            publicNote: "Emergency action test",
            description: "Perform emergency action on token"
          }
        ]
      },
    },
    address: {
      addressTransfer: {
        testnet: [{
          senderAddress: process.env.TEST_PLATFORM_ADDRESS_A || 'PLACEHOLDER_PLATFORM_ADDRESS_A',
          recipientAddress: process.env.TEST_PLATFORM_ADDRESS_B || 'PLACEHOLDER_PLATFORM_ADDRESS_B',
          amount: '30000000',
          privateKey: process.env.TEST_PLATFORM_ADDRESS_KEY_A || 'PLACEHOLDER_PLATFORM_ADDRESS_KEY_A'
        }]
      },
      addressTopUpIdentity: {
        testnet: [{
          identityId: '7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC',
          senderAddress: process.env.TEST_PLATFORM_ADDRESS_B || 'PLACEHOLDER_PLATFORM_ADDRESS_B',
          amount: '500000',
          privateKey: process.env.TEST_PLATFORM_ADDRESS_KEY_B || 'PLACEHOLDER_PLATFORM_ADDRESS_KEY_B'
        }]
      },
      addressWithdraw: {
        testnet: [{
          senderAddress: process.env.TEST_PLATFORM_ADDRESS_A || 'PLACEHOLDER_PLATFORM_ADDRESS_A',
          amount: '1190000',
          toAddress: 'yQW6TmUFef5CDyhEYwjoN8aUTMmKLYYNDm',
          coreFeePerByte: 1,
          privateKey: process.env.TEST_PLATFORM_ADDRESS_KEY_A || 'PLACEHOLDER_PLATFORM_ADDRESS_KEY_A'
        }]
      },
      addressTransferFromIdentity: {
        testnet: [{
          identityId: '7XcruVSsGQVSgTcmPewaE4tXLutnW1F6PXxwMbo8GYQC',
          recipientAddress: process.env.TEST_PLATFORM_ADDRESS_A || 'PLACEHOLDER_PLATFORM_ADDRESS_A',
          amount: '100000000',
          privateKey: process.env.TEST_PRIVATE_KEY_TRANSFER || 'PLACEHOLDER_TRANSFER_KEY'
        }]
      },
      addressFundFromAssetLock: {
        testnet: [{
          recipientAddress: process.env.TEST_PLATFORM_ADDRESS_B || 'PLACEHOLDER_PLATFORM_ADDRESS_B',
          addressPrivateKeyWif: process.env.TEST_PLATFORM_ADDRESS_KEY_B || 'PLACEHOLDER_PLATFORM_ADDRESS_KEY_B',
          assetLockProof: process.env.TEST_PLATFORM_ASSET_LOCK_PROOF || '',
          privateKey: process.env.TEST_PLATFORM_ASSET_LOCK_PRIVATE_KEY || 'PLACEHOLDER_ASSET_LOCK_KEY'
        }]
      },
      addressCreateIdentity: {
        testnet: [{
          senderAddress: process.env.TEST_PLATFORM_ADDRESS_A || 'PLACEHOLDER_PLATFORM_ADDRESS_A',
          amount: '5000000',
          identityPrivateKeyWif: 'GENERATED_AT_TEST_RUNTIME',
          privateKey: process.env.TEST_PLATFORM_ADDRESS_KEY_A || 'PLACEHOLDER_PLATFORM_ADDRESS_KEY_A'
        }]
      }
    }
  },

  // Wallet helper fixtures: throwaway, deliberately public key material
  // (BIP39 reference vector + a key derived from a fixed hex private key).
  // Never use for real funds. Expected values were produced with
  // @dashevo/evo-sdk wallet.* and match the published BIP39 test vectors.
  wallet: {
    mnemonic: 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
    invalidMnemonic: 'not a real mnemonic phrase at all',
    // BIP39 seed for the mnemonic above with an empty passphrase
    seedHex: '5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4',
    // BIP39 seed for the mnemonic above with passphrase 'TREZOR'
    seedHexTrezor: 'c55257c360c07c72029aebc1b53c05ed0362ada38ead3e3e9efa3708e53495531f09a6987599d18264c1e1c92f2cf141630c7a3c4ab7c81b2f001698e7463b04',
    // BIP39 seed for passphrase ' TREZOR ' (padded): passphrase whitespace is
    // significant and must reach the SDK untrimmed
    seedHexTrezorPadded: 'c3e2744f57e3f6e362753a4a240fa209988f367d09b2d77b05b62ced64c7f175ebebd7bfa2d424260697eafa26991241992d6627d64f4b4eba2d178db20a0275',
    privateKeyHex: 'c4bbcb1fbec99d65bf59d85c8cb62ee2db963f0fe106f483d9afa73bd4e39a8a',
    publicKeyHex: '0378d430274f8c5ec1321338151e9f27f4c676a008bdf8638d07c0b6be9ab35c71',
    testnet: {
      privateKeyWif: 'cUB8G5cFtxc4usfgfovqRgCo8qTQUJtctLV8t6YYNfULg3GtehdX',
      address: 'yXSSUfQ8AFeWVionamYzedYSf3PANMazbw'
    },
    mainnet: {
      privateKeyWif: 'XHt4FRzmmaYFomCoKA7aZatkRdRaFfQBBsgaJCREBv6RpTM62nzK',
      address: 'XmoqTiKgihzS9ytF1vEbcc86NktnqvCjih'
    },
    signMessage: {
      message: 'Hello Dash',
      // Deterministic ECDSA (RFC 6979) compact signature, hex-encoded
      expectedSignature: 'b8cc0d9b97f6c7e5c044dd777c7cdd891ac335b33d96ad7c8fc2a7a91038d8a46451cfffdbf57b2579c0f6ef91925526d30fe0d7d20f558c28b8defec40878fb',
      // The same message with surrounding whitespace signs to a DIFFERENT
      // value: whitespace is part of the signed data and must not be trimmed.
      paddedMessage: '  Hello Dash  ',
      expectedPaddedSignature: '468989af5298c9fff9d1b476889d56298bf01aaa9839e68ae8a1533c250dab78029d30faaee09227f8f0d2aceaaca7b1514e29f6319fa609314d5ea1af2b626b'
    },
    // Spanish (es) BIP39 wordlist fixtures. validateMnemonic without a
    // language uses parse_normalized, which does NOT accept this phrase —
    // the language code must be supplied explicitly.
    spanish: {
      languageCode: 'es',
      mnemonic: 'ábaco ábaco ábaco ábaco ábaco ábaco ábaco ábaco ábaco ábaco ábaco abierto'
    }
  },

  // Common where clauses for document queries
  whereClausesExamples: {
    dpnsDomain: [
      [["normalizedParentDomainName", "==", "dash"]],
      [["normalizedParentDomainName", "==", "dash"], ["normalizedLabel", "startsWith", "test"]]
    ]
  },

  // Order by examples
  orderByExamples: {
    createdAtDesc: [["$createdAt", "desc"]],
    createdAtAsc: [["$createdAt", "asc"]]
  }
};

/**
 * Get test parameters for a specific query
 */
function getTestParameters(category, queryType, network = 'testnet') {
  const categoryData = testData.queryParameters[category];
  if (!categoryData) {
    throw new Error(`No test data found for category: ${category}`);
  }

  const queryData = categoryData[queryType];
  if (!queryData) {
    throw new Error(`No test data found for query: ${category}.${queryType}`);
  }

  const networkData = queryData[network];
  if (!networkData || networkData.length === 0) {
    throw new Error(`No test data found for ${category}.${queryType} on ${network}`);
  }

  return networkData[0]; // Return first test case
}

/**
 * Get all test parameters for a query (for parameterized testing)
 */
function getAllTestParameters(category, queryType, network = 'testnet') {
  const categoryData = testData.queryParameters[category];
  if (!categoryData) return [];

  const queryData = categoryData[queryType];
  if (!queryData) return [];

  return queryData[network] || [];
}

/**
 * Get test parameters for a specific state transition
 */
function getStateTransitionParameters(category, transitionType, network = 'testnet') {
  const categoryData = testData.stateTransitionParameters[category];
  if (!categoryData) {
    throw new Error(`No state transition test data found for category: ${category}`);
  }

  const transitionData = categoryData[transitionType];
  if (!transitionData) {
    throw new Error(`No state transition test data found for transition: ${category}.${transitionType}`);
  }

  const networkData = transitionData[network];
  if (!networkData || networkData.length === 0) {
    throw new Error(`No state transition test data found for ${category}.${transitionType} on ${network}`);
  }

  return networkData[0]; // Return first test case
}

/**
 * Get all test parameters for a state transition (for parameterized testing)
 */
function getAllStateTransitionParameters(category, transitionType, network = 'testnet') {
  const categoryData = testData.stateTransitionParameters[category];
  if (!categoryData) return [];

  const transitionData = categoryData[transitionType];
  if (!transitionData) return [];

  return transitionData[network] || [];
}

module.exports = {
  testData,
  getTestParameters,
  getAllTestParameters,
  getStateTransitionParameters,
  getAllStateTransitionParameters
};
