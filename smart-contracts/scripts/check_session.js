const hre = require("hardhat");

async function main() {
    // Get contract address from previous deployment logs or known address
    // SessionEscrow: "0xA51c1fc2f0D1a1b8494Ed1FE312d7C3a78Ed91C0" (from previous logs)
    const SESSION_ESCROWS_ADDR = "0xA51c1fc2f0D1a1b8494Ed1FE312d7C3a78Ed91C0";

    const SessionEscrow = await hre.ethers.getContractFactory("SessionEscrow");
    const contract = SessionEscrow.attach(SESSION_ESCROWS_ADDR);

    const sessionId = 1;
    console.log(`Checking Session ${sessionId}...`);

    const session = await contract.sessions(sessionId);

    console.log("Session Data:");
    console.log(`- Student: ${session.student}`);
    console.log(`- Tutor: ${session.tutor}`);
    console.log(`- Amount: ${hre.ethers.formatEther(session.amount)} ETH`);
    console.log(`- StartTime: ${session.startTime} (${new Date(Number(session.startTime) * 1000).toLocaleString()})`);
    console.log(`- State: ${session.state} (0=Created, 1=Confirmed, 2=Completed, 3=Cancelled)`);
    console.log(`- Block Timestamp: ${(await hre.ethers.provider.getBlock('latest')).timestamp}`);

    // Check Contract Balance
    const balance = await hre.ethers.provider.getBalance(SESSION_ESCROWS_ADDR);
    console.log(`Contract Balance: ${hre.ethers.formatEther(balance)} ETH`);

    // Impersonate Student to debug cancel
    const studentAddr = session.student;
    await hre.network.provider.request({
        method: "hardhat_impersonateAccount",
        params: [studentAddr],
    });
    const studentSigner = await hre.ethers.getSigner(studentAddr);

    console.log("Attempting cancel as Student:", studentAddr);
    try {
        const tx = await contract.connect(studentSigner).cancelSession(sessionId);
        await tx.wait();
        console.log("Cancel Successful!");
    } catch (e) {
        console.error("Cancel Failed:", e.reason || e.message);
        if (e.data) console.error("Error Data:", e.data);
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
