import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { doc, getDoc, setDoc, updateDoc, increment, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { TESTS, EXAM_MINUTES } from "../tests";
import { now } from "../serverTime";
import RichText from "../RichText.jsx";

function pad(n) {
  return String(n).padStart(2, "0");
}

export default function Exam({ user }) {
  const { testId } = useParams();
  const navigate = useNavigate();
  const test = TESTS.find((t) => t.id === testId);

  const [status, setStatus] = useState("loading"); // loading | locked | ready | submitting
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(EXAM_MINUTES * 60);
  const [saveText, setSaveText] = useState("");
  const [focusLosses, setFocusLosses] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  // refs keep the latest values for timers and event listeners
  const startedAt = useRef(0);
  const loadedOnce = useRef(false);
  const submittedRef = useRef(false);
  const answersRef = useRef({});
  answersRef.current = answers;

  const attemptRef = doc(db, "attempts", user.uid + "_" + testId);
  const localKey = "answers_" + user.uid + "_" + testId;

  // 1. Load the questions and the student's attempt
  useEffect(() => {
    if (loadedOnce.current) return;
    loadedOnce.current = true;

    async function load() {
      try {
        // this fails if the test is still locked (Firestore rules block it)
        const testSnap = await getDoc(doc(db, "tests", testId));
        if (!testSnap.exists()) {
          setError("This test has not been uploaded yet.");
          setStatus("locked");
          return;
        }
        setQuestions(testSnap.data().questions);

        // find the attempt, or create it (this is when the 2 hours start)
        let snap = await getDoc(attemptRef);
        if (!snap.exists()) {
          await setDoc(attemptRef, {
            uid: user.uid,
            email: user.email,
            name: user.displayName || "",
            testId: testId,
            answers: {},
            focusLosses: 0,
            submitted: false,
            startedAt: serverTimestamp(),
          });
          snap = await getDoc(attemptRef);
        }

        const data = snap.data({ serverTimestamps: "estimate" });
        if (data.submitted) {
          navigate("/");
          return;
        }

        startedAt.current = data.startedAt.toMillis();
        // the copy saved on this computer is the newest, so it goes on top
        const saved = JSON.parse(localStorage.getItem(localKey) || "{}");
        setAnswers({ ...data.answers, ...saved });
        setFocusLosses(data.focusLosses || 0);
        setStatus("ready");
      } catch (e) {
        setError("You can't open this test yet. It is still locked.");
        setStatus("locked");
      }
    }
    load();
  }, []);

  // 2. Timer
  useEffect(() => {
    if (status !== "ready") return;

    function tick() {
      const deadline = Math.min(
    	startedAt.current + EXAM_MINUTES * 60 * 1000,
    	new Date(test.closesAt).getTime()
      );
      const left = Math.floor((deadline - now()) / 1000);
      setSecondsLeft(Math.max(left, 0));
      if (left <= 0) submit();
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [status]);

  // 3. Autosave (on this computer right away, and to Firebase after 1 second)
  useEffect(() => {
    if (status !== "ready") return;

    localStorage.setItem(localKey, JSON.stringify(answers));
    setSaveText("Saving...");

    const id = setTimeout(async () => {
      try {
        await updateDoc(attemptRef, { answers: answers });
        setSaveText("All changes saved");
      } catch (e) {
        setSaveText("Offline - saved on this device");
      }
    }, 1000);
    return () => clearTimeout(id);
  }, [answers, status]);

  // also try saving every 30 seconds, in case the internet came back
  useEffect(() => {
    if (status !== "ready") return;
    const id = setInterval(() => {
      updateDoc(attemptRef, { answers: answersRef.current }).catch(() => {});
    }, 30000);
    return () => clearInterval(id);
  }, [status]);

  // 4. Detect when the student leaves the exam window
  useEffect(() => {
    if (status !== "ready") return;
    let away = false;

    function lost() {
      if (away) return; // blur + visibilitychange can both fire, count only once
      away = true;
      setFocusLosses((n) => n + 1);
      setShowWarning(true);
      updateDoc(attemptRef, { focusLosses: increment(1) }).catch(() => {});
    }
    function back() {
      away = false;
    }
    function onVisibility() {
      if (document.hidden) lost();
      else back();
    }

    window.addEventListener("blur", lost);
    window.addEventListener("focus", back);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", lost);
      window.removeEventListener("focus", back);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [status]);

  function pick(number, letter) {
    setAnswers({ ...answers, [number]: letter });
  }

  async function submit() {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setStatus("submitting");
    try {
      await updateDoc(attemptRef, {
        answers: answersRef.current,
        submitted: true,
        submittedAt: serverTimestamp(),
      });
      localStorage.removeItem(localKey);
      navigate("/");
    } catch (e) {
      submittedRef.current = false;
      setConfirming(false);
      setError("Could not submit. Check your internet and press Submit again.");
      setStatus("ready");
    }
  }

  // ---------- what the page shows ----------
  if (status === "loading") return <p className="center">Loading test...</p>;

  if (status === "locked") {
    return (
      <div className="center">
        <div className="card">
          <h2>{test ? test.title : "Test"}</h2>
          <p className="error">{error}</p>
          <button className="btn" onClick={() => navigate("/")}>Back to tests</button>
        </div>
      </div>
    );
  }

  const answered = Object.keys(answers).length;
  const hours = Math.floor(secondsLeft / 3600);
  const minutes = Math.floor((secondsLeft % 3600) / 60);
  const seconds = secondsLeft % 60;

  return (
    <div className="exam">
      <div className="exam-bar">
        <div>
          <strong>{test.title}</strong>
          <div className="small">{answered} / {questions.length} answered - {saveText}</div>
        </div>
        <div className="focus">Out of focus: {focusLosses}</div>
        <div className={"timer " + (secondsLeft < 600 ? "red" : "")}>
          {pad(hours)}:{pad(minutes)}:{pad(seconds)}
        </div>
      </div>

      {showWarning && (
        <div className="warning">
          You left the exam window. This was recorded.
          <button onClick={() => setShowWarning(false)}>OK</button>
        </div>
      )}
      {error && <p className="error">{error}</p>}

      <div className="questions">
        {questions.map((q) => (
          <div className="question" key={q.number}>
            <p className="q-text">
              <b>{q.number}.</b> <RichText text={q.question} />
            </p>
            {q.choices.map((c) => (
              <label key={c.letter} className={"choice " + (answers[q.number] === c.letter ? "picked" : "")}>
                <input
                  type="radio"
                  name={"q" + q.number}
                  checked={answers[q.number] === c.letter}
                  onChange={() => pick(q.number, c.letter)}
                />
                <span><b>{c.letter}.</b> <RichText text={c.text} /></span>
              </label>
            ))}
          </div>
        ))}

        <button className="btn" onClick={() => setConfirming(true)}>Submit Test</button>
      </div>

      {/* our own popup, because window.confirm would count as "out of focus" */}
      {(confirming || status === "submitting") && (
        <div className="overlay">
          <div className="card">
            <h3>Submit your test?</h3>
            <p>You answered {answered} of {questions.length} questions. You can't change your answers after submitting.</p>
            {status === "submitting" ? (
              <p>Submitting...</p>
            ) : (
              <>
                <button className="btn" onClick={submit}>Yes, submit</button>{" "}
                <button className="btn gray" onClick={() => setConfirming(false)}>Go back</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
