const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    const [deployer] = await hre.ethers.getSigners();
    console.log("Deploying contracts with the account:", deployer.address);

    const addresses = {};

    // 1. TutorRegistry
    const TutorRegistry = await hre.ethers.getContractFactory("TutorRegistry");
    const tutorRegistry = await TutorRegistry.deploy();
    await tutorRegistry.waitForDeployment();
    addresses.TutorRegistry = await tutorRegistry.getAddress();
    console.log("TutorRegistry deployed to:", addresses.TutorRegistry);

    // 2. SessionEscrow
    const SessionEscrow = await hre.ethers.getContractFactory("SessionEscrow");
    const sessionEscrow = await SessionEscrow.deploy();
    await sessionEscrow.waitForDeployment();
    addresses.SessionEscrow = await sessionEscrow.getAddress();
    console.log("SessionEscrow deployed to:", addresses.SessionEscrow);

    // 3. ReviewSystem
    const ReviewSystem = await hre.ethers.getContractFactory("ReviewSystem");
    const reviewSystem = await ReviewSystem.deploy(addresses.SessionEscrow);
    await reviewSystem.waitForDeployment();
    addresses.ReviewSystem = await reviewSystem.getAddress();
    console.log("ReviewSystem deployed to:", addresses.ReviewSystem);

    // 4. RecordingRegistry
    const RecordingRegistry = await hre.ethers.getContractFactory("RecordingRegistry");
    const recordingRegistry = await RecordingRegistry.deploy();
    await recordingRegistry.waitForDeployment();
    addresses.RecordingRegistry = await recordingRegistry.getAddress();
    console.log("RecordingRegistry deployed to:", addresses.RecordingRegistry);

    // Link ReviewSystem back to SessionEscrow
    await sessionEscrow.setReviewSystem(addresses.ReviewSystem);
    console.log("Linked ReviewSystem to SessionEscrow");

    // Save addresses to a JSON file (in smart-contracts folder)
    const addressesPath = path.join(__dirname, "../contract-addresses.json");
    fs.writeFileSync(addressesPath, JSON.stringify(addresses, null, 2));
    console.log("Addresses saved to:", addressesPath);

    // Sync with frontend config
    const frontendConfigPath = path.join(__dirname, "../../frontend/src/config/contracts.js");

    // Extract ABIs for frontend
    const abis = {
        TutorRegistry: require("../artifacts/contracts/TutorRegistry.sol/TutorRegistry.json").abi,
        SessionEscrow: require("../artifacts/contracts/SessionEscrow.sol/SessionEscrow.json").abi,
        ReviewSystem: require("../artifacts/contracts/ReviewSystem.sol/ReviewSystem.json").abi,
        RecordingRegistry: require("../artifacts/contracts/RecordingRegistry.sol/RecordingRegistry.json").abi
    };

    const frontendConfigContent = `
export const CONTRACT_ADDRESSES = ${JSON.stringify(addresses, null, 4)};

export const CONTRACT_ABIS = ${JSON.stringify(abis, null, 4)};
`;
    fs.writeFileSync(frontendConfigPath, frontendConfigContent);
    console.log("Frontend config and ABIs updated at:", frontendConfigPath);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
