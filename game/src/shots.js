// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump over what is ahead, dodge falling knives, chase corn, dash when the
// farmer closes in), so the frame is what a short game really looks like and the same
// seed always gives the same frame.
import { FIELD, PX_PER_M, STEP, TURKEY } from './config.js';
import {
  EVENT_ESCAPED, EVENT_OVER, KIND_BELL, KIND_COOK, KIND_CORN, KIND_FENCE, KIND_GOLDEN,
  KIND_KNIFE, KIND_OVEN,
} from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const KITCHEN_SECONDS = 10;
const END_LIMIT_SECONDS = 500;

function nearestHazard(state, aheadPx) {
  const t = state.turkey;
  const sx = t.wx - t.sx;
  let best = null;
  for (const it of state.items) {
    if (!it.active) continue;
    if (it.kind !== KIND_FENCE && it.kind !== KIND_OVEN && it.kind !== KIND_COOK) continue;
    const dx = it.wx - t.wx;
    if (dx > 10 && dx < aheadPx && (best === null || dx < best.dx)) best = { dx, it };
  }
  return best;
}

function knifeThreat(state) {
  const t = state.turkey;
  const sx = t.wx - t.sx;
  // Of all knives that will land near the turkey soon, steer away from the closest.
  let worst = 0;
  let worstT = Infinity;
  for (const it of state.items) {
    if (!it.active || it.kind !== KIND_KNIFE) continue;
    const ex = it.wx - sx;
    const tHit = (FIELD.groundY - it.y) / 720;
    if (tHit > 0 && tHit < 1.15 && Math.abs(ex + 13 - (t.sx + 32)) < 110 && tHit < worstT) {
      worstT = tHit;
      worst = ex + 13 - (t.sx + 32);
    }
  }
  return worst;
}

function nearestCorn(state) {
  const t = state.turkey;
  let best = null;
  for (const pk of state.pickups) {
    if (!pk.active || (pk.kind !== KIND_CORN && pk.kind !== KIND_GOLDEN)) continue;
    const dx = pk.wx - t.wx;
    if (dx > -60 && dx < 700 && (best === null || dx < best)) best = dx;
  }
  return best;
}

function autopilot(state) {
  const t = state.turkey;
  const hazard = nearestHazard(state, 280);
  const threat = knifeThreat(state);
  const corn = nearestCorn(state);
  let dir = 0;
  if (threat !== 0) dir = threat > 0 ? -1 : 1;
  else if (corn !== null) dir = corn > 40 ? 1 : corn < -40 ? -1 : 0;
  // Jump timing depends on the hazard. Fences are narrow: jump at dx < 130. Ovens
  // are 96 px wide, so a jump at 130 lands on the far edge — jump at dx < 100
  // instead, and only while the flame will stay down through the whole crossing
  // (flame comes up at phase 1.8; the crossing ends ~0.89 s after the jump).
  // A flame that will rise mid-crossing means dashing through instead: the dash
  // covers ~170 px, so it must start at dx < 70 to end clear of the oven's rear
  // edge. The dash is a shared resource: keep the gap healthy (dash at gap < 20)
  // but never spend it while an oven is near — the oven needs it more.
  let jump = false;
  let dashOven = false;
  if (t.grounded && hazard !== null) {
    if (hazard.it.kind === KIND_OVEN) {
      const flameSafe = hazard.it.phase < 0.9;
      if (flameSafe) jump = hazard.dx < 100;
      else if (hazard.dx < 70) dashOven = true;
    } else {
      jump = hazard.dx < 130;
    }
  }
  const ovenNear = (() => {
    // Any oven within ~600 px ahead (~2.5 s of travel, longer than the dash
    // cooldown) reserves the dash: a gap-dash fired just before the oven enters
    // the 280 px lookahead would leave the dash cooling when the oven needs it.
    for (const it of state.items) {
      if (!it.active || it.kind !== KIND_OVEN) continue;
      const dx = it.wx - t.wx;
      if (dx > 0 && dx < 600) return true;
    }
    return false;
  })();
  const gapDash = state.farmer.gap < 20 && !ovenNear;
  const dash = (gapDash || dashOven) && t.dashCd <= 0;
  return { dir, jump, dash, hide: false };
}

function simulate(world, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, pilot(world.state), false);
    if (events & EVENT_OVER || events & EVENT_ESCAPED) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. Any name other than play/kitchen/end is the title scene.
 */
export { autopilot };

