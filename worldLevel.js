/*
WorldLevel.js (Example 5)

WorldLevel wraps ONE level object from levels.json and provides:
- Theme colours (background/platform/blob)
- Physics parameters that influence the player (gravity, jump velocity)
- Spawn position for the player (start)
- An array of Platform instances
- A couple of helpers to size the canvas to fit the geometry

This is directly inspired by your original blob sketch’s responsibilities: 
- parse JSON
- map platforms array
- apply theme + physics
- infer canvas size

Expected JSON shape for each level (from your provided file): 
{
  "name": "Intro Steps",
  "gravity": 0.65,
  "jumpV": -11.0,
  "theme": { "bg":"...", "platform":"...", "blob":"..." },
  "start": { "x":80, "y":220, "r":26 },
  "platforms": [ {x,y,w,h}, ... ]
}
*/

/*
WorldLevel.js (Example 5)

WorldLevel wraps ONE level object from levels.json and provides:
- Theme colours (background/platform/blob)
- Physics parameters that influence the player (gravity, jump velocity)
- Spawn position for the player (start)
- An array of Platform instances
- A couple of helpers to size the canvas to fit the geometry
*/

class WorldLevel {
  constructor(levelJson) {
    // A readable label for HUD.
    this.name = levelJson.name || "Level";

    // Theme defaults + override with JSON.
    this.theme = Object.assign(
      { bg: "#F0F0F0", platform: "#C8C8C8", blob: "#1478FF" },
      levelJson.theme || {},
    );

    // Physics knobs (the blob player will read these).
    this.gravity = levelJson.gravity ?? 0.65;
    this.jumpV = levelJson.jumpV ?? -11.0;

    // Player spawn data.
    this.start = {
      x: levelJson.start?.x ?? 80,
      y: levelJson.start?.y ?? 180,
      r: levelJson.start?.r ?? 26,
    };

    // Convert raw platform objects into Platform instances.
    this.platforms = (levelJson.platforms || []).map((p) => new Platform(p));

    // ------------------------------
    // Spikes: pop-up hazards (visual only)
    // ------------------------------
    this.spikes = [];

    // Baseline: lowest platform bottom edge (works for your ground)
    const groundY = this.inferHeight(360);
    const worldW = this.inferWidth(640);

    const spacing = 140;
    const startX = 180;

    let idx = 0;
    for (let x = startX; x < worldW - 80; x += spacing) {
      this.spikes.push(
        new Spike({
          x,
          baseY: groundY,
          w: 26,
          maxH: 48,
          period: 120,
          phase: idx * 25,
        }),
      );
      idx++;
    }
  }

  inferWidth(defaultW = 640) {
    if (!this.platforms.length) return defaultW;
    return max(this.platforms.map((p) => p.x + p.w));
  }

  inferHeight(defaultH = 360) {
    if (!this.platforms.length) return defaultH;
    return max(this.platforms.map((p) => p.y + p.h));
  }

  drawWorld() {
    background(color(this.theme.bg));

    for (const p of this.platforms) {
      p.draw(color(this.theme.platform));
    }

    // Draw pop-up spikes (visual only)
    for (const s of this.spikes) {
      s.update();
      s.draw();
    }
  }

  // Check collisions between the player and spikes; respawn player on hit.
  checkSpikes(player) {
    if (!player) return;

    for (const s of this.spikes) {
      // Only consider spikes that are visibly up
      if (s.h <= 1) continue;

      const leftX = s.x - s.w / 2;
      const rightX = s.x + s.w / 2;
      const topY = s.baseY - s.h;

      const playerLeft = player.x - player.r;
      const playerRight = player.x + player.r;
      const playerBottom = player.y + player.r;

      // Simple AABB check between player's bounding box and spike area
      if (
        playerRight >= leftX &&
        playerLeft <= rightX &&
        playerBottom >= topY
      ) {
        // Respawn player at level start
        player.spawnFromLevel(this);
        return;
      }
    }
  }
}

// ------------------------------
// Spike (pops up and down) — VISUAL ONLY
// ------------------------------
class Spike {
  constructor({ x, baseY, w = 26, maxH = 48, period = 120, phase = 0 }) {
    this.x = x; // centre x
    this.baseY = baseY; // ground y
    this.w = w;
    this.maxH = maxH;
    this.period = period;
    this.phase = phase;
    this.h = 0; // current animated height
  }

  update() {
    const t = (frameCount + this.phase) % this.period;
    const half = this.period / 2;

    // triangle wave: 0 -> maxH -> 0
    if (t < half) this.h = map(t, 0, half, 0, this.maxH);
    else this.h = map(t, half, this.period, this.maxH, 0);
  }

  draw() {
    if (this.h <= 1) return;

    const leftX = this.x - this.w / 2;
    const rightX = this.x + this.w / 2;
    const topY = this.baseY - this.h;

    fill("#C1121F");
    triangle(leftX, this.baseY, rightX, this.baseY, this.x, topY);
  }
}
