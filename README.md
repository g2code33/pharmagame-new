# pharmaGAME Firebase

This folder is the Firebase version of the PHARMAGAME sources. It replaces the Google Apps Script and Google Sheets backend with Firebase Hosting, Firebase Auth, and Cloud Firestore while keeping the same game concepts:

- User ID or username login
- Player dashboard, score, rank, badge, cards won, and payment status
- Leaderboard
- Active questions
- Results
- Battles
- Admin question posting, awards, battles, payments, and rules
- Realtime award announcements

## Files

- `index.html` - Firebase web app shell
- `src/app.mjs` - Firebase Auth and Firestore app logic
- `src/firebase-config.js` - Firebase web config from `FIREBASE.txt`
- `src/styles.css` - app styling
- `firestore.rules` - Firestore security rules
- `storage.rules` - optional profile-image storage rules
- `scripts/migrate-xlsx-to-firebase.mjs` - imports `Calcitonin Final 1.0.xlsx` into Firebase Auth and Firestore

## Firestore Data Model

The migration creates these collections:

- `users/{uid}`: player profile, score, wins, badge, rank, payment status, role
- `loginIndex/{encoded-login}`: maps User ID, username, and index number to the Firebase Auth email
- `questions/{questionId}`
- `results/{resultId}`
- `battles/{battleId}`
- `payments/{paymentId}`
- `settings/app`
- `system/latestAward`
- `awards/{autoId}`

## Setup

1. Install dependencies in this folder.

```powershell
npm install
```

2. Copy `.firebaserc.example` to `.firebaserc`.

```powershell
Copy-Item .firebaserc.example .firebaserc
```

3. Deploy Firestore and Storage rules.

```powershell
npm run deploy
```

4. Run the workbook migration. Set the admin users before running it. You can use User ID, username, or index number.

```powershell
$env:FIREBASE_PROJECT_ID="pharmagame"
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\service-account.json"
$env:PHARMAGAME_ADMIN_USERS="U001"
npm run migrate
```

If `PHARMAGAME_ADMIN_USERS` is not set, the migration makes the first user in the Users sheet an admin so the app is still usable.

## Login After Migration

Users can sign in with:

- User ID, such as `U001`
- Username, such as `FrankAppiah-KuRx`
- Index number, such as `PH/PHA/24/0001`
- Firebase Auth email, such as `u001@pharmagame.local`

Passwords are taken from the spreadsheet Password column. The migration creates Firebase Auth users with local placeholder emails because the workbook does not contain real email addresses.

## Notes

The browser app uses Firebase Auth directly. Password-reset emails only work for accounts that have real inbox emails, so replace placeholder emails in Firebase Auth if you want self-service password reset by email.

Profile images are currently saved as compressed Firestore data URLs to preserve the Apps Script behavior. The included Storage rules are ready if you later move images to Firebase Storage.
