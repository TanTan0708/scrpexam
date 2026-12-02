import { useState } from "react";
import { signInWithPopup, GoogleAuthProvider, signOut } from "firebase/auth";
import { auth } from "../firebase";

export default function Login({ user }) {
  const [error, setError] = useState("");

  async function loginWithGoogle() {
    setError("");
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await signInWithPopup(auth, provider);
    } catch (e) {
      setError("Login failed. Please try again.");
    }
  }

  return (
    <div className="center">
      <div className="card login-card">
        <h1>SCRP Mock Exam</h1>
        <p>Sign in with your Google account to continue.</p>

        {/* signed in, but the email is not on the whitelist */}
        {user && (
          <>
            <p className="error">{user.email} is not on the list of allowed accounts.</p>
            <button className="btn" onClick={() => signOut(auth)}>Use a different account</button>
          </>
        )}

        {!user && (
          <button className="btn" onClick={loginWithGoogle}>Sign in with Google</button>
        )}
        {error && <p className="error">{error}</p>}
      </div>
    </div>
  );
}
