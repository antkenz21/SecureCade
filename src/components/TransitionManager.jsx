// components/TransitionManager.jsx
import React, { useEffect, useState } from "react";
import LevelTransition from "./LevelTransition";

export default function TransitionManager({ currentScreen, children }) {
  const [prevScreen, setPrevScreen] = useState(currentScreen);
  const [showTransition, setShowTransition] = useState(false);
  const [level, setLevel] = useState(null);

  useEffect(() => {
    if (currentScreen !== prevScreen) {
      const match = currentScreen.match(/level(\d+)/);

      if (match) {
        const targetLevel = match[1];
        setLevel(targetLevel);
        setShowTransition(true);

        // 🔊 play transition audio
        const audio = new Audio("/sounds/transition.m4a");
        audio.volume = 0.65;
        audio.play().catch(() => {});

        setTimeout(() => {
          const el = document.getElementById("levelTransition");
          if (el) el.classList.add("enter");
        }, 10); // slight delay ensures mount

        setTimeout(() => {
          const el = document.getElementById("levelTransition");
          if (el) el.classList.add("hold");
        }, 600); // after fade in

        setTimeout(() => {
          const el = document.getElementById("levelTransition");
          if (el) el.classList.add("exit");
        }, 1600); // start fade-out

        setTimeout(() => {
          setShowTransition(false);
          setPrevScreen(currentScreen);
        }, 2300); // remove after animation completes

      } else {
        setPrevScreen(currentScreen);
      }
    }
  }, [currentScreen, prevScreen]);

  return (
  <>
    {showTransition && (
      <LevelTransition
        level={level}
        onDone={() => {
          setShowTransition(false);
          setPrevScreen(currentScreen);
        }}
      />
    )}

    {!showTransition && children}
  </>
);

}
