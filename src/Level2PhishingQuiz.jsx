// Level2PhishingQuiz.jsx
// Hybrid Gmail-inspired retro inbox (Hybrid layout: desktop two-column, mobile stacked)
// Uses your /public/pixel icons and level2background.gif (place in /public/pixel/)
import "./Level2PhishingQuiz.css";

import React, { useEffect, useMemo, useState } from "react";
import "./index.css"; // assumes CSS appended
import { useAudio } from "./components/AudioManager";

/* ---------- CONFIG ---------- */
// Assets (expected inside /public/pixel/)
const ICONS = {
  mail: "/pixel/icon_mail.png",
  user: "/pixel/icon_user.png",
  warn: "/pixel/icon_warning.png",
  safe: "/pixel/icon_safe.png",
  spam: "/pixel/icon_spam.png",
  reply: "/pixel/icon_reply.png",
  safeBtn: "/pixel/safe_button.png",
  phishBtn: "/pixel/phish_button.png",
};

// fallback background (you uploaded a sample during the session)
const FALLBACK_BG = "/mnt/data/cf101ddd-3c55-4c06-abba-c85d53e09e8c.png";
const PUBLIC_BG = "/pixel/level2background.gif"; // your public GIF if present

/* ---------- EMAIL DATA (8 emails: mix of phishing & safe) ---------- */
const EMAILS_MASTER = [
  { id: "e1", sender: "Rewards Center", subject: "You won a prize! Claim now", body: "Congrats! You won a prize. Please reply with your bank details to receive the reward.", correct: "phishing", hint: "Asks for bank details — likely phishing." },
  { id: "e2", sender: "School Admin", subject: "Official: Class Survey", body: "Please fill out the official school survey: https://school.edu/survey", correct: "safe", hint: "Official domain looks legitimate — hover links to check." },
  { id: "e3", sender: "Bank Support", subject: "Password Reset Required", body: "Your password is expiring. Reactivate here: http://verify-bank.example/login", correct: "phishing", hint: "HTTP and strange domain — suspect." },
  { id: "e4", sender: "Friend", subject: "Check this funny video", body: "Hey, found this — http://bit.ly/fakevideo (it's hilarious)", correct: "phishing", hint: "Shortened suspicious link from unknown sender." },
  { id: "e5", sender: "IT Dept.", subject: "Scheduled Maintenance Notice", body: "Systems will be down tonight. No action needed.", correct: "safe", hint: "Informational message from internal IT." },
  { id: "e6", sender: "Unknown", subject: "Urgent: Verify Account!", body: "Verify now: click here and enter credentials to avoid suspension.", correct: "phishing", hint: "Requests credentials — never share passwords." },
  { id: "e7", sender: "Newsletter", subject: "Weekly Tips & Updates", body: "Enjoy our weekly tips. Read more at https://newsletter.example.com/tips", correct: "safe", hint: "Recognisable sender & secure link." },
  { id: "e8", sender: "Support Team", subject: "Confirm Payment Details", body: "We need to confirm your payment information. Reply with your card number.", correct: "phishing", hint: "Requests payment info via reply — red flag." },
];

const QUIZ_QUESTIONS = [
  { id: "q6", q: "You receive an email saying you won a prize. It asks for your bank details. What should you do?", choices: ["Reply and give details","Ignore or delete the email","Click the link to check","Share it with friends"], answer: 1 },
  { id: "q7", q: "What is a common sign of a phishing message?", choices: ["Professional grammar","Asks for personal info","Comes from your school","Sent by a friend"], answer: 1 },
  { id: "q8", q: "If you are unsure about a suspicious link, what should you do?", choices: ["Click it quickly","Hover to preview URL","Forward it to classmates","Save it for later"], answer: 1 },
  { id: "q9", q: "Which of these is MOST likely phishing?", choices: ["Email from your teacher","Email from 'Bank Support' asking for password","Text from your mom","Notice from your school"], answer: 1 },
  { id: "q10", q: "What is the safest action if you clicked a phishing link?", choices: ["Do nothing","Share the link","Change your password immediately","Send money"], answer: 2 },
];

