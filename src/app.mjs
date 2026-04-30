import { initializeApp } from "https://www.gstatic.com/firebasejs/12.12.0/firebase-app.js";
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updatePassword
} from "https://www.gstatic.com/firebasejs/12.12.0/firebase-auth.js";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  increment
} from "https://www.gstatic.com/firebasejs/12.12.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);

window.fb = {
  auth,
  db,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  increment
};

const state = {
  profile: null,
  settings: {},
  users: [],
  questions: [],
  results: [],
  battles: [],
  payments: [],
  unsubs: [],
  activeView: "dashboard",
  lastAwardKey: ""
};

const $ = (id) => document.getElementById(id);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const els = {
  authScreen: $("authScreen"),
  appShell: $("appShell"),
  toast: $("toast"),
  loginUser: $("loginUser"),
  loginPassword: $("loginPassword"),
  rememberMe: $("rememberMe"),
  loginBtn: $("loginBtn"),
  forgotBtn: $("forgotBtn"),
  authHint: $("authHint"),
  logoutBtn: $("logoutBtn"),
  headerName: $("headerName"),
  headerRole: $("headerRole"),
  adminNavBtn: $("adminNavBtn"),
  avatarInput: $("avatarInput"),
  avatarImg: $("avatarImg"),
  playerName: $("playerName"),
  playerPhone: $("playerPhone"),
  editProfileBtn: $("editProfileBtn"),
  scoreValue: $("scoreValue"),
  scoreProgress: $("scoreProgress"),
  paymentValue: $("paymentValue"),
  paymentSub: $("paymentSub"),
  rankValue: $("rankValue"),
  badgeValue: $("badgeValue"),
  cardsValue: $("cardsValue"),
  historyList: $("historyList"),
  openRulesBtn: $("openRulesBtn"),
  rulesPreview: $("rulesPreview"),
  leaderboardCount: $("leaderboardCount"),
  leaderboardList: $("leaderboardList"),
  questionMeta: $("questionMeta"),
  questionBox: $("questionBox"),
  resultsList: $("resultsList"),
  battlesList: $("battlesList"),
  adminStats: $("adminStats"),
  qText: $("qText"),
  qTopic: $("qTopic"),
  qDifficulty: $("qDifficulty"),
  postQuestionBtn: $("postQuestionBtn"),
  awardQuestion: $("awardQuestion"),
  awardFirst: $("awardFirst"),
  awardSecond: $("awardSecond"),
  awardThird: $("awardThird"),
  awardNotes: $("awardNotes"),
  recordResultBtn: $("recordResultBtn"),
  quickAwardUser: $("quickAwardUser"),
  quickAwardType: $("quickAwardType"),
  quickAwardBtn: $("quickAwardBtn"),
  battleChallenger: $("battleChallenger"),
  battleOpponent: $("battleOpponent"),
  battleWinner: $("battleWinner"),
  battleChallengerPts: $("battleChallengerPts"),
  battleOpponentPts: $("battleOpponentPts"),
  recordBattleBtn: $("recordBattleBtn"),
  paymentUser: $("paymentUser"),
  paymentAmount: $("paymentAmount"),
  paymentReference: $("paymentReference"),
  recordPaymentBtn: $("recordPaymentBtn"),
  rulesEditor: $("rulesEditor"),
  saveRulesBtn: $("saveRulesBtn"),
  profileDialog: $("profileDialog"),
  profileUsername: $("profileUsername"),
  profilePassword: $("profilePassword"),
  saveProfileBtn: $("saveProfileBtn"),
  rulesDialog: $("rulesDialog"),
  rulesFullText: $("rulesFullText"),
  awardOverlay: $("awardOverlay"),
  awardOverlayText: $("awardOverlayText")
};

function normalize(value) {
  return String(value || "").trim().toLowerCase();
}

function loginKey(value) {
  return encodeURIComponent(normalize(value));
}

