import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { collection, query, where, getDocs } from "firebase/firestore";
import { auth, db } from "../firebase";
import { TESTS } from "../tests";
import { now } from "../serverTime";

export default function Dashboard({ user }) {
  const navigate = useNavigate();
  const [attempts, setAttempts] = useState({}); // testId -> attempt
  const [time, setTime] = useState(now());

  // load this student's attempts
  useEffect(() => {
    async function load() {
      const q = query(collection(db, "attempts"), where("uid", "==", user.uid));
      const snap = await getDocs(q);
      const found = {};
      snap.forEach((d) => (found[d.data().testId] = d.data()));
      setAttempts(found);
    }
    load();
  }, [user.uid]);

  // check the time again every 15 seconds so tests unlock by themselves
  useEffect(() => {
    const id = setInterval(() => setTime(now()), 15000);
    return () => clearInterval(id);
  }, []);

  const level = TESTS.filter((t) => attempts[t.id]?.submitted).length;

  function getStatus(test, index) {
    if (attempts[test.id]?.submitted) return { state: "done", note: "Completed" };

    const previous = TESTS[index - 1];
    const previousDone = !previous || attempts[previous.id]?.submitted;
    const isOpen = time >= new Date(test.opensAt).getTime();
    const isClosed = time >= new Date(test.closesAt).getTime();
    if (isClosed && !attempts[test.id]) return { state: "locked", note: "Closed" };
    if (isClosed) return { state: "open", note: "Time is up - click to submit your answers" };

    if (!isOpen) return { state: "locked", note: "Opens " + test.day + ", " + test.time.split(" - ")[0] };
    if (!previousDone) return { state: "locked", note: "Finish " + previous.title + " first" };
    if (attempts[test.id]) return { state: "open", note: "In progress - click to continue" };
    return { state: "open", note: "Unlocked - click to start" };
  }

  return (
    <div className="page">
      <div className="topbar">
        <div>
          <strong>{user.displayName}</strong>
          <div className="small">{user.email}</div>
        </div>
        <div className="level">Level {level} / {TESTS.length}</div>
        <button className="btn small-btn" onClick={() => signOut(auth)}>Sign out</button>
      </div>

      <h2>Your Tests</h2>
      <p className="small">Each test is 2 hours. You must finish the previous test before the next one unlocks.</p>

      <div className="test-list">
        {TESTS.map((test, i) => {
          const s = getStatus(test, i);
          return (
            <button
              key={test.id}
              className={"test-card " + s.state}
              disabled={s.state !== "open"}
              onClick={() => navigate("/exam/" + test.id)}
            >
              <div className="icon">{s.state === "locked" ? "🔒" : s.state === "done" ? "✅" : "📝"}</div>
              <div>
                <div className="test-title">{test.title}</div>
                <div className="small">{test.day} - {test.time}</div>
                <div className="note">{s.note}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