/* ---------- HELPERS ---------- */
function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* ---------- COMPONENT ---------- */
export default function Level2PhishingQuiz({ onBack, onComplete, participantId = "" }) {
  const { playSFX } = useAudio();
  const [phase, setPhase] = useState("hub"); // hub | mini | quiz | results
  const initial = useMemo(() => shuffleArray(EMAILS_MASTER), []);
  const [inbox, setInbox] = useState(initial);
  const [selectedId, setSelectedId] = useState(initial[0]?.id || null);
  const [decisions, setDecisions] = useState({}); // id -> 'safe' | 'phishing'
  const [lives, setLives] = useState(3);

  // quiz state
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState(Array(QUIZ_QUESTIONS.length).fill(null));
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(null);

  useEffect(() => {
    if (phase !== "mini") return;
    const firstUn = inbox.find((e) => !(e.id in decisions));
    if (firstUn) setSelectedId(firstUn.id);
  }, [phase, inbox, decisions]);

  function classifyEmail(id, choice) {
    if (phase !== "mini") return;
    if (decisions[id]) return; // already classified
    const email = inbox.find((e) => e.id === id);
    if (!email) return;

    setDecisions((d) => ({ ...d, [id]: choice }));
    if (choice !== email.correct) {
      setLives((s) => Math.max(0, s - 1));
    }

    const nextUn = inbox.find((e) => !(e.id in { ...decisions, [id]: choice }));
    setSelectedId(nextUn ? nextUn.id : null);

    const done = Object.keys({ ...decisions, [id]: choice }).length;
    if (done >= inbox.length || (lives - (choice === email.correct ? 0 : 1)) <= 0) {
      setTimeout(() => setPhase("quiz"), 600);
    }
  }

function extractLinks(text) {
  const matches = text.match(/https?:\/\/[^\s)]+/g);
  return matches || [];
}


  // quiz handlers
  const currentQ = QUIZ_QUESTIONS[qIndex];
  function chooseAnswer(i) {
    if (quizSubmitted) return;
    const copy = [...answers]; copy[qIndex] = i; setAnswers(copy);
  }
  function nextQ() { setQIndex((n) => Math.min(QUIZ_QUESTIONS.length - 1, n + 1)); }
  function prevQ() { setQIndex((n) => Math.max(0, n - 1)); }

  function submitQuiz() {
    let s = 0; QUIZ_QUESTIONS.forEach((q, i) => { if (answers[i] === q.answer) s++; });
    setQuizScore(s); setQuizSubmitted(true);
    setTimeout(() => {
  saveLevel2Results();  // 🟢 STORE RESULTS
  setPhase("results");
  if (s >= 4)
  setTimeout(() => {
    const data = JSON.parse(localStorage.getItem("level2Results"));
    onComplete && onComplete(data);   // 🟢 send correct structure to App
  }, 500);
}, 500);

  }

  function restartLevel() {
    setPhase("hub"); const shuffled = shuffleArray(EMAILS_MASTER); setInbox(shuffled); setSelectedId(shuffled[0]?.id || null);
    setDecisions({}); setLives(3); setQIndex(0); setAnswers(Array(QUIZ_QUESTIONS.length).fill(null)); setQuizSubmitted(false); setQuizScore(null);
  }

  const classifiedCount = Object.keys(decisions).length;
  const miniProgressLabel = `${classifiedCount} / ${inbox.length} classified`;

  // background selection: prefer public GIF, fallback to session image
  const bgUrl = PUBLIC_BG_EXISTS() ? PUBLIC_BG : FALLBACK_BG;

  function PUBLIC_BG_EXISTS() {
    // best-effort: try the gif path — in dev it will resolve if present; otherwise fallback works
    return true; // keep true so browser tries PUBLIC_BG first; FALLBACK_BG will also load behind it if missing
  }

