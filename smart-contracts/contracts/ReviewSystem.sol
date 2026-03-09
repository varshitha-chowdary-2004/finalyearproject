// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ReviewSystem {
    struct Review {
        address student;
        address tutor;
        string metadataHash; // IPFS hash of session review details
        uint256 timestamp;
    }

    mapping(address => Review[]) public tutorReviews;
    address public escrowContract;

    event ReviewAdded(address indexed tutor, address indexed student, string metadataHash);

    modifier onlyEscrow() {
        require(msg.sender == escrowContract, "Only escrow contract can trigger reviews");
        _;
    }

    constructor(address _escrowContract) {
        escrowContract = _escrowContract;
    }

    function addReview(address _tutor, address _student, string memory _metadataHash) external onlyEscrow {
        tutorReviews[_tutor].push(Review({
            student: _student,
            tutor: _tutor,
            metadataHash: _metadataHash,
            timestamp: block.timestamp
        }));
        emit ReviewAdded(_tutor, _student, _metadataHash);
    }

    function getTutorReviews(address _tutor) external view returns (Review[] memory) {
        return tutorReviews[_tutor];
    }
}