function localEmailFrom(value) {
  const key = normalize(value).replace(/[^a-z0-9._-]/g, "_");
  return `${key}@pharmagame.local`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function asNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function dateValue(value) {
  if (!value) return 0;
  if (typeof value.toMillis === "function") return value.toMillis();
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatDate(date = new Date()) {
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).replaceAll(" ", "-");
}

function computeBadge(score) {
  const points = asNumber(score);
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

function nextId(prefix, docs, fieldName) {
  const highest = docs.reduce((max, docData) => {
    const raw = String(docData[fieldName] || "");
    if (!raw.startsWith(prefix)) return max;
    const n = Number(raw.slice(prefix.length));
    return Number.isFinite(n) ? Math.max(max, n) : max;
  }, 0);
  return `${prefix}${String(highest + 1).padStart(3, "0")}`;
}

function userDisplayName(user) {
  return user?.fullName || user?.name || user?.username || user?.userID || user?.uid || "Player";
}

function userHandle(user) {
  return user?.username || user?.userID || user?.uid || "";
}

function userWins(user) {
  return asNumber(user?.goldWins) + asNumber(user?.silverWins) + asNumber(user?.bronzeWins);
}

function isAdminProfile(profile) {
  const role = normalize(profile?.role || profile?.level);
  return profile?.isBoss === true || role === "admin" || role === "boss";
}

function players() {
  return state.users.filter((user) => !isAdminProfile(user));
}

function rankedUsers() {
  return [...players()].sort((a, b) => {
    const scoreDiff = asNumber(b.score) - asNumber(a.score);
    if (scoreDiff !== 0) return scoreDiff;
    return userDisplayName(a).localeCompare(userDisplayName(b));
  });
}

function rankFor(uid) {
  const ranked = rankedUsers();
  const index = ranked.findIndex((user) => user.uid === uid);
  return index >= 0 ? index + 1 : "--";
}

function byCreatedDesc(a, b) {
  return dateValue(b.createdAt || b.time || b.datePosted || b.date) -
    dateValue(a.createdAt || a.time || a.datePosted || a.date);
}

function setToast(message, type = "ok") {
  els.toast.textContent = message;
  els.toast.classList.toggle("error", type === "error");
  els.toast.classList.add("show");
  window.clearTimeout(setToast.timer);
  setToast.timer = window.setTimeout(() => els.toast.classList.remove("show"), 2800);
}

function setBusy(button, busy, label) {
  if (!button) return;
  if (busy) {
    button.dataset.oldText = button.textContent;
    button.textContent = label || "Working...";
    button.disabled = true;
  } else {
    button.textContent = button.dataset.oldText || button.textContent;
    button.disabled = false;
  }
}

async function resolveLogin(identifier) {
  const trimmed = String(identifier || "").trim();
  if (!trimmed) throw new Error("Enter your User ID or username.");
  if (trimmed.includes("@")) return trimmed;

  const snap = await getDoc(doc(db, "loginIndex", loginKey(trimmed)));
  if (snap.exists()) {
    const data = snap.data();
    return data.authEmail || data.email || localEmailFrom(trimmed);
  }
  return localEmailFrom(trimmed);
}

async function login() {
  const identifier = els.loginUser.value;
  const password = els.loginPassword.value;
  if (!identifier || !password) {
    setToast("Enter your login and password.", "error");
    return;
  }

  setBusy(els.loginBtn, true, "Logging in...");
  try {
    await setPersistence(auth, els.rememberMe.checked ? browserLocalPersistence : browserSessionPersistence);
    const email = await resolveLogin(identifier);
    await signInWithEmailAndPassword(auth, email, password);
    els.loginPassword.value = "";
  } catch (error) {
    console.error(error);
    setToast(firebaseErrorMessage(error), "error");
  } finally {
    setBusy(els.loginBtn, false);
  }
}

async function sendReset() {
  const identifier = els.loginUser.value;
  if (!identifier) {
    setToast("Enter your User ID, username, or email first.", "error");
    return;
  }

  try {
    const email = await resolveLogin(identifier);
    await sendPasswordResetEmail(auth, email);
    setToast("Password reset email sent if that account has an email inbox.");
  } catch (error) {
    console.error(error);
    setToast(firebaseErrorMessage(error), "error");
  }
}

function firebaseErrorMessage(error) {
  const code = error?.code || "";
  if (code.includes("wrong-password") || code.includes("invalid-credential")) return "Wrong login or password.";
  if (code.includes("user-not-found")) return "User not found in Firebase Auth.";
  if (code.includes("permission-denied")) return "Firebase denied access. Check Firestore rules and your role.";
  if (code.includes("network-request-failed")) return "Network connection failed.";
  if (error?.message) return error.message;
  return "Something went wrong.";
}

function showAuth() {
  cleanupListeners();
  state.profile = null;
  els.authScreen.hidden = false;
  els.appShell.hidden = true;
}

async function showApp(user) {
  const profileRef = doc(db, "users", user.uid);
  const profileSnap = await getDoc(profileRef);
  if (!profileSnap.exists()) {
    els.authHint.textContent = `Firebase Auth is connected, but users/${user.uid} does not exist in Firestore. Run the migration script first.`;
    await signOut(auth);
    return;
  }

  state.profile = { uid: profileSnap.id, ...profileSnap.data() };
  els.authScreen.hidden = true;
  els.appShell.hidden = false;
  startRealtime(user.uid);
  renderAll();
}

function cleanupListeners() {
  state.unsubs.forEach((unsub) => unsub());
  state.unsubs = [];
  state.lastAwardKey = "";
}

function startRealtime(uid) {
  cleanupListeners();

  state.unsubs.push(onSnapshot(doc(db, "users", uid), (snap) => {
    if (!snap.exists()) return;
    state.profile = { uid: snap.id, ...snap.data() };
    renderAll();
  }, snapshotError));

  state.unsubs.push(onSnapshot(collection(db, "users"), (snap) => {
    state.users = snap.docs.map((item) => ({ uid: item.id, ...item.data() }));
    renderAll();
    populateAdminControls();
  }, snapshotError));

  state.unsubs.push(onSnapshot(collection(db, "questions"), (snap) => {
    state.questions = snap.docs.map((item) => ({ id: item.id, ...item.data() })).sort(byCreatedDesc);
    renderAll();
    populateAdminControls();
  }, snapshotError));

  state.unsubs.push(onSnapshot(collection(db, "results"), (snap) => {
    state.results = snap.docs.map((item) => ({ id: item.id, ...item.data() })).sort(byCreatedDesc);
    renderAll();
  }, snapshotError));

  state.unsubs.push(onSnapshot(collection(db, "battles"), (snap) => {
    state.battles = snap.docs.map((item) => ({ id: item.id, ...item.data() })).sort(byCreatedDesc);
    renderAll();
  }, snapshotError));

  state.unsubs.push(onSnapshot(collection(db, "payments"), (snap) => {
    state.payments = snap.docs.map((item) => ({ id: item.id, ...item.data() })).sort(byCreatedDesc);
    renderAll();
  }, snapshotError));

  state.unsubs.push(onSnapshot(doc(db, "settings", "app"), (snap) => {
    state.settings = snap.exists() ? snap.data() : {};
    renderAll();
  }, snapshotError));

  state.unsubs.push(onSnapshot(doc(db, "system", "latestAward"), (snap) => {
    if (!snap.exists()) return;
    handleAwardNotice(snap.data());
  }, snapshotError));
}

function snapshotError(error) {
  console.error(error);
  setToast(firebaseErrorMessage(error), "error");
}

function renderAll() {
  if (!state.profile) return;
  renderHeader();
  renderDashboard();
  renderLeaderboard();
  renderQuestion();
  renderResults();
  renderBattles();
  renderAdmin();
}

function renderHeader() {
  const profile = state.profile;
  const admin = isAdminProfile(profile);
  els.headerName.textContent = userDisplayName(profile);
  els.headerRole.textContent = admin ? "Admin" : "Player";
  els.adminNavBtn.hidden = !admin;
  if (!admin && state.activeView === "admin") switchView("dashboard");
}

function renderDashboard() {
  const profile = state.profile;
  const score = asNumber(profile.score);
  const totalPaid = asNumber(profile.totalPaid);
  const paidStatus = profile.paidStatus || (totalPaid > 0 ? "Supporter" : "Free");
  const cards = asNumber(profile.cardsWon || profile.cards || userWins(profile));
  const rank = rankFor(profile.uid);
  const badge = profile.badge || computeBadge(score);

  els.playerName.textContent = userDisplayName(profile);
  els.playerPhone.textContent = profile.phone || profile.indexNumber || profile.userID || "";
  els.avatarImg.src = profile.photoDataUrl || profile.pic || "https://i.imgur.com/xwcTR5s.png";
  els.scoreValue.textContent = score;
  els.scoreProgress.style.width = `${Math.min((score / 100) * 100, 100)}%`;
  els.paymentValue.textContent = paidStatus;
  els.paymentSub.textContent = `GHS ${totalPaid}`;
  els.rankValue.textContent = rank === "--" ? "#--" : `#${rank}`;
  els.badgeValue.textContent = badge;
  els.cardsValue.textContent = cards;

  const rules = state.settings.rulesText || state.settings.gameRules || "No rules have been posted yet.";
  els.rulesPreview.textContent = rules.length > 180 ? `${rules.slice(0, 180)}...` : rules;

  const myHandles = new Set([normalize(profile.username), normalize(profile.userID), normalize(profile.uid)]);
  const myResults = state.results
    .filter((result) => [result.first, result.second, result.third].some((name) => myHandles.has(normalize(name))))
    .slice(0, 6);

  els.historyList.innerHTML = myResults.length ? myResults.map((result) => {
    const place = normalize(result.first) === normalize(profile.username) ? "1st" :
      normalize(result.second) === normalize(profile.username) ? "2nd" : "3rd";
    return `<div class="list-row">
      <div class="row-title">${escapeHtml(place)} place - ${escapeHtml(result.questionId || "Round")}</div>
      <div class="row-meta">${escapeHtml(result.date || "")} ${escapeHtml(result.questionText || result.notes || "")}</div>
    </div>`;
  }).join("") : `<p class="muted">No round placements yet. Keep studying.</p>`;
}

function renderLeaderboard() {
  const ranked = rankedUsers();
  els.leaderboardCount.textContent = `${ranked.length} players`;
  els.leaderboardList.innerHTML = ranked.length ? ranked.map((user, index) => {
    const me = user.uid === state.profile.uid;
    const rank = index + 1;
    return `<div class="leader-row ${me ? "me" : ""}">
      <div class="rank-token">${rank}</div>
      <div>
        <div class="row-title">${escapeHtml(userDisplayName(user))} ${me ? '<span class="pill">You</span>' : ""}</div>
        <div class="row-meta">@${escapeHtml(userHandle(user))} - ${escapeHtml(user.badge || computeBadge(user.score))}</div>
      </div>
      <div class="score-token">${asNumber(user.score)} CU</div>
    </div>`;
  }).join("") : `<p class="muted">No players have been migrated yet.</p>`;
}

function renderQuestion() {
  const question = state.questions[0];
  if (!question) {
    els.questionMeta.textContent = "No question";
    els.questionBox.innerHTML = `<p class="muted">No active question right now.</p>`;
    return;
  }
  els.questionMeta.textContent = `${question.questionId || question.id} - ${question.difficulty || "Medium"}`;
  els.questionBox.innerHTML = `<div class="row-meta">${escapeHtml(question.datePosted || "")} - ${escapeHtml(question.topic || "General")}</div>
    <p>${escapeHtml(question.text || question.questionText || "")}</p>
    <div class="row-meta">Posted by ${escapeHtml(question.postedBy || "Admin")}</div>`;
}

function renderResults() {
  const questionMap = new Map(state.questions.map((q) => [q.questionId, q.text || q.questionText || q.questionId]));
  const rows = state.results.slice(0, 30);
  els.resultsList.innerHTML = rows.length ? rows.map((result) => {
    const questionText = result.questionText || questionMap.get(result.questionId) || "";
    return `<div class="list-row">
      <div class="row-title">${escapeHtml(result.questionId || "Round")} - ${escapeHtml(result.date || "")}</div>
      <div>Gold: ${escapeHtml(result.first || "-")} | Silver: ${escapeHtml(result.second || "-")} | Bronze: ${escapeHtml(result.third || "-")}</div>
      <div class="row-meta">${escapeHtml(questionText)} ${result.notes ? `- ${escapeHtml(result.notes)}` : ""}</div>
    </div>`;
  }).join("") : `<p class="muted">No results recorded yet.</p>`;
}

function renderBattles() {
  const rows = state.battles.slice(0, 30);
  els.battlesList.innerHTML = rows.length ? rows.map((battle) => `<div class="battle-row">
    <div class="row-title">${escapeHtml(battle.battleId || battle.id)} - ${escapeHtml(battle.status || "Pending")}</div>
    <div>${escapeHtml(battle.challenger || "-")} (${asNumber(battle.challengerPts)}) vs ${escapeHtml(battle.opponent || "-")} (${asNumber(battle.opponentPts)})</div>
    <div class="row-meta">Winner: ${escapeHtml(battle.winner || "-")} - ${escapeHtml(battle.date || "")}</div>
  </div>`).join("") : `<p class="muted">No battles recorded yet.</p>`;
}

function renderAdmin() {
  if (!isAdminProfile(state.profile)) return;
  const totalStudents = players().length;
  const totalPayments = state.payments
    .filter((payment) => normalize(payment.status || "successful") === "successful")
    .reduce((sum, payment) => sum + asNumber(payment.amount || payment.amountGHS), 0);
  const top = rankedUsers()[0];

  els.adminStats.innerHTML = [
    ["Students", totalStudents],
    ["Questions", state.questions.length],
    ["Rounds", state.results.length],
    ["Battles", state.battles.length],
    ["Reward Pool", `GHS ${totalPayments}`],
    ["Top Score", top ? `${asNumber(top.score)} CU` : "0 CU"]
  ].map(([label, value]) => `<div class="stat-box"><span>${label}</span><strong>${value}</strong></div>`).join("");

  els.rulesEditor.value = state.settings.rulesText || state.settings.gameRules || "";
}

function populateAdminControls() {
  if (!isAdminProfile(state.profile)) return;
  const userOptions = `<option value="">Select player</option>` + players()
    .sort((a, b) => userDisplayName(a).localeCompare(userDisplayName(b)))
    .map((user) => `<option value="${escapeHtml(userHandle(user))}">${escapeHtml(userDisplayName(user))} (@${escapeHtml(userHandle(user))})</option>`)
    .join("");
  const questionOptions = `<option value="">Select question</option>` + state.questions
    .map((question) => `<option value="${escapeHtml(question.questionId || question.id)}">${escapeHtml(question.questionId || question.id)} - ${escapeHtml((question.text || "").slice(0, 64))}</option>`)
    .join("");

  [els.awardFirst, els.awardSecond, els.awardThird, els.quickAwardUser, els.battleChallenger,
    els.battleOpponent, els.battleWinner, els.paymentUser].forEach((select) => {
    if (select) select.innerHTML = userOptions;
  });
  if (els.awardQuestion) els.awardQuestion.innerHTML = questionOptions;
}

function switchView(view) {
  state.activeView = view;
  $$(".view").forEach((item) => {
    item.hidden = item.id !== `view-${view}`;
  });
  $$(".tab-btn").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === view);
  });
}

