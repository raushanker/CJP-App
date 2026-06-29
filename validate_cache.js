const { create } = require('zustand');

// Mock Firebase getDoc for testing
let firestoreReads = 0;
const mockGetDoc = async (userId) => {
  firestoreReads++;
  return new Promise((resolve) => setTimeout(() => {
    resolve({
      exists: () => true,
      data: () => ({ fullName: `User ${userId}`, profilePhoto: `photo_${userId}.jpg` })
    });
  }, 50)); // 50ms network latency
};

const pendingRequests = new Map();
let cacheHits = 0;
let deduplications = 0;

const createMockStore = () => create((set) => ({
  users: {},
  fetchUser: async (userId) => {
    if (!userId) return;

    if (pendingRequests.has(userId)) {
      deduplications++;
      return pendingRequests.get(userId);
    }

    const fetchPromise = (async () => {
      try {
        const docSnap = await mockGetDoc(userId);
        if (docSnap.exists()) {
          set((state) => ({
            users: { ...state.users, [userId]: docSnap.data() }
          }));
        }
      } finally {
        pendingRequests.delete(userId);
      }
    })();

    pendingRequests.set(userId, fetchPromise);
    return fetchPromise;
  }
}));

async function runValidation() {
  console.log("Starting Production Validation...");
  
  const store = createMockStore();
  const state = store.getState();
  
  const memoryBefore = process.memoryUsage().heapUsed;

  // Simulate 100 posts loaded instantly in Feed (20 unique users, each posting 5 times)
  const userIds = Array.from({length: 20}, (_, i) => `user_${i}`);
  
  const componentRequests = [];
  for (let i = 0; i < 100; i++) {
    const userId = userIds[i % 20]; // 5 components per user
    
    // Simulate component mount
    if (state.users[userId]) {
      cacheHits++;
    } else {
      componentRequests.push(state.fetchUser(userId));
    }
  }

  await Promise.all(componentRequests);
  
  const memoryAfter = process.memoryUsage().heapUsed;
  const memoryGrowthKB = ((memoryAfter - memoryBefore) / 1024).toFixed(2);

  console.log(`\n--- METRICS ---`);
  console.log(`Expected total components rendered: 100`);
  console.log(`Unique users requested: 20`);
  console.log(`Firestore Reads: ${firestoreReads}`);
  console.log(`Deduplicated Calls (Saved Reads): ${deduplications}`);
  console.log(`Memory Growth for cache: ${memoryGrowthKB} KB`);
  
  if (firestoreReads === 20) {
    console.log(`\n✅ PASS: Only one Firestore read occurred per unique user.`);
  } else {
    console.log(`\n❌ FAIL: Expected 20 reads, got ${firestoreReads}.`);
  }
  
  if (deduplications === 80) {
    console.log(`✅ PASS: 80 duplicate requests were successfully intercepted and deduplicated.`);
  } else {
    console.log(`❌ FAIL: Expected 80 deduplications, got ${deduplications}.`);
  }
}

runValidation();
