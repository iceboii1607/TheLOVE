import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getAuth,
  GoogleAuthProvider
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import {
  getStorage
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";


const firebaseConfig = {
  apiKey: "AIzaSyABBcUz8IkL5sNli1CStrmDENgBTNkOHMA",
  authDomain: "thelove-d2ffd.firebaseapp.com",
  projectId: "thelove-d2ffd",
  storageBucket: "thelove-d2ffd.firebasestorage.app",
  messagingSenderId: "245346400305",
  appId: "1:245346400305:web:64af6e71603dcb25d97d10",
  measurementId: "G-QSYDW4M8H5"
};


const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const db = getFirestore(app);

const storage = getStorage(app);

const googleProvider = new GoogleAuthProvider();


export {
  app,
  auth,
  db,
  storage,
  googleProvider
};
