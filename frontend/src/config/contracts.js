
export const CONTRACT_ADDRESSES = {
    "TutorRegistry": "0xD8bdb71f7752C9ba080f307c9DE7B28F04Fe16DA",
    "SessionEscrow": "0xC1b799740c105476d38426a50C24a4a78b6AD6FF",
    "ReviewSystem": "0x72d9Ec07B4e66EF60486B79a84C1b647e54aAC87",
    "RecordingRegistry": "0x085b16bb33E7D14720e28332ed4263dB7a3257aa"
};

export const CONTRACT_ABIS = {
    "TutorRegistry": [
        {
            "inputs": [],
            "stateMutability": "nonpayable",
            "type": "constructor"
        },
        {
            "anonymous": false,
            "inputs": [
                {
                    "indexed": true,
                    "internalType": "address",
                    "name": "tutor",
                    "type": "address"
                }
            ],
            "name": "TutorRejected",
            "type": "event"
        },
        {
            "anonymous": false,
            "inputs": [
                {
                    "indexed": true,
                    "internalType": "address",
                    "name": "tutor",
                    "type": "address"
                },
                {
                    "indexed": false,
                    "internalType": "string",
                    "name": "cid",
                    "type": "string"
                }
            ],
            "name": "TutorVerified",
            "type": "event"
        },
        {
            "inputs": [],
            "name": "admin",
            "outputs": [
                {
                    "internalType": "address",
                    "name": "",
                    "type": "address"
                }
            ],
            "stateMutability": "view",
            "type": "function"
        },
        {
            "inputs": [
                {
                    "internalType": "address",
                    "name": "_tutor",
                    "type": "address"
                }
            ],
            "name": "getTutor",
            "outputs": [
                {
                    "internalType": "bool",
                    "name": "",
                    "type": "bool"
                },
                {
                    "internalType": "string",
                    "name": "",
                    "type": "string"
                }
            ],
            "stateMutability": "view",
            "type": "function"
        },
        {
            "inputs": [
                {
                    "internalType": "address",
                    "name": "_tutor",
                    "type": "address"
                }
            ],
            "name": "rejectTutor",
            "outputs": [],
            "stateMutability": "nonpayable",
            "type": "function"
        },
        {
            "inputs": [
                {
                    "internalType": "address",
                    "name": "",
                    "type": "address"
                }
            ],
            "name": "tutors",
            "outputs": [
                {
                    "internalType": "bool",
                    "name": "isVerified",
                    "type": "bool"
                },
                {
                    "internalType": "string",
                    "name": "documentCid",
                    "type": "string"
                }
            ],
            "stateMutability": "view",
            "type": "function"
        },
        {
            "inputs": [
                {
                    "internalType": "address",
                    "name": "_tutor",
                    "type": "address"
                },
                {
                    "internalType": "string",
                    "name": "_cid",
                    "type": "string"
                }
            ],
            "name": "verifyTutor",
            "outputs": [],
            "stateMutability": "nonpayable",
            "type": "function"
        }
    ],
    "SessionEscrow": [
        {
            "inputs": [],
            "stateMutability": "nonpayable",
            "type": "constructor"
        },
        {
            "anonymous": false,
            "inputs": [
                {
                    "indexed": true,
                    "internalType": "uint256",
                    "name": "sessionId",
                    "type": "uint256"
                }
            ],
            "name": "DisputeRaised",
            "type": "event"
        },
        {
            "anonymous": false,
            "inputs": [
                {
                    "indexed": true,
                    "internalType": "uint256",
                    "name": "sessionId",
                    "type": "uint256"
                },
                {
                    "indexed": false,
                    "internalType": "address",
                    "name": "recipient",
                    "type": "address"
                },
                {
                    "indexed": false,
                    "internalType": "uint256",
                    "name": "amount",
                    "type": "uint256"
                }
            ],
            "name": "FundsReleased",
            "type": "event"
        },
        {
            "anonymous": false,
            "inputs": [
                {
                    "indexed": true,
                    "internalType": "uint256",
                    "name": "sessionId",
                    "type": "uint256"
                },
                {
                    "indexed": false,
                    "internalType": "address",
                    "name": "student",
                    "type": "address"
                },
                {
                    "indexed": false,
                    "internalType": "address",
                    "name": "tutor",
                    "type": "address"
                },
                {
                    "indexed": false,
                    "internalType": "uint256",
                    "name": "amount",
                    "type": "uint256"
                }
            ],
            "name": "SessionBooked",
            "type": "event"
        },
        {
            "anonymous": false,
            "inputs": [
                {
                    "indexed": true,
                    "internalType": "uint256",
                    "name": "sessionId",
                    "type": "uint256"
                },
                {
                    "indexed": false,
                    "internalType": "address",
                    "name": "byWho",
                    "type": "address"
                }
            ],
            "name": "SessionCancelled",
            "type": "event"
        },
        {
            "anonymous": false,
            "inputs": [
                {
                    "indexed": true,
                    "internalType": "uint256",
                    "name": "sessionId",
                    "type": "uint256"
                },
                {
                    "indexed": false,
                    "internalType": "string",
                    "name": "metadataHash",
                    "type": "string"
                }
            ],
            "name": "SessionCompleted",
            "type": "event"
        },
        {
            "anonymous": false,
            "inputs": [
                {
                    "indexed": true,
                    "internalType": "uint256",
                    "name": "sessionId",
                    "type": "uint256"
                },
                {
                    "indexed": false,
                    "internalType": "uint256",
                    "name": "startTime",
                    "type": "uint256"
                }
            ],
            "name": "SessionStarted",
            "type": "event"
        },
        {
            "inputs": [],
            "name": "admin",
            "outputs": [
                {
                    "internalType": "address",
                    "name": "",
                    "type": "address"
                }
            ],
            "stateMutability": "view",
            "type": "function"
        },
        {
            "inputs": [
                {
                    "internalType": "uint256",
                    "name": "_sessionId",
                    "type": "uint256"
                },
                {
                    "internalType": "address",
                    "name": "_recipient",
                    "type": "address"
                }
            ],
            "name": "adminForceRelease",
            "outputs": [],
            "stateMutability": "nonpayable",
            "type": "function"
        },
        {
            "inputs": [
                {
                    "internalType": "address",
                    "name": "_tutor",
                    "type": "address"
                }
            ],
            "name": "bookSession",
            "outputs": [],
            "stateMutability": "payable",
            "type": "function"
        },
        {
            "inputs": [
                {
                    "internalType": "uint256",
                    "name": "_sessionId",
                    "type": "uint256"
                }
            ],
            "name": "cancelSession",
            "outputs": [],
            "stateMutability": "nonpayable",
            "type": "function"
        },
        {
            "inputs": [
                {
                    "internalType": "uint256",
                    "name": "_sessionId",
                    "type": "uint256"
                },
                {
                    "internalType": "string",
                    "name": "_metadataHash",
                    "type": "string"
                }
            ],
            "name": "confirmEnd",
            "outputs": [],
            "stateMutability": "nonpayable",
            "type": "function"
        },
        {
            "inputs": [
                {
                    "internalType": "uint256",
                    "name": "_sessionId",
                    "type": "uint256"
                }
            ],
            "name": "confirmStart",
            "outputs": [],
            "stateMutability": "nonpayable",
            "type": "function"
        },
        {
            "inputs": [],
            "name": "reviewSystem",
            "outputs": [
                {
                    "internalType": "address",
                    "name": "",
                    "type": "address"
                }
            ],
            "stateMutability": "view",
            "type": "function"
        },
        {
            "inputs": [],
            "name": "sessionCounter",
            "outputs": [
                {
                    "internalType": "uint256",
                    "name": "",
                    "type": "uint256"
                }
            ],
            "stateMutability": "view",
            "type": "function"
        },
        {
            "inputs": [
                {
                    "internalType": "uint256",
                    "name": "",
                    "type": "uint256"
                }
            ],
            "name": "sessions",
            "outputs": [
                {
                    "internalType": "address",
                    "name": "student",
                    "type": "address"
                },
                {
                    "internalType": "address",
                    "name": "tutor",
                    "type": "address"
                },
                {
                    "internalType": "uint256",
                    "name": "amount",
                    "type": "uint256"
                },
                {
                    "internalType": "uint256",
                    "name": "startTime",
                    "type": "uint256"
                },
                {
                    "internalType": "enum SessionEscrow.SessionState",
                    "name": "state",
                    "type": "uint8"
                },
                {
                    "internalType": "bool",
                    "name": "studentConfirmedStart",
                    "type": "bool"
                },
                {
                    "internalType": "bool",
                    "name": "tutorConfirmedStart",
                    "type": "bool"
                },
                {
                    "internalType": "bool",
                    "name": "studentConfirmedEnd",
                    "type": "bool"
                },
                {
                    "internalType": "bool",
                    "name": "tutorConfirmedEnd",
                    "type": "bool"
                }
            ],
            "stateMutability": "view",
            "type": "function"
        },
        {
            "inputs": [
                {
                    "internalType": "address",
                    "name": "_reviewSystem",
                    "type": "address"
                }
            ],
            "name": "setReviewSystem",
            "outputs": [],
            "stateMutability": "nonpayable",
            "type": "function"
        },
        {
            "inputs": [
                {
                    "internalType": "uint256",
                    "name": "_sessionId",
                    "type": "uint256"
                },
                {
                    "internalType": "string",
                    "name": "_metadataHash",
                    "type": "string"
                }
            ],
            "name": "submitReview",
            "outputs": [],
            "stateMutability": "nonpayable",
            "type": "function"
        }
    ],
    "ReviewSystem": [
        {
            "inputs": [
                {
                    "internalType": "address",
                    "name": "_escrowContract",
                    "type": "address"
                }
            ],
            "stateMutability": "nonpayable",
            "type": "constructor"
        },
        {
            "anonymous": false,
            "inputs": [
                {
                    "indexed": true,
                    "internalType": "address",
                    "name": "tutor",
                    "type": "address"
                },
                {
                    "indexed": true,
                    "internalType": "address",
                    "name": "student",
                    "type": "address"
                },
                {
                    "indexed": false,
                    "internalType": "string",
                    "name": "metadataHash",
                    "type": "string"
                }
            ],
            "name": "ReviewAdded",
            "type": "event"
        },
        {
            "inputs": [
                {
                    "internalType": "address",
                    "name": "_tutor",
                    "type": "address"
                },
                {
                    "internalType": "address",
                    "name": "_student",
                    "type": "address"
                },
                {
                    "internalType": "string",
                    "name": "_metadataHash",
                    "type": "string"
                }
            ],
            "name": "addReview",
            "outputs": [],
            "stateMutability": "nonpayable",
            "type": "function"
        },
        {
            "inputs": [],
            "name": "escrowContract",
            "outputs": [
                {
                    "internalType": "address",
                    "name": "",
                    "type": "address"
                }
            ],
            "stateMutability": "view",
            "type": "function"
        },
        {
            "inputs": [
                {
                    "internalType": "address",
                    "name": "_tutor",
                    "type": "address"
                }
            ],
            "name": "getTutorReviews",
            "outputs": [
                {
                    "components": [
                        {
                            "internalType": "address",
                            "name": "student",
                            "type": "address"
                        },
                        {
                            "internalType": "address",
                            "name": "tutor",
                            "type": "address"
                        },
                        {
                            "internalType": "string",
                            "name": "metadataHash",
                            "type": "string"
                        },
                        {
                            "internalType": "uint256",
                            "name": "timestamp",
                            "type": "uint256"
                        }
                    ],
                    "internalType": "struct ReviewSystem.Review[]",
                    "name": "",
                    "type": "tuple[]"
                }
            ],
            "stateMutability": "view",
            "type": "function"
        },
        {
            "inputs": [
                {
                    "internalType": "address",
                    "name": "",
                    "type": "address"
                },
                {
                    "internalType": "uint256",
                    "name": "",
                    "type": "uint256"
                }
            ],
            "name": "tutorReviews",
            "outputs": [
                {
                    "internalType": "address",
                    "name": "student",
                    "type": "address"
                },
                {
                    "internalType": "address",
                    "name": "tutor",
                    "type": "address"
                },
                {
                    "internalType": "string",
                    "name": "metadataHash",
                    "type": "string"
                },
                {
                    "internalType": "uint256",
                    "name": "timestamp",
                    "type": "uint256"
                }
            ],
            "stateMutability": "view",
            "type": "function"
        }
    ],
    "RecordingRegistry": [
        {
            "anonymous": false,
            "inputs": [
                {
                    "indexed": true,
                    "internalType": "string",
                    "name": "sessionId",
                    "type": "string"
                },
                {
                    "indexed": false,
                    "internalType": "string",
                    "name": "recordingCid",
                    "type": "string"
                },
                {
                    "indexed": true,
                    "internalType": "address",
                    "name": "tutor",
                    "type": "address"
                }
            ],
            "name": "RecordingRegistered",
            "type": "event"
        },
        {
            "inputs": [
                {
                    "internalType": "string",
                    "name": "_sessionId",
                    "type": "string"
                }
            ],
            "name": "getRecording",
            "outputs": [
                {
                    "internalType": "string",
                    "name": "",
                    "type": "string"
                },
                {
                    "internalType": "uint256",
                    "name": "",
                    "type": "uint256"
                },
                {
                    "internalType": "address",
                    "name": "",
                    "type": "address"
                }
            ],
            "stateMutability": "view",
            "type": "function"
        },
        {
            "inputs": [
                {
                    "internalType": "string",
                    "name": "",
                    "type": "string"
                }
            ],
            "name": "recordings",
            "outputs": [
                {
                    "internalType": "string",
                    "name": "recordingCid",
                    "type": "string"
                },
                {
                    "internalType": "uint256",
                    "name": "timestamp",
                    "type": "uint256"
                },
                {
                    "internalType": "address",
                    "name": "tutor",
                    "type": "address"
                },
                {
                    "internalType": "bool",
                    "name": "exists",
                    "type": "bool"
                }
            ],
            "stateMutability": "view",
            "type": "function"
        },
        {
            "inputs": [
                {
                    "internalType": "string",
                    "name": "_sessionId",
                    "type": "string"
                },
                {
                    "internalType": "string",
                    "name": "_recordingCid",
                    "type": "string"
                }
            ],
            "name": "registerRecording",
            "outputs": [],
            "stateMutability": "nonpayable",
            "type": "function"
        }
    ]
};
