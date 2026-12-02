// Students could change their computer clock to open a test early.
// So we ask Firebase what time it REALLY is, and use that instead.
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

let offset = 0;

export async function syncClock(uid) {
  try {
    const ref = doc(db, "clock", uid);
    await setDoc(ref, { t: serverTimestamp() });
    const snap = await getDoc(ref);
    offset = snap.data().t.toMillis() - Date.now();
  } catch (e) {
    console.log("Could not sync clock", e);
  }
}

// use this instead of Date.now()
export function now() {
  return Date.now() + offset;
}
