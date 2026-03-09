import axios from 'axios';

const PINATA_JWT = import.meta.env.VITE_PINATA_JWT;

export const uploadToIPFS = async (data) => {
    // If no JWT is provided, fall back to simulation for demo purposes
    if (!PINATA_JWT || PINATA_JWT.length < 20) {
        console.log("No valid VITE_PINATA_JWT found. Simulating Upload to IPFS...");
        return new Promise((resolve) => {
            setTimeout(() => {
                const fakeCid = "Qm" + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
                resolve(fakeCid);
            }, 1500);
        });
    }

    console.log("Uploading to Pinata...");
    try {
        const formData = new FormData();
        // data passed in is a string (encrypted content), so we create a Blob
        const blob = new Blob([data], { type: 'text/plain' });
        formData.append('file', blob, `doc-${Date.now()}.txt`);

        const metadata = JSON.stringify({
            name: `TutorConnect Verification Doc ${Date.now()}`,
        });
        formData.append('pinataMetadata', metadata);

        const options = JSON.stringify({
            cidVersion: 0,
        });
        formData.append('pinataOptions', options);

        const res = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${PINATA_JWT}`,
            },
            body: formData,
        });

        const resData = await res.json();

        if (!res.ok) {
            throw new Error(`Pinata Error: ${resData.error || res.statusText}`);
        }

        return resData.IpfsHash;
    } catch (error) {
        console.error("IPFS Upload Error:", error);
        alert("Real IPFS Upload failed. Check console. Falling back to simulation.");
        // Fallback or rethrow? For this app, let's rethrow so user knows
        throw error;
    }
};
