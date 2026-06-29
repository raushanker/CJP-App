const admin = require('firebase-admin');
const serviceAccount = require('./firebase-config.json'); // We will just initialize default app if possible

// Check if we can initialize
try {
  admin.initializeApp();
} catch(e) {
  // Try to use a script approach to find credential
  console.log("Initialize error, trying default");
}

const db = admin.firestore();

async function seed() {
  const msgs = [
    {
      text: "Hello everyone! Excited to join the community.",
      userId: "mockUser1",
      userName: "Rahul Kumar",
      userAvatar: "",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      type: "text"
    },
    {
      text: "Has anyone seen the latest campaign update?",
      userId: "mockUser2",
      userName: "Priya Singh",
      userAvatar: "",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      type: "text"
    },
    {
      text: "Yes, I just registered for the weekend event!",
      userId: "mockUser3",
      userName: "Amit Verma",
      userAvatar: "",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      type: "text"
    }
  ];

  for (const m of msgs) {
    await db.collection('chat_room').add(m);
  }
  console.log("Mock messages seeded!");
}

seed().catch(console.error);
