const admin = require("firebase-admin");
const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const auth = admin.auth();
const db = admin.firestore();

async function main() {
  const email = "officialpharmagame@gmail.com";

  const userRecord = await auth.getUserByEmail(email);
  const uid = userRecord.uid;

  await db.collection("users").doc(uid).set({
    name: "pharmaGAME Owner",
    email,
    admin: true,
    userID: "OWNER001",
    username: "owner",
    score: 0,
    cardsWon: 0,
    gold: 0,
    silver: 0,
    bronze: 0,
    badge: "🌱 Beginner",
    paymentStatus: "unpaid",
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  }, { merge: true });

  await db.collection("usernames").doc("owner").set({
    email,
    uid,
    username: "owner",
    userID: "OWNER001",
    name: "pharmaGAME Owner",
    updatedAtMs: Date.now()
  }, { merge: true });

  await db.collection("userIds").doc("owner001").set({
    email,
    uid,
    userID: "OWNER001",
    username: "owner",
    name: "pharmaGAME Owner",
    updatedAtMs: Date.now()
  }, { merge: true });

  console.log("Owner Firestore docs created successfully ✅");
  console.log("UID:", uid);
}

main().catch(err => {
  console.error("Failed:", err);
  process.exit(1);
});