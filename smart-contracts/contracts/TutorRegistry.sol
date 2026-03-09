// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract TutorRegistry {
    address public admin;

    struct Tutor {
        bool isVerified;
        string documentCid; // IPFS CID of encrypted documents
    }

    mapping(address => Tutor) public tutors;

    event TutorVerified(address indexed tutor, string cid);
    event TutorRejected(address indexed tutor);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    function verifyTutor(address _tutor, string memory _cid) external onlyAdmin {
        tutors[_tutor].isVerified = true;
        tutors[_tutor].documentCid = _cid;
        emit TutorVerified(_tutor, _cid);
    }
    
    function rejectTutor(address _tutor) external onlyAdmin {
        tutors[_tutor].isVerified = false;
        emit TutorRejected(_tutor);
    }
    
    function getTutor(address _tutor) external view returns (bool, string memory) {
        return (tutors[_tutor].isVerified, tutors[_tutor].documentCid);
    }
}