function switchAdminTab(tab) {
  $$(".admin-page").forEach((page) => {
    page.hidden = page.id !== tab;
  });
  $$(".admin-tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.adminTab === tab);
  });
}

function findUser(handle) {
  const key = normalize(handle);
  return state.users.find((user) =>
    normalize(user.username) === key ||
    normalize(user.userID) === key ||
    normalize(user.uid) === key ||
    normalize(user.indexNumber) === key
  );
}

function updateUserAward(batch, user, type, points) {
  const field = `${type}Wins`;
  const nextScore = asNumber(user.score) + points;
  const ref = doc(db, "users", user.uid);
  const updates = {
    [field]: increment(1),
    cardsWon: increment(1),
    score: increment(points),
    badge: computeBadge(nextScore),
    updatedAt: serverTimestamp()
  };
  batch.update(ref, updates);
}

function updateUserPoints(batch, user, points) {
  if (!points) return;
  const nextScore = asNumber(user.score) + points;
  batch.update(doc(db, "users", user.uid), {
    score: increment(points),
    badge: computeBadge(nextScore),
    updatedAt: serverTimestamp()
  });
}

function addAwardNotice(batch, user, type) {
  const award = {
    uid: user.uid,
    userID: user.userID || user.uid,
    username: userHandle(user),
    fullName: userDisplayName(user),
    type,
    time: serverTimestamp(),
    awardedBy: state.profile?.username || state.profile?.userID || state.profile?.uid
  };
  batch.set(doc(db, "system", "latestAward"), award, { merge: true });
  batch.set(doc(collection(db, "awards")), award);
}

