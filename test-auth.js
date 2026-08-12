import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously, createUserWithEmailAndPassword } from "firebase/auth";
import fs from "fs";

const firebaseConfig = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

async function test() {
  try {
    const res = await signInAnonymously(auth);
    console.log("Anonymous success:", res.user.uid);
  } catch (e) {
    console.log("Anonymous failed:", e.code);
    try {
      const email = `test_${Date.now()}@example.local`;
      const res = await createUserWithEmailAndPassword(auth, email, "password123");
      console.log("Email/pass success:", res.user.uid);
    } catch (e2) {
      console.log("Email/pass failed:", e2.code);
    }
  }
  process.exit(0);
}
test();
