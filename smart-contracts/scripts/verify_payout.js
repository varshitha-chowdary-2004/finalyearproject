const { ethers } = require("hardhat");

async function main() {
    const tutorAddress = "0xb27c5eaea25d22300d0d2386d6923c9fd76af3a5";
    const studentAddress = "0xf2c0c6a2041f1af9b661c3b697a80765d6d5b31c";
    const provider = ethers.provider;

    const tutorBalance = await provider.getBalance(tutorAddress);
    const studentBalance = await provider.getBalance(studentAddress);

    console.log("--- Payout Verification ---");
    console.log(`Tutor Address: ${tutorAddress}`);
    console.log(`Tutor Balance: ${ethers.formatEther(tutorBalance)} ETH`);
    console.log(`(Should be > 100.0 ETH if they received payment)`);
    console.log("---------------------------");
    console.log(`Student Address: ${studentAddress}`);
    console.log(`Student Balance: ${ethers.formatEther(studentBalance)} ETH`);
}

main().catch(console.error);
