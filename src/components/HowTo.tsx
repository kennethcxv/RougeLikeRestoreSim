import { useGame } from '../state/store';

export function HowTo() {
  const { actions } = useGame();
  return (
    <div className="screen howto-screen">
      <header className="screen-head">
        <div>
          <h1 className="display">How to Play</h1>
          <p className="dim">Bring a dead city back to life, one district at a time.</p>
        </div>
        <div className="head-buttons">
          <button className="btn ghost" onClick={() => actions.navigate('menu')}>
            ⌂ Menu
          </button>
        </div>
      </header>

      <div className="howto-grid">
        <Card icon="🏚️" title="Restore the grid">
          Each district is an 8×8 grid of ruined tiles. Select a tool, then click tiles to restore them. Tiles bloom
          from gray to colour and light as they come back to life.
        </Card>
        <Card icon="⏳" title="Beat nightfall">
          Every action spends <b>Hours</b> — your main clock. The sky darkens as hours run out. Reach the target
          restoration % <i>before</i> nightfall to win the district.
        </Card>
        <Card icon="⚡" title="Three resources">
          <b>Hours</b> drive the clock, <b>Power</b> runs lights, drones and machines, and <b>Money</b> buys premium
          tools. Power &amp; money carry between districts; hours reset each new day.
        </Card>
        <Card icon="☣️" title="Hazards">
          Toxic fog, unstable ground, flooding, thorns and dead zones block a tile until you <b>clear</b> them with the
          matching tool. Plan around them or skip them.
        </Card>
        <Card icon="🤖" title="Drones & generators">
          Place drones and generators on the grid — they restore tiles or produce resources every hour that passes.
          Use “Pass Hour” to let them work.
        </Card>
        <Card icon="🌀" title="Cascades & builds">
          Restoring next to restored tiles can trigger <b>cascades</b> that chain across the board. Reward upgrades stack
          into powerful — sometimes broken — restoration engines.
        </Card>
        <Card icon="🎁" title="Rewards">
          Win a district and choose 1 of 3 rewards: a new tool, an upgrade, a risky modifier, or supplies. Lose, and the
          run ends — but you still bank Lumens.
        </Card>
        <Card icon="✦" title="Meta progression">
          Earn <b>Lumens</b> to unlock tools, biomes and crews in the Unlock Tree. Completed districts light up the
          persistent City Map forever.
        </Card>
      </div>
    </div>
  );
}

function Card({ icon, title, children }: { icon: string; title: string; children: React.ReactNode }) {
  return (
    <div className="howto-card">
      <div className="howto-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
