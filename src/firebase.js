import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Paste YOUR config here (Firebase console > Project settings > Your apps > Web app)
const firebaseConfig = {

  apiKey: "AIzaSyAXKA86NiUdsiQ01PNDLg5DQB9SIBMa5p8",

  authDomain: "scrpexam.firebaseapp.com",

  projectId: "scrpexam",

  storageBucket: "scrpexam.firebasestorage.app",

  messagingSenderId: "928440102449",

  appId: "1:928440102449:web:75e09b791a8f6abe20af10"

};


const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
