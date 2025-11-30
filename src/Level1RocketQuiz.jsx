import React, { useEffect, useRef, useState } from "react";
import { useAudio } from "./components/AudioManager";

/*
  Level1RocketQuiz.jsx
  - Rocket shooter + periodic quiz popups (Version A)
  - Fixed: no black screen on game over, fixed audio flow, proper cleanup
*/

const QUESTIONS = [
  { id: "1-1", q: "Which of the following is the safest password?", choices: ["12345678", "MyName2024", "P@ssw0rd!2024", "password123"], answer: 2 },
  { id: "1-2", q: "Why should you avoid using your birthday as a password?", choices: ["It’s too long", "It’s easy to guess", "It’s not allowed", "It’s hard to remember"], answer: 1 },
  { id: "1-3", q: "What is the best way to store your passwords?", choices: ["Write them in a notebook", "Save them in your phone’s notes app", "Use a password manager", "Tell a close friend"], answer: 2 },
  { id: "1-4", q: "If a website requires you to update your password, what should you do?", choices: ["Reuse your old password", "Change one letter only", "Create a new strong password", "Skip the update"], answer: 2 },
  { id: "1-5", q: "Which password is the weakest?", choices: ["Qwerty123", "T!m3$quar3!", "ILovePizza@2025", "B@sk3tB@ll#9"], answer: 0 },
];

const SPRITES = {
  player: { src: "/Player_ship (16 x 16).png", frames: 3 },
  alan: { src: "/Alan (16 x 16).png", frames: 6 },
  bonbon: { src: "/Bon_Bon (16 x 16).png", frames: 4 },
  lips: { src: "/Lips (16 x 16).png", frames: 5 },
  shot: { src: "/Player_charged_square_shot (16 x 16).png", frames: 8 },
};

const ENEMY_KEYS = ["alan", "bonbon", "lips"];

export default function Level1RocketQuiz({ onBack, onComplete }) {
  const { playSFX, playBGM, stopBGM } = useAudio();

  // responsive area size
  const [width, setWidth] = useState(Math.min(980, window.innerWidth - 48));
  const [height, setHeight] = useState(Math.min(620, window.innerHeight - 180));

  // player
  const [playerX, setPlayerX] = useState(0.5);
  const [playerDir, setPlayerDir] = useState("idle");

  // bullets & enemies
  const [bullets, setBullets] = useState([]);
  const bulletsRef = useRef([]);
  const bulletIdRef = useRef(1);

  const [enemies, setEnemies] = useState([]);
  const enemiesRef = useRef([]);
  const enemyIdRef = useRef(1);

  // UI / game state
  const [showBriefing, setShowBriefing] = useState(true);
  const [countdown, setCountdown] = useState(null);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);

  // quiz
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState(Array(QUESTIONS.length).fill(null));
  const [questionsAsked, setQuestionsAsked] = useState(0);
  const [showQuestion, setShowQuestion] = useState(false);

  // flow control
  const [isPaused, setIsPaused] = useState(true); // start paused behind briefing
  const [gameOver, setGameOver] = useState(false); // reliable game-over flag

  // timers/refs
  const rafRef = useRef(null);
  const lastRef = useRef(null);
  const spawnRef = useRef(null);
  const questionRef = useRef(null);
  const firingRef = useRef(false);
  const holdFireIntervalRef = useRef(null);
const answersRef = useRef([]);

