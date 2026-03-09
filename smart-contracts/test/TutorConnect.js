const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TutorConnect System", function () {
    let TutorRegistry, tutorRegistry;
    let SessionEscrow, sessionEscrow;
    let ReviewSystem, reviewSystem;
    let admin, student, tutor;

    beforeEach(async function () {
        [admin, student, tutor] = await ethers.getSigners();

        TutorRegistry = await ethers.getContractFactory("TutorRegistry");
        tutorRegistry = await TutorRegistry.deploy();

        SessionEscrow = await ethers.getContractFactory("SessionEscrow");
        sessionEscrow = await SessionEscrow.deploy();

        ReviewSystem = await ethers.getContractFactory("ReviewSystem");
        reviewSystem = await ReviewSystem.deploy(await sessionEscrow.getAddress());

        await sessionEscrow.setReviewSystem(await reviewSystem.getAddress());
    });

    describe("TutorRegistry", function () {
        it("Should allow admin to verify a tutor", async function () {
            const cid = "QmTest123";
            await tutorRegistry.verifyTutor(tutor.address, cid);
            const [isVerified, docCid] = await tutorRegistry.getTutor(tutor.address);
            expect(isVerified).to.equal(true);
            expect(docCid).to.equal(cid);
        });

        it("Should only allow admin to verify", async function () {
            await expect(
                tutorRegistry.connect(student).verifyTutor(tutor.address, "cid")
            ).to.be.revertedWith("Only admin");
        });
    });

    describe("SessionEscrow & ReviewSystem", function () {
        const amount = ethers.parseEther("1.0");

        it("Should handle a full session lifecycle", async function () {
            // 1. Booking
            await sessionEscrow.connect(student).bookSession(tutor.address, { value: amount });
            let session = await sessionEscrow.sessions(1);
            expect(session.amount).to.equal(amount);
            expect(session.state).to.equal(0); // Created

            // 2. Start session (both confirm)
            await sessionEscrow.connect(student).confirmStart(1);
            await sessionEscrow.connect(tutor).confirmStart(1);
            session = await sessionEscrow.sessions(1);
            expect(session.state).to.equal(1); // Confirmed

            // 3. End session (both confirm)
            const initialTutorBalance = await ethers.provider.getBalance(tutor.address);
            await sessionEscrow.connect(student).confirmEnd(1);
            await sessionEscrow.connect(tutor).confirmEnd(1);

            const finalTutorBalance = await ethers.provider.getBalance(tutor.address);
            expect(finalTutorBalance).to.be.gt(initialTutorBalance);

            session = await sessionEscrow.sessions(1);
            expect(session.state).to.equal(2); // Completed

            // 4. Submit Review
            const reviewHash = "QmReview123";
            await sessionEscrow.connect(student).submitReview(1, reviewHash);

            const reviews = await reviewSystem.getTutorReviews(tutor.address);
            expect(reviews.length).to.equal(1);
            expect(reviews[0].metadataHash).to.equal(reviewHash);
        });

        it("Should allow student to cancel within 10 minutes", async function () {
            await sessionEscrow.connect(student).bookSession(tutor.address, { value: amount });
            await sessionEscrow.connect(student).confirmStart(1);
            await sessionEscrow.connect(tutor).confirmStart(1);

            const initialStudentBalance = await ethers.provider.getBalance(student.address);
            await sessionEscrow.connect(student).cancelSession(1);

            const finalStudentBalance = await ethers.provider.getBalance(student.address);
            // Balance should be back near initial (minus gas)
            expect(finalStudentBalance).to.be.gt(initialStudentBalance - ethers.parseEther("0.1"));

            const session = await sessionEscrow.sessions(1);
            expect(session.state).to.equal(3); // Cancelled
        });
    });
});
