const admin = require("firebase-admin");
const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

function normalize(v) {
  return String(v || "").trim();
}

async function main() {
  const snap = await db.collection("users").get();

  console.log("TOTAL users:", snap.size);

  let ok = 0;
  let missing = 0;

  for (const doc of snap.docs) {
    const data = doc.data();
    const username = normalize(data.username);
    const userID = normalize(data.userID);

    if (username && userID) {
      ok++;
    } else {
      missing++;
      console.log("MISSING:", {
        uid: doc.id,
        name: data.name || "",
        username: data.username || "",
        userID: data.userID || "",
        email: data.email || ""
      });
    }
  }

  console.log("WITH username + userID:", ok);
  console.log("MISSING username or userID:", missing);
}

main().catch(console.error);