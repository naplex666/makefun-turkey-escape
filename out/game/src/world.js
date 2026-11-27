// The game's rules and state, with no drawing and no browser in it: the turkey, the
// farmer's pressure, three stages (farmyard, barn, kitchen), hazards, pickups, hiding,
// scoring and lives. step() advances one fixed step and returns what happened as bit
// flags, so the caller can react (sound, announcements) without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns, except
// a capped particle list.
import {
  BELL, COOK, CORN, DASH, FARMER, FENCE, FIELD, GOLDEN_CORN, GRAVITY, HAY,
  JUMP_VY, KNIFE, LIVES, OVEN, PX_PER_M, RUN_SPEED, STAGES, STAGE_CLEAR_BONUS,
  TURKEY,
} from './config.js';
import { createFarmer } from './farmer.js';

export const KIND_KNIFE = 0;
export const KIND_FENCE = 1;
export const KIND_OVEN = 2;
export const KIND_CORN = 3;
export const KIND_BELL = 4;
export const KIND_HAY = 5;
export const KIND_GOLDEN = 6;
export const KIND_COOK = 7;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_BELL = 4;
export const EVENT_GOLDEN = 8;
export const EVENT_OVER = 16;
export const EVENT_ESCAPED = 32;
export const EVENT_STAGE = 64;
export const EVENT_HIDE = 128;
export const EVENT_EMERGE = 256;

