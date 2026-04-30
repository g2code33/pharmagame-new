const admin = require("firebase-admin");
const migration = require("./migration-data.json");
const serviceAccount = require("./serviceAccountKey.json");

const DEFAULT_PASSWORD = "pharmaGAME";

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();
const auth = admin.auth();

function normalize(v) {
  return String(v || "").trim().toLowerCase();
}

function placeholderEmail(user) {
  const userID = normalize(user.userID);
  const username = normalize(user.username);
  const base = userID || username || `user${Date.now()}`;
  return `${base}@pharmagame.local`;
}

async function getOrCreateAuthUser(user) {
  const email = placeholderEmail(user);

  try {
    return await auth.getUserByEmail(email);
  } catch (err) {
    if (err.code !== "auth/user-not-found") throw err;
  }

  return await auth.createUser({
    email,
    password: DEFAULT_PASSWORD,
    displayName: user.name || user.username || user.userID || "User"
  });
}

async function writeUser(user, authUser) {
  const uid = authUser.uid;
  const email = placeholderEmail(user);
  const username = normalize(user.username);
  const userID = normalize(user.userID);

  const batch = db.batch();

  batch.set(db.collection("users").doc(uid), {
    admin: !!user.admin,
    email,
    username,
    userID,
    name: user.name || "",
    phone: user.phone || "",
    score: Number(user.score || 0),
    badge: user.badge || "",
    cardsWon: Number(user.cardsWon || 0),
    pic: user.pic || "",
    gold: Number(user.gold || 0),
    silver: Number(user.silver || 0),
    bronze: Number(user.bronze || 0),
    securityAnswer: user.securityAnswer || "",
    mustSetEmail: true,
    mustChangePassword: true,
    migratedAt: admin.firestore.FieldValue.serverTimestamp()
  }, { merge: true });

  if (username) {
    batch.set(db.collection("usernames").doc(username), {
      email,
      uid,
      username,
      userID,
      name: user.name || "",
      migratedAtMs: Date.now()
    }, { merge: true });
  }

  if (userID) {
    batch.set(db.collection("userIds").doc(userID), {
      email,
      uid,
      userID,
      username,
      name: user.name || "",
      migratedAtMs: Date.now()
    }, { merge: true });
  }

  await batch.commit();
}

async function writeSettings() {
  await db.collection("settings").doc("app").set({
    rulesText: migration.rulesText || "",
    migratedAt: admin.firestore.FieldValue.serverTimestamp()
  }, { merge: true });
}

async function writeAwards(userIdToUidMap) {
  if (!Array.isArray(migration.awards)) return;

  for (const award of migration.awards) {
    const uidKey = normalize(award.uid);
    const targetUid = userIdToUidMap.get(uidKey) || "";

    await db.collection("awards").add({
      uid: uidKey,
      targetUid,
      type: normalize(award.type),
      createdAtMs: Number(award.createdAtMs || Date.now()),
      createdBy: "migration"
    });
  }
}

async function main() {
  if (!Array.isArray(migration.users) || migration.users.length === 0) {
    throw new Error("No users found in migration-data.json");
  }

  const userIdToUidMap = new Map();

  for (const user of migration.users) {
    const authUser = await getOrCreateAuthUser(user);
    userIdToUidMap.set(normalize(user.userID), authUser.uid);
    await writeUser(user, authUser);
    console.log(`Migrated ${user.userID} -> ${authUser.uid}`);
  }

  await writeSettings();
  await writeAwards(userIdToUidMap);

  console.log("Migration complete ✅");
  console.log("Default password for all users:", DEFAULT_PASSWORD);
}

main().catch(err => {
  console.error("Migration failed ❌");
  console.error(err);
  process.exit(1);
});