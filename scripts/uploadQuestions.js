/* eslint-disable */
// Seeds Cloud Firestore from scripts/data/*.json using the Admin SDK.
// Usage: npm run upload:questions
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

const KEY_PATH = path.join(__dirname, 'serviceAccountKey.json');
const BATCH_SIZE = 500;

if (!fs.existsSync(KEY_PATH)) {
  console.error('Missing scripts/serviceAccountKey.json - see "Firebase setup" in README.md');
  process.exit(1);
}

initializeApp({ credential: cert(require(KEY_PATH)) });
const db = getFirestore();

const readJson = (name) => JSON.parse(fs.readFileSync(path.join(__dirname, 'data', name), 'utf8'));

const questionId = (q) =>
  crypto.createHash('sha1').update(`${q.categoryId}\n${q.question}`).digest('hex');

function validate(categories, questions) {
  const ids = new Set(categories.map((c) => c.id));
  const errors = [];
  categories.forEach((c) => {
    if (!c.id || !c.name) errors.push(`category missing id/name: ${JSON.stringify(c)}`);
  });
  questions.forEach((q, i) => {
    const where = `questions[${i}] (${String(q.question).slice(0, 40)})`;
    if (!ids.has(q.categoryId)) errors.push(`${where}: unknown categoryId "${q.categoryId}"`);
    if (!Number.isInteger(q.level) || q.level < 1) errors.push(`${where}: bad level`);
    if (!q.question) errors.push(`${where}: empty question`);
    if (!Array.isArray(q.options) || q.options.length !== 4) errors.push(`${where}: needs exactly 4 options`);
    if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3)
      errors.push(`${where}: correctIndex must be 0-3`);
    if (!['easy', 'medium', 'hard'].includes(q.difficulty)) errors.push(`${where}: bad difficulty`);
  });
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
}

async function commitInBatches(writes) {
  for (let i = 0; i < writes.length; i += BATCH_SIZE) {
    const batch = db.batch();
    writes.slice(i, i + BATCH_SIZE).forEach((w) => batch.set(w.ref, w.data, { merge: true }));
    await batch.commit();
    console.log(`  committed ${Math.min(i + BATCH_SIZE, writes.length)}/${writes.length}`);
  }
}

async function main() {
  const categories = readJson('categories.json');
  const questions = readJson('questions.json');
  validate(categories, questions);

  const writes = [
    ...categories.map(({ id, ...data }) => ({ ref: db.collection('categories').doc(id), data })),
    ...questions.map((q) => ({ ref: db.collection('questions').doc(questionId(q)), data: q })),
  ];
  console.log(`Uploading ${categories.length} categories and ${questions.length} questions...`);
  await commitInBatches(writes);

  await db
    .collection('meta')
    .doc('config')
    .set({ questionsVersion: FieldValue.increment(1) }, { merge: true });
  const { questionsVersion } = (await db.collection('meta').doc('config').get()).data();
  console.log(`Done. meta/config.questionsVersion = ${questionsVersion}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
