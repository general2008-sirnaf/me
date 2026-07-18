// ============================================
// FIREBASE CONFIGURATION
// ============================================
// Replace these values with your Firebase project config
const FIREBASE_CONFIG = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// Store Configuration
const CONFIG = {
  storeId: "default-store", // Unique store identifier
  storeName: "My Store",
  currency: "USD",
  currencySymbol: "$"
};

// Initialize Firebase
let app, db, auth;

function initializeFirebase() {
  // Check if Firebase SDK is loaded
  if (typeof firebase === 'undefined') {
    console.error('Firebase SDK not loaded');
    return;
  }
  
  // Initialize Firebase app
  app = firebase.initializeApp(FIREBASE_CONFIG);
  
  // Initialize Firestore
  db = firebase.firestore();
  
  // Initialize Auth
  auth = firebase.auth();
  
  console.log('Firebase initialized successfully');
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', initializeFirebase);

// Export for use in other files
window.db = db;
window.auth = auth;
window.CONFIG = CONFIG;