const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    const addressesPath = path.join(__dirname, "../contract-addresses.json");
    if (!fs.existsSync(addressesPath)) {
        console.error("Contract addresses not found. Please run deploy.js first.");
        return;
    }

    const addresses = JSON.parse(fs.readFileSync(addressesPath, "utf8"));
    const [admin, tutor, student] = await hre.ethers.getSigners();

    console.log("--- Starting Session Lifecycle Simulation ---");
    console.log(`Admin: ${admin.address}`);
    console.log(`Tutor: ${tutor.address}`);
    console.log(`Student: ${student.address}\n`);

    // 1. Tutor Registration & Verification
    console.log("[Step 1] Verifying Tutor...");
    const TutorRegistry = await hre.ethers.getContractAt("TutorRegistry", addresses.TutorRegistry);
    const verifyTx = await TutorRegistry.connect(admin).verifyTutor(tutor.address, "ipfs://tutor-docs-hash");
    await verifyTx.wait();
    console.log(`Tutor verified in transaction: ${verifyTx.hash}\n`);

    // 2. Session Booking
    console.log("[Step 2] Student booking session...");
    const SessionEscrow = await hre.ethers.getContractAt("SessionEscrow", addresses.SessionEscrow);
    const bookingAmount = hre.ethers.parseEther("1.0");
    const bookTx = await SessionEscrow.connect(student).bookSession(tutor.address, { value: bookingAmount });
    await bookTx.wait();
    const sessionId = 1; // Assuming first session
    console.log(`Session booked with ID: ${sessionId} (Tx: ${bookTx.hash})\n`);

    // 3. Confirm Start
    console.log("[Step 3] Confirming Session Start...");
    const startTx = await SessionEscrow.connect(student).confirmStart(sessionId);
    await startTx.wait();
    console.log(`Session started (Tx: ${startTx.hash})\n`);

    // 4. Register Recording (Optional activity)
    console.log("[Step 4] Registering Session Recording...");
    const RecordingRegistry = await hre.ethers.getContractAt("RecordingRegistry", addresses.RecordingRegistry);
    const recordingTx = await RecordingRegistry.connect(tutor).registerRecording("session_1", "ipfs://recording-hash");
    await recordingTx.wait();
    console.log(`Recording registered (Tx: ${recordingTx.hash})\n`);

    // 5. Confirm End
    console.log("[Step 5] Confirming Session End...");
    // Both must confirm for the simple Escrow logic if scripted strictly, or one if simplified
    const confirmEndStudent = await SessionEscrow.connect(student).confirmEnd(sessionId, "ipfs://session-metadata");
    await confirmEndStudent.wait();
    const confirmEndTutor = await SessionEscrow.connect(tutor).confirmEnd(sessionId, "ipfs://session-metadata");
    await confirmEndTutor.wait();
    console.log(`Session ended and funds released (Tx: ${confirmEndTutor.hash})\n`);

    // 6. Submit Review
    console.log("[Step 6] Student submitting review...");
    const reviewTx = await SessionEscrow.connect(student).submitReview(sessionId, "ipfs://review-hash");
    await reviewTx.wait();
    console.log(`Review submitted (Tx: ${reviewTx.hash})\n`);

    console.log("--- Simulation Complete! ---");
    console.log("Check the 'npx hardhat node' terminal to see all events and transaction details.");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
