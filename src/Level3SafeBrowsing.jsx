// Level3SafeBrowsing.jsx
import React, { useEffect, useMemo, useState } from "react";
import "./Level3SafeBrowsing.css";
import { useAudio } from "./components/AudioManager";

/*
  Option C: Retro frame + realistic website mockups
  Props:
    onBack()        // optional
    onComplete()    // optional - called when level passed (>=4/5)
    participantId   // optional display
*/

const SITES = [
  {
    id: "s1",
    title: "LearnSite — Online Courses",
    url: "https://learnsite.com",
    safe: true,
    features: {
      padlock: true,
      privacy: "HTTPS & valid cert",
      hasDownload: false,
      loginForm: false,
      suspiciousLink: false,
    },
    notes: "Secure site with https and clear domain name.",
  },
  {
    id: "s2",
    title: "PrizeBox — Claim your reward",
    url: "http://prizebox.claim-rewards.xyz",
    safe: false,
    features: {
      padlock: false,
      privacy: "HTTP, suspicious domain",
      hasDownload: false,
      loginForm: true,
      suspiciousLink: true,
    },
    notes: "Asks for credentials / requests bank info. Suspicious domain + http.",
  },
  {
    id: "s3",
    title: "FreeSoft Downloads",
    url: "http://freesoft-downloads.net",
    safe: false,
    features: {
      padlock: false,
      privacy: "HTTP",
      hasDownload: true,
      loginForm: false,
      suspiciousLink: false,
    },
    notes: "Prominent big download button and popups — likely malware.",
  },
  {
    id: "s4",
    title: "GamesHub — Play online",
    url: "http://gamesite.com",
    safe: false,
    features: {
      padlock: false,
      privacy: "HTTP",
      hasDownload: true,
      loginForm: false,
      suspiciousLink: true,
    },
    notes: "HTTP plus shortened or dodgy links — avoid downloading.",
  },
  {
    id: "s5",
    title: "University Portal",
    url: "https://portal.university.edu",
    safe: true,
    features: {
      padlock: true,
      privacy: "HTTPS",
      hasDownload: false,
      loginForm: true,
      suspiciousLink: false,
    },
    notes: "Official-looking domain & HTTPS — likely safe, but verify sender if via email.",
  },
];

const QUIZ_QUESTIONS = [
  { id: "11", q: "Which URL is safest to visit?", choices: ["http://gamesite.com", "https://learnsite.com", "http://freesongs.net", "http://randomclick.org"], answer: 1 },
  { id: "12", q: "What does 'https://' mean?", choices: ["Website is secure", "Website is fun", "Website is fake", "Website is free"], answer: 0 },
  { id: "13", q: "When using a public computer, what should you always do?", choices: ["Stay logged in", "Log out of your accounts", "Save your passwords", "Install apps"], answer: 1 },
  { id: "14", q: "Why should you avoid downloading pirated files?", choices: ["They’re too big", "They might contain malware", "They cost money", "They’re slow"], answer: 1 },
  { id: "15", q: "What should you check before entering personal info on a website?", choices: ["If it loads fast", "If it has HTTPS & padlock symbol", "If your friend used it", "If it looks colorful"], answer: 1 },
];

