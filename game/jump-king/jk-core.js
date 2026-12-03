/* =========================================================
   JUMP KING ??CORE (tile map + physics)
   Shared by the game (browser) and the level validator (node).
   ========================================================= */
(function (root) {
  "use strict";

  const C = {
    W: 960, H: 540, T: 30, COLS: 32, SROWS: 18, SCREENS: 18,
    G: 1850, WALK: 148, JUMP_VX: 285, VMIN: 260, VMAX: 980, CHARGE_T: 0.62,
    BOUNCE: 0.72, MAXFALL: 1150, PW: 24, PH: 34, SPLAT_FALL: 510,
  };
  C.ROWS = C.SROWS * C.SCREENS;
  C.WORLD_H = C.ROWS * C.T;

  /* ---------------------------------------------------------
     LEVEL ??18 screens, bottom (1) ??top (18).
     Each screen is 32 x 18 tiles (30px).
       #  solid structure        I  ice (slippery)
       /  slope, high on right   \  slope, high on left
       G  gold (summit)          .  backdrop wall (no collision)
       t torch  l lantern  w window  k crystal  b banner
       v vines  m glow-mushroom  P start  C crown
     --------------------------------------------------------- */
  const BIOMES = [
    { key: "forest",   from: 1,  name: "붉은 왕관의 숲",   en: "REDCROWN WOODS",     dust: "#d8c08e" },
    { key: "bastion",  from: 4,  name: "거짓 왕의 성채",   en: "FALSE KING'S KEEP",  dust: "#c8ccd4" },
    { key: "mountain", from: 7,  name: "폭풍벽 설산",      en: "STORMWALL PASS",     dust: "#ffffff" },
    { key: "clouds",   from: 10, name: "광풍의 대전선",    en: "THE GREAT FRONTIER", dust: "#fff6ee" },
    { key: "ruins",    from: 13, name: "황금빛 예배당",    en: "CHAPEL OF GOLD",     dust: "#f6e2a8" },
    { key: "night",    from: 15, name: "오로라 수정 탑",   en: "THE AURORA TOWER",   dust: "#bff3ff" },
    { key: "cosmos",   from: 17, name: "별의 정상",        en: "CELESTIAL SUMMIT",   dust: "#d8b0ff" },
  ];
  const biomeOfScreen = (s) => { let b = BIOMES[0]; for (const x of BIOMES) if (s >= x.from) b = x; return b; };

  // ambient darkness per screen (0 = open sky). index = screen-1
  const DARK = [0.06, 0.10, 0.16, 0.30, 0.42, 0.26, 0.04, 0.10, 0.06, 0, 0, 0.02, 0.30, 0.34, 0.40, 0.44, 0.34, 0.30];

  const S = [];
  // ---------------- S1 · Redcrown Woods (floor) ----------------
  S[1] = [
    "|##                        ######|",
    "|##                        ######|",
    "|##                        ######|",
    "|######                    ######|",
    "|##                        ######|",
    "|##                        ######|",
    "|##        ######          ######|",
    "|##        ######          ######|",
    "|##         ####           ######|",
    "|##           l            ######|",
    "|##                  ############|",
    "|##                  ############|",
    "|#####                 v v ######|",
    "|#####                     ######|",
    "|#####       ######        ######|",
    "|#####       ######        ######|",
    "|#####  mP  ########m      ######|",
    "|################################|",
  ];
  // ---------------- S2 · Redcrown Woods (tree house) ----------------
  S[2] = [
    "|##                              |",
    "|##                              |",
    "|##                              |",
    "|##                         #####|",
    "|##                         #####|",
    "|##                   ###########|",
    "|##                         #####|",
    "|##                         #####|",
    "|##    #####                #####|",
    "|##             /##\\        #####|",
    "|##            /####\\       #####|",
    "|##           /######\\      #####|",
    "|#######      ########     ######|",
    "|##           ########     ######|",
    "|##          t########     ######|",
    "|##           ########     ######|",
    "|##     ##### ########     ######|",
    "|##     ##### ########     ######|",
  ];
  // ---------------- S3 · Redcrown Woods (great trunk) ----------------
  S[3] = [
    "|###                          ###|",
    "|###                          ###|",
    "|###                          ###|",
    "|###                          ###|",
    "|###           ########       ###|",
    "|###           ####           ###|",
    "|###           ####           ###|",
    "|###           ####           ###|",
    "|###           ####      ########|",
    "|###     ####  ####        l  ###|",
    "|###           ####           ###|",
    "|###           ####           ###|",
    "|###           #######        ###|",
    "|########      ####           ###|",
    "|###           ####           ###|",
    "|###           ####              |",
    "|###           ####   #####      |",
    "|###           ####     #        |",
  ];
  // ---------------- S4 · False King's Keep (gate) ----------------
  S[4] = [
    "|#####.....................      |",
    "|#####.....................      |",
    "|#####..................w..      |",
    "|#####.......##########....      |",
    "|#####.........b....b......      |",
    "|#####...w.................# # # |",
    "|#####.....................######|",
    "|#####.....................######|",
    "|#####.....................######|",
    "|#####....................t######|",
    "|#####t....................######|",
    "|#####........########.....######|",
    "|#####........########.....######|",
    "|#####........########.....######|",
    "|#####        ########     ######|",
    "|#####                     ######|",
    "|#####                     ######|",
    "|#############             ######|",
  ];
  // ---------------- S5 · False King's Keep (drain hall) ----------------
  S[5] = [
    "|#####......................#####|",
    "|#####......................#####|",
    "|#####........######........#####|",
    "|#####................t.....#####|",
    "|#####......................#####|",
    "|##########.................#####|",
    "|#####.................##########|",
    "|#####......................#####|",
    "|#####...w..................#####|",
    "|#####.......########.......#####|",
    "|#####......t########.......#####|",
    "|#####.......########.......#####|",
    "|#####.......########...w...#####|",
    "|#####.......########.......#####|",
    "|#####......................#####|",
    "|#####.................##########|",
    "|#####......................#####|",
    "|#####......................#####|",
  ];
  // ---------------- S6 · False King's Keep (great hall roof) ----------------
  S[6] = [
    "|                                |",
    "|                                |",
    "|                                |",
    "|                                |",
    "|                                |",
    "|                          ######|",
    "|                          ######|",
    "|            /#########    ######|",
    "|       .....##########....######|",
    "|# # # #.....##########....######|",
    "|#######.....##########....######|",
    "|#######......#......#.....######|",
    "|#######..w...#..t...#..w..######|",
    "|#######......#......#.....######|",
    "|#######......#......#.....######|",
    "|#######...................######|",
    "|############..............######|",
    "|#######...................######|",
  ];
  // ---------------- S7 · Stormwall Pass (ice cliffs) ----------------
  S[7] = [
    "|                             ###|",
    "|                             ###|",
    "|                             ###|",
    "|        ######               ###|",
    "|        ######\\              ###|",
    "|              #\\             ###|",
    "|  k           ##\\            ###|",
    "|IIIII         ###            ###|",
    "|                             ###|",
    "|                             ###|",
    "|        #######              ###|",
    "|        #######              ###|",
    "|        #######              ###|",
    "|        ##########              |",
    "|        #######                 |",
    "|        #######                 |",
    "|        #######                 |",
    "|        #######    ######       |",
  ];
  // ---------------- S8 · Stormwall Pass (glacier) ----------------
  S[8] = [
    "|####                            |",
    "|####                            |",
    "|####                            |",
    "|#########                       |",
    "|####                            |",
    "|####                            |",
    "|####        ##                  |",
    "|####        ##                  |",
    "|####        ##                /#|",
    "|####        ##               /##|",
    "|####        ##         k    /###|",
    "|####        ##      IIIIIIII####|",
    "|####        ##      ############|",
    "|####                ############|",
    "|####                ############|",
    "|####                ############|",
    "|####          ##### ############|",
    "|####                ############|",
  ];
  // ---------------- S9 · Stormwall Pass (peak) ----------------
  S[9] = [
    "|                            ####|",
    "|                            ####|",
    "|            k               ####|",
    "|          ######            ####|",
    "|          ######            ####|",
    "|                        k   ####|",
    "|                      IIIIII####|",
    "|                            ####|",
    "|###              ###        ####|",
    "|###              ###        ####|",
    "|###              ###        ####|",
    "|###              ###        ####|",
    "|###           ######        ####|",
    "|###              ###            |",
    "|###              ###            |",
    "|###              ###            |",
    "|###     ######   ###            |",
    "|###     ######   ###            |",
  ];
  // ---------------- S10 · Great Frontier (wind) ----------------
  S[10] = [
    "|                                |",
    "|            ########            |",
    "|             ######             |",
    "|               ##               |",
    "|                                |",
    "|   ####                         |",
    "|   ####                         |",
    "|   ####                         |",
    "|   ####                         |",
    "|   ####   #########             |",
    "|   ####   #########             |",
    "|   ####    #######              |",
    "|   ####       l         ########|",
    "|   ####                 ########|",
    "|   ####                 ########|",
    "|   ####                   ######|",
    "|   ####         #######     ####|",
    "|   ####          #####          |",
  ];
  // ---------------- S11 · Great Frontier (tempest) ----------------
  S[11] = [
    "|                                |",
    "|                                |",
    "|          #########             |",
    "|           #######              |",
    "|             ###                |",
    "|                                |",
    "| ######                     ####|",
    "|  ####                      ####|",
    "|                            ####|",
    "|                            ####|",
    "|          ########          ####|",
    "|          ########          ####|",
    "|           ######           ####|",
    "|                            ####|",
    "|                    ############|",
    "|                    ############|",
    "|                      ##########|",
    "|                            ####|",
  ];
  // ---------------- S12 · Great Frontier (sky stair) ----------------
  S[12] = [
    "|                                |",
    "|                                |",
    "|                                |",
    "|                                |",
    "|    ######                      |",
    "|     ####                       |",
    "|                                |",
    "|              #######           |",
    "|               #####            |",
    "|                ###             |",
    "|                          ######|",
    "|                          ######|",
    "|                          ######|",
    "|                            ####|",
    "|                                |",
    "|                    ######      |",
    "|                     ####       |",
    "|                                |",
  ];
  // ---------------- S13 · Chapel of Gold ----------------
  S[13] = [
    "|####........................####|",
    "|####.....................b..####|",
    "|####........................####|",
    "|####...w..............w.....####|",
    "|####.........###............####|",
    "|####.........###............####|",
    "|####.........###............####|",
    "|####.........#######........####|",
    "|#########....###............####|",
    "|####.........###............####|",
    "|####.........###............####|",
    "|####.........###........########|",
    "|####................t.......####|",
    "|    ........................####|",
    "|    ........................####|",
    "|                ################|",
    "|                            ####|",
    "|          ######            ####|",
  ];
  // ---------------- S14 · Chapel of Gold (altar) ----------------
  S[14] = [
    "|###..........................###|",
    "|###.....................########|",
    "|###...w...............t......###|",
    "|###..........................###|",
    "|###.........#########........###|",
    "|###..........b.....b.........###|",
    "|###..........................###|",
    "|########.....................###|",
    "|###.....................w....###|",
    "|###..........................###|",
    "|###........######............###|",
    "|###..........................###|",
    "|###...t......................###|",
    "|###...................##########|",
    "|###...................##########|",
    "|###...................##########|",
    "|###...................##########|",
    "|###..............###############|",
  ];
  // ---------------- S15 · Aurora Tower ----------------
  S[15] = [
    "|###                          ###|",
    "|###                          ###|",
    "|###        ######            ###|",
    "|###                          ###|",
    "|###                          ###|",
    "|### k                        ###|",
    "|###IIIII                     ###|",
    "|###                          ###|",
    "|###          k               ###|",
    "|###         ###              ###|",
    "|###         ###          k   ###|",
    "|###         ######           ###|",
    "|###         ###                 |",
    "|###         ###     k           |",
    "|###         ###   #####         |",
    "|###         ###                 |",
    "|###         ###                 |",
    "|###         ###                 |",
  ];
  // ---------------- S16 · Aurora Tower (crown of ice) ----------------
  S[16] = [
    "|###                          ###|",
    "|###         #####            ###|",
    "|###                          ###|",
    "|###                          ###|",
    "|### k                        ###|",
    "|###IIIII                     ###|",
    "|###                          ###|",
    "|###            k             ###|",
    "|###         #######          ###|",
    "|###                          ###|",
    "|###                       k  ###|",
    "|                        ########|",
    "|                             ###|",
    "|                             ###|",
    "|                             ###|",
    "|                 ######      ###|",
    "|                             ###|",
    "|                             ###|",
  ];
  // ---------------- S17 · Celestial Summit (monoliths) ----------------
  S[17] = [
    "|                                |",
    "|                                |",
    "|                                |",
    "|        ######                  |",
    "|         ####                   |",
    "|                      k         |",
    "|                    ####        |",
    "|                    ####        |",
    "|###                 ####        |",
    "|###                 ####        |",
    "|###         #####   ####        |",
    "|###          ###    ####        |",
    "|###                 ####        |",
    "|###    k            ####        |",
    "|###  ######         ####        |",
    "|###   ####          ####        |",
    "|###                 ####        |",
    "|###                 ####        |",
  ];
  // ---------------- S18 · Celestial Summit (crown) ----------------
  S[18] = [
    "|                                |",
    "|                C               |",
    "|            GGGGGGGGG           |",
    "|             GGGGGGG            |",
    "|      k        GGG              |",
    "|    ######                      |",
    "|     ####                       |",
    "|                k               |",
    "|              ######            |",
    "|               ####             |",
    "|                                |",
    "|                          k     |",
    "|                        ######  |",
    "|                         ####   |",
    "|                                |",
    "|                ######          |",
    "|                 ####           |",
    "|                                |",
  ];
  
  /* ---------- tile codes ---------- */
  const AIR = 0, SOLID = 1, ICE = 2, SLOPE_R = 3, SLOPE_L = 4, GOLD = 5;
  const CODE = { "#": SOLID, I: ICE, "/": SLOPE_R, "\\": SLOPE_L, G: GOLD };
  const DECOR = "tlwkbvm";

  function buildWorld(screens) {
    const { COLS, ROWS, SROWS, SCREENS, T } = C;
    const tiles = new Uint8Array(COLS * ROWS);
    const back = new Uint8Array(COLS * ROWS);
    const decor = [];
    let start = null, crown = null;
    for (let s = 1; s <= SCREENS; s++) {
      const rows = screens[s];
      if (!rows || rows.length !== SROWS) throw new Error(`screen ${s}: needs ${SROWS} rows, got ${rows && rows.length}`);
      rows.forEach((line, r) => {
        const m = /^\|(.*)\|$/.exec(line);
        if (!m || m[1].length !== COLS) throw new Error(`screen ${s} row ${r}: width ${m ? m[1].length : "?"} (need ${COLS}) -> "${line}"`);
        const gy = (SCREENS - s) * SROWS + r;
        for (let x = 0; x < COLS; x++) {
          const ch = m[1][x], i = gy * COLS + x;
          if (CODE[ch] !== undefined) tiles[i] = CODE[ch];
          else if (ch === ".") back[i] = 1;
          else if (DECOR.includes(ch)) decor.push({ k: ch, tx: x, ty: gy, screen: s });
          else if (ch === "P") start = { x: x * T + (T - C.PW) / 2, y: (gy + 1) * T - C.PH };
          else if (ch === "C") crown = { x: x * T + T / 2, y: gy * T + T / 2 };
        }
      });
    }
    // decor that sits on a backdrop row inherits the backdrop
    for (const d of decor) {
      const i = d.ty * COLS + d.tx;
      if ((d.tx > 0 && back[i - 1]) || (d.tx < COLS - 1 && back[i + 1])) back[i] = 1;
    }
    const code = (tx, ty) => (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS ? -1 : tiles[ty * COLS + tx]);
    return { tiles, back, decor, start, crown, code, COLS, ROWS };
  }

  /* ---------------------------------------------------------
     PHYSICS
     --------------------------------------------------------- */
  const fl = Math.floor, EPS = 1e-6;
  function makePhysics(world) {
    const { T, PW, PH, COLS, ROWS } = C;
    const code = world.code;
    const solidX = (tx, ty, grounded) => {
      if (tx < 0 || tx >= COLS) return true;
      if (ty < 0) return false;
      if (ty >= ROWS) return true;
      const c = code(tx, ty);
      return c === SOLID || c === ICE || c === GOLD || (grounded && (c === SLOPE_R || c === SLOPE_L));
    };
    const solidFeet = (tx, ty) => { if (ty >= ROWS) return true; const c = code(tx, ty); return c === SOLID || c === ICE || c === GOLD; };
    const solidHead = (tx, ty) => { const c = code(tx, ty); return c === SOLID || c === ICE || c === GOLD || c === SLOPE_R || c === SLOPE_L; };

    const chargeRatio = (P) => Math.min(1, Math.max(0, P.charge / C.CHARGE_T));

    function doJump(P, dir, h) {
      const r = chargeRatio(P);
      P.vy = -(C.VMIN + (C.VMAX - C.VMIN) * r);
      P.vx = dir * C.JUMP_VX + (P.onIce ? P.vx * 0.35 : 0);
      if (dir) P.face = dir;
      P.ground = false; P.onIce = false; P.charging = false; P.charge = 0; P.peakY = P.y; P.jumps++;
      h.jump && h.jump(r, P);
    }
    function land(P, ice, h) {
      const fall = P.y - P.peakY;
      P.ground = true; P.onIce = ice; P.vy = 0;
      P.vx = ice ? P.vx * 0.58 : 0;
      if (fall > C.SPLAT_FALL) { P.splat = 0.98; P.vx = ice ? P.vx * 0.4 : 0; P.falls++; h.splat && h.splat(fall, P); }
      else { P.landT = 1; h.land && h.land(fall, ice, P); }
    }
    function bounceX(P, h) {
      if (!P.ground) {
        P.vx = -P.vx * C.BOUNCE; P.face = Math.sign(P.vx) || P.face; P.bumpT = 0.22;
        if (Math.abs(P.vx) > 25) h.bump && h.bump(P, "side");
      } else P.vx = 0;
    }
    function supportAt(P) {
      const fy = P.y + PH, ty = Math.round(fy / T);
      if (Math.abs(fy - ty * T) > 0.6) return null;
      const tx0 = fl(P.x / T), tx1 = fl((P.x + PW - EPS) / T);
      let any = false, ice = true;
      for (let tx = tx0; tx <= tx1; tx++) if (solidFeet(tx, ty)) { any = true; if (code(tx, ty) !== ICE) ice = false; }
      return any ? { ice } : null;
    }

    function step(P, i, dt, h) {
      const dir = (i.right ? 1 : 0) - (i.left ? 1 : 0);
      if (P.splat > 0) P.splat -= dt;
      if (P.landT > 0) P.landT = Math.max(0, P.landT - dt * 5);
      if (P.bumpT > 0) P.bumpT = Math.max(0, P.bumpT - dt);
      if (P.slideCd > 0) P.slideCd -= dt;

      if (P.ground) {
        if (P.splat > 0) {
          if (P.onIce) P.vx *= Math.exp(-2.4 * dt); else P.vx = 0;
          P.charging = false;
        } else if (i.jump) {
          if (!P.charging) { P.charging = true; P.charge = 0; }
          P.charge += dt;
          if (P.onIce) P.vx *= Math.exp(-3.0 * dt); else P.vx = 0;
          if (dir) P.face = dir;
          if (P.charge >= C.CHARGE_T) doJump(P, dir, h);
        } else if (P.charging) {
          doJump(P, dir, h);
        } else if (P.onIce) {
          const target = dir * (C.WALK * 1.18), accel = dir ? 640 : 190;
          if (P.vx < target) P.vx = Math.min(target, P.vx + accel * dt);
          else if (P.vx > target) P.vx = Math.max(target, P.vx - accel * dt);
          if (dir) { P.face = dir; P.walkT += dt * 11; }
        } else {
          P.vx = dir * C.WALK;
          if (dir) { P.face = dir; P.walkT += dt * 10; }
        }
      } else {
        P.vy = Math.min(P.vy + C.G * dt, C.MAXFALL);
        if (h.wind) P.vx += h.wind(P) * dt;
      }

      // ---- X ----
      if (P.vx) {
        P.x += P.vx * dt;
        const ty0 = fl(P.y / T), ty1 = fl((P.y + PH - EPS) / T);
        if (P.vx > 0) {
          const tx = fl((P.x + PW - EPS) / T);
          for (let ty = ty0; ty <= ty1; ty++) if (solidX(tx, ty, P.ground)) { P.x = tx * T - PW; bounceX(P, h); break; }
        } else {
          const tx = fl(P.x / T);
          for (let ty = ty0; ty <= ty1; ty++) if (solidX(tx, ty, P.ground)) { P.x = (tx + 1) * T; bounceX(P, h); break; }
        }
      }

      // ---- Y ----
      if (!P.ground) {
        const prevBottom = P.y + PH;
        P.y += P.vy * dt;
        const tx0 = fl(P.x / T), tx1 = fl((P.x + PW - EPS) / T);
        if (P.vy > 0) {
          const ty = fl((P.y + PH - EPS) / T);
          if (prevBottom <= ty * T + 0.01) {
            let hit = false, ice = true;
            for (let tx = tx0; tx <= tx1; tx++) if (solidFeet(tx, ty)) { hit = true; if (code(tx, ty) !== ICE) ice = false; }
            if (hit) { P.y = ty * T - PH; land(P, ice, h); }
          }
        } else if (P.vy < 0) {
          const ty = fl(P.y / T);
          if (ty >= 0) {
            for (let tx = tx0; tx <= tx1; tx++) if (solidHead(tx, ty)) { P.y = (ty + 1) * T; P.vy = 0; P.bumpT = 0.16; h.bump && h.bump(P, "head"); break; }
          }
        }
        // slopes: sample under the centre of the feet
        if (!P.ground) {
          const cx = P.x + PW / 2, fy = P.y + PH, tx = fl(cx / T);
          for (const ty of [fl((fy - EPS) / T), fl(fy / T)]) {
            const c = code(tx, ty);
            if (c !== SLOPE_R && c !== SLOPE_L) continue;
            const lx = cx - tx * T, top = ty * T, surf = c === SLOPE_R ? top + T - lx : top + lx;
            if (fy > surf) {
              P.y = surf - PH;
              const dS = c === SLOPE_R ? -1 : 1;
              P.vx = dS * Math.max(225, Math.abs(P.vx) * 0.92);
              P.vy = Math.max(150, Math.abs(P.vx));
              P.face = dS; P.sliding = 0.12;
              if (P.slideCd <= 0) { h.slide && h.slide(P); P.slideCd = 0.12; }
              break;
            }
          }
        }
        if (P.y < 0 && P.vy < 0) { P.y = 0; P.vy = 0; }
        if (P.sliding > 0) { P.sliding -= dt; P.peakY = P.y; }
        P.peakY = Math.min(P.peakY, P.y);
      } else {
        const sup = supportAt(P);
        if (!sup) { P.ground = false; P.onIce = false; P.vy = 0; P.peakY = P.y; P.charging = false; }
        else P.onIce = sup.ice;
      }
    }
    return { step, chargeRatio, supportAt, solidFeet };
  }

  function newPlayer(x, y) {
    return { x, y, vx: 0, vy: 0, ground: true, onIce: false, charging: false, charge: 0, face: 1, peakY: y, splat: 0, landT: 0, bumpT: 0, walkT: 0, slideCd: 0, sliding: 0, jumps: 0, falls: 0 };
  }

  const API = { C, BIOMES, DARK, SCREENS_SRC: S, biomeOfScreen, buildWorld, makePhysics, newPlayer, TILE: { AIR, SOLID, ICE, SLOPE_R, SLOPE_L, GOLD } };
  root.JK = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
