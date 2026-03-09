const express = require('express');
const cors = require('cors');
const { Matrix, SingularValueDecomposition } = require('ml-matrix');
require('dotenv').config();
const { ethers } = require('ethers');
const jwt = require('jsonwebtoken');

// ABI for TutorRegistry (Simplified for verification)
const TUTOR_REGISTRY_ABI = [
    "function verifyTutor(address _tutor, string memory _documentCid) external"
];
// Deployment Constants (Polygon Amoy Testnet)
const RPC_URL = "https://polygon-amoy.infura.io/v3/74a583d4c8bf45639b4ee37d330654e7";
const TUTOR_REGISTRY_ADDRESS = "0xD8bdb71f7752C9ba080f307c9DE7B28F04Fe16DA";
const SESSION_ESCROW_ADDRESS = "0xC1b799740c105476d38426a50C24a4a78b6AD6FF";

const SESSION_ESCROW_ABI = [
    "event SessionBooked(uint256 indexed sessionId, address student, address tutor, uint256 amount)",
    "event SessionStarted(uint256 indexed sessionId, uint256 startTime)",
    "event SessionCancelled(uint256 indexed sessionId, address byWho)",
    "event SessionCompleted(uint256 indexed sessionId, string metadataHash)",
    "event FundsReleased(uint256 indexed sessionId, address recipient, uint256 amount)"
];

const app = express();
app.use(cors());
app.use(express.json());

const admin = require('firebase-admin');

// Initialize Firebase Admin
const serviceAccount = require('./serviceAccount.json.json');
admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});
const db = admin.firestore();

const stringSimilarity = require('string-similarity');

// SVD Calculation Function with Hybrid Intelligence
const getSVDRecommendations = async (targetStudentId, searchQuery = "") => {
    try {
        // 1. Fetch all reviews and tutors
        const reviewsSnapshot = await db.collection('reviews').get();
        const tutorsSnapshot = await db.collection('users').where('role', '==', 'tutor').get();

        const reviews = reviewsSnapshot.docs.map(doc => doc.data());
        const tutorProfiles = tutorsSnapshot.docs.reduce((acc, doc) => {
            acc[doc.id] = { id: doc.id, ...doc.data() };
            return acc;
        }, {});

        const studentIds = [...new Set(reviews.map(r => r.studentId))];
        const tutorIds = Object.keys(tutorProfiles);

        if (tutorIds.length === 0) return [];

        // Fallback for new students or no reviews: Search similarity + Average Rating
        if (reviews.length === 0 || studentIds.indexOf(targetStudentId) === -1) {
            console.log("New student or no reviews. Using semantic fallback...");
            return Object.values(tutorProfiles).map(tutor => {
                const textToMatch = `${tutor.subject} ${tutor.bio || ""}`.toLowerCase();
                const semanticScore = searchQuery ? stringSimilarity.compareTwoStrings(searchQuery.toLowerCase(), textToMatch) : 0;
                return {
                    ...tutor,
                    score: (tutor.rating || 0) / 5 + semanticScore,
                    isRecommendation: true
                };
            }).sort((a, b) => b.score - a.score);
        }

        // 2. Build Rating Matrix (Rows: Students, Cols: Tutors)
        // Optimization (Paper 1): Mean Centering to handle biased raters
        const matrixData = studentIds.map(sId => {
            const studentReviews = reviews.filter(r => r.studentId === sId);
            const avgRating = studentReviews.length > 0
                ? studentReviews.reduce((sum, r) => sum + r.rating, 0) / studentReviews.length
                : 3;

            return tutorIds.map(tId => {
                const review = reviews.find(r => r.studentId === sId && r.tutorId === tId);
                // Center the data: rating - avgRating. If no rating, use 0 (neutral)
                return review ? review.rating - avgRating : 0;
            });
        });

        const A = new Matrix(matrixData);
        const svd = new SingularValueDecomposition(A);
        const A_hat = svd.leftSingularVectors.mmul(svd.diagonalMatrix).mmul(svd.rightSingularVectors.transpose());

        // 3. Extract recommendations and blend with Semantic Similarity (Paper 2 & 5)
        const studentIdx = studentIds.indexOf(targetStudentId);
        const predictions = A_hat.getRow(studentIdx);

        return tutorIds.map((tId, idx) => {
            const tutor = tutorProfiles[tId];
            const svdScore = predictions[idx];

            // Normalize SVD score to 0-1 range roughly
            const normalizedSVD = (svdScore + 5) / 10;

            // Semantic Score (matches search query with tutor expertise)
            const textToMatch = `${tutor.subject} ${tutor.bio || ""}`.toLowerCase();
            const semanticScore = searchQuery ? stringSimilarity.compareTwoStrings(searchQuery.toLowerCase(), textToMatch) : 0;

            // Hybrid Weighting: 60% SVD, 40% Semantic
            const hybridScore = (normalizedSVD * 0.6) + (semanticScore * 0.4);

            return {
                ...tutor,
                score: hybridScore.toFixed(4),
                isRecommendation: true,
                svdComponent: svdScore.toFixed(2),
                semanticComponent: semanticScore.toFixed(2)
            };
        }).sort((a, b) => b.score - a.score);

    } catch (error) {
        console.error("SVD Error:", error);
        return [];
    }
};

