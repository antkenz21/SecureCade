// AudioManager.jsx
import React, { createContext, useContext, useEffect, useRef } from "react";

const AudioContextGame = createContext(null);
export function useAudio() {
  return useContext(AudioContextGame);
}

export default function AudioManager({ currentScreen, children }) {
  const bgmRef = useRef(null);

  // Mapping screens to music files
  const bgmMap = {
    home: "/sounds/homescreenbgmusic.m4a",
    levels: "/sounds/levelselectbgmusic.m4a",
    level1: "/sounds/level1bgmusic.m4a",
    level2: "/sounds/level2bgmusic.m4a",
    level2quiz: "/sounds/level2bgmusic.m4a",
    level3: "/sounds/level3bgmusic.m4a",
    level4: "/sounds/level4bgmusic.m4a",
    performance: "/sounds/victory-gamecompleted-bgmusic.m4a",
  };

  // Individual background music volumes
  const bgmVolumes = {
    home: 0.30,
    levels: 0.30,
    level1: 0.18,
    level2: 0.25,
    level2quiz: 0.25,
    level3: 0.85,
    level4: 0.25,
    performance: 0.35,
  };

  // SFX volumes
  const sfxVolumes = {
    click: 1.5,
    shoot: 1.8,
    "game-over": 1.5,
    "finished-a-level-sfx": 1.5,
    "button-tap": 1.0,
  };

  // GLOBAL STOP — kills any music still playing
  function stopAllMusic() {
    if (bgmRef.current) {
      bgmRef.current.pause();
      bgmRef.current.currentTime = 0;
      bgmRef.current = null;
    }
  }

  // Play SFX
  function playSFX(name) {
    const audio = new Audio(`/sounds/${name}.m4a`);
    audio.volume = sfxVolumes[name] ?? 0.8;
    audio.play().catch(() => {});
  }

  // Handle background music switching
  useEffect(() => {
    const file = bgmMap[currentScreen];
    if (!file) return;

    // If music for this screen is already playing, do nothing
    if (bgmRef.current && bgmRef.current.src.includes(file)) return;

    // Stop ANY previous music completely
    stopAllMusic();

    // Create and play new music
    const audio = new Audio(file);
    audio.loop = true;
    audio.volume = bgmVolumes[currentScreen] ?? 0.25;
    audio.play().catch(() => {});
    bgmRef.current = audio;
  }, [currentScreen]);

  return (
    <AudioContextGame.Provider value={{ playSFX, stopAllMusic }}>
      {children}
    </AudioContextGame.Provider>
  );
}
