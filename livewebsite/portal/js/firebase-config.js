/**
 * ORIA RECORDS PANELS — FIREBASE CONFIGURATION
 * 
 * Replace the credentials below with your Firebase project credentials from:
 * https://console.firebase.google.com/ -> Project Settings -> General -> Your Apps (Web)
 */

const firebaseConfig = {
  apiKey: "AIzaSyBDC0sQPolG3ECgKQaT50O9xphfG3ikQVI",
  authDomain: "oria-records-panel.firebaseapp.com",
  projectId: "oria-records-panel",
  storageBucket: "oria-records-panel.firebasestorage.app",
  messagingSenderId: "1054138349895",
  appId: "1:1054138349895:web:2a1bbdf1f8aee5f3263462",
  measurementId: "G-7QKEZWW9RV" // Optional: Google Analytics 4 ID
};

// Rate limiting settings: Maximum reads per hour per artist
const RATE_LIMIT_CONFIG = {
  maxRequestsPerHour: 60,
  cacheDurationMs: 60 * 60 * 1000 // 1 hour client cache
};

window.ORIA_FIREBASE_CONFIG = firebaseConfig;
window.ORIA_RATE_LIMIT = RATE_LIMIT_CONFIG;
