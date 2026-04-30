const admin = require("firebase-admin");
const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

function normalize(v) {
  return String(v || "").trim().toLowerCase();
}

function placeholderEmailFromUser(data, uid) {
  const userID = normalize(data.userID);
  const username = normalize(data.username);
  const base = userID || username || uid.toLowerCase();
  return `${base}@pharmagame.local`;
}

async function rebuildLookups() {
  const snap = await db.collection("users").get();

  console.log("TOTAL USERS:", snap.size);

  for (const doc of snap.docs) {
    const data = doc.data();
    const uid = doc.id;
    const username = normalize(data.username);
    const userID = normalize(data.userID);
    const email = normalize(data.email) || placeholderEmailFromUser(data, uid);

    if (!username && !userID) {
      console.log("SKIPPED - missing username and userID:", uid, data.name || "");
      continue;
    }

    if (username) {
      await db.collection("usernames").doc(username).set({
        email,
        uid,
        username,
        userID,
        name: data.name || "",
        rebuiltAtMs: Date.now()
      }, { merge: true });
    }

    if (userID) {
      await db.collection("userIds").doc(userID).set({
        email,
        uid,
        userID,
        username,
        name: data.name || "",
        rebuiltAtMs: Date.now()
      }, { merge: true });
    }

    console.log("REBUILT:", username || "-", userID || "-", uid);
  }

  console.log("lookup rebuild complete ✅");
}

rebuildLookups().catch(console.error);