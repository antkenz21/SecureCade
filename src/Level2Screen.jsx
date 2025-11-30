import React from "react";
import "./Level2Screen.css";
import { useAudio } from "./components/AudioManager"; // ✔ FIXED path

export default function Level2Screen({ onBack, onStart }) {
  const { playSFX } = useAudio(); // 🎧 sound access

  return (
    <div className="l2-wrapper">
      <img src="/pixel/level2background.gif" className="l2-bg" />
      <div className="l2-overlay" />

      {/* Back button */}
      <button
        className="l2-back"
        onClick={() => {
          playSFX("button-tap");
          onBack();
        }}
      >
        ◀ Level Select
      </button>

      <div className="l2-terminal">
        <div className="l2-header-icon">
          <img src="/pixel/icon_mail.png" alt="mail" />
        </div>

        <h2 className="l2-title">PHISHING AWARENESS — LEVEL 2</h2>

        <p className="l2-desc">
          Analyze suspicious emails, inspect senders, preview links, and decide
          whether each message is <span className="phish">PHISHING</span> or{" "}
          <span className="safe">SAFE</span>.
        </p>

        <div className="l2-preview-inbox">
          <div className="preview-item">
            <img src="/pixel/icon_warning.png" />
            <span>URGENT: Your account has been locked!</span>
          </div>
          <div className="preview-item">
            <img src="/pixel/icon_user.png" />
            <span>Reminder: School Portal Update</span>
          </div>
          <div className="preview-item">
            <img src="/pixel/icon_mail.png" />
            <span>Congrats! You've won a free iPhone!</span>
          </div>
        </div>

        {/* Start button */}
        <button
          className="l2-start-btn"
          onClick={() => {
            playSFX("button-tap");
            onStart();
          }}
        >
          ▶ Start Phishing Simulation
        </button>
      </div>
    </div>
  );
}