const POOL = 48;
const MAX_PARTICLES = 120;

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createWorld(random) {
  const farmerApi = createFarmer();
  const turkey = {
    sx: TURKEY.sx, wx: 0, y: FIELD.groundY - TURKEY.height, vy: 0, grounded: true,
    dashing: false, dashT: 0, dashCd: 0, hidden: false, invuln: 0, runPhase: 0,
  };
  const items = [];
  for (let i = 0; i < POOL; i += 1) {
    items.push({ active: false, kind: KIND_KNIFE, wx: 0, y: 0, w: 0, h: 0, speed: 0, timer: 0, phase: 0 });
  }
  const pickups = [];
  for (let i = 0; i < 24; i += 1) {
    pickups.push({ active: false, kind: KIND_CORN, wx: 0, y: 0, bob: 0 });
  }
  const particles = [];
  const state = {
    turkey, farmer: farmerApi.farmer, items, pickups, particles,
    stage: 0, stageStart: 0, distance: 0, score: 0, lives: LIVES,
    corn: 0, bells: 0, time: 0, speed: RUN_SPEED[0], shake: 0,
    banner: null, over: null, elapsed: 0,
    knifeTimer: 1.2, fenceTimer: 2.0, ovenTimer: 3.0, cornTimer: 1.0,
    bellTimer: BELL.interval, hayTimer: 1.6, cookTimer: 4.0,
  };

  function scrollX() { return turkey.wx - turkey.sx; }

  function burst(x, y, color, n, spread = 160) {
    for (let i = 0; i < n && particles.length < MAX_PARTICLES; i += 1) {
      particles.push({
        x, y, vx: (random() - 0.5) * spread, vy: -random() * spread * 0.8,
        life: 0.5 + random() * 0.4, maxLife: 0.9, color, size: 3 + random() * 5,
      });
    }
  }

  function reset() {
    turkey.sx = TURKEY.sx; turkey.wx = 0;
    turkey.y = FIELD.groundY - TURKEY.height; turkey.vy = 0; turkey.grounded = true;
    turkey.dashing = false; turkey.dashT = 0; turkey.dashCd = 0;
    turkey.hidden = false; turkey.invuln = 0; turkey.runPhase = 0;
    farmerApi.reset();
    for (const it of items) it.active = false;
    for (const pk of pickups) pk.active = false;
    particles.length = 0;
    state.stage = 0; state.stageStart = 0; state.distance = 0; state.score = 0;
    state.lives = LIVES; state.corn = 0; state.bells = 0; state.time = 0;
    state.speed = RUN_SPEED[0]; state.shake = 0; state.banner = null; state.over = null;
    state.elapsed = 0;
    state.knifeTimer = 1.2; state.fenceTimer = 2.0; state.ovenTimer = 3.0;
    state.cornTimer = 1.0; state.bellTimer = BELL.interval; state.hayTimer = 1.6;
    state.cookTimer = 4.0;
  }

  function freeItem() {
    for (let i = 0; i < items.length; i += 1) if (!items[i].active) return items[i];
    return null;
  }
  function freePickup() {
    for (let i = 0; i < pickups.length; i += 1) if (!pickups[i].active) return pickups[i];
    return null;
  }
  // Spawn a fixed distance ahead of the turkey in world coords. (Never base it on
  // scrollX: the turkey's on-screen x moves, so a scroll-based spawn can land on top
  // of an earlier obstacle when the turkey runs right.)
  function spawnX() { return turkey.wx + 1400 + random() * 160; }

  function spawnKnife() {
    const it = freeItem(); if (!it) return;
    it.active = true; it.kind = KIND_KNIFE; it.wx = spawnX(); it.y = -KNIFE.height;
    it.w = KNIFE.width; it.h = KNIFE.height;
    it.speed = KNIFE.fallSpeed + random() * KNIFE.fallJitter;
  }
  // True when a solid hazard (fence / oven / cook) already sits near wx. Spawning
  // another hazard on top of it would make an impossible wall — one jump clears
  // ~200 px, so hazards need at least ~350 px between them.
  function hazardNear(wx, minDist) {
    for (const it of items) {
      if (!it.active) continue;
      if (it.kind !== KIND_FENCE && it.kind !== KIND_OVEN && it.kind !== KIND_COOK) continue;
      if (Math.abs(it.wx - wx) < minDist) return true;
    }
    return false;
  }
  function spawnFence() {
    const it = freeItem(); if (!it) return;
    const wx = spawnX();
    if (hazardNear(wx, 350)) return;
    it.active = true; it.kind = KIND_FENCE; it.wx = wx;
    it.y = FIELD.groundY - FENCE.height; it.w = FENCE.width; it.h = FENCE.height;
  }
  function spawnOven() {
    const it = freeItem(); if (!it) return;
    const wx = spawnX();
    if (hazardNear(wx, 350)) return;
    it.active = true; it.kind = KIND_OVEN; it.wx = wx;
    it.y = FIELD.groundY - OVEN.height; it.w = OVEN.width; it.h = OVEN.height;
    it.phase = random() * OVEN.cycle;
  }
  function spawnHay() {
    const it = freeItem(); if (!it) return;
    it.active = true; it.kind = KIND_HAY; it.wx = spawnX();
    it.y = FIELD.groundY - HAY.height; it.w = HAY.width; it.h = HAY.height;
  }
  function spawnCook() {
    for (const it of items) if (it.active && it.kind === KIND_COOK) return;
    const it = freeItem(); if (!it) return;
    const wx = spawnX();
    if (hazardNear(wx, 350)) return;
    it.active = true; it.kind = KIND_COOK; it.wx = wx;
    it.y = FIELD.groundY - COOK.height; it.w = COOK.width; it.h = COOK.height;
    it.timer = 0; it.phase = 0; // phase 0 = idle, 1 = winding up, 2 = swiping
  }
  function spawnCorn() {
    const pk = freePickup(); if (!pk) return;
    pk.active = true;
    pk.kind = random() < GOLDEN_CORN.chance ? KIND_GOLDEN : KIND_CORN;
    pk.wx = spawnX();
    pk.y = random() < 0.6 ? FIELD.groundY - 46 : FIELD.groundY - 190;
    pk.bob = random() * 6;
  }
  function spawnBell() {
    const pk = freePickup(); if (!pk) return;
    pk.active = true; pk.kind = KIND_BELL; pk.wx = spawnX();
    pk.y = FIELD.groundY - 170; pk.bob = random() * 6;
  }

  function hit() {
    state.lives -= 1;
    turkey.invuln = TURKEY.invulnerable;
    state.shake = 0.45;
    burst(turkey.sx + 32, turkey.y + 20, '#e8a33c', 14);
    burst(turkey.sx + 32, turkey.y + 20, '#fff8ec', 8);
    return state.lives <= 0;
  }

  function step(dt, input, harmless) {
    let events = 0;
    if (state.over) return events;
    state.time += dt;
    state.elapsed += dt;
    if (state.banner) {
      state.banner.t -= dt;
      if (state.banner.t <= 0) state.banner = null;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt;
    }

    // --- hiding: the world freezes while the farmer searches ---
    if (turkey.hidden) {
      if (farmerApi.farmer.mode === 'chase') {
        turkey.hidden = false;
        events |= EVENT_EMERGE;
      } else {
        farmerApi.update(dt, state.stage, {});
        return events;
      }
    }

    // --- movement ---
    const flags = { dash: false, corn: false, hit: false };
    turkey.dashCd = Math.max(0, turkey.dashCd - dt);
    if (input.dash && turkey.dashCd <= 0 && !turkey.hidden) {
      turkey.dashing = true; turkey.dashT = DASH.duration; turkey.dashCd = DASH.cooldown;
      flags.dash = true;
      burst(turkey.sx, turkey.y + 40, '#d9c3a5', 8, 120);
    }
    if (turkey.dashing) {
      turkey.dashT -= dt;
      if (turkey.dashT <= 0) turkey.dashing = false;
    }
    state.speed = RUN_SPEED[state.stage] * (turkey.dashing ? DASH.speedMult : 1);
    turkey.wx += state.speed * PX_PER_M * dt;
    state.distance = turkey.wx / PX_PER_M;
    if (!harmless) state.score += state.speed * dt; // 1 point per metre run
    turkey.runPhase += dt * (turkey.dashing ? 22 : 13);

    turkey.sx = Math.min(TURKEY.maxSx, Math.max(TURKEY.minSx, turkey.sx + input.dir * TURKEY.moveSpeed * dt));
    if (input.jump && turkey.grounded) {
      turkey.vy = JUMP_VY; turkey.grounded = false;
    }
    turkey.vy += GRAVITY * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= FIELD.groundY - TURKEY.height) {
      turkey.y = FIELD.groundY - TURKEY.height; turkey.vy = 0; turkey.grounded = true;
    }
    if (turkey.invuln > 0) turkey.invuln = Math.max(0, turkey.invuln - dt);

    // --- stage advance ---
    const stageDist = state.distance - state.stageStart;
    if (stageDist >= STAGES[state.stage].length) {
      if (state.stage >= STAGES.length - 1) {
        state.over = 'escaped';
        state.score += 500;
        return events | EVENT_ESCAPED;
      }
      state.stage += 1;
      state.stageStart = state.distance;
      state.score += STAGE_CLEAR_BONUS;
      state.banner = { title: STAGES[state.stage].name, sub: STAGES[state.stage].sub, t: 2.2 };
      events |= EVENT_STAGE;
    }

    // --- spawning ---
    const sx = scrollX();
    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0) { spawnKnife(); state.knifeTimer = KNIFE.interval[state.stage] * (0.85 + random() * 0.3); }
    state.fenceTimer -= dt;
    if (state.fenceTimer <= 0) { spawnFence(); state.fenceTimer = FENCE.interval[state.stage] * (0.85 + random() * 0.3); }
    if (OVEN.interval[state.stage] > 0) {
      state.ovenTimer -= dt;
      if (state.ovenTimer <= 0) { spawnOven(); state.ovenTimer = OVEN.interval[state.stage] * (0.85 + random() * 0.3); }
    }
    if (HAY.interval[state.stage] > 0) {
      state.hayTimer -= dt;
      if (state.hayTimer <= 0) { spawnHay(); state.hayTimer = HAY.interval[state.stage] * (0.85 + random() * 0.3); }
    }
    if (state.stage === 2) {
      state.cookTimer -= dt;
      if (state.cookTimer <= 0) { spawnCook(); state.cookTimer = COOK.interval * (0.9 + random() * 0.4); }
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) { spawnCorn(); state.cornTimer = CORN.interval + random() * CORN.jitter; }
    state.bellTimer -= dt;
    if (state.bellTimer <= 0) { spawnBell(); state.bellTimer = BELL.interval * (0.9 + random() * 0.3); }

    // --- entities ---
    // The turkey's hitbox is smaller than its drawing: a 3 px tail-clip on a fence
    // corner should not cost a life.
    const tBox = { x: turkey.sx + 10, y: turkey.y + 6, w: TURKEY.width - 20, h: TURKEY.height - 6 };
    for (const it of items) {
      if (!it.active) continue;
      const ex = it.wx - sx;
      // Cull far off-screen entities. The right bound must exceed the farthest
      // spawn screen-x (spawn is turkey.wx + 1400, so screen-x = 1400 + turkey.sx,
      // up to ~2350 when the turkey runs right) — a tight bound silently deletes
      // freshly spawned hazards.
      if (ex < -260 || ex > FIELD.width + 1200) { it.active = false; continue; }
      if (it.kind === KIND_KNIFE) {
        it.y += it.speed * dt;
        if (it.y > FIELD.groundY) { it.active = false; if (!harmless) state.score += 1; continue; }
      } else if (it.kind === KIND_OVEN) {
        it.phase = (it.phase + dt) % OVEN.cycle;
      } else if (it.kind === KIND_COOK) {
        const dist = it.wx - turkey.wx;
        if (it.phase === 0 && dist < COOK.lungeRange && dist > 0) { it.phase = 1; it.timer = 0.35; }
        else if (it.phase === 1) { it.timer -= dt; if (it.timer <= 0) { it.phase = 2; it.timer = COOK.swipeTime; } }
        else if (it.phase === 2) { it.timer -= dt; if (it.timer <= 0) { it.phase = 0; it.timer = 0; } }
      }
      if (harmless || turkey.invuln > 0 || turkey.dashing) continue;
      let box = null;
      if (it.kind === KIND_KNIFE) box = { x: ex + 4, y: it.y, w: it.w - 8, h: it.h };
      else if (it.kind === KIND_FENCE) box = { x: ex + 6, y: it.y + 8, w: it.w - 12, h: it.h - 8 };
      else if (it.kind === KIND_OVEN) {
        const flameUp = it.phase > OVEN.cycle - OVEN.upTime;
        box = flameUp
          ? { x: ex + 8, y: it.y - OVEN.flame, w: it.w - 16, h: it.h + OVEN.flame }
          : { x: ex + 6, y: it.y + 6, w: it.w - 12, h: it.h - 6 };
      } else if (it.kind === KIND_COOK && it.phase === 2) {
        box = { x: ex - 46, y: it.y + 20, w: it.w + 40, h: it.h - 20 };
      }
      if (box && overlaps(tBox, box)) {
        it.active = it.kind === KIND_OVEN || it.kind === KIND_COOK ? it.active : false;
        flags.hit = true;
        events |= EVENT_HIT;
        if (hit()) {
          state.over = 'caught';
          return events | EVENT_OVER;
        }
      }
    }

    // --- pickups ---
    for (const pk of pickups) {
      if (!pk.active) continue;
      const ex = pk.wx - sx;
      if (ex < -120 || ex > FIELD.width + 300) { pk.active = false; continue; }
      pk.bob += dt * 3;
      if (harmless) continue;
      const py = pk.y + Math.sin(pk.bob) * 5;
      if (overlaps(tBox, { x: ex - 8, y: py - 8, w: 46, h: 46 })) {
        pk.active = false;
        if (pk.kind === KIND_CORN) { state.score += CORN.points; state.corn += 1; flags.corn = true; events |= EVENT_CORN; burst(ex + 15, py, '#f2c94c', 8); }
        else if (pk.kind === KIND_GOLDEN) { state.score += GOLDEN_CORN.points; state.corn += 1; flags.corn = true; events |= EVENT_GOLDEN; burst(ex + 15, py, '#ffd94a', 14); }
        else if (pk.kind === KIND_BELL) { state.bells += 1; farmerApi.distract(); events |= EVENT_BELL; burst(ex + 15, py, '#ffd94a', 12); }
      }
    }

    // --- hide behind a haystack ---
    if (input.hide && turkey.grounded && !harmless) {
      for (const it of items) {
        if (!it.active || it.kind !== KIND_HAY) continue;
        const ex = it.wx - sx;
        if (Math.abs((ex + HAY.width / 2) - (turkey.sx + TURKEY.width / 2)) < 95) {
          if (farmerApi.startSearch()) {
            turkey.hidden = true;
            events |= EVENT_HIDE;
          }
          break;
        }
      }
    }

    // --- the farmer ---
    if (!harmless) {
      if (farmerApi.update(dt, state.stage, flags)) {
        state.over = 'caught';
        return events | EVENT_OVER;
      }
    }
    return events;
  }

  // --- staging helpers for screenshots (not part of play) ---
  function setStage(n) {
    state.stage = n;
    state.stageStart = state.distance;
    state.banner = { title: STAGES[n].name, sub: STAGES[n].sub, t: 2.2 };
  }
  function finishEscaped() {
    state.over = 'escaped';
    state.stage = STAGES.length - 1;
    state.stageStart = 700; // kitchen started at 700 m, so its bar reads full
    state.score = Math.max(state.score, 1840);
    state.distance = 1200;
  }
  function finishCaught() {
    state.over = 'caught';
    state.lives = 0;
    farmerApi.farmer.gap = 0;
  }

  reset();
  return { state, reset, step, setStage, finishEscaped, finishCaught, scrollX };
}
