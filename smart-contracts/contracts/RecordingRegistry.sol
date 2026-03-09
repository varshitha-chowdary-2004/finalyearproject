// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract RecordingRegistry {
    struct Recording {
        string recordingCid;
        uint256 timestamp;
        address tutor;
        bool exists;
    }

    // Mapping from sessionId to its recording data
    mapping(string => Recording) public recordings;

    event RecordingRegistered(string indexed sessionId, string recordingCid, address indexed tutor);

    function registerRecording(string memory _sessionId, string memory _recordingCid) public {
        require(!recordings[_sessionId].exists, "Recording already registered for this session");
        
        recordings[_sessionId] = Recording({
            recordingCid: _recordingCid,
            timestamp: block.timestamp,
            tutor: msg.sender,
            exists: true
        });

        emit RecordingRegistered(_sessionId, _recordingCid, msg.sender);
    }

    function getRecording(string memory _sessionId) public view returns (string memory, uint256, address) {
        require(recordings[_sessionId].exists, "Recording not found");
        Recording memory rec = recordings[_sessionId];
        return (rec.recordingCid, rec.timestamp, rec.tutor);
    }
}