useEffect(() => { answersRef.current = answers; }, [answers]);
  // sync refs when state updates
  useEffect(() => { bulletsRef.current = bullets; }, [bullets]);
  useEffect(() => { enemiesRef.current = enemies; }, [enemies]);

  // start background music when component mounts, stop on unmount or game over
  useEffect(() => {
    try { playBGM && playBGM("level1-bgm"); } catch (e) { /* ignore */ }
    return () => {
      try { stopBGM && stopBGM(); } catch (e) {}
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // responsive resizing
  useEffect(() => {
    function onResize() {
      setWidth(Math.min(980, window.innerWidth - 48));
      setHeight(Math.min(620, window.innerHeight - 180));
    }
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // countdown handler
  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      setTimeout(() => setCountdown(null), 800);
      setIsPaused(false);
      return;
    }
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  // spawn enemies periodically ONLY when not paused and not gameOver
useEffect(() => {
  if (gameOver || isPaused) return; // ⬅️ block spawning while paused

  spawnRef.current = setInterval(() => {
    setEnemies(prev => {
      const id = enemyIdRef.current++;
      const key = ENEMY_KEYS[Math.floor(Math.random() * ENEMY_KEYS.length)];
      const x = Math.random() * 0.82 + 0.09;
      const isPattern = Math.random() < 0.06;
      const pattern = isPattern ? (Math.random() < 0.06 ? "sine" : "zigzag") : null;
      const isRare = Math.random() < 0.06;
      let vy;
      if (isRare) {
        if (pattern === "zigzag") vy = 0.008 + Math.random() * 0.007;
        else vy = 0.015 + Math.random() * 0.015;
      } else {
        if (pattern === "zigzag") vy = 0.03 + Math.random() * 0.02;
        else vy = 0.12 + Math.random() * 0.06;
      }
      return [...prev, {
        id, type: key, x, y: -0.12, vy, isRare, pattern,
        frames: SPRITES[key].frames
      }];
    });
  }, 900);

  return () => clearInterval(spawnRef.current);
}, [gameOver, isPaused]);  // ⬅️ added isPaused here

  // main loop (RAF)
  useEffect(() => {
    function loop(ts) {
      if (!lastRef.current) lastRef.current = ts;
      const dt = (ts - lastRef.current) / 1000;
      lastRef.current = ts;

      if (!isPaused && !gameOver) {
        // enemies movement
        setEnemies(prev => prev.map(e => {
          let nx = e.x;
          let ny = e.y + e.vy * dt;
          if (e.pattern === "sine") {
            const amp = 0.14, freq = 2.0;
            nx = e.x + Math.sin((ny + e.id) * freq) * amp * 0.6;
          } else if (e.pattern === "zigzag") {
            const amp = 0.12, freq = 3.0;
            nx = e.x + Math.sin(ny * freq + e.id) * amp;
          }
          return { ...e, x: nx, y: ny };
        }).filter(e => e.y < 1.5));

        // bullets movement
        setBullets(prev => prev.map(b => ({ ...b, y: b.y - b.vy * dt })).filter(b => b.y > -0.2));

        // bullet v enemy collisions (use refs)
        const curEnemies = enemiesRef.current.slice();
        const curBullets = bulletsRef.current.slice();
        const removeEnemyIds = new Set();
        const removeBulletIds = new Set();

        for (const e of curEnemies) {
          for (const b of curBullets) {
            const ex = e.x, ey = e.y, ew = 0.06;
            const bx = b.x, by = b.y, br = 0.03;
            if (Math.abs(ex - bx) < ew + br && Math.abs(ey - by) < ew + br) {
              removeEnemyIds.add(e.id);
              removeBulletIds.add(b.id);
              setScore(s => s + (e.pattern ? 2 : 1));
            }
          }
        }
        if (removeEnemyIds.size) {
          setEnemies(prev => prev.filter(e => !removeEnemyIds.has(e.id)));
          setBullets(prev => prev.filter(b => !removeBulletIds.has(b.id)));
        }

        // enemy -> player collisions
        const px = playerX, py = 0.88, pw = 0.12, ph = 0.14;
        const remaining = [];
        let hits = 0;
        for (const e of enemiesRef.current) {
          const ex = e.x, ey = e.y;
          const ew = 0.08, eh = 0.08;
          const overlapX = Math.abs(ex - px) < (ew + pw) / 2;
          const overlapY = Math.abs(ey - py) < (eh + ph) / 2;
          if (overlapX && overlapY) hits++;
          else remaining.push(e);
        }
        if (hits > 0) setLives(L => Math.max(0, L - hits));
        if (remaining.length !== enemiesRef.current.length) setEnemies(remaining);
      }

      rafRef.current = requestAnimationFrame(loop);
    }

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastRef.current = null;
    };
  }, [isPaused, playerX, gameOver]);

  // question cadence
  useEffect(() => {
    if (countdown !== null || showBriefing || gameOver) return;
    questionRef.current = setInterval(() => {
      setIsPaused(p => {
        if (!p && questionsAsked < QUESTIONS.length) {
          setShowQuestion(true);
          return true; // pause to show question
        }
        return p;
      });
    }, 10000);
    return () => clearInterval(questionRef.current);
  }, [countdown, showBriefing, questionsAsked, gameOver]);

  // game-over detection (single-trigger)
  useEffect(() => {
    if (lives <= 0 && !gameOver) {
      // trigger game over once
      setGameOver(true);
      setIsPaused(true);

      // stop spawning/RAF handled by dependent effects (gameOver true)
      // play SFX once and stop BGM
      try { stopBGM && stopBGM(); } catch (e) {}
      try { playSFX && playSFX("game-over"); } catch (e) {}
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lives]);

  // movement helpers
  function moveLeft() {
    setPlayerX(p => Math.max(0.05, p - 0.12));
    setPlayerDir("left");
    setTimeout(() => setPlayerDir("idle"), 220);
  }
  function moveRight() {
    setPlayerX(p => Math.min(0.95, p + 0.12));
    setPlayerDir("right");
    setTimeout(() => setPlayerDir("idle"), 220);
  }

  // firing helpers
  function fireOnce() {
    if (firingRef.current || gameOver || isPaused) return;
    firingRef.current = true;
    try { playSFX && playSFX("player-shoots"); } catch (e) {}
    const id = bulletIdRef.current++;
    setBullets(b => [...b, { id, x: playerX, y: 0.78, vy: 0.92 }]);
    setTimeout(() => (firingRef.current = false), 220);
  }
  function startHoldFire() {
    fireOnce();
    if (holdFireIntervalRef.current) clearInterval(holdFireIntervalRef.current);
    holdFireIntervalRef.current = setInterval(() => fireOnce(), 260);
  }
  function stopHoldFire() {
    if (holdFireIntervalRef.current) { clearInterval(holdFireIntervalRef.current); holdFireIntervalRef.current = null; }
  }

  // keyboard handlers
  useEffect(() => {
    function keydown(e) {
      if (e.key === "ArrowLeft" || e.key === "a") moveLeft();
      if (e.key === "ArrowRight" || e.key === "d") moveRight();
      if (e.key === " " || e.key === "Spacebar" || e.key === "ArrowUp") startHoldFire();
    }
    function keyup(e) {
      if (e.key === " " || e.key === "Spacebar" || e.key === "ArrowUp") stopHoldFire();
    }
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    return () => {
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
    };
  }, []);

  // answer handling
  function handleAnswer(choice) {
  if (qIndex >= QUESTIONS.length) return;

  // Always update ref first
const updated = [...answersRef.current];
updated[qIndex] = choice;
answersRef.current = updated;

// Sync state (not required for finalize timing)
setAnswers(updated);



  const isCorrect = choice === QUESTIONS[qIndex].answer;
  setQuestionsAsked(n => n + 1);

  let newLives = lives;

  if (isCorrect) {
    setScore(s => s + 1);
  } else {
    newLives = Math.max(0, lives - 1);
    setLives(newLives);
  }

  // Move to next question or end
  setTimeout(() => {
    if (newLives <= 0) {
      setShowQuestion(false);
      setIsPaused(true);
      return;
    }

    if (qIndex + 1 >= QUESTIONS.length) {
      setShowQuestion(false);
      setIsPaused(true);
      setTimeout(finalizeLevel, 500);
      return;
    }

    setQIndex(i => i + 1);
    setShowQuestion(false);
    setIsPaused(false);
  }, 600);
}


  function finalizeLevel() {
    // recompute final score (optional, you are already tracking score anyway)
  const computed = QUESTIONS.reduce(
  (acc, q, i) => acc + (answersRef.current[i] === q.answer ? 1 : 0),
  0
);
setScore(computed);

  // PASS CONDITION: only based on lives
  const passed = lives > 0; // 👈 CHANGED
  // ⬇⬇⬇ ADD THIS BLOCK ⬇⬇⬇
  const correctCount = QUESTIONS.filter(
  (q, i) => answersRef.current[i] === q.answer
).length;

const wrongCount = QUESTIONS.filter(
  (q, i) => answersRef.current[i] !== null && answersRef.current[i] !== q.answer
).length;

const result = {
  level: "level1",
  correct: correctCount,
  wrong: wrongCount,
  answers: QUESTIONS.map((q, i) => ({
    question: q.q,                               // 🟢 correct field
    chosen: q.choices[answersRef.current[i]] || null, // 🟢 correct field
    correctAnswer: q.choices[q.answer],          // 🟢 correct field
    correct: answersRef.current[i] === q.answer,
  })),
  timestamp: Date.now(),
};


localStorage.setItem("level1Results", JSON.stringify(result));



  // ⬆⬆⬆ END OF ADDED CODE ⬆⬆⬆
    if (passed) {
      try { playSFX && playSFX("finished-a-level-sfx"); } catch (e) {}
      setTimeout(() => onComplete(result), 1200);  // 👈 SEND DATA UP    
    } else {
      try { playSFX && playSFX("game-over"); } catch (e) {}
      setIsPaused(true);
      setGameOver(true);
    }
  }

  // Retry: reset everything safely
  function retryLevel() {
    // clear timers and refs
    if (spawnRef.current) clearInterval(spawnRef.current);
    spawnRef.current = null;
    if (questionRef.current) clearInterval(questionRef.current);
    if (holdFireIntervalRef.current) clearInterval(holdFireIntervalRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    // reset refs
    bulletIdRef.current = 1;
    enemyIdRef.current = 1;
    bulletsRef.current = [];
    enemiesRef.current = [];

    // reset state
    setEnemies([]);
    setBullets([]);
    setPlayerX(0.5);
    setPlayerDir("idle");
    setLives(3);
    setScore(0);
    setAnswers(Array(QUESTIONS.length).fill(null));
    setQIndex(0);
    setQuestionsAsked(0);
    setShowQuestion(false);
    setShowBriefing(false);
    setCountdown(3);
    setIsPaused(false);
    setGameOver(false);

    // restart BGM
    try { playBGM && playBGM("level1-bgm"); } catch (e) {}
  }

  // small helper to build sprite style
  function spriteStyleSheet(src, frames, frameIndex, displayPx) {
    return {
      backgroundImage: `url("${src}")`,
      backgroundSize: `${frames * displayPx}px ${displayPx}px`,
      backgroundPosition: `-${frameIndex * displayPx}px 0px`,
      width: `${displayPx}px`,
      height: `${displayPx}px`,
      imageRendering: "pixelated",
      backgroundRepeat: "no-repeat",
    };
  }

  // render helpers
  const playerFrameIndex = playerDir === "left" ? 0 : playerDir === "right" ? 2 : 1;
  const shipSize = Math.max(48, Math.round(width * 0.07));
  const shipLeftPx = Math.round(playerX * width) - shipSize / 2;
  const shipTopPx = Math.round(height * 0.84);
  const now = Date.now();

  // compute end-of-quiz fail condition (if questions done and not passed)
  const quizEndedAndFailed = questionsAsked >= QUESTIONS.length && lives <= 0;

  return (
    <div style={{ padding: 10, display: "flex", flexDirection: "column", alignItems: "center" }} className="level1-rocket-root">
      <div className="level1-header" style={{ width: "100%", maxWidth: 1100, display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button className="btn tiny ghost" onClick={() => { try { playSFX && playSFX("button-tap"); } catch (e) {} onBack && onBack(); }}>◀ Level Select</button>
          <div style={{ fontWeight: 700 }}>LEVEL 1 — PASSWORD SECTOR</div>
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <div className="stat">Score: <strong>{score}</strong></div>
          <div className="stat">Shields:
            <span style={{ display: "inline-flex", gap: 6, marginLeft: 8 }}>
              {Array.from({ length: lives }).map((_, i) => <img key={i} src="/Player_life_icon (16 x 16).png" alt="life" style={{ width: 18, height: 18, imageRendering: "pixelated" }} />)}
            </span>
          </div>
        </div>
      </div>

      {/* Briefing overlay (initial) */}
      {showBriefing && (
        <div
          className="mission-briefing"
          style={{
            position: "absolute",
            inset: 0,
            background: "rgba(0,0,0,0.82)",
            backdropFilter: "blur(4px)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            textAlign: "center",
            padding: 24,
            zIndex: 9999,
          }}
        >
          <h2 style={{ marginBottom: 12, fontSize: 28, fontWeight: 700 }}>🚀 MISSION BRIEFING</h2>
          <p style={{ maxWidth: 620, lineHeight: "1.45", marginBottom: 18 }}>
            Welcome pilot! You're entering the <strong>Password Sector</strong>.
            Enemy drones are encrypted with password facts. Destroy only the correct answers!
          </p>

          <div style={{ maxWidth: 600, background: "rgba(255,255,255,0.06)", padding: 16, borderRadius: 10, marginBottom: 16 }}>
            <p style={{ marginBottom: 6 }}>🎮 <strong>Controls:</strong></p>
            <p>◀ Move Left &nbsp;&nbsp; ▶ Move Right &nbsp;&nbsp; 🔫 Space: Fire</p>
          </div>

          <div style={{ maxWidth: 600, background: "rgba(255,255,255,0.06)", padding: 16, borderRadius: 10, marginBottom: 22 }}>
            <p style={{ marginBottom: 6 }}>🎯 <strong>Objective:</strong></p>
            <p>Keep at least <strong>1 shield</strong> to secure the sector.</p>
          </div>

          <button
            className="btn"
            style={{ fontSize: 18, padding: "10px 18px", cursor: "pointer" }}
            onClick={() => {
              try { playSFX && playSFX("button-tap"); } catch (e) {}
              setShowBriefing(false);
              try { playSFX && playSFX("321engage_voiceover"); } catch (e) {}
              setCountdown(3);
            }}
          >
            Start Mission
          </button>
        </div>
      )}

      {/* countdown HUD (small) */}
      {countdown !== null && (
        <div className="countdown" style={{ position: "absolute", top: 26, fontSize: 24, zIndex: 50 }}>
          {countdown > 0 ? countdown : "ENGAGE!"}
        </div>
      )}

      {/* Game area */}
      <div className="level1-rocket-area" style={{
        width, height, position: "relative", borderRadius: 12, overflow: "hidden",
        background: "linear-gradient(#001020,#000418)", border: "1px solid rgba(255,255,255,0.03)",
        boxShadow: "0 18px 40px rgba(0,0,0,0.6)"
      }}>
        <div className="space-tile" style={{ position: "absolute", inset: 0, backgroundImage: 'url("/Space_BG (2 frames) (64 x 64).png")', backgroundRepeat: "repeat", opacity: 0.12, pointerEvents: "none" }} />

        {/* Enemies */}
        {enemies.map((e) => {
          const size = Math.max(36, Math.round(width * 0.07));
          const leftPx = Math.round(e.x * width - size / 2);
          const topPx = Math.round(e.y * height);
          const frames = e.frames || SPRITES[e.type].frames;
          const frameIndex = Math.floor((now / 120 + e.id) % frames);
          return (
            <div key={e.id} style={{ position: "absolute", left: leftPx, top: topPx, width: size, height: size, pointerEvents: "none", transform: "translateZ(0)" }}>
              <div style={{ width: "100%", height: "100%", filter: e.pattern === "zigzag" ? "drop-shadow(0px 0px 12px #6cf)" : "none" }}>
                <div style={spriteStyleSheet(SPRITES[e.type].src, frames, frameIndex, size)} />
              </div>
            </div>
          );
        })}

        {/* Bullets */}
        {bullets.map((b) => {
          const size = Math.max(12, Math.round(width * 0.03));
          const leftPx = Math.round(b.x * width - size / 2);
          const topPx = Math.round(b.y * height);
          return (
            <div key={b.id} style={{ position: "absolute", left: leftPx, top: topPx, width: size, height: size, pointerEvents: "none" }}>
              <div style={{
                backgroundImage: `url("${SPRITES.shot.src}")`,
                backgroundSize: `${SPRITES.shot.frames * size}px ${size}px`,
                backgroundPosition: `0px 0px`,
                width: `${size}px`, height: `${size}px`, imageRendering: "pixelated", backgroundRepeat: "no-repeat"
              }} />
            </div>
          );
        })}

        {/* Player */}
        <div style={{ position: "absolute", left: shipLeftPx, top: shipTopPx, width: shipSize, height: shipSize, pointerEvents: "none" }}>
          <div style={spriteStyleSheet(SPRITES.player.src, SPRITES.player.frames, playerFrameIndex, shipSize)} />
        </div>

        {/* Controls (touch) */}
        {!isPaused && !showBriefing && countdown === null && !gameOver && (
          <div style={{ position: "absolute", bottom: 14, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 12, zIndex: 40 }}>
            <button className="control-btn" onMouseDown={() => moveLeft()} onTouchStart={() => moveLeft()}>←</button>
            <button className="control-btn" onMouseDown={() => startHoldFire()} onMouseUp={() => stopHoldFire()} onTouchStart={() => startHoldFire()} onTouchEnd={() => stopHoldFire()}>FIRE</button>
            <button className="control-btn" onMouseDown={() => moveRight()} onTouchStart={() => moveRight()}>→</button>
          </div>
        )}

        {/* Question popup */}
        {showQuestion && qIndex < QUESTIONS.length && (
          <div className="overlay-center-small" style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 80 }}>
            <div className="question-card" style={{ width: Math.min(520, width * 0.85), padding: 16 }}>
              <h3 style={{ margin: 0 }}>Quick Protocol Check</h3>
              <p className="q-text" style={{ marginTop: 8 }}>{QUESTIONS[qIndex].q}</p>
              <div className="q-options" style={{ display: "grid", gap: 8, marginTop: 10 }}>
                {QUESTIONS[qIndex].choices.map((c, i) => (
                  <button key={i} className="q-option" onClick={() => { try { playSFX && playSFX("button-tap"); } catch (e) {} handleAnswer(i); }} style={{ textAlign: "left", padding: "8px 10px" }}>
                    <span style={{ fontWeight: 800, marginRight: 8 }}>{String.fromCharCode(65 + i)}.</span>{c}
                  </button>
                ))}
              </div>
              <div style={{ marginTop: 8, fontSize: 12, color: "#9ca3af" }}>Wrong answers reduce shields immediately. Answer quickly to resume.</div>
            </div>
          </div>
        )}

        {/* Mission Failed overlay (render inside game area - prevents blacking out entire app) */}
        {(gameOver || quizEndedAndFailed) && (
          <div className="overlay-center" style={{
            position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
            zIndex: 200, background: "rgba(0,0,0,0.88)"
          }}>
            <div className="card" style={{ padding: 22, borderRadius: 12, minWidth: 320, textAlign: "center" }}>
              <h2 style={{ margin: 0 }}>Mission Failed</h2>
              <p style={{ marginTop: 8 }}>You didn't secure the sector. Try again.</p>

              <div style={{ marginTop: 14, display: "flex", gap: 10, justifyContent: "center" }}>
                <button className="btn primary" onClick={() => { try { playSFX && playSFX("button-tap"); } catch (e) {} retryLevel(); }}>
                  Retry Level
                </button>
                <button className="btn ghost" onClick={() => { try { playSFX && playSFX("button-tap"); } catch (e) {} retryLevel(); onBack && onBack(); }}>
                  Exit
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
