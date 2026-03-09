// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract SessionEscrow {
    enum SessionState { Created, Confirmed, Completed, Cancelled, Disputed }

    struct Session {
        address student;
        address tutor;
        uint256 amount;
        uint256 startTime;
        SessionState state;
        bool studentConfirmedStart;
        bool tutorConfirmedStart;
        bool studentConfirmedEnd;
        bool tutorConfirmedEnd;
    }

    mapping(uint256 => Session) public sessions;
    uint256 public sessionCounter;
    address public admin;
    address public reviewSystem;

    event SessionBooked(uint256 indexed sessionId, address student, address tutor, uint256 amount);
    event SessionStarted(uint256 indexed sessionId, uint256 startTime);
    event SessionCancelled(uint256 indexed sessionId, address byWho);
    event SessionCompleted(uint256 indexed sessionId, string metadataHash);
    event FundsReleased(uint256 indexed sessionId, address recipient, uint256 amount);
    event DisputeRaised(uint256 indexed sessionId);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    function setReviewSystem(address _reviewSystem) external onlyAdmin {
        reviewSystem = _reviewSystem;
    }

    function bookSession(address _tutor) external payable {
        require(msg.value > 0, "Payment required");
        sessionCounter++;
        sessions[sessionCounter] = Session({
            student: msg.sender,
            tutor: _tutor,
            amount: msg.value,
            startTime: 0,
            state: SessionState.Created,
            studentConfirmedStart: false,
            tutorConfirmedStart: false,
            studentConfirmedEnd: false,
            tutorConfirmedEnd: false
        });
        emit SessionBooked(sessionCounter, msg.sender, _tutor, msg.value);
    }

    function confirmStart(uint256 _sessionId) external {
        Session storage session = sessions[_sessionId];
        require(session.state == SessionState.Created, "Invalid state");
        require(msg.sender == session.student || msg.sender == session.tutor, "Not participant");

        // Simplified: Either party can start the session for better UX in this demo
        session.state = SessionState.Confirmed;
        session.startTime = block.timestamp;
        emit SessionStarted(_sessionId, block.timestamp);
    }

    function cancelSession(uint256 _sessionId) external {
        Session storage session = sessions[_sessionId];
        require(session.state == SessionState.Created || session.state == SessionState.Confirmed, "Session not active");
        require(msg.sender == session.student, "Only student can cancel");
        require(!session.tutorConfirmedEnd, "Tutor has already confirmed end");
        
        if (session.state == SessionState.Confirmed) {
            require(block.timestamp <= session.startTime + 10 minutes, "Cancellation period over");
        }

        session.state = SessionState.Cancelled;
        payable(session.student).transfer(session.amount);
        emit SessionCancelled(_sessionId, msg.sender);
        emit FundsReleased(_sessionId, session.student, session.amount);
    }

    function confirmEnd(uint256 _sessionId, string calldata _metadataHash) external {
        Session storage session = sessions[_sessionId];
        require(session.state == SessionState.Confirmed, "Session not active");
        require(msg.sender == session.student || msg.sender == session.tutor, "Not participant");

        if (msg.sender == session.student) {
            session.studentConfirmedEnd = true;
        } else {
            session.tutorConfirmedEnd = true;
        }

        if (session.studentConfirmedEnd && session.tutorConfirmedEnd) {
            _completeSession(_sessionId, _metadataHash);
        }
    }

    function _completeSession(uint256 _sessionId, string memory _metadataHash) internal {
        Session storage session = sessions[_sessionId];
        session.state = SessionState.Completed;
        payable(session.tutor).transfer(session.amount);
        emit SessionCompleted(_sessionId, _metadataHash);
        emit FundsReleased(_sessionId, session.tutor, session.amount);
    }

    function adminForceRelease(uint256 _sessionId, address _recipient) external onlyAdmin {
        Session storage session = sessions[_sessionId];
        require(session.state != SessionState.Completed && session.state != SessionState.Cancelled, "Already finalized");
        
        session.state = SessionState.Completed; // Or create a generic Finalized state
        payable(_recipient).transfer(session.amount);
        emit FundsReleased(_sessionId, _recipient, session.amount);
    }

    function submitReview(uint256 _sessionId, string memory _metadataHash) external {
        Session storage session = sessions[_sessionId];
        require(session.state == SessionState.Completed, "Session not completed");
        require(msg.sender == session.student, "Only student can review");
        require(reviewSystem != address(0), "Review system not set");

        // Use low-level call or interface to avoid circular dependency issues if any
        (bool success, ) = reviewSystem.call(
            abi.encodeWithSignature("addReview(address,address,string)", session.tutor, session.student, _metadataHash)
        );
        require(success, "Review call failed");
    }
}