async function postQuestion() {
  requireAdmin();
  const text = els.qText.value.trim();
  if (!text) throw new Error("Question text is required.");

  const questionId = nextId("Q", state.questions, "questionId");
  await setDoc(doc(db, "questions", questionId), {
    questionId,
    datePosted: formatDate(),
    text,
    topic: els.qTopic.value.trim() || "General",
    difficulty: els.qDifficulty.value || "Medium",
    postedBy: state.profile.username || state.profile.userID || "Admin",
    createdAt: serverTimestamp()
  });

  els.qText.value = "";
  els.qTopic.value = "";
  setToast("Question posted.");
}

async function recordResult() {
  requireAdmin();
  const questionId = els.awardQuestion.value;
  const first = els.awardFirst.value;
  const second = els.awardSecond.value;
  const third = els.awardThird.value;
  if (!questionId) throw new Error("Select a question.");
  if (!first && !second && !third) throw new Error("Select at least one winner.");

  const winners = [
    { handle: first, type: "gold", points: 5, field: "first" },
    { handle: second, type: "silver", points: 3, field: "second" },
    { handle: third, type: "bronze", points: 1, field: "third" }
  ].filter((winner) => winner.handle);

  const batch = writeBatch(db);
  const resultId = `${questionId}-${Date.now()}`;
  const result = {
    resultId,
    date: formatDate(),
    questionId,
    first,
    second,
    third,
    notes: els.awardNotes.value.trim(),
    createdAt: serverTimestamp(),
    recordedBy: state.profile.username || state.profile.userID || state.profile.uid
  };
  batch.set(doc(db, "results", resultId), result);

  for (const winner of winners) {
    const user = findUser(winner.handle);
    if (!user) throw new Error(`Player not found: ${winner.handle}`);
    updateUserAward(batch, user, winner.type, winner.points);
    addAwardNotice(batch, user, winner.type);
  }

  await batch.commit();
  els.awardNotes.value = "";
  setToast("Result recorded and scores updated.");
}