// 🔻 SAVE LEVEL 2 RESULTS
function saveLevel2Results() {
  const correct = QUIZ_QUESTIONS.filter(
    (q, i) => answers[i] === q.answer
  ).length;

  const wrong = QUIZ_QUESTIONS.filter(
    (q, i) =>
      answers[i] !== null && answers[i] !== q.answer
  ).length;

  const detailedAnswers = QUIZ_QUESTIONS.map((q, i) => ({
    question: q.q,
    chosen: answers[i] !== null ? q.choices[answers[i]] : "No answer",
    correctAnswer: q.choices[q.answer],
    correct: answers[i] === q.answer,
  }));

  const result = {
    level: "level2",
    correct,          // ✔ matches PerformanceReport.jsx
    wrong,            // ✔ matches PerformanceReport.jsx
    answers: detailedAnswers, // ✔ provides full question data
    timestamp: Date.now(),
  };

  localStorage.setItem("level2Results", JSON.stringify(result));
}



  return (
    <div className="level2-root" style={{ position: "relative" }}>
      <div className="level2-header">
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <button className="btn ghost" onClick={() => { playSFX("button-tap"); onBack && onBack(); }}>◀ Back</button>
          <div className="title">LEVEL 2 — PHISHING AWARENESS</div>
        </div>

        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <div className="muted">Phase: <strong>{phase}</strong></div>
          <div className="muted">Shields: <strong>{lives}</strong></div>
        </div>
      </div>

      <div className="level2-body" style={{ position: "relative" }}>
        {/* decorative background layer (low opacity) */}
        <div
  style={{
    position: "absolute",
    inset: 0,
    opacity: 0.06,
    pointerEvents: "none",
    backgroundImage: `url(${PUBLIC_BG}), url(${FALLBACK_BG})`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    borderRadius: 12,
    zIndex: 0         // ⬅️ keep behind everything
  }}
/>

        {/* Left: inbox */}
        <div className="inbox-column"
        style={{ position: "relative", zIndex: 2 }}>
          
          {phase === "hub" && (
            <>
              <div style={{ fontWeight: 800 }}>Phishing Training</div>
              <p className="muted" style={{ color: "#9fb0c8", marginTop: 6 }}>Inspect messages and classify as SAFE or PHISHING. Wrong answers reduce shields.</p>
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <button className="btn primary" onClick={() => { playSFX("button-tap"); setPhase("mini"); }}>▶ Start Simulation</button>
                <button className="btn ghost" onClick={() => { playSFX("button-tap"); setPhase("quiz"); }}>Skip to Quiz</button>
              </div>
            </>
          )}

          {(phase === "mini" || phase === "quiz" || phase === "results") && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontWeight: 800 }}>Inbox</div>
                <div style={{ color: "#9fb0c8", fontSize: 13 }}>{miniProgressLabel}</div>
              </div>

              <div className="inbox-list" style={{ marginTop: 6 }}>
                {inbox.map(email => {
                  const answered = email.id in decisions;
                  const selected = email.id === selectedId;
                  return (
                    <div key={email.id} className={`inbox-row ${selected ? "selected" : ""} ${answered ? "answered" : ""}`} onClick={() => setSelectedId(email.id)}>
                      <img src={ICONS.user} alt="" className="icon" />
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0, overflow: "hidden", }}>
                        <div className="inbox-sender">{email.sender}</div>
                        <div className="inbox-subject">{email.subject}</div>
                      </div>
                      <div className="inbox-meta">{answered ? (decisions[email.id] === email.correct ? "✔" : "✖") : ""}</div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Right: viewer */}
        <div className="viewer-column"
        style={{ position: "relative", zIndex: 2 }}>
          {phase === "mini" && (
            <div className="email-card">
              {selectedId ? (() => {
                const email = inbox.find(e => e.id === selectedId);
                if (!email) return null;
                const links = extractLinks(email.body);
                const answered = email.id in decisions;
                return (
                  <>
                    <div className="email-header">
  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
    <img src={ICONS.mail} className="email-logo pixel" alt="mail" />
    <div>
      <div style={{ fontWeight: 800 }}>{email.sender}</div>
      <div style={{ color: "#9fb0c8", fontSize: 13 }}>{email.subject}</div>
    </div>
  </div>

  <div style={{ textAlign: "right", color: "#9fb0c8", fontSize: 13 }}>
    {answered
      ? decisions[email.id] === email.correct
        ? "Classified (Correct)"
        : "Classified (Incorrect)"
      : "Unclassified"}
  </div>
</div>

<div className="email-body" style={{ marginTop: 10 }}>
  <p style={{ marginTop: 0 }}>{email.body}</p>

  <div className="link-preview">
  <strong>Link preview</strong>
  <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 4 }}>
    {links.length ? (
      links.map((l, i) => {
        const isSuspicious =
          l.startsWith("http://") ||
          l.includes("bit.ly") ||
          l.includes("tinyurl");

        return (
          <div
            key={i}
            style={{
              fontSize: 13,
              padding: "6px 8px",
              borderRadius: 6,
              background: isSuspicious
                ? "rgba(239,68,68,0.15)"   // red tint
                : "rgba(34,197,94,0.15)",  // green tint
              border: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            {l}
          </div>
        );
      })
    ) : (
      <div style={{ fontSize: 13 }}>No explicit link</div>
    )}
  </div>
</div>

</div>

<div className="quiz-actions">

  {/* SAFE BUTTON */}
  <button
    className="quiz-btn safe-btn"
    onClick={() => { playSFX("button-tap"); classifyEmail(email.id, "safe"); }}
    disabled={email.id in decisions}
  >
    <img src={ICONS.safeBtn} className="pixel" alt="safe button" />
    <span>This is SAFE</span>
  </button>

  {/* PHISH BUTTON */}
  <button
    className="quiz-btn phish-btn"
    onClick={() => { playSFX("button-tap"); classifyEmail(email.id, "phishing"); }}
    disabled={email.id in decisions}
  >
    <img src={ICONS.phishBtn} className="pixel" alt="phishing button" />
    <span>This is PHISHING</span>
  </button>

  {/* HINT BUTTON */}
  <button className="btn ghost" onClick={() => { playSFX("button-tap"); alert("Hint: " + email.hint); }}>
    Hint
  </button>
</div>


                  </>
                );
              })() : (
                <div style={{ padding: 18, textAlign: "center", color: "#9fb0c8" }}>
                  <div style={{ fontWeight: 800 }}>All messages classified</div>
                  <div style={{ marginTop: 8 }}>Preparing the quiz...</div>
                </div>
              )}
            </div>
          )}

          {phase === "quiz" && (
            <div className="email-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 800 }}>Phishing Quiz</div>
                  <div style={{ color: "#9fb0c8", fontSize: 13 }}>Answer the questions to demonstrate understanding</div>
                </div>
                <div style={{ color: "#9fb0c8" }}>Question {qIndex + 1} / {QUIZ_QUESTIONS.length}</div>
              </div>

              <div style={{ marginTop: 12 }}>
                <div style={{ fontWeight: 800 }}>{currentQ.q}</div>
                <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                  {currentQ.choices.map((c, i) => {
                    const chosen = answers[qIndex] === i;
                    return (
                      <button key={i} onClick={() => { playSFX("button-tap"); chooseAnswer(i); }} disabled={quizSubmitted} className={`q-option ${chosen ? "selected" : ""}`} style={{ textAlign: "left", padding: 12, borderRadius: 10, background: chosen ? "rgba(34,197,94,0.10)" : "transparent", border: "1px solid rgba(255,255,255,0.03)" }}>
                        <strong style={{ marginRight: 10 }}>{String.fromCharCode(65 + i)}.</strong> {c}
                      </button>
                    );
                  })}
                </div>

                <div
  style={{
    marginTop: 12,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: 20,
    flexWrap: "wrap",
  }}
>

  {/* Prev / Next */}
  <div style={{ display: "flex", gap: 8 }}>
    <button
      className="btn ghost"
      onClick={() => { playSFX("button-tap"); prevQ(); }}
      disabled={qIndex === 0 || quizSubmitted}
      style={{ padding: "10px 18px", minWidth: 80 }}
    >
      ◀ Prev
    </button>

    <button
      className="btn ghost"
      onClick={() => { playSFX("button-tap"); nextQ(); }}
      disabled={qIndex >= QUIZ_QUESTIONS.length - 1 || quizSubmitted}
      style={{ padding: "10px 18px", minWidth: 80 }}
    >
      Next ▶
    </button>
  </div>

  {/* Submit Quiz */}
  {!quizSubmitted ? (
    <button
      className="btn primary"
      onClick={() => { playSFX("button-tap"); submitQuiz(); }}
      disabled={answers.includes(null)}
      style={{
        padding: "10px 14px",
        minWidth: 120,
        maxWidth: 150,
        textAlign: "center",
        whiteSpace: "nowrap",
      }}
    >
      Submit Quiz
    </button>
  ) : (
    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
      <div style={{ fontWeight: 800 }}>
        Score: {quizScore} / {QUIZ_QUESTIONS.length}
      </div>
      <button className="btn ghost" onClick={() => { playSFX("button-tap"); restartLevel(); }}>
        Retry Level
      </button>
    </div>
  )}

</div>

              </div>
            </div>
          )}

          {phase === "results" && (
            <div className="result-card">
              <h3 style={{ margin: 0 }}>{quizScore >= 4 ? "Level Cleared" : "Level Failed"}</h3>
              <div style={{ marginTop: 8 }}>
                <div>Mini mistakes: {Object.entries(decisions).filter(([id, choice]) => inbox.find(e => e.id === id)?.correct !== choice).length}</div>
                <div>Quiz: {quizScore} / {QUIZ_QUESTIONS.length}</div>
              </div>

              <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                {quizScore >= 4 ? (
                  <button
  className="btn primary"
  onClick={() => {
    playSFX("button-tap");
    const data = JSON.parse(localStorage.getItem("level2Results"));
    onComplete && onComplete(data);   // 🟢 FIXED
  }}
>
  Continue
</button>                ) : (
                  <button className="btn primary" onClick={() => { playSFX("button-tap"); restartLevel(); }}>Retry</button>
                )}
                <button className="btn ghost" onClick={() => { playSFX("button-tap"); setPhase("hub"); }}>Return to Hub</button>
                <button className="btn ghost" onClick={() => { playSFX("button-tap"); onBack && onBack(); }}>Exit</button>
              </div>
            </div>
          )}
        </div>

        <div className="crt-overlay" />
      </div>

      <div className="level2-footer" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#9ca3af" }}>
        <div>Participant: {participantId || "ANON"}</div>
        <div>Phase: {phase}</div>
      </div>
    </div>
    
  );
  
}



/* ---------- End of Level2PhishingQuiz.jsx ---------- */

/*
  CSS to append to your index.css (paste at end of file if you haven't yet):

  (I included the CSS previously in our conversation. If you didn't paste it yet,
  copy the CSS block from the assistant earlier titled "Level 2: Gmail-inspired Retro Theme"
  and append it to index.css.)

  Important: place your pixel icons under /public/pixel/ with the filenames used above.
*/
