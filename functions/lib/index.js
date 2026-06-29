"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendChatMessage = exports.serveDynamicMeta = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
const moderationEngine_1 = require("./moderationEngine");
admin.initializeApp();
const db = admin.firestore();
exports.serveDynamicMeta = functions.https.onRequest(async (req, res) => {
    const pathParts = req.path.split('/').filter(Boolean); // e.g. ['campaigns', '123']
    const collectionName = pathParts[0];
    const docId = pathParts[1];
    let title = "Cockroach Janta Party";
    let description = "Join the movement and make a difference. Youth driving change.";
    let imageUrl = "https://www.cockroachjantaparty.com/logo.png"; // Fallback image URL
    try {
        if (collectionName && docId) {
            const docSnap = await db.collection(collectionName).doc(docId).get();
            if (docSnap.exists) {
                const data = docSnap.data();
                if (data) {
                    if (data.title)
                        title = data.title;
                    if (data.description) {
                        // truncate description to 150 chars for better link preview
                        description = data.description.length > 150 ? data.description.substring(0, 150) + '...' : data.description;
                    }
                    if (data.banner)
                        imageUrl = data.banner;
                    else if (data.images && data.images.length > 0)
                        imageUrl = data.images[0];
                }
            }
        }
    }
    catch (error) {
        console.error("Error fetching document:", error);
    }
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  
  <!-- Open Graph / Facebook / WhatsApp -->
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://www.cockroachjantaparty.com${req.url}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${imageUrl}">

  <!-- Twitter -->
  <meta property="twitter:card" content="summary_large_image">
  <meta property="twitter:url" content="https://www.cockroachjantaparty.com${req.url}">
  <meta property="twitter:title" content="${title}">
  <meta property="twitter:description" content="${description}">
  <meta property="twitter:image" content="${imageUrl}">

  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; text-align: center; padding: 50px; background-color: #0B0B0B; color: #FFF; margin: 0; }
    .container { max-width: 600px; margin: 0 auto; background-color: #1A1A1A; padding: 30px; border-radius: 16px; border: 1px solid #2A2A2A; box-shadow: 0 4px 6px rgba(0,0,0,0.3); }
    h1 { color: #FF6B2C; margin-top: 0; }
    p { color: #9CA3AF; line-height: 1.5; }
    img { max-width: 100%; border-radius: 8px; margin-bottom: 20px; max-height: 300px; object-fit: cover; }
    a.button { display: inline-block; padding: 12px 24px; background-color: #FF6B2C; color: white; font-weight: bold; text-decoration: none; border-radius: 8px; margin-top: 20px; transition: background-color 0.2s; }
    a.button:hover { background-color: #E65A1F; }
    .close-button { position: absolute; top: 16px; right: 20px; color: #9CA3AF; font-size: 28px; text-decoration: none; font-weight: bold; transition: color 0.2s; line-height: 1; }
    .close-button:hover { color: #FFF; }
  </style>
</head>
<body>
  <div class="container" style="position: relative;">
    <a href="https://cockroachjantaparty.com" class="close-button" title="Close">&times;</a>
    <img src="${imageUrl}" alt="${title}" onerror="this.style.display='none'">
    <h1>${title}</h1>
    <p>${description}</p>
    <a href="https://play.google.com/store/apps/details?id=com.cockroachjantaparty.cjp" class="button">Open in CJP App</a>
  </div>
  
  <script>
    // Attempt to redirect to the app deep link immediately
    window.location.href = "cjp:/${req.url}";
    
    // The user will stay on this page if the app is not installed
  </script>
</body>
</html>`;
    res.status(200).send(html);
});
exports.sendChatMessage = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'You must be logged in to chat.');
    }
    const userId = context.auth.uid;
    const { text, type, poll } = data;
    if (type !== 'text' && type !== 'poll') {
        throw new functions.https.HttpsError('invalid-argument', 'Invalid message type.');
    }
    // 1. Backend Moderation Engine
    let textToValidate = text || '';
    if (type === 'poll' && poll) {
        textToValidate = poll.question + ' ' + poll.options.map((o) => o.text).join(' ');
    }
    const validationResult = (0, moderationEngine_1.validateMessage)(textToValidate);
    if (!validationResult.isValid) {
        throw new functions.https.HttpsError('failed-precondition', validationResult.reason || 'Message rejected by moderation engine.');
    }
    // 2. Rate Limiting & Spam Detection
    const tenSecondsAgo = admin.firestore.Timestamp.fromMillis(Date.now() - 10000);
    const recentMessagesSnapshot = await db.collection('chat_room')
        .where('userId', '==', userId)
        .where('createdAt', '>=', tenSecondsAgo)
        .orderBy('createdAt', 'desc')
        .get();
    if (recentMessagesSnapshot.size >= 5) {
        throw new functions.https.HttpsError('resource-exhausted', 'You are sending messages too quickly. Please wait.');
    }
    // Check for exact duplicate message
    const lastMessageSnapshot = await db.collection('chat_room')
        .where('userId', '==', userId)
        .orderBy('createdAt', 'desc')
        .limit(1)
        .get();
    if (!lastMessageSnapshot.empty) {
        const lastMsg = lastMessageSnapshot.docs[0].data();
        if (lastMsg.type === 'text' && type === 'text' && lastMsg.text === text) {
            throw new functions.https.HttpsError('already-exists', 'Please do not send repeated messages.');
        }
    }
    // Fetch user details for profile snapshot
    const userSnap = await db.collection('users').doc(userId).get();
    if (!userSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'User profile not found.');
    }
    const userData = userSnap.data();
    // Check if banned/muted
    if (userData.bannedFromChat) {
        throw new functions.https.HttpsError('permission-denied', 'You have been banned from the community chat.');
    }
    // 3. Save to Firestore
    const newDocRef = await db.collection('chat_room').add({
        text: type === 'text' ? text.trim() : '',
        userId: userId,
        userName: userData.fullName || 'Anonymous',
        userAvatar: userData.profilePhoto || '',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        type: type,
        poll: type === 'poll' ? {
            question: poll.question.trim(),
            options: poll.options.map((opt) => ({ text: opt.text.trim(), votes: [] }))
        } : null
    });
    return { id: newDocRef.id, success: true };
});
//# sourceMappingURL=index.js.map