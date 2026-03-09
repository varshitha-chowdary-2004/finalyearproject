const { ethers } = require("hardhat");

async function main() {
    const receiverAddress = "0x92aDa9cB21581569aAd79D88ba9B188a5e71Cb62";
    console.log(`Sending ETH to ${receiverAddress}...`);

    const [sender] = await ethers.getSigners();
    console.log(`Sender: ${sender.address}`);

    const tx = await sender.sendTransaction({
        to: receiverAddress,
        value: ethers.parseEther("100.0")
    });

    await tx.wait();
    console.log(`Transaction successful: ${tx.hash}`);
    console.log("Sent 100 ETH to user wallet.");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
