const { Matrix, SingularValueDecomposition } = require('ml-matrix');
const stringSimilarity = require('string-similarity');
const fs = require('fs');
const path = require('path');

// 1. Load Data
const datasetPath = path.join(__dirname, 'largeDataset.json');
if (!fs.existsSync(datasetPath)) {
    console.error("Dataset not found. Please run generateLargeDataset.js first.");
    process.exit(1);
}

const { tutors: mockTutors, students, reviews: allReviews } = JSON.parse(fs.readFileSync(datasetPath, 'utf8'));

// OPTIMIZATION: Use a representative subset for SVD calculation speed
// 500 students x 150 tutors = 75,000 cells (MUCH faster than 1,500x300)
const tutorsSubset = mockTutors.slice(0, 150);
const tutorIds = tutorsSubset.map(t => t.id);

// We need to filter reviews to only include these tutors
const reviewsFilteredByTutor = allReviews.filter(r => tutorIds.includes(r.tutorId));

const studentIdsRaw = [...new Set(reviewsFilteredByTutor.map(r => r.studentId))].slice(0, 500);
const studentIdToIndex = new Map(studentIdsRaw.map((id, index) => [id, index]));
const studentIds = studentIdsRaw;

// These are the reviews we will use for the matrix
const matrixReviews = reviewsFilteredByTutor.filter(r => studentIdToIndex.has(r.studentId));

console.log(`Matrix Optimized: ${studentIds.length} Students | ${tutorIds.length} Tutors | ${matrixReviews.length} Reviews`);

// Map tutor IDs to indices for fast lookup
const tutorIdToIndex = new Map(tutorIds.map((id, index) => [id, index]));

// Pre-calculate user-item rating Map
const ratingMap = new Map();
matrixReviews.forEach(r => {
    ratingMap.set(`${r.studentId}:${r.tutorId}`, r.rating);
});

// Calculate user averages
const studentAverages = new Map();
studentIds.forEach(sId => {
    const sReviews = matrixReviews.filter(r => r.studentId === sId);
    if (sReviews.length > 0) {
        studentAverages.set(sId, sReviews.reduce((sum, r) => sum + r.rating, 0) / sReviews.length);
    } else {
        studentAverages.set(sId, 3);
    }
});

// Optimized SVD function
function runOptimizedSVD(excludeReview, targetStudentId, applyMeanCentering = true) {
    const rows = studentIds.length;
    const cols = tutorIds.length;
    const data = new Array(rows);

    for (let i = 0; i < rows; i++) {
        const sId = studentIds[i];
        const avg = studentAverages.get(sId);
        data[i] = new Array(cols);
        for (let j = 0; j < cols; j++) {
            const tId = tutorIds[j];
            let val = 0;

            // Exclude the test review
            if (excludeReview && excludeReview.studentId === sId && excludeReview.tutorId === tId) {
                val = 0; // treated as unknown
            } else {
                const rating = ratingMap.get(`${sId}:${tId}`);
                if (rating) {
                    val = applyMeanCentering ? (rating - avg) : rating;
                } else {
                    val = 0;
                }
            }
            data[i][j] = val;
        }
    }

    const A = new Matrix(data);
    const svd = new SingularValueDecomposition(A);
    const A_hat = svd.leftSingularVectors.mmul(svd.diagonalMatrix).mmul(svd.rightSingularVectors.transpose());

    const sIdx = studentIdToIndex.get(targetStudentId);
    if (sIdx === undefined) return new Array(cols).fill(3);

    const predictions = A_hat.getRow(sIdx);

    if (applyMeanCentering) {
        const avg = studentAverages.get(targetStudentId);
        return predictions.map(p => Math.min(5, Math.max(1, p + avg)));
    }
    return predictions.map(p => Math.min(5, Math.max(1, p)));
}

