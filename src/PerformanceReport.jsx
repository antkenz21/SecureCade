// PerformanceReport.jsx
import React from "react";
import "./performanceReport.css";

export default function PerformanceReport({ results = {}, onBack }) {
  // Calculate total score from results
const totalScore = Object.values(results).reduce(
  (sum, lvl) => sum + (lvl.correct ?? 0),
  0
);

// Badge selection
let badgeSrc = "";
let badgeTitle = "";

if (totalScore >= 22) {
  badgeSrc = "/badges/masterstrategist-badge (576x706).png";
  badgeTitle = "✧ MASTER STRATEGIST ✧";
} else if (totalScore >= 11) {
  badgeSrc = "/badges/competentagent-badge (490x710).png";
  badgeTitle = "✧ COMPETENT AGENT ✧ ";
} else {
  badgeSrc = "/badges/rookierecruit-badge (583x717).png";
  badgeTitle = "✧ ROOKIE RECRUIT ✧";
}

    const levels = Object.keys(results);

  return (
    <div className="report-screen">
              <h1 className="report-title">AGENT PERFORMANCE DOSSIER</h1>
<div style={{ textAlign: "center", marginBottom: "20px" }}>
  <img 
    src={badgeSrc} 
    alt={badgeTitle} 
    className="badge-glow"
    style={{ width: "120px", height: "auto" }} 
  />
  <h2 style={{ marginTop: "10px", color: "#f5d142", letterSpacing: "2px" }}>
    {badgeTitle}
  </h2>
  <p style={{
  marginTop: "6px",
  fontSize: "18px",
  color: "#ffffff",
  letterSpacing: "1px",
  textShadow: "0 0 6px #000"
}}>
  SCORE: <strong>{totalScore} / 29</strong>
</p>

</div>

      {levels.length === 0 && (
        <p className="report-empty">
          No mission data found. Complete levels to generate your dossier.
        </p>
      )}

      {levels.map((lvl) => {
        const data = results[lvl] || {}; // 🛡 prevents crash
        const correct = data.correct ?? 0;
        const wrong = data.wrong ?? 0;
        const answers = data.answers ?? [];

        return (
          <div key={lvl} className="report-card">
            <h2>Level {lvl} Summary</h2>

            <p>✔ Correct Answers: {correct}</p>
            <p>✖ Wrong Answers: {wrong}</p>

{data.miniDecisions && data.miniDecisions.length > 0 && (
  <details className="answer-details">
    <summary>
      {lvl === "3" ? "Website Decisions" : "Security Decisions"}
    </summary>

    <ul>
      {data.miniDecisions.map((d, i) => (
        <li key={i}>
          <strong>{lvl === "3" ? `Site ${i + 1}` : `Pop-up ${i + 1}`}:</strong> {lvl === "3" ? d.url : d.title}<br />

          {lvl === "3" ? (
            <>
              Your choice: {d.chosen}<br />
            </>
          ) : (
            <>
              Action taken: {d.chosen}<br />
            </>
          )}

          Correct {lvl === "3" ? "choice" : "action"}: {d.correctAnswer}<br />

          <span style={{ color: d.correct ? "lime" : "red" }}>
            {d.correct
              ? (lvl === "3" ? "✔ Safe Decision" : "✔ Safe Decision")
              : (lvl === "3" ? "✖ Risky Choice" : "✖ Risky Action")}
          </span>
        </li>
      ))}
    </ul>
  </details>
)}





            {answers.length > 0 ? (
              <details className="answer-details">
                <summary>View Answers</summary>
                <ul>
                  {answers.map((a, i) => (
                    <li key={i}>
                      <strong>Q{i + 1}:</strong> {a.question}<br />
                      Your answer: {a.chosen}<br />
                      Correct answer: {a.correctAnswer}<br />
                      <span style={{ color: a.correct ? "lime" : "red" }}>
                        {a.correct ? "✔ Correct" : "✖ Incorrect"}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            ) : (
              <p>No answer data recorded.</p>
            )}
          </div>
        );
      })}

<button
  onClick={() => window.location.reload()}
  className="mt-6 px-5 py-2 bg-blue-600 text-white rounded-lg shadow-md hover:bg-blue-700 transition"
>
  🔄 Refresh Agent Dossier
</button>

      <button className="report-back-btn" onClick={onBack}>
        ◀ Return to Level Select
      </button>
    </div>
  );
}
