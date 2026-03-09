const fs = require('fs');
const path = require('path');

const NUM_TUTORS = 300;
const NUM_STUDENTS = 1500;
const NUM_SESSIONS = 25000; // Aiming for 20k+
const SUBJECTS = ['Mathematics', 'Physics', 'Computer Science', 'History', 'English', 'Biology', 'Chemistry'];

function generateData() {
    console.log(`Generating ${NUM_TUTORS} tutors, ${NUM_STUDENTS} students, and ${NUM_SESSIONS} sessions...`);

    const tutors = [];
    for (let i = 1; i <= NUM_TUTORS; i++) {
        const subject = SUBJECTS[Math.floor(Math.random() * SUBJECTS.length)];
        tutors.push({
            id: `t${i}`,
            name: `Tutor ${i}`,
            subject: subject,
            bio: `Expert in ${subject} with several years of teaching experience. Specialized in various topics within the field.`,
            rating: (Math.random() * 2 + 3).toFixed(1) // Random rating between 3.0 and 5.0
        });
    }

    const students = [];
    for (let i = 1; i <= NUM_STUDENTS; i++) {
        // Assign each student 1-2 primary interests
        const interests = [];
        interests.push(SUBJECTS[Math.floor(Math.random() * SUBJECTS.length)]);
        if (Math.random() > 0.5) interests.push(SUBJECTS[Math.floor(Math.random() * SUBJECTS.length)]);

        students.push({
            id: `s${i}`,
            name: `Student ${i}`,
            interests: [...new Set(interests)]
        });
    }

    const reviews = [];
    for (let i = 0; i < NUM_SESSIONS; i++) {
        const student = students[Math.floor(Math.random() * students.length)];
        // Bias: Find a tutor that matches student interests 70% of the time
        let tutor;
        if (Math.random() < 0.7) {
            const interest = student.interests[Math.floor(Math.random() * student.interests.length)];
            const potentialTutors = tutors.filter(t => t.subject === interest);
            tutor = potentialTutors[Math.floor(Math.random() * potentialTutors.length)] || tutors[Math.floor(Math.random() * tutors.length)];
        } else {
            tutor = tutors[Math.floor(Math.random() * tutors.length)];
        }

        // Ratings: Higher rating if it matches interest
        let rating = Math.floor(Math.random() * 3) + 3; // base 3-5
        if (student.interests.includes(tutor.subject)) {
            if (Math.random() > 0.2) rating = Math.max(rating, 4 + Math.floor(Math.random() * 2)); // mostly 4-5
        }

        reviews.push({
            studentId: student.id,
            tutorId: tutor.id,
            rating: rating,
            subject: tutor.subject
        });
    }

    const data = {
        tutors,
        students,
        reviews
    };

    const outPath = path.join(__dirname, 'largeDataset.json');
    fs.writeFileSync(outPath, JSON.stringify(data, null, 2));
    console.log(`Successfully generated dataset at ${outPath}`);
    console.log(`Summary: ${tutors.length} Tutors | ${students.length} Students | ${reviews.length} Reviews`);
}

generateData();
