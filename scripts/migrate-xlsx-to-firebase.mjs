import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import XLSX from "xlsx";
import { applicationDefault, cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const workbookPath = path.resolve(projectRoot, process.argv[2] || "../Calcitonin Final 1.0.xlsx");
const projectId = process.env.FIREBASE_PROJECT_ID || "pharmagame";

initializeFirebase();

const auth = getAuth();
const db = getFirestore();
const workbook = XLSX.readFile(workbookPath, {
  cellDates: true,
  cellFormula: false,
  cellNF: false,
  cellStyles: false
});

const adminKeys = parseAdminKeys();
const users = buildUsers();
const questions = readQuestions();
const results = readResults();
const battles = readBattles();
const payments = readPayments();

applyDerivedStats(users, results, battles, payments);
assignRanks(users);
ensureAdmin(users, adminKeys);

await syncAuthUsers(users);
await writeFirestore({ users, questions, results, battles, payments });

console.log(`Migrated ${users.length} users`);
console.log(`Migrated ${questions.length} questions`);
console.log(`Migrated ${results.length} results`);
console.log(`Migrated ${battles.length} battles`);
console.log(`Migrated ${payments.length} payments`);

function initializeFirebase() {
  const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (serviceAccountPath && fs.existsSync(serviceAccountPath)) {
    const raw = fs.readFileSync(serviceAccountPath, "utf8");
    initializeApp({
      credential: cert(JSON.parse(raw)),
      projectId
    });
    return;
  }

  initializeApp({
    credential: applicationDefault(),
    projectId
  });
}

function parseAdminKeys() {
  return new Set(
    String(process.env.PHARMAGAME_ADMIN_USERS || "")
      .split(",")
      .map(normalize)
      .filter(Boolean)
  );
}

function sheetRows(sheetName) {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: "",
    raw: false
  });
}

function table(sheetName, headerIndex = 1, dataIndex = 2) {
  const rows = sheetRows(sheetName);
  const headers = (rows[headerIndex] || []).map(cleanHeader);
  return rows.slice(dataIndex).map((row) => {
    const obj = {};
    headers.forEach((header, index) => {
      if (header) obj[header] = row[index];
    });
    return obj;
  });
}

