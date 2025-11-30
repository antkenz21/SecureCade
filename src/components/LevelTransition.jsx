import React, { useEffect } from "react";
import "./levelTransition.css";

export default function LevelTransition({ level, onDone = () => {} }) {
  useEffect(() => {
    const audio = new Audio("/sounds/transition.m4a");
    audio.play();

    const timer = setTimeout(() => {
      onDone();
    }, 2100);

    return () => clearTimeout(timer);
  }, [onDone, level]);

  return (
    <div className="level-transition">
      <div className="level-transition-content">
        <p>&gt; INITIALIZING AGENT DATA...</p>
        <p>&gt; LOADING MISSION: LEVEL {level}</p>
        <p>&gt; ENTERING LEVEL {level} <span className="cursor"></span></p>
      </div>
    </div>
  );
}