// Validation Logic
async function validate() {
    console.log("\n--------------------------------------------------");
    console.log("🤖 TUTORCONNECT AI ENGINE VALIDATION REPORT (500 SAMPLES)");
    console.log("--------------------------------------------------");
    console.log(`Target Sample Size: 500 reviews`);
    console.log("Starting benchmark at: " + new Date().toLocaleTimeString());

    const startTimeOverall = Date.now();

    let baselineError = 0;
    let hybridError = 0;
    let hitCount3 = 0;
    let hitCount10 = 0;
    let mrrSum = 0;
    let mrr10Sum = 0;
    let precisionAt3Sum = 0;

    const SAMPLE_SIZE = 500;
    // Shuffle and pick 500 random reviews from matrix-compatible set
    const sampledReviews = matrixReviews.sort(() => 0.5 - Math.random()).slice(0, SAMPLE_SIZE);

    console.log(`Validating with sample size of ${SAMPLE_SIZE} reviews...`);

    for (let idx = 0; idx < sampledReviews.length; idx++) {
        const testReview = sampledReviews[idx];

        // 1. Baseline SVD
        const baselinePredictions = runOptimizedSVD(testReview, testReview.studentId, false);
        const baselinePred = baselinePredictions[tutorIdToIndex.get(testReview.tutorId)];
        baselineError += Math.pow(baselinePred - testReview.rating, 2);

        // 2. Hybrid (SVD + Semantic Simulation)
        const svdPredictions = runOptimizedSVD(testReview, testReview.studentId, true);
        const hybridScores = svdPredictions.map((svdPred, i) => {
            const tutor = tutorsSubset[i];
            const searchQuery = testReview.subject;
            const textToMatch = `${tutor.subject} ${tutor.bio}`.toLowerCase();
            const semanticScore = stringSimilarity.compareTwoStrings(searchQuery.toLowerCase(), textToMatch);

            const normSVD = (svdPred - 1) / 4;
            return (normSVD * 0.6) + (semanticScore * 0.4);
        });

        const hybridPred = (hybridScores[tutorIdToIndex.get(testReview.tutorId)] * 4) + 1;
        hybridError += Math.pow(hybridPred - testReview.rating, 2);

        // Metrics
        const ranked = hybridScores.map((score, i) => ({ id: tutorIds[i], score }))
            .sort((a, b) => b.score - a.score);

        const rank = ranked.findIndex(p => p.id === testReview.tutorId) + 1;

        if (rank <= 3) hitCount3++;
        if (rank <= 10) hitCount10++;
        mrrSum += 1 / rank;
        if (rank <= 10) mrr10Sum += 1 / rank;

        const top3 = ranked.slice(0, 3);
        const relevant = top3.filter(p => {
            const r = ratingMap.get(`${testReview.studentId}:${p.id}`);
            return r && r >= 4;
        }).length;
        precisionAt3Sum += relevant / 3;

        // Log progress every 50 samples
        if ((idx + 1) % 50 === 0) {
            const elapsed = (Date.now() - startTimeOverall) / 1000;
            const estimatedTotal = (elapsed / (idx + 1)) * SAMPLE_SIZE;
            const remaining = estimatedTotal - elapsed;
            console.log(`Progress: ${idx + 1}/${SAMPLE_SIZE} | RMSE: ${Math.sqrt(hybridError / (idx + 1)).toFixed(4)} | Elapsed: ${elapsed.toFixed(1)}s | Est. Remaining: ${remaining.toFixed(1)}s`);
        }
    }

    const baselineRMSE = Math.sqrt(baselineError / SAMPLE_SIZE);
    const hybridRMSE = Math.sqrt(hybridError / SAMPLE_SIZE);
    const hitRate3 = (hitCount3 / SAMPLE_SIZE) * 100;
    const hitRate10 = (hitCount10 / SAMPLE_SIZE) * 100;
    const mrr = mrrSum / SAMPLE_SIZE;
    const mrr10 = mrr10Sum / SAMPLE_SIZE;
    const precisionAt3 = (precisionAt3Sum / SAMPLE_SIZE) * 100;

    const totalDuration = (Date.now() - startTimeOverall) / 1000;

    console.log("\n--- Final Results ---");
    console.log(`[DATASET] Matrix Size: ${studentIds.length}x${tutorIds.length} | Test Samples: ${SAMPLE_SIZE}`);
    console.log(`[EXECUTION] Total Time Taken: ${totalDuration.toFixed(2)} seconds (${(totalDuration / 60).toFixed(2)} mins)`);
    console.log(`[SVDONLY] RMSE: ${baselineRMSE.toFixed(4)}`);
    console.log(`[HYBRID ] RMSE: ${hybridRMSE.toFixed(4)}`);
    console.log(`[IMPROVE] Performance Gain: ${(((baselineRMSE - hybridRMSE) / baselineRMSE) * 100).toFixed(2)}%`);
    console.log(`[RANKING] MRR (Overall): ${mrr.toFixed(4)}`);
    console.log(`[RANKING] MRR @ 10: ${mrr10.toFixed(4)}`);
    console.log(`[RANKING] Hit Rate @ 3: ${hitRate3.toFixed(2)}%`);
    console.log(`[RANKING] Hit Rate @ 10: ${hitRate10.toFixed(2)}%`);
    console.log(`[RANKING] Precision @ 3: ${precisionAt3.toFixed(2)}%`);
    console.log("--------------------------------------------------");
}

validate();
