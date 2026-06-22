import { useGame } from '../state/store';

export function SettingsControls() {
  const { state, actions } = useGame();
  const s = state.meta.settings;

  return (
    <div className="settings-controls">
      <Slider label="Master volume" value={s.master} onChange={(v) => actions.setSettings({ master: v })} />
      <Slider label="Music" value={s.music} onChange={(v) => actions.setSettings({ music: v })} />
      <Slider label="Sound effects" value={s.sfx} onChange={(v) => actions.setSettings({ sfx: v })} />
      <label className="toggle-row">
        <span>
          Reduce motion
          <small className="dim block">Disables screen shake &amp; particles</small>
        </span>
        <button
          className={`toggle ${s.reduceMotion ? 'on' : ''}`}
          role="switch"
          aria-checked={s.reduceMotion}
          onClick={() => actions.setSettings({ reduceMotion: !s.reduceMotion })}
        >
          <span className="knob" />
        </button>
      </label>
    </div>
  );
}

function Slider({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="slider-row">
      <span className="slider-label">{label}</span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
      <span className="slider-val">{Math.round(value * 100)}</span>
    </label>
  );
}