async function quickAward() {
  requireAdmin();
  const user = findUser(els.quickAwardUser.value);
  const type = els.quickAwardType.value;
  if (!user) throw new Error("Select a player.");

  const points = type === "gold" ? 5 : type === "silver" ? 3 : 1;
  const batch = writeBatch(db);
  updateUserAward(batch, user, type, points);
  addAwardNotice(batch, user, type);
  await batch.commit();
  setToast(`${type} card awarded.`);
}

async function recordBattle() {
  requireAdmin();
  const challenger = els.battleChallenger.value;
  const opponent = els.battleOpponent.value;
  const winner = els.battleWinner.value;
  if (!challenger || !opponent) throw new Error("Select challenger and opponent.");

  const challengerUser = findUser(challenger);
  const opponentUser = findUser(opponent);
  if (!challengerUser || !opponentUser) throw new Error("Battle players not found.");

  const challengerPts = asNumber(els.battleChallengerPts.value);
  const opponentPts = asNumber(els.battleOpponentPts.value);
  const battleId = nextId("B", state.battles, "battleId");
  const batch = writeBatch(db);

  batch.set(doc(db, "battles", battleId), {
    battleId,
    challenger,
    opponent,
    status: winner ? "Completed" : "Pending",
    winner,
    challengerPts,
    opponentPts,
    date: formatDate(),
    createdAt: serverTimestamp(),
    recordedBy: state.profile.username || state.profile.userID || state.profile.uid
  });
  updateUserPoints(batch, challengerUser, challengerPts);
  updateUserPoints(batch, opponentUser, opponentPts);

  await batch.commit();
  els.battleChallengerPts.value = "";
  els.battleOpponentPts.value = "";
  setToast("Battle recorded.");
}