app.get('/recommendations/:studentId', async (req, res) => {
    const { studentId } = req.params;
    const { q = "" } = req.query; // Accept search query for hybrid matching
    console.log(`Generating hybrid recommendations for student: ${studentId}, query: ${q}`);
    const recommendations = await getSVDRecommendations(studentId, q);
    res.json(recommendations);
});

app.get('/search', (req, res) => {
    const { lat, lon, radius = 5, subject } = req.query;

    if (!lat || !lon) return res.status(400).json({ error: "Missing lat/lon" });

    const results = Object.values(tutorProfiles)
        .map(tutor => {
            const dist = getDistance(parseFloat(lat), parseFloat(lon), tutor.lat, tutor.lon);
            return { ...tutor, distance: dist.toFixed(2) };
        })
        .filter(tutor => {
            const radiusMatch = tutor.distance <= parseFloat(radius);
            const subjectMatch = subject ? tutor.subject.toLowerCase() === subject.toLowerCase() : true;
            return radiusMatch && subjectMatch;
        })
        .sort((a, b) => a.distance - b.distance);

    res.json(results);
});

// Jitsi JWT Generation
app.get('/token', (req, res) => {
    const { name, email, avatar, room } = req.query;

    // Create a Jitsi-compatible JWT
    // https://github.com/jitsi/lib-jitsi-meet/blob/master/doc/tokens.md
    const token = jwt.sign({
        context: {
            user: {
                avatar: avatar || "",
                name: name || "Test User",
                email: email || "test@example.com"
            },
            features: {
                recording: true,
                livestreaming: true,
                screenSharing: true
            }
        },
        aud: "jitsi",
        iss: "my-tutor-app",
        sub: "meet.jit.si",
        room: room || "*"
    }, process.env.JWT_SECRET || "fallback_secret", { expiresIn: '1h' });

    res.json({ token });
});

// Admin Verification Endpoint (Real Blockchain Transaction)
app.post('/verify-tutor', async (req, res) => {
    const { tutorAddress, documentCid } = req.body;

    if (!tutorAddress || !documentCid) {
        return res.status(400).json({ success: false, message: "Missing address or CID" });
    }

    console.log(`Verifying tutor ${tutorAddress} on-chain...`);

    try {
        const provider = new ethers.JsonRpcProvider(RPC_URL);
        // Use the Admin Private Key from .env
        const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
        const contract = new ethers.Contract(TUTOR_REGISTRY_ADDRESS, TUTOR_REGISTRY_ABI, wallet);

        // Call the contract
        const tx = await contract.verifyTutor(tutorAddress, documentCid);
        console.log("Transaction sent:", tx.hash);

        // Wait for confirmation
        await tx.wait();
        console.log("Transaction confirmed");

        res.json({ success: true, message: `Tutor verified! Tx: ${tx.hash}` });
    } catch (error) {
        console.error("Verification failed:", error);
        res.status(500).json({ success: false, message: error.message });
    }
});

