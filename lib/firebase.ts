import { initializeApp, getApps } from "firebase/app"
import { getFirestore } from "firebase/firestore"

const firebaseConfig = {
  apiKey: "AIzaSyCCNpgm5zmvGeungQ164W0nslfA_ec4424",
  authDomain: "amigo-secreto-ec4ce.firebaseapp.com",
  projectId: "amigo-secreto-ec4ce",
  storageBucket: "amigo-secreto-ec4ce.firebasestorage.app",
  messagingSenderId: "1048335522181",
  appId: "1:1048335522181:web:ac3403fba132794c134cec",
  measurementId: "G-9C8JSVSY3T",
}

console.log("[v0] Inicializando Firebase...")

// Initialize Firebase (singleton pattern)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]
const db = getFirestore(app)

console.log("[v0] Firebase inicializado com sucesso")

export { app, db }
