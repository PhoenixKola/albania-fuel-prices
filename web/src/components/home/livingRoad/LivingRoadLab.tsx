import { useEffect, useState } from "react";
import { journeyProgress } from "./roadPath";
import { motionTuning } from "./roadMotion";
import type { SceneLayout, SceneTheme } from "./useSceneEnvironment";

type Props = {
  layout: SceneLayout;
  theme: SceneTheme;
  progress: number;
  onProgress: (progress: number | null) => void;
};

const BEATS = [
  { label: "At pump", value: 0 },
  { label: "25 km", value: journeyProgress(25) },
  { label: "100 km", value: journeyProgress(100) },
  { label: "300 km", value: journeyProgress(300) },
  { label: "1000 km", value: 1 },
];

const LAB_CSS = `
.lrLab { position: fixed; z-index: 2147483000; left: 12px; bottom: 12px; width: 280px; padding: 12px; border-radius: 8px; color: #e9f4ef; background: rgba(6, 14, 12, 0.92); font: 12px/1.4 system-ui, sans-serif; box-shadow: 0 12px 30px rgba(0,0,0,.4); }
.lrLab h2 { margin: 0 0 8px; font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: #5ff2bd; }
.lrLab label { display: grid; gap: 2px; margin-top: 8px; }
.lrLab input[type=range] { width: 100%; }
.lrLab .lrLabRow { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
.lrLab button { padding: 3px 6px; border: 1px solid #2f4a41; border-radius: 4px; color: inherit; background: #0f201b; cursor: pointer; }
.lrLab output { color: #9fb8ae; font-variant-numeric: tabular-nums; }
.lr-lab-path .lrRouteAhead { opacity: .9 !important; stroke-dasharray: none !important; stroke-dashoffset: 0 !important; stroke: #ffbd59 !important; }
.lrCarBody { transform-origin: 49.7% 90.5%; scale: var(--lr-lab-car, 1); }
`;

/** Development-only tuning panel for the hero scene (open the homepage with ?lab). */
export default function LivingRoadLab({ layout, theme, progress, onProgress }: Props) {
  const [override, setOverride] = useState(false);
  const [value, setValue] = useState(progress);
  const [showPath, setShowPath] = useState(false);
  const [carScale, setCarScale] = useState(1);
  const [stiffness, setStiffness] = useState(motionTuning.stiffness);

  useEffect(() => {
    document.documentElement.classList.toggle("lr-lab-path", showPath);
    return () => document.documentElement.classList.remove("lr-lab-path");
  }, [showPath]);

  useEffect(() => {
    document.documentElement.style.setProperty("--lr-lab-car", String(carScale));
    return () => {
      document.documentElement.style.removeProperty("--lr-lab-car");
    };
  }, [carScale]);

  useEffect(() => {
    motionTuning.stiffness = stiffness;
  }, [stiffness]);

  const drive = (next: number) => {
    setOverride(true);
    setValue(next);
    onProgress(next);
  };

  return (
    <aside className="lrLab" aria-label="Living Road lab (development only)">
      <style>{LAB_CSS}</style>
      <h2>Living Road lab</h2>
      <output>{layout} · {theme} · {window.innerWidth}×{window.innerHeight} · p={progress.toFixed(3)}</output>
      <label>
        <span>
          <input type="checkbox" checked={override} onChange={(event) => { setOverride(event.target.checked); onProgress(event.target.checked ? value : null); }} /> Override timeline
        </span>
        <input type="range" min={0} max={1} step={0.001} value={value} onChange={(event) => drive(Number(event.target.value))} />
      </label>
      <div className="lrLabRow">
        {BEATS.map((beat) => <button key={beat.label} type="button" onClick={() => drive(beat.value)}>{beat.label}</button>)}
      </div>
      <label>
        <span>Car scale <output>{carScale.toFixed(2)}×</output></span>
        <input type="range" min={0.6} max={1.6} step={0.01} value={carScale} onChange={(event) => setCarScale(Number(event.target.value))} />
      </label>
      <label>
        <span>Spring stiffness <output>{stiffness}</output></span>
        <input type="range" min={6} max={90} step={1} value={stiffness} onChange={(event) => setStiffness(Number(event.target.value))} />
      </label>
      <div className="lrLabRow">
        <button type="button" onClick={() => setShowPath((on) => !on)}>{showPath ? "Hide" : "Show"} authored path</button>
        <button type="button" onClick={() => { sessionStorage.removeItem("karburanti-living-road-opened"); window.location.reload(); }}>Replay opening</button>
      </div>
    </aside>
  );
}