async function recordPayment() {
  requireAdmin();
  const user = findUser(els.paymentUser.value);
  const amount = asNumber(els.paymentAmount.value);
  if (!user) throw new Error("Select a player.");
  if (amount <= 0) throw new Error("Enter a payment amount.");

  const paymentId = nextId("P", state.payments, "paymentId");
  const batch = writeBatch(db);
  batch.set(doc(db, "payments", paymentId), {
    paymentId,
    fullName: userDisplayName(user),
    username: userHandle(user),
    indexNumber: user.indexNumber || "",
    amount,
    reference: els.paymentReference.value.trim(),
    status: "Successful",
    verified: "Verified",
    date: formatDate(),
    createdAt: serverTimestamp(),
    recordedBy: state.profile.username || state.profile.userID || state.profile.uid
  });
  batch.update(doc(db, "users", user.uid), {
    totalPaid: increment(amount),
    paidStatus: "Supporter",
    updatedAt: serverTimestamp()
  });

  await batch.commit();
  els.paymentAmount.value = "";
  els.paymentReference.value = "";
  setToast("Payment recorded.");
}

async function saveRules() {
  requireAdmin();
  await setDoc(doc(db, "settings", "app"), {
    rulesText: els.rulesEditor.value,
    updatedAt: serverTimestamp(),
    updatedBy: state.profile.username || state.profile.userID || state.profile.uid
  }, { merge: true });
  setToast("Rules saved.");
}