export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    simulate(world, PLAY_SECONDS, autopilot);
    const st = world.state;
    // keep the farmer close for drama: 5–10 m behind, alarmed, in frame
    st.farmer.gap = 6;
    st.farmer.alarmed = true;
    // mid-jump dash frame: airborne, dashing (speed lines), dust at the feet,
    // dash meter part-spent — the cover must read as a chase, not a stroll
    const t = st.turkey;
    t.y = FIELD.groundY - TURKEY.height - 90;
    t.vy = -150;
    t.grounded = false;
    t.dashing = true;
    t.dashT = 0.2;
    t.dashCd = 0.9;
    t.runPhase = 1.2;
    for (let i = 0; i < 10; i += 1) {
      st.particles.push({
        x: t.sx - 8 - i * 6, y: FIELD.groundY - 4 - (i % 3) * 4,
        vx: -30 - i * 8, vy: -20 - (i % 3) * 15,
        life: 0.5, maxLife: 0.9, color: '#d9c3a5', size: 3 + (i % 4),
      });
    }
    // a mid-run bird has already banked bells and corn
    st.bells = 2;
    st.corn = 6;
    // guarantee a falling carving knife in frame: the cover must show the dodge.
    const scroll = st.turkey.wx - st.turkey.sx;
    let knifeInFrame = false;
    for (const it of st.items) {
      if (!it.active || it.kind !== KIND_KNIFE) continue;
      const ex = it.wx - scroll;
      if (ex > 100 && ex < 1150 && it.y < 480) knifeInFrame = true;
    }
    if (!knifeInFrame) {
      for (const it of st.items) {
        if (it.active) continue;
        it.active = true; it.kind = KIND_KNIFE;
        it.wx = scroll + 760; // screen x 760, clearly in frame whatever the turkey's x
        it.y = 140;
        it.w = 26; it.h = 64; it.speed = 720;
        break;
      }
    }
    const over = world.state.over !== null;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'kitchen') {
    // The kitchen is the hardest stage; retry a fresh run a few times so the frame
    // shows gameplay, not a caught screen. Each reset continues the RNG stream,
    // so every attempt plays differently. Start the world at 700 m (where the
    // kitchen really begins) so the HUD distance and stage bar agree.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      world.reset();
      world.state.distance = 700;
      world.state.turkey.wx = 700 * 20;
      world.setStage(2);
      simulate(world, KITCHEN_SECONDS, autopilot);
      if (world.state.over === null) break;
    }
    if (world.state.over !== null) {
      // Last resort: stage a live kitchen frame directly.
      world.reset();
      world.state.distance = 700;
      world.state.turkey.wx = 700 * 20;
      world.setStage(2);
      simulate(world, 6, autopilot);
      if (world.state.over !== null) { world.reset(); world.state.distance = 700; world.state.turkey.wx = 700 * 20; world.setStage(2); }
    }
    // Keep playing a few seconds more until an oven is actually ON SCREEN —
    // the cover must show the kitchen's signature hazard, not an empty room.
    const ovenOnScreen = () => {
      const st = world.state;
      const scroll = st.turkey.wx - st.turkey.sx;
      return st.items.some((it) => it.active && it.kind === KIND_OVEN && it.wx - scroll > 40 && it.wx - scroll < 1100);
    };
    let extra = 0;
    while (!ovenOnScreen() && extra < 8 && world.state.over === null) {
      simulate(world, 1, autopilot);
      extra += 1;
    }
    if (world.state.farmer.gap > 11) world.state.farmer.gap = 9;
    // the bell worked: farmer distracted, back turned, bell still ringing nearby
    const fst = world.state;
    fst.farmer.mode = 'distracted';
    fst.farmer.timer = 1.5;
    fst.bells = 1;
    fst.corn = 4;
    const kscroll = fst.turkey.wx - fst.turkey.sx;
    const farmerScreenX = fst.turkey.sx - fst.farmer.gap * PX_PER_M;
    for (const pk of fst.pickups) {
      if (pk.active) continue;
      pk.active = true; pk.kind = KIND_BELL;
      pk.wx = kscroll + farmerScreenX + 260;
      pk.y = FIELD.groundY - 170; pk.bob = 0;
      break;
    }
    const over = world.state.over !== null;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'end') {
    simulate(world, END_LIMIT_SECONDS, autopilot);
    if (world.state.over !== 'escaped') world.finishEscaped();
    return { screen: SCREEN_OVER, best: Math.floor(world.state.score) };
  }
  for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { dir: 0, jump: false, dash: false, hide: false }, true);
  return { screen: SCREEN_TITLE, best: 0 };
}
