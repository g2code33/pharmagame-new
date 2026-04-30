const {onRequest} = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");

admin.initializeApp();
const db = admin.firestore();

exports.paystackWebhook = onRequest(async (req, res) => {
  try {
    const event = req.body;

    if (!event || !event.event) {
      return res.status(400).send("Bad webhook payload");
    }

    if (event.event === "charge.success") {
      const data = event.data || {};
      const reference = data.reference || "";
      const amount = Number(data.amount || 0);
      const customerEmail = (data.customer && data.customer.email) || "";
      const paidAt = data.paid_at || data.paidAt || new Date().toISOString();

      const usersSnap = await db.collection("users")
          .where("email", "==", String(customerEmail).toLowerCase())
          .limit(1)
          .get();

      let uid = "";
      let userID = "";

      if (!usersSnap.empty) {
        const doc = usersSnap.docs[0];
        uid = doc.id;
        userID = doc.data().userID || "";

        await db.collection("users").doc(uid).set({
          paymentStatus: "paid",
          lastPaymentReference: reference,
          lastPaymentAmount: amount,
          lastPaidAt: paidAt,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        }, {merge: true});
      }

      await db.collection("payments").doc(reference).set({
        uid,
        userID,
        email: String(customerEmail).toLowerCase(),
        amount,
        status: "success",
        reference,
        paidAt,
        raw: data,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      }, {merge: true});
    }

    return res.status(200).send("OK");
  } catch (err) {
    logger.error(err);
    return res.status(500).send("Server error");
  }
});
