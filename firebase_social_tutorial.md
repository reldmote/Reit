# Building a Social Platform with Firebase: Complete Guide

This tutorial covers setting up a full-featured social platform like Ripor using Firebase Auth and Firestore.

## 1. Firebase Initialization

First, initialize your Firebase application using the Firebase Web SDK v9+ modular format:

```javascript
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { 
  getAuth, 
  onAuthStateChanged, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signInAnonymously, 
  signOut 
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
```

## 2. Authentication Flow Setup

### Account Creation & Sign-In Modes

Firebase Authentication allows users to register using standard credentials, hash keys, derived multi-passwords, or guest mode:

```javascript
// 1. Regular Email & Password
export async function signUpUser(email, password) {
  return await createUserWithEmailAndPassword(auth, email, password);
}

// 2. Guest Authentication (No Password)
export async function signInAsGuest() {
  return await signInAnonymously(auth);
}

// 3. Password / Key Hashing Utility (SHA-256)
export async function deriveSecretKey(plainText) {
  const encoder = new TextEncoder();
  const data = encoder.encode(plainText);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}
```

## 3. Auth Listener & Session Guard

Protect pages and redirect unauthenticated users cleanly:

```javascript
onAuthStateChanged(auth, (user) => {
  if (!user && window.location.pathname !== "/login.html") {
    window.location.replace("login.html");
  } else if (user && window.location.pathname === "/login.html") {
    window.location.replace("index.html");
  }
});
```