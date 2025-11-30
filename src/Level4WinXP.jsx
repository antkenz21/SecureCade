// Level4WinXP.jsx
import React from "react";
import Level4MalwarePrivacy from "./Level4MalwarePrivacy";
import "./Level4MalwarePrivacy.css";

export default function Level4WinXP({ onExit, onComplete }) {
  return (
    <div className="xp-desktop-host">
      {/* Top taskbar (keeps out of the way) */}
      <div className="xp-topbar"> </div>

      {/* Desktop icons & taskbar are inside Level4MalwarePrivacy, but we keep wrapper here */}
      <Level4MalwarePrivacy onExit={onExit} onComplete={onComplete} />
    </div>
  );
}
