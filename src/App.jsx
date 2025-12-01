// App.jsx (patched to fix black screen caused by undefined `results` in LevelSelect)
import React, { useEffect, useState } from "react";
import "./index.css";
import Level1RocketQuiz from "./Level1RocketQuiz";
import Level2PhishingQuiz from "./Level2PhishingQuiz";
import Level2Screen from "./Level2Screen";
import Level3SafeBrowsing from "./Level3SafeBrowsing";
import Level4WinXP from "./Level4WinXP";
import TransitionManager from "./components/TransitionManager";
import AudioManager from "./components/AudioManager";
import PerformanceReport from "./PerformanceReport";

// screens enum to avoid string typos
const SCREENS = {
  HOME: "home",
  LEVELS: "levels",
  LEVEL1: "level1",
  LEVEL2_INTRO: "level2",
  LEVEL2_QUIZ: "level2quiz",
  LEVEL3: "level3",
  LEVEL4: "level4",
  PERFORMANCE: "performance",
};

function NPC({ text }) {
  return (
    <div className="npc-container">
      <img src="/npc-agent.gif" alt="NPC Agent" className="npc-image" />
      <div className="npc-bubble">
        <p dangerouslySetInnerHTML={{ __html: text }} />
      </div>
    </div>
  );
}

import { useAudio } from "./components/AudioManager"; // stays ABOVE LevelSelect

function LevelSelect({
  onBack,
  onSelectLevel,
  unlocked = [],
  npcMessage,
  onViewReport,
  setNpcMessage,
  resetProgress,
  setShowResetModal,
}) {
  const { playSFX } = useAudio();

  return (
    <div className="level-select-screen">
      <div className="level-select-panel">
        <h2 className="level-title">CYBER TRAINING TERMINAL</h2>
        <p className="level-subtitle">
          Choose a mission. Locked stages will unlock as you progress.
        </p>

        <div className="level-grid">
          {[1, 2, 3, 4].map((level) => {
            const isLocked = !unlocked.includes(level);
            return (
              <button
                key={level}
                className={`level-button ${isLocked ? "locked" : "unlocked"}`}
                disabled={isLocked}
                onClick={() => {
                  if (!isLocked) {
                    playSFX("button-tap");
                    onSelectLevel(level);
                  }
                }}
              >
                <span className="level-main-label">LEVEL {level}</span>
                <span className="level-desc">
                  {level === 1 && "Password Security"}
                  {level === 2 && "Phishing Awareness"}
                  {level === 3 && "Safe Browsing"}
                  {level === 4 && "Malware & Privacy"}
                </span>
                {isLocked && <span className="level-lock-tag">LOCKED</span>}
              </button>
            );
          })}
        </div>

        <div className="level-nav-buttons">
  <button
    className="back-button"
    onClick={() => {
      playSFX("button-tap");
      onBack();
    }}
  >
    ◀ Back to Arcade
  </button>

  {unlocked.includes(4) && (
    <button
      className="report-button"
      onClick={() => {
        playSFX("button-tap");
        setNpcMessage("Review your dossier, Agent. Your performance data is ready.");
        onViewReport();
      }}
    >
      📄 VIEW FULL REPORT
    </button>
  )}
</div>
<button
  className="reset-btn"
  onClick={() => {
    playSFX("button-tap");
    setShowResetModal(true);  // <-- instead of resetProgress()
  }}
>
  🔄 RESET PROGRESS
</button>


      </div>

      <div className="level-npc-wrapper">
        <NPC
          text={
            npcMessage ||
            "Tap a mission, Agent. Level 1 is your first test in password security."
          }
        />
      </div>
    </div>
  );
}

function HomeScreen({ onEnter }) {
  const { playSFX } = useAudio();

  return (
    <div className="home-bg">
      <div className="home-bg-image" />
      <div className="home-overlay" />

      <div className="home-layout">
        <div className="home-npc-column">
          <NPC text="Welcome to <span class='rainbow-text'>SecureCade</span> — your cybersecurity learning arcade! Step up to the terminal and press <span class='rainbow-text'>START</span> to access the training levels." />
        </div>

        <div className="arcade-wrapper">
          <div className="marquee-shell">
            <div className="marquee-inner">
              <span>✧ SecureCade ✧</span>
              <span>✧ SecureCade ✧</span>
            </div>
          </div>

          <img src="/arcade-machine2.png" alt="Arcade Machine" className="arcade-img" />
          <div className="arcade-screen-overlay" />

          <button
            className="enter-btn"
            onClick={() => {
              playSFX("button-tap");
              onEnter();
            }}
          >
            START
          </button>

          <div className="insert-coin">INSERT COIN</div>
        </div>

        <div className="home-right-spacer" />
      </div>
    </div>
  );
}

