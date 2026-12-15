/**
 * Authentication & Rate Limiting Controller
 * Supports real Firebase Auth + local fallback/mock mode for instant testing.
 */

window.OriaAuth = (function () {
  let authInstance = null;
  let dbInstance = null;
  let isMockMode = false;

  const RATE_LIMIT_PREFIX = 'oria_rl_';

  function initFirebase() {
    const config = window.ORIA_FIREBASE_CONFIG;
    if (!config || config.apiKey === 'YOUR_API_KEY' || !window.firebase) {
      console.info('Oria Portal: Running in local demonstration / mock mode. Configure Firebase in /portal/js/firebase-config.js for live production.');
      isMockMode = true;
      return;
    }

    try {
      if (!firebase.apps.length) {
        firebase.initializeApp(config);
      }
      authInstance = firebase.auth();
      dbInstance = firebase.firestore();
    } catch (err) {
      console.warn('Firebase initialization error, defaulting to local fallback mode:', err);
      isMockMode = true;
    }
  }

  // Rate Limiting helper: prevents an artist from spamming the database
  function checkRateLimit(uid) {
    const maxRequests = (window.ORIA_RATE_LIMIT && window.ORIA_RATE_LIMIT.maxRequestsPerHour) || 60;
    const now = Date.now();
    const oneHour = 60 * 60 * 1000;
    const key = RATE_LIMIT_PREFIX + uid;

    let records = [];
    try {
      records = JSON.parse(localStorage.getItem(key) || '[]');
    } catch (e) {
      records = [];
    }

    // Filter to last 1 hour
    records = records.filter((timestamp) => now - timestamp < oneHour);

    if (records.length >= maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetInMinutes: Math.ceil((records[0] + oneHour - now) / 60000)
      };
    }

    records.push(now);
    localStorage.setItem(key, JSON.stringify(records));

    return {
      allowed: true,
      remaining: maxRequests - records.length,
      resetInMinutes: 60
    };
  }

  // Sign In
  async function signIn(email, password) {
    if (isMockMode) {
      // Mock validation
      if (email.includes('admin')) {
        const user = {
          uid: 'mock-admin-01',
          email: email,
          role: 'admin',
          displayName: 'Oria Records Admin',
          avatarUrl: '/assets/favicon.png'
        };
        sessionStorage.setItem('oria_mock_user', JSON.stringify(user));
        return user;
      } else {
        const user = {
          uid: 'mock-artist-01',
          email: email,
          role: 'artist',
          displayName: email.split('@')[0].toUpperCase(),
          avatarUrl: '/assets/favicon.png'
        };
        sessionStorage.setItem('oria_mock_user', JSON.stringify(user));
        return user;
      }
    }

    const userCredential = await authInstance.signInWithEmailAndPassword(email, password);
    const user = userCredential.user;

    // Fetch user profile from Firestore
    const profileDoc = await dbInstance.collection('profiles').doc(user.uid).get();
    let profileData = {};
    if (profileDoc.exists) {
      profileData = profileDoc.data();
    }

    return {
      uid: user.uid,
      email: user.email,
      role: profileData.role || 'artist',
      displayName: profileData.fullName || user.displayName || user.email.split('@')[0],
      avatarUrl: profileData.avatarUrl || '/assets/favicon.png',
      verified: profileData.verified ?? false,
      lifetimeEarnings: profileData.lifetimeEarnings ?? null,
      withdrawableEarnings: profileData.withdrawableEarnings ?? null,
      statementDate: profileData.statementDate || profileData.lastUpdated || null
    };
  }

  // Sign Out
  async function signOut() {
    if (isMockMode) {
      sessionStorage.removeItem('oria_mock_user');
      sessionStorage.removeItem('oria_artist_cache');
      return;
    }
    sessionStorage.removeItem('oria_artist_cache');
    await authInstance.signOut();
  }

  // Auth State Listener
  function onAuthStateChanged(callback) {
    if (isMockMode) {
      const stored = sessionStorage.getItem('oria_mock_user');
      callback(stored ? JSON.parse(stored) : null);
      return () => {};
    }

    return authInstance.onAuthStateChanged(async (user) => {
      if (!user) {
        callback(null);
        return;
      }

      try {
        const profileDoc = await dbInstance.collection('profiles').doc(user.uid).get();
        const profileData = profileDoc.exists ? profileDoc.data() : {};
        callback({
          uid: user.uid,
          email: user.email,
          role: profileData.role || 'artist',
          displayName: profileData.fullName || user.displayName || user.email.split('@')[0],
          avatarUrl: profileData.avatarUrl || '/assets/favicon.png',
          verified: profileData.verified ?? false,
          lifetimeEarnings: profileData.lifetimeEarnings ?? null,
          withdrawableEarnings: profileData.withdrawableEarnings ?? null,
          statementDate: profileData.statementDate || profileData.lastUpdated || null
        });
      } catch (err) {
        console.error('Error fetching profile in auth state change:', err);
        callback({
          uid: user.uid,
          email: user.email,
          role: 'artist',
          displayName: user.displayName || user.email.split('@')[0],
          avatarUrl: '/assets/favicon.png',
          verified: false,
          lifetimeEarnings: null,
          withdrawableEarnings: null,
          statementDate: null
        });
      }
    });
  }

  // Reset Password
  async function resetPassword(email) {
    if (isMockMode) {
      return true;
    }
    await authInstance.sendPasswordResetEmail(email);
    return true;
  }

  // Initialize
  initFirebase();

  return {
    signIn,
    signOut,
    resetPassword,
    onAuthStateChanged,
    checkRateLimit,
    getDb: () => dbInstance,
    getAuth: () => authInstance,
    isMock: () => isMockMode
  };
})();