function requireAdmin() {
  if (!isAdminProfile(state.profile)) throw new Error("Admin access only.");
}

function openProfileDialog() {
  els.profileUsername.value = state.profile.username || "";
  els.profilePassword.value = "";
  els.profileDialog.showModal();
}

async function saveProfile(event) {
  event.preventDefault();
  const updates = {};
  const newUsername = els.profileUsername.value.trim();
  const oldUsername = state.profile.username || "";
  const user = auth.currentUser;

  if (newUsername && normalize(newUsername) !== normalize(oldUsername)) {
    const newIndexRef = doc(db, "loginIndex", loginKey(newUsername));
    const currentIndex = await getDoc(newIndexRef);
    if (currentIndex.exists() && currentIndex.data().uid !== user.uid) {
      throw new Error("That username is already taken.");
    }
    await setDoc(newIndexRef, {
      uid: user.uid,
      userID: state.profile.userID || user.uid,
      username: newUsername,
      authEmail: user.email,
      email: user.email,
      updatedAt: serverTimestamp()
    });
    if (oldUsername) {
      await deleteDoc(doc(db, "loginIndex", loginKey(oldUsername))).catch(() => {});
    }
    updates.username = newUsername;
    updates.usernameLower = normalize(newUsername);
  }

  if (els.profilePassword.value) {
    await updatePassword(user, els.profilePassword.value);
  }

  if (Object.keys(updates).length) {
    updates.updatedAt = serverTimestamp();
    await updateDoc(doc(db, "users", user.uid), updates);
  }

  els.profileDialog.close();
  setToast("Profile updated.");
}