function ResetModal({ onConfirm, onCancel }) {
  return (
    <div className="modal-overlay">
      <div className="reset-modal">
        <div className="npc-message">
          ⚠️ *Hey, Cadet...* <br />
          If you reset now, all your progress and unlocked levels will be lost forever!
          <br />
          Are you really really sure you want to do this?
        </div>

        <div className="modal-buttons">
          <button className="confirm-btn" onClick={onConfirm}>
            YES, RESET
          </button>
          <button className="cancel-btn" onClick={onCancel}>
            CANCEL
          </button>
        </div>
      </div>
    </div>
  );
}


export default function App() {
  const [showResetModal, setShowResetModal] = useState(false);

  // default to persisted screen if present else home
  const [screen, setScreen] = useState(() =>
    localStorage.getItem("cognifence_screen") || SCREENS.HOME
  );

  useEffect(() => {
    localStorage.setItem("cognifence_screen", screen);
  }, [screen]);

  const [unlockedLevels, setUnlockedLevels] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("cognifence_state"));
      return saved?.unlockedLevels || [1];
    } catch {
      return [1];
    }
  });

  // simple XP for gamification (persisted too)
  const [xp, setXp] = useState(0);
  const [npcMessage, setNpcMessage] = useState(null);
  const [results, setResults] = useState({});

  // load persisted progress on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("cognifence_state");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.unlockedLevels)) setUnlockedLevels(parsed.unlockedLevels);
        if (typeof parsed.xp === "number") setXp(parsed.xp);
        if (parsed.npcMessage) setNpcMessage(parsed.npcMessage);
        if (parsed.results) setResults(parsed.results);
      }

      // Merge any legacy per-level localStorage entries like level1Results, level2Results, level3Results...
      const merged = {};
      ["level1Results", "level2Results", "level3Results", "level4Results"].forEach((k) => {
        const raw = localStorage.getItem(k);
        if (raw) {
          try {
            const r = JSON.parse(raw);
            if (r && (r.level === 1 || r.level === 2 || r.level === 3 || r.level === 4)) {
              merged[r.level] = r;
            } else {
              const num = k.match(/\d/);
              if (num) merged[Number(num[0])] = r;
            }
          } catch (e) {}
        }
      });

      // merge into results state only if we found anything
      if (Object.keys(merged).length) {
        setResults((prev) => ({ ...(prev || {}), ...merged }));

        const stateRaw = localStorage.getItem("cognifence_state");
        const parsedState = stateRaw ? JSON.parse(stateRaw) : {};
        parsedState.results = { ...(parsedState.results || {}), ...merged };
        if (merged[3] && Array.isArray(parsedState.unlockedLevels)) {
          if (!parsedState.unlockedLevels.includes(4)) {
            parsedState.unlockedLevels.push(4);
          }
        }
        localStorage.setItem("cognifence_state", JSON.stringify(parsedState));
      }
    } catch (e) {}
  }, []);

  // persist player progress
  useEffect(() => {
    try {
      localStorage.setItem(
        "cognifence_state",
        JSON.stringify({
          unlockedLevels,
          xp,
          npcMessage,
          results,
        })
      );
    } catch (e) {
      /* ignore */
    }
  }, [unlockedLevels, xp, npcMessage, results]);

  // helper to award xp and unlock next level
  function unlockNext(currentLevel) {
  setUnlockedLevels(prev => {
    const next = currentLevel + 1;
    if (next > 4 || prev.includes(next)) return prev;
    const updated = [...prev, next];

    // persist instantly
    const saved = JSON.parse(localStorage.getItem("cognifence_state")) || {};
    saved.unlockedLevels = updated;
    localStorage.setItem("cognifence_state", JSON.stringify(saved));

    return updated;
  });

  setXp(x => x + 3);
}


