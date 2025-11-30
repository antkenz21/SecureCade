import { useAudio } from "./components/AudioManager";

export default function HomeScreen({ onEnter }) {
  const { playSFX } = useAudio();
  const playTap = () => {
    const audio = new Audio("/sounds/button-tap.m4a");
    audio.volume = 0.7;
    audio.play();
    onEnter(); // now go to next screen AFTER sound
  };

  return (
    <div className="home-bg">
      <div className="arcade-wrapper">
        <img
          src="/arcade-machine2.png"
          alt="Arcade Machine"
          className="arcade-img"
        />

        <button
  className="enter-btn"
  onClick={() => {
    playSFX("button-tap"); // 🔊 play using AudioManager
    onEnter();
  }}
>
  START
</button>
      </div>
    </div>
  );
}
