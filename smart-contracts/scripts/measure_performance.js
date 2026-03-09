const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    const addressesPath = path.join(__dirname, "../contract-addresses.json");
    if (!fs.existsSync(addressesPath)) {
        console.error("Contract addresses not found.");
        return;
    }

    const addresses = JSON.parse(fs.readFileSync(addressesPath, "utf8"));
    const [admin, tutor, student] = await hre.ethers.getSigners();

    const results = [];

    async function recordMetrics(name, tx) {
        const receipt = await tx.wait();
        const gasUsed = receipt.gasUsed.toString();
        const costPolygon = (receipt.gasUsed * BigInt(30000000000)) / BigInt(1e18); // Estimate with 30 Gwei gas

        console.log(`[${name}] Gas Used: ${gasUsed} | Estimated Cost (POL): ${costPolygon} POL`);
        results.push({ name, gasUsed, costPolygon });
    }

    console.log("--- Measuring Blockchain Performance (Polygon/Hardhat) ---");

    // 1. Tutor Verification
    const TutorRegistry = await hre.ethers.getContractAt("TutorRegistry", addresses.TutorRegistry);
    const verifyTx = await TutorRegistry.connect(admin).verifyTutor(tutor.address, "ipfs://tutor-docs-hash");
    await recordMetrics("Tutor Verification", verifyTx);

    // 2. Session Booking
    const SessionEscrow = await hre.ethers.getContractAt("SessionEscrow", addresses.SessionEscrow);
    const bookingAmount = hre.ethers.parseEther("0.1");
    const bookTx = await SessionEscrow.connect(student).bookSession(tutor.address, { value: bookingAmount });
    await recordMetrics("Session Booking", bookTx);

    const sessionId = 1; // Assuming fresh start or first ID

    // 3. Confirm Start
    const startTx = await SessionEscrow.connect(student).confirmStart(sessionId);
    await recordMetrics("Session Start Confirmation", startTx);

    // 4. Register Recording
    const RecordingRegistry = await hre.ethers.getContractAt("RecordingRegistry", addresses.RecordingRegistry);
    const recordingTx = await RecordingRegistry.connect(tutor).registerRecording("session_1", "ipfs://recording-hash");
    await recordMetrics("Recording Registration", recordingTx);

    // 5. Confirm End (Student)
    const endTx = await SessionEscrow.connect(student).confirmEnd(sessionId, "ipfs://metadata");
    await recordMetrics("Session End Confirmation", endTx);

    // 6. Submit Review
    const reviewTx = await SessionEscrow.connect(student).submitReview(sessionId, "ipfs://review-hash");
    await recordMetrics("Review Submission", reviewTx);

    console.log("\n--- Performance Summary Table (Markdown) ---");
    console.log("| Operation | Gas Used | Estimated Cost (Polygon) |");
    console.log("|-----------|----------|--------------------------|");
    results.forEach(r => {
        console.log(`| ${r.name} | ${r.gasUsed} | ${r.costPolygon} POL |`);
    });
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