function cleanHeader(header) {
  return String(header || "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function firstValue(row, names) {
  for (const name of names) {
    const key = cleanHeader(name);
    if (row[key] !== undefined && row[key] !== "") return row[key];
  }
  return "";
}

function buildUsers() {
  return table("Users")
    .filter((row) => firstValue(row, ["UserID", "Username"]))
    .map((row) => {
      const userID = String(firstValue(row, ["UserID"]) || "").trim();
      const username = String(firstValue(row, ["Username"]) || userID).trim();
      const indexNumber = String(firstValue(row, ["Index Number"]) || "").trim();
      const uid = authUid(userID || username || indexNumber);
      const password = firebasePassword(firstValue(row, ["Password"]) || indexNumber || uid);
      const email = `${uid}@pharmagame.local`;
      return {
        uid,
        authEmail: email,
        password,
        userID,
        fullName: String(firstValue(row, ["Full Name"]) || username).trim(),
        username,
        usernameLower: normalize(username),
        indexNumber,
        indexNumberLower: normalize(indexNumber),
        level: String(firstValue(row, ["Level"]) || "").trim(),
        phone: String(firstValue(row, ["Phone"]) || "").trim(),
        goldWins: 0,
        silverWins: 0,
        bronzeWins: 0,
        cardsWon: 0,
        score: 0,
        badge: "Beginner",
        rank: 999,
        totalPaid: 0,
        paidStatus: "Free",
        role: "player",
        isBoss: false,
        source: "Calcitonin Final 1.0.xlsx"
      };
    });
}

function readQuestions() {
  return table("Questions")
    .filter((row) => firstValue(row, ["QuestionID", "Question Text"]))
    .map((row, index) => ({
      questionId: String(firstValue(row, ["QuestionID"]) || `Q${String(index + 1).padStart(3, "0")}`).trim(),
      datePosted: String(firstValue(row, ["Date Posted"]) || "").trim(),
      text: String(firstValue(row, ["Question Text"]) || "").trim(),
      topic: String(firstValue(row, ["Topic"]) || "General").trim(),
      difficulty: String(firstValue(row, ["Difficulty"]) || "Medium").trim(),
      postedBy: String(firstValue(row, ["Posted By"]) || "Admin").trim(),
      createdAt: dateOrNow(firstValue(row, ["Date Posted"]))
    }));
}

function readResults() {
  return table("Results")
    .filter((row) => firstValue(row, ["Date", "QuestionID", "First Place (Username)", "Second Place (Username)", "Third Place (Username)"]))
    .map((row, index) => ({
      resultId: `${String(firstValue(row, ["QuestionID"]) || "round").trim() || "round"}-${index + 1}`,
      date: String(firstValue(row, ["Date"]) || "").trim(),
      questionId: String(firstValue(row, ["QuestionID"]) || "").trim(),
      first: String(firstValue(row, ["First Place (Username)"]) || "").trim(),
      second: String(firstValue(row, ["Second Place (Username)"]) || "").trim(),
      third: String(firstValue(row, ["Third Place (Username)"]) || "").trim(),
      notes: String(firstValue(row, ["Notes"]) || "").trim(),
      createdAt: dateOrNow(firstValue(row, ["Date"]))
    }));
}

function readBattles() {
  return table("Battles")
    .filter((row) => firstValue(row, ["Challenger (Username)", "Opponent (Username)", "Winner (Username)"]))
    .map((row, index) => ({
      battleId: String(firstValue(row, ["BattleID"]) || `B${String(index + 1).padStart(3, "0")}`).trim(),
      challenger: String(firstValue(row, ["Challenger (Username)"]) || "").trim(),
      opponent: String(firstValue(row, ["Opponent (Username)"]) || "").trim(),
      status: String(firstValue(row, ["Status"]) || (firstValue(row, ["Winner (Username)"]) ? "Completed" : "Pending")).trim(),
      winner: String(firstValue(row, ["Winner (Username)"]) || "").trim(),
      challengerPts: toNumber(firstValue(row, ["Challenger Pts"])),
      opponentPts: toNumber(firstValue(row, ["Opponent Pts"])),
      date: String(firstValue(row, ["Date"]) || "").trim(),
      createdAt: dateOrNow(firstValue(row, ["Date"]))
    }));
}

function readPayments() {
  return table("Payments")
    .filter((row) => firstValue(row, ["Full Name", "Username", "Amount (GHS)", "Paystack Reference"]))
    .map((row, index) => ({
      paymentId: String(firstValue(row, ["PaymentID"]) || `P${String(index + 1).padStart(3, "0")}`).trim(),
      fullName: String(firstValue(row, ["Full Name"]) || "").trim(),
      username: String(firstValue(row, ["Username"]) || "").trim(),
      indexNumber: String(firstValue(row, ["Index Number"]) || "").trim(),
      amount: toNumber(firstValue(row, ["Amount (GHS)"])),
      reference: String(firstValue(row, ["Paystack Reference"]) || "").trim(),
      status: String(firstValue(row, ["Status"]) || "Successful").trim(),
      verified: String(firstValue(row, ["Verified"]) || "Verified").trim(),
      date: String(firstValue(row, ["Date"]) || "").trim(),
      createdAt: dateOrNow(firstValue(row, ["Date"]))
    }));
}

function applyDerivedStats(userDocs, resultDocs, battleDocs, paymentDocs) {
  const byUsername = new Map(userDocs.map((user) => [normalize(user.username), user]));

  for (const result of resultDocs) {
    addWin(byUsername, result.first, "goldWins", 5);
    addWin(byUsername, result.second, "silverWins", 3);
    addWin(byUsername, result.third, "bronzeWins", 1);
  }

  for (const battle of battleDocs) {
    addPoints(byUsername, battle.challenger, battle.challengerPts);
    addPoints(byUsername, battle.opponent, battle.opponentPts);
  }

  for (const payment of paymentDocs) {
    if (normalize(payment.status || "successful") !== "successful") continue;
    const user = byUsername.get(normalize(payment.username));
    if (!user) continue;
    user.totalPaid += toNumber(payment.amount);
  }

  for (const user of userDocs) {
    user.cardsWon = user.goldWins + user.silverWins + user.bronzeWins;
    user.badge = computeBadge(user.score);
    user.paidStatus = user.totalPaid > 0 ? "Supporter" : "Free";
  }
}

function addWin(byUsername, username, field, points) {
  const user = byUsername.get(normalize(username));
  if (!user) return;
  user[field] += 1;
  user.score += points;
}

function addPoints(byUsername, username, points) {
  const user = byUsername.get(normalize(username));
  if (!user) return;
  user.score += toNumber(points);
}

function assignRanks(userDocs) {
  const sorted = [...userDocs].sort((a, b) => b.score - a.score || a.fullName.localeCompare(b.fullName));
  let lastScore = null;
  let lastRank = 0;
  sorted.forEach((user, index) => {
    if (user.score !== lastScore) {
      lastRank = index + 1;
      lastScore = user.score;
    }
    user.rank = lastRank;
  });
}

function ensureAdmin(userDocs, keys) {
  let adminAssigned = false;
  for (const user of userDocs) {
    const hasAdminKey = keys.has(normalize(user.uid))
      || keys.has(normalize(user.userID))
      || keys.has(normalize(user.username))
      || keys.has(normalize(user.indexNumber));
    if (hasAdminKey || normalize(user.level) === "boss") {
      user.role = "admin";
      user.isBoss = true;
      adminAssigned = true;
    }
  }

  if (!adminAssigned && userDocs[0]) {
    userDocs[0].role = "admin";
    userDocs[0].isBoss = true;
    console.warn(`No PHARMAGAME_ADMIN_USERS provided. Made ${userDocs[0].userID || userDocs[0].username} the first admin.`);
  }
}

async function syncAuthUsers(userDocs) {
  for (const user of userDocs) {
    const payload = {
      email: user.authEmail,
      password: user.password,
      displayName: user.fullName,
      disabled: false
    };
    try {
      await auth.updateUser(user.uid, payload);
    } catch (error) {
      if (error.code !== "auth/user-not-found") throw error;
      await auth.createUser({ uid: user.uid, ...payload });
    }
  }
}

async function writeFirestore(data) {
  const writer = db.bulkWriter();
  writer.onWriteError((error) => {
    if (error.failedAttempts < 3) return true;
    console.error("Firestore write failed:", error.documentRef.path, error.message);
    return false;
  });

  for (const user of data.users) {
    const { password, ...safeUser } = user;
    writer.set(db.doc(`users/${user.uid}`), safeUser, { merge: true });
    writeLoginIndex(writer, user, user.uid);
    writeLoginIndex(writer, user, user.userID);
    writeLoginIndex(writer, user, user.username);
    writeLoginIndex(writer, user, user.indexNumber);
  }

  for (const question of data.questions) {
    writer.set(db.doc(`questions/${docId(question.questionId)}`), question, { merge: true });
  }

  for (const result of data.results) {
    writer.set(db.doc(`results/${docId(result.resultId)}`), result, { merge: true });
  }

  for (const battle of data.battles) {
    writer.set(db.doc(`battles/${docId(battle.battleId)}`), battle, { merge: true });
  }

  for (const payment of data.payments) {
    writer.set(db.doc(`payments/${docId(payment.paymentId)}`), payment, { merge: true });
  }

  writer.set(db.doc("settings/app"), {
    rulesText: "Rules have not been posted yet.",
    rewardMode: "Donation",
    migratedFrom: path.basename(workbookPath),
    updatedAt: new Date()
  }, { merge: true });

  await writer.close();
}

function writeLoginIndex(writer, user, value) {
  if (!value) return;
  writer.set(db.doc(`loginIndex/${loginKey(value)}`), {
    uid: user.uid,
    userID: user.userID,
    username: user.username,
    authEmail: user.authEmail,
    email: user.authEmail,
    updatedAt: new Date()
  }, { merge: true });
}

function normalize(value) {
  return String(value || "").trim().toLowerCase();
}

function loginKey(value) {
  return encodeURIComponent(normalize(value));
}

function docId(value) {
  return encodeURIComponent(String(value || cryptoRandom()).trim());
}

function authUid(value) {
  return normalize(value).replace(/[^a-z0-9_-]/g, "_").slice(0, 120) || cryptoRandom();
}

function firebasePassword(value) {
  const password = String(value || "").trim();
  return password.length >= 6 ? password : `${password}000000`.slice(0, 6);
}

function computeBadge(score) {
  const points = toNumber(score);
  if (points >= 100) return "Calcitonin Supreme";
  if (points >= 80) return "Pharmaceutical Legend";
  if (points >= 60) return "Therapeutic Grandmaster";
  if (points >= 50) return "Pharmacology Commander";
  if (points >= 40) return "Clinical Strategist";
  if (points >= 20) return "Master Pharmacist";
  if (points >= 16) return "Drug Master";
  if (points >= 11) return "OTC Warrior";
  if (points >= 6) return "Capsule Rookie";
  return "Beginner";
}

function toNumber(value) {
  const cleaned = String(value ?? "").replace(/[^0-9.-]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function dateOrNow(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  const parsed = Date.parse(String(value || ""));
  return Number.isFinite(parsed) ? new Date(parsed) : new Date();
}

function cryptoRandom() {
  return Math.random().toString(36).slice(2, 12);
}