const PORT = 3001;
const server = app.listen(PORT, async () => {
    console.log(`Server running on port ${PORT}`);

    // Initialize Blockchain Event Polling for Terminal Logging
    // Note: Public RPCs often fail with "filter not found". 
    // We use getLogs polling for better reliability on testnets.
    try {
        const provider = new ethers.JsonRpcProvider(RPC_URL);
        const sessionEscrow = new ethers.Contract(SESSION_ESCROW_ADDRESS, SESSION_ESCROW_ABI, provider);

        console.log(`[BLOCKCHAIN] Polling for events on ${SESSION_ESCROW_ADDRESS}...`);

        let lastBlock = await provider.getBlockNumber();

        setInterval(async () => {
            try {
                const currentBlock = await provider.getBlockNumber();
                if (currentBlock <= lastBlock) return;

                // Fetch new logs
                const logs = await provider.getLogs({
                    address: SESSION_ESCROW_ADDRESS,
                    fromBlock: lastBlock + 1,
                    toBlock: currentBlock
                });

                for (const log of logs) {
                    const parsed = sessionEscrow.interface.parseLog(log);
                    if (!parsed) continue;

                    if (parsed.name === "SessionBooked") {
                        const { sessionId, student, tutor, amount } = parsed.args;
                        const formattedAmount = ethers.formatEther(amount);
                        console.log("\n" + "=".repeat(50));
                        console.log("🚀 SESSION CREATED SUCCESSFULLY");
                        console.log(`ID: ${sessionId}`);
                        console.log(`FROM: ${student} (Student)`);
                        console.log(`TO:   ${tutor} (Tutor)`);
                        console.log(`AMOUNT: ${formattedAmount} MATIC`);
                        console.log("=".repeat(50) + "\n");
                    } else if (parsed.name === "SessionStarted") {
                        const { sessionId } = parsed.args;
                        console.log(`\n▶️ SESSION STARTED: ID ${sessionId} (Active on Blockchain)\n`);
                    } else if (parsed.name === "SessionCancelled") {
                        const { sessionId, byWho } = parsed.args;
                        console.log(`\n❌ SESSION CANCELLED: ID ${sessionId} by ${byWho}\n`);
                    } else if (parsed.name === "SessionCompleted") {
                        const { sessionId } = parsed.args;
                        console.log(`\n✅ SESSION COMPLETED: ID ${sessionId}\n`);
                    } else if (parsed.name === "FundsReleased") {
                        const { sessionId, recipient, amount } = parsed.args;
                        const formattedAmount = ethers.formatEther(amount);
                        console.log(`\n💰 FUNDS RELEASED: ${formattedAmount} POL sent to ${recipient} (Session ${sessionId})\n`);
                    }
                }

                lastBlock = currentBlock;
            } catch (err) {
                // Ignore transient RPC errors
            }
        }, 60000); // Poll every 60 seconds (low priority to save RPC limits)

    } catch (error) {
        console.error("Failed to initialize blockchain polling:", error.message);
    }

    // 🕒 Firestore Timeline Logging (for detailed terminal visibility)
    console.log("[FIREBASE] Monitoring sessions for timeline updates...");
    db.collection('sessions').onSnapshot(snapshot => {
        snapshot.docChanges().forEach(change => {
            const data = change.doc.data();
            const id = change.doc.id;
            const bcId = data.blockchainSessionId || "N/A";

            if (change.type === 'added') return; // Handled by SessionBooked event

            // Log readiness
            if (change.type === 'modified') {
                const prev = snapshot.docs.find(d => d.id === id)?.data(); // Simple diff

                if (data.status === 'active' && (!prev || prev.status !== 'active')) {
                    console.log(`\n📅 SESSION LIVE: ${data.subject} (ID: ${bcId})`);
                }

                if (data.tutorReady && (!prev || !prev.tutorReady)) {
                    console.log(`👤 [Tutor] ${data.tutorName} is READY (ID: ${bcId})`);
                }
                if (data.studentReady && (!prev || !prev.studentReady)) {
                    console.log(`👤 [Student] ${data.studentName} is READY (ID: ${bcId})`);
                }

                // Log End Confirmations (Blockchain pending)
                if (data.tutorConfirmedEnd && (!prev || !prev.tutorConfirmedEnd)) {
                    console.log(`🏁 [Tutor] Confirmed End (Waiting for Student) (ID: ${bcId})`);
                }
                if (data.studentConfirmedEnd && (!prev || !prev.studentConfirmedEnd)) {
                    console.log(`🏁 [Student] Confirmed End (Waiting for Tutor) (ID: ${bcId})`);
                }
            }
        });
    }, err => console.error("Firestore Timeline Error:", err));
});
