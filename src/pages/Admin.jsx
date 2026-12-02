import { useEffect, useState } from "react";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { collection, getDocs } from "firebase/firestore";
import { auth, db } from "../firebase";
import { TESTS } from "../tests";
import { WHITELIST, ADMIN_EMAIL } from "../whitelist";

export default function Admin({ user }) {
  const isAdmin = user && user.email === ADMIN_EMAIL;
  return isAdmin ? <AdminPanel /> : <AdminLogin />;
}

function AdminLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function login() {
    setError("");
    try {
      // the username is turned into an email for Firebase
      await signInWithEmailAndPassword(auth, username.trim().toLowerCase() + "@scrpexam.com", password);
    } catch (e) {
      setError("Wrong username or password.");
    }
  }

  return (
    <div className="center">
      <div className="card login-card">
        <h1>Admin Login</h1>
        <input className="input" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
        <input
          className="input"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && login()}
        />
        <button className="btn" onClick={login}>Login</button>
        {error && <p className="error">{error}</p>}
      </div>
    </div>
  );
}

function AdminPanel() {
  const [attempts, setAttempts] = useState([]);
  const [keys, setKeys] = useState({});
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null); // an attempt

  async function load() {
    setLoading(true);
    const attemptSnap = await getDocs(collection(db, "attempts"));
    const keySnap = await getDocs(collection(db, "answerKeys"));

    setAttempts(attemptSnap.docs.map((d) => d.data()));
    const k = {};
    keySnap.forEach((d) => (k[d.id] = d.data().answers));
    setKeys(k);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  // how many answers match the answer key (null if there is no key yet)
  function getScore(attempt) {
    const key = keys[attempt.testId];
    if (!key) return null;
    let score = 0;
    for (const number in key) {
      if (attempt.answers[number] === key[number]) score++;
    }
    return score;
  }

  // one row for every whitelisted email, plus anyone else who has an attempt
  const emails = [...WHITELIST];
  attempts.forEach((a) => {
    if (!emails.includes(a.email.toLowerCase())) emails.push(a.email.toLowerCase());
  });

  const rows = emails.map((email) => {
    const mine = attempts.filter((a) => a.email.toLowerCase() === email);
    return {
      email: email,
      name: mine.length > 0 ? mine[0].name : "",
      level: mine.filter((a) => a.submitted).length,
      byTest: Object.fromEntries(mine.map((a) => [a.testId, a])),
    };
  });

  function formatTime(ts) {
    return ts ? ts.toDate().toLocaleString() : "-";
  }

  return (
    <div className="page wide">
      <div className="topbar">
        <h2>Admin Panel</h2>
        <div>
          <button className="btn small-btn" onClick={load}>Refresh</button>{" "}
          <button className="btn small-btn gray" onClick={() => signOut(auth)}>Sign out</button>
        </div>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Level</th>
                {TESTS.map((t) => <th key={t.id}>{t.title}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.email}>
                  <td>
                    <strong>{row.name || "(not logged in yet)"}</strong>
                    <div className="small">{row.email}</div>
                  </td>
                  <td>{row.level} / {TESTS.length}</td>
                  {TESTS.map((t) => {
                    const a = row.byTest[t.id];
                    if (!a) return <td key={t.id}>-</td>;
                    const score = getScore(a);
                    return (
                      <td key={t.id}>
                        <button className="cell" onClick={() => setSelected(a)}>
                          {!a.submitted && "In progress"}
                          {a.submitted && (score === null ? "Submitted (no key)" : score + " / " + Object.keys(keys[t.id]).length)}
                          <div className="small">Out of focus: {a.focusLosses}</div>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="card detail">
          <h3>{selected.name} - {TESTS.find((t) => t.id === selected.testId).title}</h3>
          <p className="small">
            {selected.email}<br />
            Started: {formatTime(selected.startedAt)}<br />
            Submitted: {selected.submitted ? formatTime(selected.submittedAt) : "not yet"}<br />
            Times out of focus: {selected.focusLosses}
          </p>
          <div className="answers">
            {Array.from({ length: 100 }, (_, i) => String(i + 1)).map((n) => {
              const given = selected.answers[n];
              const correct = keys[selected.testId] ? keys[selected.testId][n] : null;
              const isRight = correct && given === correct;
              return (
                <span key={n} className={"ans " + (correct ? (isRight ? "ok" : "bad") : "")}>
                  {n}. {given || "-"}
                  {correct && !isRight ? " (" + correct + ")" : ""}
                </span>
              );
            })}
          </div>
          <p className="small">Green = correct. Red = wrong, the correct answer is in brackets.</p>
          <button className="btn small-btn gray" onClick={() => setSelected(null)}>Close</button>
        </div>
      )}
    </div>
  );
}
