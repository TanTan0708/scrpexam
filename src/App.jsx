import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";
import { isAllowed } from "./whitelist";
import { syncClock } from "./serverTime";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Exam from "./pages/Exam.jsx";
import Admin from "./pages/Admin.jsx";

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stop = onAuthStateChanged(auth, async (u) => {
      if (u && isAllowed(u.email)) await syncClock(u.uid);
      setUser(u);
      setReady(true);
    });
    return stop;
  }, []);

  if (!ready) return <p className="center">Loading...</p>;

  const allowed = user && isAllowed(user.email);

  return (
    <Routes>
      <Route path="/" element={allowed ? <Dashboard user={user} /> : <Login user={user} />} />
      <Route path="/exam/:testId" element={allowed ? <Exam user={user} /> : <Navigate to="/" />} />
      <Route path="/admin" element={<Admin user={user} />} />
    </Routes>
  );
}
