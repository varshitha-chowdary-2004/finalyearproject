const { ethers } = require("hardhat");

async function main() {
    const accountsToFund = [
        "0x93310ce841807547E355369603431bAdF0E1C4dF",
        "0x6679FE6EC16aC296CE96b87Dc118DFE93Db8fe1b"
    ];

    const fundAmount = ethers.parseEther("100.0");
    const [sender] = await ethers.getSigners();

    console.log(`--- Funding Accounts from ${sender.address} ---`);

    for (const address of accountsToFund) {
        console.log(`Sending 100 ETH to ${address}...`);
        try {
            const tx = await sender.sendTransaction({
                to: address,
                value: fundAmount
            });
            await tx.wait();
            console.log(`Success! Tx Hash: ${tx.hash}\n`);
        } catch (error) {
            console.error(`Failed to fund ${address}:`, error.message);
        }
    }

    console.log("--- Funding Complete ---");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
