const admin = require("firebase-admin");
const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

async function main() {
  const usersSnap = await db.collection("users").get();
  let count = 0;

  for (const doc of usersSnap.docs) {
    const data = doc.data() || {};
    await db.collection("leaderboard").doc(doc.id).set({
      name: data.name || "",
      userID: data.userID || "",
      username: data.username || "",
      score: Number(data.score || 0),
      badge: data.badge || "🌱 Beginner",
      cardsWon: Number(data.cardsWon || 0),
      gold: Number(data.gold || 0),
      silver: Number(data.silver || 0),
      bronze: Number(data.bronze || 0),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });

    count++;
    console.log(`Leaderboard synced ${count}: ${doc.id}`);
  }

  console.log(`Done ✅ Synced ${count} leaderboard docs.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
