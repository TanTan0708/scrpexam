// Run ONCE from your computer:  node scripts/seed.js
// It reads the mock exam .md files in /data and uploads them to Firestore.
const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const fs = require("fs");
const path = require("path");
const { parseQuestions, parseKey, parseSimpleKey } = require("./parse.cjs");

initializeApp({ credential: cert(require("../serviceAccountKey.json")) });
const db = getFirestore();

const EXAMS = [
  { id: "basic", title: "Basic Microbiology", file: "basic_microbiology_mock_examination.md" },
  { id: "ecology", title: "Microbial Ecology", file: "microbial_ecology_mock_examination.md" },
  { id: "physiology", title: "Microbial Physiology", file: "microbial_physiology_mock_examination.md" },
  { id: "virology", title: "Virology", file: "virology_mock_examination.md" },
  { id: "food", title: "Food Microbiology", file: "food_microbiology_mock_examination.md" },
  { id: "medical", title: "Medical Microbiology", file: "medical_microbiology_mock_examination.md" },
];

async function run() {
  for (const exam of EXAMS) {
    const dataDir = path.join(__dirname, "..", "data");
    const text = fs.readFileSync(path.join(dataDir, exam.file), "utf8");
    const questions = parseQuestions(text);

    // answer key: first try the one inside the exam file,
    // then a separate file like virology_answer_key.md
    let key = parseKey(text);
    const keyFile = path.join(dataDir, exam.file.replace("_mock_examination", "_answer_key"));
    if (Object.keys(key).length === 0 && fs.existsSync(keyFile)) {
      key = parseSimpleKey(fs.readFileSync(keyFile, "utf8"));
    }

    await db.collection("tests").doc(exam.id).set({ title: exam.title, questions });
    if (Object.keys(key).length > 0) {
      await db.collection("answerKeys").doc(exam.id).set({ answers: key });
    }
    console.log(exam.title + ": " + questions.length + " questions, " + Object.keys(key).length + " answers in key");
    if (Object.keys(key).length < questions.length) console.log("  WARNING: answer key is incomplete for " + exam.title);
  }
  console.log("Done!");
}
run();
