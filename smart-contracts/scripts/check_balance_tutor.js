const { ethers } = require("hardhat");

async function main() {
    const address = "0xb27c5eaea25d22300d0d2386d6923c9fd76af3a5";
    const provider = ethers.provider;
    const balance = await provider.getBalance(address);
    console.log(`Balance of ${address}: ${ethers.formatEther(balance)} ETH`);
}

main().catch(console.error);