async function uploadAvatar(event) {
  const file = event.target.files?.[0];
  if (!file || !auth.currentUser) return;
  const dataUrl = await resizeImage(file, 220, 0.72);
  await updateDoc(doc(db, "users", auth.currentUser.uid), {
    photoDataUrl: dataUrl,
    updatedAt: serverTimestamp()
  });
  setToast("Profile picture saved.");
}

function resizeImage(file, maxSize, quality) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("Could not load image."));
      image.onload = () => {
        const ratio = Math.min(maxSize / image.width, maxSize / image.height, 1);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * ratio);
        canvas.height = Math.round(image.height * ratio);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function openRulesDialog() {
  els.rulesFullText.textContent = state.settings.rulesText || state.settings.gameRules || "No rules have been posted yet.";
  els.rulesDialog.showModal();
}

function handleAwardNotice(award) {
  const key = `${award.uid || award.userID || award.username}-${dateValue(award.time) || award.time?.seconds || ""}-${award.type || ""}`;
  if (!key || key === state.lastAwardKey) return;
  if (!state.lastAwardKey) {
    state.lastAwardKey = key;
    return;
  }
  state.lastAwardKey = key;

  const winner = award.username || award.userID || award.uid || "A player";
  setToast(`${winner} won ${award.type || "a"} card.`);
  const mine = [state.profile.uid, state.profile.userID, state.profile.username].map(normalize);
  const awarded = [award.uid, award.userID, award.username].map(normalize);
  if (awarded.some((value) => value && mine.includes(value))) {
    showAwardOverlay(award.type);
  }
}

function showAwardOverlay(type) {
  els.awardOverlayText.textContent = `You won ${String(type || "a card").toUpperCase()}`;
  els.awardOverlay.hidden = false;
  window.setTimeout(() => {
    els.awardOverlay.hidden = true;
  }, 3500);
}

function wireEvents() {
  els.loginBtn.addEventListener("click", login);
  els.loginPassword.addEventListener("keydown", (event) => {
    if (event.key === "Enter") login();
  });
  els.forgotBtn.addEventListener("click", sendReset);
  els.logoutBtn.addEventListener("click", () => signOut(auth));
  els.avatarInput.addEventListener("change", uploadAvatar);
  els.editProfileBtn.addEventListener("click", openProfileDialog);
  els.saveProfileBtn.addEventListener("click", withToast(saveProfile));
  els.openRulesBtn.addEventListener("click", openRulesDialog);
  els.postQuestionBtn.addEventListener("click", withToast(postQuestion));
  els.recordResultBtn.addEventListener("click", withToast(recordResult));
  els.quickAwardBtn.addEventListener("click", withToast(quickAward));
  els.recordBattleBtn.addEventListener("click", withToast(recordBattle));
  els.recordPaymentBtn.addEventListener("click", withToast(recordPayment));
  els.saveRulesBtn.addEventListener("click", withToast(saveRules));
  els.awardOverlay.addEventListener("click", () => {
    els.awardOverlay.hidden = true;
  });

  $$(".tab-btn").forEach((button) => {
    button.addEventListener("click", () => switchView(button.dataset.view));
  });
  $$(".admin-tab").forEach((button) => {
    button.addEventListener("click", () => switchAdminTab(button.dataset.adminTab));
  });
}

function withToast(fn) {
  return async (event) => {
    try {
      await fn(event);
    } catch (error) {
      console.error(error);
      setToast(firebaseErrorMessage(error), "error");
    }
  };
}

window.addEventListener("error", (event) => {
  console.error(event.error || event.message);
  setToast("App error occurred. Check the browser console.", "error");
});

wireEvents();

onAuthStateChanged(auth, (user) => {
  if (user) {
    showApp(user).catch((error) => {
      console.error(error);
      setToast(firebaseErrorMessage(error), "error");
    });
  } else {
    showAuth();
  }
});
