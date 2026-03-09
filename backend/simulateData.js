const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccount.json.json');

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

const mockTutors = [
    { id: 't1', name: 'Dr. Alice Smith', role: 'tutor', subject: 'Mathematics', bio: 'Expert in Calculus and Linear Algebra. 10 years experience.', rating: 4.8 },
    { id: 't2', name: 'Bob Johnson', role: 'tutor', subject: 'Physics', bio: 'Passionate about Quantum Mechanics and Relativity.', rating: 4.5 },
    { id: 't3', name: 'Charlie Davis', role: 'tutor', subject: 'Computer Science', bio: 'AI Researcher. Specializes in Machine Learning and Python.', rating: 4.9 },
    { id: 't4', name: 'Diana Prince', role: 'tutor', subject: 'Mathematics', bio: 'Geometry and Trigonometry specialist for high school.', rating: 4.2 },
    { id: 't5', name: 'Edward Norton', role: 'tutor', subject: 'History', bio: 'Global history and ancient civilizations.', rating: 3.8 },
    { id: 't6', name: 'Fiona Gallagher', role: 'tutor', subject: 'Computer Science', bio: 'Full-stack developer. React, Node, and Web3 expert.', rating: 4.7 }
];

const mockStudents = [
    { id: 's1', name: 'Student One', role: 'student' },
    { id: 's2', name: 'Student Two', role: 'student' },
    { id: 's3', name: 'Student Three', role: 'student' }
];

const mockReviews = [
    // Student 1 likes Math and CS
    { studentId: 's1', tutorId: 't1', rating: 5, subject: 'Mathematics' },
    { studentId: 's1', tutorId: 't3', rating: 5, subject: 'Computer Science' },
    { studentId: 's1', tutorId: 't4', rating: 4, subject: 'Mathematics' },

    // Student 2 likes Physics and History
    { studentId: 's2', tutorId: 't2', rating: 5, subject: 'Physics' },
    { studentId: 's2', tutorId: 't5', rating: 5, subject: 'History' },

    // Student 3 likes Web Development
    { studentId: 's3', tutorId: 't6', rating: 5, subject: 'Computer Science' },
    { studentId: 's3', tutorId: 't3', rating: 4, subject: 'Computer Science' }
];

async function seed() {
    console.log("Seeding database...");

    // Seed Users
    for (const tutor of mockTutors) {
        await db.collection('users').doc(tutor.id).set(tutor);
        console.log(`Added tutor: ${tutor.name}`);
    }

    for (const student of mockStudents) {
        await db.collection('users').doc(student.id).set(student);
        console.log(`Added student: ${student.name}`);
    }

    // Seed Reviews
    const reviewsRef = db.collection('reviews');
    for (const review of mockReviews) {
        await reviewsRef.add(review);
        console.log(`Added review for tutor ${review.tutorId}`);
    }

    console.log("Database seeded successfully!");
    process.exit(0);
}

seed().catch(err => {
    console.error("Seed failed:", err);
    process.exit(1);
});
