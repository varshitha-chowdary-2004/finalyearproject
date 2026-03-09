const { ethers } = require("hardhat");

async function main() {
    const receiverAddress = "0x92aDa9cB21581569aAd79D88ba9B188a5e71Cb62";
    const provider = ethers.provider;

    console.log(`Checking balance for ${receiverAddress}...`);
    const initialBalance = await provider.getBalance(receiverAddress);
    console.log(`Initial Balance: ${ethers.formatEther(initialBalance)} ETH`);

    if (initialBalance < ethers.parseEther("1.0")) {
        console.log("Balance low. Funding wallet...");
        const [sender] = await ethers.getSigners();
        console.log(`Sender: ${sender.address}`);

        const tx = await sender.sendTransaction({
            to: receiverAddress,
            value: ethers.parseEther("100.0")
        });

        await tx.wait();
        console.log(`Transaction successful: ${tx.hash}`);
    } else {
        console.log("Wallet already has sufficient funds.");
    }

    const finalBalance = await provider.getBalance(receiverAddress);
    console.log(`Final Balance: ${ethers.formatEther(finalBalance)} ETH`);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