// completely wipes player progress and reloads app
function resetProgress() {
  localStorage.clear();
  window.location.reload();
}



  return (
    <AudioManager currentScreen={screen}>
      <div className="app-root">
        <TransitionManager currentScreen={screen}>
          {screen === SCREENS.HOME && <HomeScreen onEnter={() => setScreen(SCREENS.LEVELS)} />}

          {screen === SCREENS.LEVELS && (
            <LevelSelect
              unlocked={unlockedLevels}
              npcMessage={npcMessage}
              onBack={() => setScreen(SCREENS.HOME)}
              onViewReport={() => setScreen(SCREENS.PERFORMANCE)}
              setNpcMessage={setNpcMessage}
              resetProgress={resetProgress}
              setShowResetModal={setShowResetModal}
              onSelectLevel={(lvl) => {
                if (lvl === 1) setScreen(SCREENS.LEVEL1);
                if (lvl === 2) setScreen(SCREENS.LEVEL2_INTRO);
                if (lvl === 3) setScreen(SCREENS.LEVEL3);
                if (lvl === 4) setScreen(SCREENS.LEVEL4);
                
              }}
            />
          )}

          {screen === SCREENS.LEVEL1 && (
            <Level1RocketQuiz
              onBack={() => setScreen(SCREENS.LEVELS)}
              onComplete={(res) => {
                unlockNext(1);
                setResults((prev) => ({ ...prev, 1: res }));
                setNpcMessage("Excellent work, Agent. You mastered <span class='blue-gradient'>Password Security</span>.");
                setScreen(SCREENS.LEVELS);
              }}
            />
          )}

          {screen === SCREENS.LEVEL2_INTRO && (
            <Level2Screen onBack={() => setScreen(SCREENS.LEVELS)} onStart={() => setScreen(SCREENS.LEVEL2_QUIZ)} />
          )}

          {screen === SCREENS.LEVEL2_QUIZ && (
            <Level2PhishingQuiz
              onBack={() => setScreen(SCREENS.LEVEL2_INTRO)}
              onComplete={(res) => {
                unlockNext(2);
                setResults((prev) => ({ ...prev, 2: res }));
                setNpcMessage("You saw through deception, Agent. <span class='blue-gradient'>Phishing Awareness</span> is no match for you.");
                setScreen(SCREENS.LEVELS);
              }}
            />
          )}

          {screen === SCREENS.LEVEL3 && (
  <Level3SafeBrowsing
    onBack={() => setScreen(SCREENS.LEVELS)}
    onComplete={(res) => {
      // 1) Unlock FIRST
      unlockNext(3);
localStorage.setItem("cognifence_state", JSON.stringify({
  unlockedLevels: [...unlockedLevels, 4],
  xp,
  npcMessage,
  results: { ...results, 3: res },
}));
      // 2) Save results
      setResults((prev) => ({ ...prev, 3: res }));
      localStorage.setItem("level3Results", JSON.stringify(res));

      // 3) Delay screen change so React doesn't batch state
      setTimeout(() => {
        setNpcMessage("Outstanding vigilance. <span class='blue-gradient'>Safe Browsing</span> is now second nature.");
        setScreen(SCREENS.LEVELS);
      }, 50);
    }}
  />
)}

          {screen === SCREENS.LEVEL4 && (
            <Level4WinXP
              onExit={() => setScreen(SCREENS.LEVELS)}
              onComplete={(res) => {
                setXp((x) => x + 5);
                setResults((prev) => ({ ...prev, 4: res }));
                localStorage.setItem("level4Results", JSON.stringify(res));
                setNpcMessage("Mission Complete, Agent. You've conquered <span class='blue-gradient'>Malware & Privacy</span>.");
                setScreen(SCREENS.PERFORMANCE);
              }}
            />
          )}

          {screen === SCREENS.PERFORMANCE && <PerformanceReport results={results} onBack={() => setScreen(SCREENS.LEVELS)} />}
        </TransitionManager>
      {showResetModal && (
  <ResetModal
    onConfirm={() => {
      
      resetProgress();
    }}
    onCancel={() => {
      
      setShowResetModal(false);
    }}
  />
)}

      </div>
    </AudioManager>
  );
}