export default function Level3SafeBrowsing({ onBack, onComplete, participantId = "" }) {
  const { playSFX } = useAudio();

  const [phase, setPhase] = useState("hub"); // hub | mini | quiz | results
  const order = useMemo(() => {
    // Show sites in randomized order each session
    const copy = SITES.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, []);
  const [sites] = useState(order);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [lives, setLives] = useState(3);
  const [miniDecisions, setMiniDecisions] = useState({}); // id -> safe/unsafe
  const [scoreMini, setScoreMini] = useState(0);

  // quiz
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState(Array(QUIZ_QUESTIONS.length).fill(null));
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(null);

  useEffect(() => {
    if (phase === "mini") {
      setCurrentIndex(0);
      setMiniDecisions({});
      setLives(3);
      setScoreMini(0);
    }
  }, [phase]);

  function decideCurrent(isSafe) {
    const site = sites[currentIndex];
    if (!site) return;
    // don't re-decide
    if (miniDecisions[site.id]) return;

    const correct = isSafe === site.safe;
    setMiniDecisions((d) => ({ ...d, [site.id]: isSafe ? "safe" : "unsafe" }));
    if (!correct) {
      setLives((s) => Math.max(0, s - 1));
    } else {
      setScoreMini((s) => s + 1);
    }

    // go to next site (or quiz if done or lives = 0)
    const isLast = currentIndex >= sites.length - 1;
    setTimeout(() => {
      if (isLast || (!correct && lives - 1 <= 0)) {
        setPhase("quiz");
      } else {
        setCurrentIndex((i) => Math.min(sites.length - 1, i + 1));
      }
    }, 450);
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
    let s = 0;
    QUIZ_QUESTIONS.forEach((q, i) => {
      if (answers[i] === q.answer) s++;
    });
    setQuizScore(s);
    setQuizSubmitted(true);
// ==== SAVE LEVEL 3 RESULTS TO LOCAL STORAGE ====
const correctQuiz = QUIZ_QUESTIONS.filter((q, i) => answers[i] === q.answer).length;
const wrongQuiz = QUIZ_QUESTIONS.length - correctQuiz;

// format quiz answer details
const quizDetails = QUIZ_QUESTIONS.map((q, i) => ({
  question: q.q,
  chosen: q.choices[answers[i]],
  correctAnswer: q.choices[q.answer],
  correct: answers[i] === q.answer
}));

// format mini decisions
const miniDetails = sites.map((s) => ({
  title: s.title,
  url: s.url,
  correctAnswer: s.safe ? "SAFE" : "UNSAFE",
  chosen: miniDecisions[s.id] ? miniDecisions[s.id].toUpperCase() : "NO ANSWER",
  correct: miniDecisions[s.id] === (s.safe ? "safe" : "unsafe")
}));

const result = {
  level: 3,
  correct: correctQuiz + scoreMini,
  wrong: wrongQuiz + (sites.length - scoreMini),
  miniDecisions: miniDetails,
  answers: quizDetails,
  timestamp: Date.now()
};

localStorage.setItem("level3Results", JSON.stringify(result));
console.log("Level 3 saved:", result);
if (onComplete && s >= 4) {
  onComplete(result);
}

// update parent with the full result so App can persist it centrally
// Show results — no parent callbacks from Level 3
setTimeout(() => {
  setPhase("results");
}, 500);


  }

  function restart() {
    // reset entire level
    setPhase("hub");
    setCurrentIndex(0);
    setLives(3);
    setMiniDecisions({});
    setScoreMini(0);
    setQIndex(0);
    setAnswers(Array(QUIZ_QUESTIONS.length).fill(null));
    setQuizSubmitted(false);
    setQuizScore(null);
  }

  // small interactivity for the site preview
  function SitePreview({ site }) {
    // local micro-state: popup shown, padlock color, download clicked etc.
    const [showLoginPopup, setShowLoginPopup] = useState(false);
    const [downloadClicked, setDownloadClicked] = useState(false);
    const [padlockOpen, setPadlockOpen] = useState(!site.features.padlock);

    useEffect(() => {
      // when site prop changes, reset micro-state
      setShowLoginPopup(false);
      setDownloadClicked(false);
      setPadlockOpen(!site.features.padlock);
    }, [site.id]);

    return (
      <div className={`site-preview ${site.safe ? "site-safe" : "site-unsafe"}`}>
        <div className="browser-toolbar">
          <div className="toolbar-left">
            <div className={`padlock ${padlockOpen ? "insecure" : "secure"}`} title={site.features.padlock ? "Secure (HTTPS)" : "Not secure (HTTP)"} />
            <div className="url-line">
              <div className="url-host">{site.url}</div>
            </div>
          </div>
          <div className="toolbar-right">✦</div>
        </div>

        <div className="site-content">
          <h3 className="site-title">{site.title}</h3>
          <div className="site-sub">{site.notes}</div>

          {/* Actions and simulated UI elements */}
          <div className="site-body">
            {site.features.hasDownload && (
              <div className="download-block">
                <button
                  className="big-download"
                  onClick={() => {
                    setDownloadClicked(true);
                    // small fake effect
                    setTimeout(() => setDownloadClicked(false), 900);
                  }}
                >
                  Download Now
                </button>
                {downloadClicked && <div className="download-warning">⚠️ This file looks suspicious</div>}
              </div>
            )}

            {site.features.loginForm && (
              <div className="login-callout">
                <div>Sign in to claim your reward</div>
                <button className="fake-signin" onClick={() => setShowLoginPopup(true)}>Sign in</button>
                {showLoginPopup && (
                  <div className="login-popup">
                    <div className="popup-title">Login</div>
                    <input placeholder="Email" />
                    <input placeholder="Password" type="password" />
                    <div className="popup-actions">
                      <button className="btn ghost" onClick={() => setShowLoginPopup(false)}>Cancel</button>
                      <button className="btn primary" onClick={() => {
                        // small punitive UX
                        setShowLoginPopup(false);
                        setTimeout(() => alert("Never submit credentials on suspicious popups."), 150);
                      }}>Submit</button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {site.features.suspiciousLink && (
              <div className="susp-link">
                <a href="#" onClick={(e) => { e.preventDefault(); alert("Hover to inspect link—this is a fake short link with an odd domain."); }}>Click here for details</a>
              </div>
            )}

            {!site.features.hasDownload && !site.features.loginForm && !site.features.suspiciousLink && (
              <div className="site-plain">This page looks informational and straightforward.</div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const currentSite = sites[currentIndex];

  return (
    <div className="level3-root">
      <div className="level3-header">
        <div className="header-left">
          <button className="btn ghost" onClick={() => { playSFX("button-tap"); onBack && onBack(); }}>◀ Back</button>
          <div className="level3-title">LEVEL 3 — SAFE BROWSING</div>
        </div>

        <div className="header-right">
          <div className="muted">Phase: <strong>{phase}</strong></div>
          <div className="muted">Shields: <strong>{lives}</strong></div>
        </div>
      </div>

      <div className="level3-body">
        {/* left column: instructions & progress */}
        <div className="l3-left">
          {phase === "hub" && (
            <>
              <h4>Safe Browsing — Mission</h4>
              <p className="muted">Inspect each website shown in the preview. Use the buttons under the preview to mark <span className="safe">SAFE</span> or <span className="unsafe">UNSAFE</span>. Wrong choices cost shields. After the browsing mini-simulation, answer a short quiz.</p>
              <div className="actions-row">
                <button className="btn primary" onClick={() => { playSFX("button-tap"); setPhase("mini"); }}>▶ Start Simulation</button>
                <button className="btn ghost" onClick={() => { playSFX("button-tap"); setPhase("quiz"); }}>Skip to Quiz</button>
              </div>
            </>
          )}

          {phase !== "hub" && (
            <>
              <div style={{ fontWeight: 800 }}>Sites</div>
              <div className="site-list">
                {sites.map((s, idx) => (
                  <div key={s.id} className={`site-list-item ${idx === currentIndex ? "active" : ""} ${miniDecisions[s.id] ? (miniDecisions[s.id] === (s.safe ? "safe" : "unsafe") ? "correct" : "incorrect") : ""}`}>
                    <div className="site-index">{idx + 1}</div>
                    <div className="site-info">
                      <div className="site-name">{s.title}</div>
                      <div className="site-url">{s.url}</div>
                    </div>
                    <div className="site-result">{miniDecisions[s.id] ? (miniDecisions[s.id] === (s.safe ? "safe" : "unsafe") ? "✔" : "✖") : ""}</div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 12, color: "#9fb0c8" }}>Progress: {Object.keys(miniDecisions).length} / {sites.length}</div>
            </>
          )}
        </div>

        {/* center column: the framed site preview */}
        <div className="l3-center">
          <div className="arcade-frame">
            <div className="frame-top">SECURECADE — SAFE BROWSING SIM</div>
            <div className="frame-screen">
              {/* white website area */}
              <div className="website-white">
                {phase === "hub" && <div className="hub-placeholder">Start the simulation to preview websites here</div>}
                {phase === "mini" && currentSite && <SitePreview site={currentSite} />}
                {phase === "quiz" && (
                  <div className="quiz-card">
                    <div className="quiz-head">Quiz — Safe Browsing</div>
                    <div className="quiz-body">
                      <div className="q-text">{currentQ.q}</div>
                      <div className="q-choices">
                        {currentQ.choices.map((c, i) => {
                          const chosen = answers[qIndex] === i;
                          return (
                            <button key={i} className={`q-choice ${chosen ? "selected" : ""}`} onClick={() => { playSFX("button-tap"); chooseAnswer(i); }} disabled={quizSubmitted}>
                              <strong style={{ marginRight: 8 }}>{String.fromCharCode(65 + i)}.</strong> {c}
                            </button>
                          );
                        })}
                      </div>
                      <div className="quiz-nav">
                        <div className="nav-left">
                          <button className="btn ghost" onClick={() => { playSFX("button-tap"); prevQ(); }} disabled={qIndex === 0 || quizSubmitted}>◀ Prev</button>
                          <button className="btn ghost" onClick={() => { playSFX("button-tap"); nextQ(); }} disabled={qIndex >= QUIZ_QUESTIONS.length - 1 || quizSubmitted}>Next ▶</button>
                        </div>
                        <div className="nav-right">
                          {!quizSubmitted ? (
                            <button className="btn primary" onClick={() => { playSFX("button-tap"); submitQuiz(); }} disabled={answers.includes(null)}>Submit Quiz</button>
                          ) : (
                            <div className="score">Score: {quizScore} / {QUIZ_QUESTIONS.length}</div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {phase === "results" && (
                  <div className="result-panel">
                    <h3>{quizScore >= 4 ? "Level Cleared" : "Level Failed"}</h3>
                    <p>Mini correct: {scoreMini} / {sites.length}</p>
                    <p>Quiz: {quizScore} / {QUIZ_QUESTIONS.length}</p>
                    <div className="result-actions">
                      {quizScore >= 4 ? <button className="btn primary" onClick={() => { playSFX("button-tap"); setPhase("hub"); }}>Continue</button> : <button className="btn primary" onClick={() => { playSFX("button-tap"); restart(); }}>Retry</button>}
                      <button className="btn ghost" onClick={() => { playSFX("button-tap"); setPhase("hub"); }}>Return to Hub</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="frame-bottom">© SecureCade Training</div>
          </div>

          {/* below frame: SAFE / UNSAFE toggle when in mini */}
          {phase === "mini" && currentSite && (
            <div className="decision-row">
              <button className="btn safe" onClick={() => { playSFX("button-tap"); decideCurrent(true); }} disabled={!!miniDecisions[currentSite.id]}>
                <img src="/pixel/safe_button.png" alt="safe" className="pixel-btn" /> Mark SAFE
              </button>
              <button className="btn danger" onClick={() => { playSFX("button-tap"); decideCurrent(false); }} disabled={!!miniDecisions[currentSite.id]}>
                <img src="/pixel/phish_button.png" alt="phish" className="pixel-btn" /> Mark UNSAFE
              </button>
              <div className="mini-hint">
                Tip: Check padlock, domain (look for HTTPS), and avoid downloads from unknown sources.
              </div>
            </div>
          )}
        </div>

        {/* right column: extra tips / participant */}
        <div className="l3-right">
          <div className="tips">
            <h4>Quick tips</h4>
            <ul>
              <li>Look for HTTPS & padlock</li>
              <li>Check domain carefully</li>
              <li>Don't download unknown files</li>
              <li>Never submit credentials to popups</li>
            </ul>
          </div>

          <div className="participant">Participant: {participantId || "ANON"}</div>
        </div>
      </div>

      <div className="level3-footer muted">Progress: {Object.keys(miniDecisions).length}/{sites.length} · Phase: {phase}</div>
    </div>
  );
}
