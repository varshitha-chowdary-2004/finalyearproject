const fs = require('fs');
const path = require('path');

const datasetPath = path.join(__dirname, 'largeDataset.json');
const data = JSON.parse(fs.readFileSync(datasetPath, 'utf8'));

// Convert Reviews to CSV (Most useful for paper analysis)
let csv = 'studentId,tutorId,rating,subject\n';
data.reviews.forEach(r => {
    csv += `${r.studentId},${r.tutorId},${r.rating},${r.subject}\n`;
});

fs.writeFileSync(path.join(__dirname, 'largeDataset_reviews.csv'), csv);

// Convert Tutors to CSV
let tutorCsv = 'id,name,subject,rating,bio\n';
data.tutors.forEach(t => {
    tutorCsv += `${t.id},"${t.name}",${t.subject},${t.rating},"${t.bio.replace(/"/g, '""')}"\n`;
});
fs.writeFileSync(path.join(__dirname, 'largeDataset_tutors.csv'), tutorCsv);

console.log("CSV files generated: largeDataset_reviews.csv and largeDataset_tutors.csv");
