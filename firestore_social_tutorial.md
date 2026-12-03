# Cloud Firestore Social Data Architecture & Realtime Feed

This tutorial explains how to organize database collections, handle realtime feed subscriptions, and implement security rules for a social app in Cloud Firestore.

## 1. Database Schema Overview

* **`users/{userId}`**: Stores profile info, roles (`admin`, `support`, `roleset`, `normal`, `banned`), and UI preferences.
* **`posts/{postId}`**: Stores user posts, AI-generated responses, and optional embedded media/bytebeat cards.
* **`messages/{messageId}`**: Realtime social chat feed.
* **`code_snippets/{snippetId}`**: Shared code snippets with syntax metadata.

## 2. Realtime Feed Listener

Subscribe to real-time updates for posts ordered by creation date:

```javascript
import { 
  getFirestore, 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  serverTimestamp 
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const db = getFirestore();

// Subscribe to feed
export function subscribeToFeed(renderCallback) {
  const postsQuery = query(collection(db, "posts"), orderBy("createdAt", "desc"));
  
  return onSnapshot(postsQuery, (snapshot) => {
    const posts = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    renderCallback(posts);
  });
}

// Publishing a Post
export async function createPost(userId, authorName, authorEmail, content) {
  return await addDoc(collection(db, "posts"), {
    content,
    authorId: userId,
    authorEmail,
    authorName,
    isAI: false,
    createdAt: serverTimestamp()
  });
}
```

## 3. Role-Based Security Rules

Apply strict permission policies in `firestore.rules`:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isSignedIn() {
      return request.auth != null;
    }

    function isOwner(userId) {
      return isSignedIn() && request.auth.uid == userId;
    }

    match /users/{userId} {
      allow read: if isSignedIn();
      allow create, update: if isOwner(userId);
    }

    match /posts/{postId} {
      allow read: if isSignedIn();
      allow create: if isSignedIn() && request.resource.data.authorId == request.auth.uid;
      allow delete: if isSignedIn() && resource.data.authorId == request.auth.uid;
    }
  }
}
```