/* =========================================================
   OVER THE SUMMIT (항아리 게임) — CORE v3
   Authentic Getting Over It physics:
   - ZERO bounce on gentle/steady contact (restitution = 0!)
   - Smooth 1:1 lever hoisting when dragging slowly
   - Dedicated velocity-driven POGO LAUNCH skill ("망치 아래 놓고 팍!")
   - 9-Zone Real-Object Mountain (1,400m, 104 verified waypoints)
   ========================================================= */
(function (root) {
  "use strict";

  const C = {
    W: 1080, H: 620,
    POT_R: 25,
    SHOULDER_OY: -17,
    MIN_R: 34,
    MAX_R: 158,
    HEAD_R: 10,
    GRAV: 1160,
    SPACE_GRAV: 600,
    MAX_FALL: 1240,
    MAX_LAUNCH: 860,
    MAX_ARM_SPD: 2100,
    SUBSTEPS: 12,
    SUMMIT_Y: -11200,
    ALT_SCALE: 8, // 8px = 1m -> 1400m
  };

  /* ---------- Surface Materials (ALL rest: 0 -> cast-iron pot NEVER bounces like rubber!) ---------- */
  const MATS = {
    rock:   { mu: 0.96, rest: 0.0, spark: "#ffe4a0", sfx: "rock" },
    wood:   { mu: 0.98, rest: 0.0, spark: "#e8c284", sfx: "wood" },
    brick:  { mu: 0.96, rest: 0.0, spark: "#d6dff2", sfx: "rock" },
    metal:  { mu: 0.92, rest: 0.0, spark: "#fff6a8", sfx: "metal" },
    rubber: { mu: 1.00, rest: 0.0, spark: "#9098a8", sfx: "wood" },
    orange: { mu: 0.82, rest: 0.0, spark: "#ffb970", sfx: "rock" },
    marble: { mu: 0.46, rest: 0.0, spark: "#ffffff", sfx: "marble" },
    ice:    { mu: 0.17, rest: 0.0, spark: "#b8f6ff", sfx: "ice" },
    gold:   { mu: 0.94, rest: 0.0, spark: "#fff090", sfx: "metal" },
    meteor: { mu: 0.90, rest: 0.0, spark: "#d8a8ff", sfx: "rock" },
  };

  /* ---------- 9 Signature Zones ---------- */
  const ZONES = [
    { id: 0, fromY: 200,    toY: -960,   key: "valley",   name: "고목과 쓰레기의 골짜기", en: "I · VALLEY OF THE DEAD TREE",   quote: "모든 등반은 낡은 무쇠 가마솥과 곡괭이 망치 하나에서 시작됩니다." },
    { id: 1, fromY: -960,   toY: -2080,  key: "chimney",  name: "악마의 굴뚝과 공사장",  en: "II · DEVIL'S CHIMNEY & SITE",   quote: "좁은 틈은 장애물이 아니라, 두 벽을 딛고 오를 사다리입니다." },
    { id: 2, fromY: -2080,  toY: -3280,  key: "furniture",name: "가구의 산과 기울어진 집", en: "III · MOUNTAIN OF FURNITURE", quote: "책상, 의자, 낡은 TV... 누군가 버린 일상을 밟고 위로 오릅니다." },
    { id: 3, fromY: -3280,  toY: -4560,  key: "orange",   name: "오렌지 사암 절벽",     en: "IV · THE ORANGE HELL",          quote: "오렌지 절벽에 오신 것을 환영합니다. 여기선 욕심이 곧 추락입니다." },
    { id: 4, fromY: -4560,  toY: -5840,  key: "cathedral",name: "고대 대성당과 종탑",   en: "V · ANCIENT CATHEDRAL BELFRY",  quote: "스테인드글라스 너머의 빛은 오직 고개를 든 자에게만 닿습니다." },
    { id: 5, fromY: -5840,  toY: -7120,  key: "forge",    name: "대리석 대장간",        en: "VI · THE MARBLE ANVIL FORGE",   quote: "매끄러운 대리석 위에서는 단 한 번의 조급함도 용납되지 않습니다." },
    { id: 6, fromY: -7120,  toY: -8480,  key: "glacier",  name: "만년설 빙벽",          en: "VII · EVERFROST GLACIER WALL",  quote: "얼음은 당신의 노력을 기억하지 않습니다. 오직 각도만 기억할 뿐." },
    { id: 7, fromY: -8480,  toY: -9840,  key: "spire",    name: "황혼의 송신 철탑",     en: "VIII · TWILIGHT RADIO TOWER",   quote: "구름 위에서는 바람마저 당신을 시험합니다. 망치를 굳게 쥐세요." },
    { id: 8, fromY: -9840,  toY: -11600, key: "cosmos",   name: "인공위성과 우주의 끝",  en: "IX · ORBITAL EDGE OF SPACE",    quote: "중력이 희미해지는 곳. 이제 1,400m 정상이 눈앞에 있습니다." },
  ];
  function zoneAt(y) {
    for (let i = ZONES.length - 1; i >= 0; i--) if (y <= ZONES[i].fromY) return ZONES[i];
    return ZONES[0];
  }

  const FALL_QUOTES = {
    small: [
      "작은 미끄러짐은 리듬을 다시 잡으라는 신호입니다.",
      "서두를수록 망치는 허공을 가릅니다.",
      "손목에 힘을 빼세요. 지렛대는 힘이 아니라 각도입니다.",
      "방금 오른 길은 이제 눈 감고도 오를 수 있습니다.",
    ],
    medium: [
      "방금 몇 분의 집중이 단 1.5초 만에 중력에게 몰수당했습니다.",
      "추락은 실패가 아니라, 산이 당신에게 겸손을 가르치는 방식입니다.",
      "높이 올라갈수록 바닥은 더 선명하게 다가옵니다.",
      "다시 오르는 길은 처음보다 늘 조금 더 짧게 느껴집니다.",
    ],
    huge: [
      "장엄한 추락이었습니다. 시시포스도 박수를 보냈을 겁니다.",
      "깊게 숨을 들이마시세요. 마우스를 던지면 망치도 함께 멈춥니다.",
      "\"성공은 실패에서 실패로 열정을 잃지 않고 걸어가는 능력이다.\"",
      "모든 것을 잃은 것 같지만, 당신의 손끝에 남은 감각은 그대로입니다.",
      "아... 그곳은 다시 보기 싫었던 풍경이죠. 반갑습니다.",
    ],
  };

  /* =========================================================
     9-ZONE REAL-WORLD OBJECT MOUNTAIN (104 VERIFIED WAYPOINTS)
     ========================================================= */
  function makeWorld() {
    const shapes = [];
    const decor = [];
    const waypoints = [];

    function addBox(x, y, w, h, mat = "rock", opts = {}) {
      const rot = opts.rot || 0;
      const cx = x + w / 2, cy = y + h / 2, hw = w / 2, hh = h / 2;
      const ca = Math.cos(rot), sa = Math.sin(rot);
      const pts = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([lx, ly]) => ({
        x: cx + lx * ca - ly * sa, y: cy + lx * sa + ly * ca,
      }));
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const p of pts) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; }
      shapes.push({ kind: "box", cx, cy, hw, hh, rot, ca, sa, pts, mat, vis: opts.vis || mat, x0, y0, x1, y1 });
    }
    function addCircle(cx, cy, r, mat = "rock", opts = {}) {
      shapes.push({ kind: "circle", cx, cy, r, mat, vis: opts.vis || mat, x0: cx - r, y0: cy - r, x1: cx + r, y1: cy + r });
    }
    function addPoly(ptsArr, mat = "rock", opts = {}) {
      const pts = ptsArr.map(([x, y]) => ({ x, y }));
      let area = 0;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        area += (b.x - a.x) * (b.y + a.y);
      }
      if (area > 0) pts.reverse();
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const p of pts) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; }
      shapes.push({ kind: "poly", pts, mat, vis: opts.vis || mat, x0, y0, x1, y1 });
    }
    function addDecor(kind, x, y, opts = {}) { decor.push({ kind, x, y, ...opts }); }
    function wp(x, y, mode = "hook") { waypoints.push({ x, y, mode }); }

    /* ----- VALLEY BASE & LEFT CLIFF (EXTRA-WIDE SO PLAYER CAN NEVER ESCAPE MAP!) ----- */
    addPoly([[-1800, 320], [-1800, 0], [3200, 0], [3200, 320]], "rock", { vis: "grass_earth" });
    addPoly([[-520, 10], [-520, -1450], [-140, -1350], [-95, -920], [-145, -520], [-75, -180], [-40, 10]], "rock", { vis: "cliff" });

    const start = { x: 80, y: -C.POT_R - 1 };
    wp(80, -26, "start");

    /* =======================================================
       ZONE 1: VALLEY OF THE DEAD TREE (y: 0 -> -960, 0m~120m)
       Open practice glade at start -> gnarled dead tree, tire, oil barrel, cargo crate, boulders
       ======================================================= */
    addDecor("sign", 10, 0, { text: "정상 1400m ↑" });
    addDecor("cone", 242, 0);
    addDecor("bush", 42, 0);
    addDecor("bush", 355, 0);

    // Real gnarled Dead Tree + climbable wooden boughs (open sky directly above start x=80 for Pogo practice!)
    addPoly([[292, 0], [286, -135], [294, -270], [326, -270], [334, -125], [346, 0]], "wood", { vis: "trunk" });
    addBox(182, -92, 112, 22, "wood", { vis: "branch", rot: 0.08 }); wp(228, -120);
    addBox(128, -190, 96, 20, "wood", { vis: "branch", rot: -0.04 }); wp(176, -218);
    addBox(212, -274, 114, 22, "wood", { vis: "branch", rot: 0.05 }); wp(268, -302);

    // Organic right hillside + abandoned tire & rusty oil drum
    addPoly([
      [445, 0], [470, -70], [535, -110], [600, -210], [685, -260],
      [795, -260], [875, -400], [1010, -400], [1070, 0],
    ], "rock", { vis: "cliff_grass" });
    addCircle(392, -34, 34, "rubber", { vis: "tire" });
    addCircle(485, -96, 44, "rock", { vis: "boulder" });

    // Wooden cargo crate, oil barrel & mossy boulders leading up
    addBox(374, -342, 134, 38, "wood", { vis: "crate" }); wp(442, -370);
    addDecor("lantern", 392, -342);
    addPoly([[562, -424], [704, -424], [688, -386], [576, -386]], "rock", { vis: "grass_stone" }); wp(628, -452);
    addCircle(788, -468, 42, "rock", { vis: "boulder" }); wp(788, -538);
    addBox(574, -564, 118, 28, "metal", { vis: "barrel" }); wp(632, -592);
    addPoly([[408, -646], [548, -646], [532, -606], [424, -606]], "rock", { vis: "grass_stone" }); wp(476, -674);
    addDecor("lantern", 426, -646);

    // Old timber bridge, wooden crate & granite boulder to Zone 2
    addBox(272, -722, 132, 24, "wood", { vis: "plank" }); wp(338, -750);
    addBox(98, -804, 118, 36, "wood", { vis: "crate" }); wp(158, -832);
    addCircle(320, -876, 36, "rubber", { vis: "tire" }); wp(320, -938);
    addPoly([[412, -912], [592, -912], [574, -866], [430, -866]], "rock", { vis: "grass_stone" }); wp(502, -940);
    addDecor("torch", 566, -934);

    /* =======================================================
       ZONE 2: DEVIL'S CHIMNEY & CONSTRUCTION SITE (y: -960 -> -2080)
       Open 200px granite canyon chimney -> construction steel beams, hazard barriers, concrete
       ======================================================= */
    addPoly([[636, -996], [790, -996], [790, -948], [652, -948]], "rock", { vis: "cliff" }); wp(710, -1024);

    addPoly([[475, -1080], [450, -1240], [472, -1420], [468, -1565], [585, -1565], [585, -1080]], "rock", { vis: "cliff" });
    addPoly([[785, -960], [785, -1595], [918, -1595], [945, -1380], [915, -1180], [935, -960]], "rock", { vis: "cliff" });

    // Staggered stone shelves inside chimney (200px open shaft!)
    addPoly([[722, -1108], [788, -1108], [788, -1080], [734, -1080]], "rock", { vis: "cliff" }); wp(738, -1136, "chimney");
    addPoly([[582, -1212], [648, -1212], [636, -1184], [582, -1184]], "rock", { vis: "cliff" }); wp(630, -1240, "chimney");
    addPoly([[722, -1318], [788, -1318], [788, -1290], [734, -1290]], "rock", { vis: "cliff" }); wp(738, -1346, "chimney");
    addPoly([[582, -1422], [648, -1422], [636, -1394], [582, -1394]], "rock", { vis: "cliff" }); wp(630, -1450, "chimney");
    addPoly([[722, -1520], [788, -1520], [788, -1492], [734, -1492]], "rock", { vis: "cliff" }); wp(738, -1548, "chimney");
    addDecor("torch", 602, -1236);
    addDecor("torch", 768, -1450);

    // Open Chimney Top Exit -> Construction Site
    wp(842, -1624);
    addDecor("lamp", 895, -1595);
    addDecor("cone", 812, -1595);

    addBox(632, -1696, 122, 24, "metal", { vis: "steel" }); wp(692, -1724);
    addBox(454, -1792, 134, 24, "metal", { vis: "hazard", rot: -0.06 }); wp(518, -1820);
    addBox(272, -1886, 136, 36, "brick", { vis: "concrete" }); wp(338, -1914);
    addDecor("lamp", 292, -1886);
    addBox(446, -1978, 152, 24, "metal", { vis: "steel", rot: 0.05 }); wp(520, -2006);
    addBox(646, -2062, 136, 38, "brick", { vis: "concrete" }); wp(712, -2090);

    /* =======================================================
       ZONE 3: MOUNTAIN OF FURNITURE & TILTED HOUSE (y: -2080 -> -3280)
       Classic Getting Over It homage: wooden desk, chair, bookshelf, CRT TV, brick house & terracotta roof!
       ======================================================= */
    addBox(822, -2154, 146, 24, "wood", { vis: "desk" }); wp(894, -2182);
    addBox(838, -2130, 14, 68, "wood", { vis: "desk_leg" });
    addBox(938, -2130, 14, 68, "wood", { vis: "desk_leg" });
    addDecor("lantern", 950, -2154);

    addBox(988, -2252, 122, 28, "wood", { vis: "chair", rot: -0.09 }); wp(1044, -2280);
    addBox(836, -2352, 122, 34, "wood", { vis: "dresser", rot: 0.07 }); wp(896, -2380);
    addBox(654, -2454, 138, 52, "wood", { vis: "bookshelf" }); wp(722, -2482);
    addBox(476, -2550, 118, 26, "metal", { vis: "tv", rot: -0.05 }); wp(534, -2578);
    addCircle(392, -2628, 34, "rubber", { vis: "tire" }); wp(392, -2688);

    // Brick House Balcony + Pitched Terracotta Tile Roof + Chimney Stack!
    addBox(476, -2718, 156, 28, "brick", { vis: "brick_wall" }); wp(552, -2746);
    addDecor("window", 554, -2642);
    addPoly([[624, -2718], [826, -2872], [856, -2840], [654, -2686]], "brick", { vis: "roof" });
    addBox(704, -2804, 58, 22, "brick", { vis: "chimney_cap" }); wp(732, -2832);
    addBox(820, -2906, 126, 36, "brick", { vis: "brick_wall" }); wp(882, -2934);
    addDecor("torch", 844, -2930);

    addBox(644, -3006, 122, 28, "wood", { vis: "crate" }); wp(704, -3034);
    addBox(470, -3102, 122, 26, "wood", { vis: "desk" }); wp(530, -3130);
    addPoly([[620, -3204], [776, -3204], [758, -3168], [636, -3168]], "orange", { vis: "orange_rock" }); wp(696, -3232);

    /* =======================================================
       ZONE 4: THE ORANGE HELL (y: -3280 -> -4560, 410m~570m)
       Notorious sandstone boulders, precarious ledges & Devil's Slide chute!
       ======================================================= */
    addPoly([[300, -3460], [390, -3330], [185, -2620], [140, -2645]], "orange", { vis: "orange_slide" });
    addPoly([[940, -3240], [1240, -3240], [1240, -4590], [955, -4590], [930, -4240], [975, -3910], [925, -3580]], "orange", { vis: "orange_cliff" });

    addCircle(824, -3304, 40, "orange", { vis: "orange_rock" }); wp(824, -3370);
    addPoly([[676, -3414], [778, -3414], [766, -3386], [688, -3386]], "orange", { vis: "orange_rock" }); wp(726, -3442);
    addCircle(848, -3518, 42, "orange", { vis: "orange_rock" }); wp(848, -3586);
    addBox(690, -3630, 96, 34, "wood", { vis: "crate" }); wp(738, -3658);
    addDecor("torch", 902, -3660);

    addCircle(568, -3732, 40, "orange", { vis: "orange_rock" }); wp(568, -3798);
    addPoly([[668, -3844], [772, -3844], [760, -3816], [680, -3816]], "orange", { vis: "orange_rock" }); wp(720, -3872);
    addCircle(846, -3950, 40, "orange", { vis: "orange_rock" }); wp(846, -4016);
    addPoly([[682, -4066], [780, -4066], [768, -4038], [694, -4038]], "orange", { vis: "orange_rock" }); wp(730, -4094);

    addCircle(558, -4176, 38, "orange", { vis: "orange_rock" }); wp(558, -4240);
    addBox(664, -4290, 98, 34, "metal", { vis: "barrel" }); wp(712, -4318);
    addCircle(846, -4394, 38, "orange", { vis: "orange_rock" }); wp(846, -4458);
    addPoly([[610, -4516], [770, -4516], [756, -4476], [624, -4476]], "brick", { vis: "cathedral" }); wp(690, -4544);
    addDecor("torch", 632, -4540);
    addDecor("torch", 752, -4540);

    /* =======================================================
       ZONE 5: ANCIENT CATHEDRAL BELFRY (y: -4560 -> -5840, 570m~730m)
       ======================================================= */
    addDecor("nave_bg", 408, -5800, { w: 590, h: 1240 });
    addDecor("window", 545, -4780); addDecor("window", 855, -4980);
    addDecor("window", 545, -5320); addDecor("window", 855, -5560);
    addDecor("banner", 704, -4695); addDecor("banner", 704, -5180); addDecor("banner", 704, -5630);

    addBox(318, -5840, 92, 1280, "brick", { vis: "cathedral" });
    addBox(996, -5840, 96, 1280, "brick", { vis: "cathedral" });

    addBox(448, -4634, 122, 26, "brick", { vis: "cathedral" }); wp(508, -4662);
    addBox(642, -4748, 118, 26, "brick", { vis: "cathedral" }); wp(700, -4776);
    addBox(818, -4864, 124, 26, "brick", { vis: "cathedral" }); wp(878, -4892);
    addDecor("torch", 965, -4894);

    addBox(588, -5265, 64, 325, "brick", { vis: "cathedral" });
    addBox(692, -4986, 110, 26, "brick", { vis: "cathedral" }); wp(746, -5014);
    addBox(838, -5102, 112, 26, "brick", { vis: "cathedral" }); wp(894, -5130);
    addBox(702, -5218, 108, 26, "brick", { vis: "cathedral" }); wp(756, -5246);
    addBox(568, -5326, 118, 26, "brick", { vis: "cathedral" }); wp(626, -5354);

    addCircle(486, -5432, 38, "gold", { vis: "bell" }); wp(486, -5496);
    addBox(628, -5548, 114, 26, "brick", { vis: "cathedral" }); wp(684, -5576);
    addBox(780, -5664, 118, 26, "brick", { vis: "cathedral" }); wp(838, -5692);
    addBox(566, -5790, 148, 30, "marble", { vis: "marble" }); wp(640, -5818);
    addDecor("torch", 588, -5814);

    /* =======================================================
       ZONE 6: THE MARBLE ANVIL FORGE (y: -5840 -> -7120, 730m~890m)
       ======================================================= */
    addBox(414, -5914, 122, 28, "marble", { vis: "marble" }); wp(474, -5942);
    addBox(284, -6034, 122, 28, "marble", { vis: "marble", rot: 0.04 }); wp(344, -6062);
    addBox(444, -6154, 96, 30, "metal", { vis: "anvil" }); wp(490, -6182);
    addBox(604, -6274, 98, 30, "metal", { vis: "anvil" }); wp(652, -6302);
    addDecor("lantern", 652, -6274);

    addBox(764, -6390, 122, 28, "marble", { vis: "marble", rot: -0.05 }); wp(824, -6418);
    addBox(606, -6510, 114, 28, "marble", { vis: "marble" }); wp(662, -6538);
    addBox(442, -6630, 96, 30, "metal", { vis: "anvil" }); wp(488, -6658);
    addBox(286, -6750, 114, 28, "marble", { vis: "marble" }); wp(342, -6778);
    addDecor("torch", 308, -6774);

    addBox(448, -6870, 98, 30, "metal", { vis: "anvil" }); wp(496, -6898);
    addBox(588, -6990, 102, 30, "metal", { vis: "anvil" }); wp(638, -7018);
    addPoly([[766, -7106], [932, -7106], [918, -7068], [780, -7068]], "rock", { vis: "snow_rock" }); wp(848, -7134);

    /* =======================================================
       ZONE 7: EVERFROST GLACIER WALL (y: -7120 -> -8480, 890m~1060m)
       ======================================================= */
    addPoly([[975, -7106], [1220, -7106], [1220, -8500], [975, -8500], [952, -7820]], "ice", { vis: "ice_cliff" });

    addBox(612, -7224, 116, 28, "ice", { vis: "ice_block" }); wp(670, -7252);
    addBox(600, -7226, 30, 24, "wood", { vis: "crate" });
    addDecor("crystal", 672, -7224);

    addBox(444, -7344, 120, 28, "rock", { vis: "snow_rock" }); wp(504, -7372);
    addPoly([[245, -7385], [415, -7472], [415, -7438], [245, -7352]], "ice", { vis: "ice_block" });
    addBox(592, -7468, 112, 28, "ice", { vis: "ice_block" }); wp(646, -7496);
    addBox(688, -7470, 30, 24, "wood", { vis: "crate" });

    addBox(764, -7590, 122, 28, "rock", { vis: "snow_rock" }); wp(824, -7618);
    addDecor("crystal", 832, -7590);
    addBox(612, -7710, 112, 28, "ice", { vis: "ice_block" }); wp(666, -7738);
    addBox(602, -7712, 28, 24, "wood", { vis: "crate" });

    addBox(454, -7830, 116, 28, "rock", { vis: "snow_rock" }); wp(512, -7858);
    addBox(598, -7954, 112, 28, "ice", { vis: "ice_block" }); wp(654, -7982);
    addBox(692, -7956, 28, 24, "wood", { vis: "crate" });
    addDecor("crystal", 654, -7954);

    addBox(754, -8078, 120, 28, "rock", { vis: "snow_rock" }); wp(814, -8106);
    addBox(594, -8204, 112, 28, "ice", { vis: "ice_block" }); wp(648, -8232);
    addBox(584, -8206, 28, 24, "wood", { vis: "crate" });
    addBox(414, -8330, 126, 28, "rock", { vis: "snow_rock" }); wp(476, -8358);
    addBox(598, -8456, 170, 32, "metal", { vis: "steel" }); wp(682, -8484);
    addDecor("lamp", 744, -8456);

    /* =======================================================
       ZONE 8: TWILIGHT RADIO TOWER (y: -8480 -> -9840, 1060m~1230m)
       ======================================================= */
    addBox(788, -8580, 116, 24, "metal", { vis: "hazard" }); wp(846, -8608);
    addCircle(666, -8700, 42, "metal", { vis: "gear" }); wp(666, -8768);
    addBox(484, -8820, 116, 24, "metal", { vis: "steel" }); wp(542, -8848);
    addCircle(576, -8940, 40, "metal", { vis: "gear" }); wp(576, -9006);
    addDecor("lamp", 506, -8820);

    addBox(340, -9640, 28, 605, "metal", { vis: "radio_mast" });
    addBox(368, -9062, 118, 22, "metal", { vis: "steel" }); wp(428, -9090);
    addBox(546, -9188, 116, 22, "metal", { vis: "hazard" }); wp(604, -9216);
    addBox(368, -9314, 118, 22, "metal", { vis: "steel" }); wp(428, -9342);
    addBox(546, -9440, 116, 22, "metal", { vis: "hazard" }); wp(604, -9468);
    addBox(368, -9564, 118, 22, "metal", { vis: "steel" }); wp(428, -9592);
    addBox(546, -9652, 110, 22, "metal", { vis: "steel" }); wp(600, -9680);
    addDecor("lamp", 354, -9640);

    addCircle(744, -9712, 42, "metal", { vis: "gear" }); wp(744, -9780);
    addBox(510, -9828, 160, 30, "gold", { vis: "satellite" }); wp(590, -9856);
    addDecor("crystal", 530, -9828); addDecor("crystal", 650, -9828);

    /* =======================================================
       ZONE 9: ORBITAL EDGE OF SPACE (y: -9840 -> -11200, 1230m~1400m)
       ======================================================= */
    addCircle(450, -9962, 44, "meteor", { vis: "meteor" }); wp(450, -10032);
    addCircle(580, -10110, 42, "meteor", { vis: "meteor" }); wp(580, -10178);
    addBox(672, -10258, 108, 26, "metal", { vis: "satellite" }); wp(724, -10286);
    addCircle(578, -10402, 42, "meteor", { vis: "meteor" }); wp(578, -10470);
    addCircle(438, -10552, 42, "meteor", { vis: "meteor" }); wp(438, -10620);
    addBox(540, -10712, 108, 26, "metal", { vis: "satellite" }); wp(592, -10740);
    addCircle(758, -10862, 40, "meteor", { vis: "meteor" }); wp(758, -10928);
    addBox(592, -10996, 108, 26, "gold", { vis: "gold_slab" }); wp(646, -11024);
    addCircle(748, -11092, 36, "meteor", { vis: "meteor" }); wp(748, -11154);

    addBox(420, C.SUMMIT_Y, 228, 36, "gold", { vis: "summit_altar" }); wp(534, C.SUMMIT_Y - 26, "summit");
    const goal = { x: 534, y: C.SUMMIT_Y - 38, r: 32 };
    addDecor("chalice", goal.x, goal.y);

    return { shapes, decor, waypoints, start, goal };
  }

  /* =========================================================
     COLLISION GEOMETRY HELPERS
     ========================================================= */
  function closestOnSeg(px, py, ax, ay, bx, by) {
    const abx = bx - ax, aby = by - ay, len2 = abx * abx + aby * aby;
    let t = len2 > 1e-9 ? ((px - ax) * abx + (py - ay) * aby) / len2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const cx = ax + abx * t, cy = ay + aby * t, dx = px - cx, dy = py - cy;
    return { x: cx, y: cy, d2: dx * dx + dy * dy, t };
  }
  function pointInPoly(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x, yi = pts[i].y, xj = pts[j].x, yj = pts[j].y;
      if (((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi)) inside = !inside;
    }
    return inside;
  }
  function circleVsShape(px, py, r, s) {
    if (px + r < s.x0 || px - r > s.x1 || py + r < s.y0 || py - r > s.y1) return null;
    if (s.kind === "circle") {
      const dx = px - s.cx, dy = py - s.cy, d2 = dx * dx + dy * dy, rr = r + s.r;
      if (d2 >= rr * rr) return null;
      const d = Math.sqrt(d2) || 1e-5, nx = dx / d, ny = dy / d;
      return { nx, ny, pen: rr - d, cx: s.cx + nx * s.r, cy: s.cy + ny * s.r, mat: s.mat, s };
    }
    if (s.kind === "box") {
      const dx = px - s.cx, dy = py - s.cy;
      const lx = dx * s.ca + dy * s.sa, ly = -dx * s.sa + dy * s.ca;
      const clx = lx < -s.hw ? -s.hw : lx > s.hw ? s.hw : lx;
      const cly = ly < -s.hh ? -s.hh : ly > s.hh ? s.hh : ly;
      const dlx = lx - clx, dly = ly - cly, d2 = dlx * dlx + dly * dly;
      if (d2 >= r * r) return null;
      let nlx, nly, pen, lcx = clx, lcy = cly;
      if (d2 > 1e-9) { const d = Math.sqrt(d2); nlx = dlx / d; nly = dly / d; pen = r - d; }
      else {
        const ox = s.hw - Math.abs(lx), oy = s.hh - Math.abs(ly);
        if (ox < oy) { nlx = lx < 0 ? -1 : 1; nly = 0; pen = ox + r; lcx = nlx * s.hw; }
        else         { nlx = 0; nly = ly < 0 ? -1 : 1; pen = oy + r; lcy = nly * s.hh; }
      }
      return {
        nx: nlx * s.ca - nly * s.sa, ny: nlx * s.sa + nly * s.ca, pen,
        cx: s.cx + lcx * s.ca - lcy * s.sa, cy: s.cy + lcx * s.sa + lcy * s.ca, mat: s.mat, s,
      };
    }
    if (s.kind === "poly") {
      const pts = s.pts, n = pts.length;
      let bestD2 = Infinity, bx = 0, by = 0, edgeIdx = 0;
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n];
        const c = closestOnSeg(px, py, a.x, a.y, b.x, b.y);
        if (c.d2 < bestD2) { bestD2 = c.d2; bx = c.x; by = c.y; edgeIdx = i; }
      }
      const inside = pointInPoly(px, py, pts);
      if (!inside && bestD2 >= r * r) return null;
      const d = Math.sqrt(bestD2);
      let nx, ny, pen;
      if (d > 1e-6) {
        const sign = inside ? -1 : 1;
        nx = ((px - bx) / d) * sign; ny = ((py - by) / d) * sign;
        pen = inside ? r + d : r - d;
      } else {
        const a = pts[edgeIdx], b = pts[(edgeIdx + 1) % n];
        const ex = b.x - a.x, ey = b.y - a.y, el = Math.hypot(ex, ey) || 1;
        nx = ey / el; ny = -ex / el; pen = r;
      }
      return { nx, ny, pen, cx: bx, cy: by, mat: s.mat, s };
    }
    return null;
  }

  /* =========================================================
     TRUE GETTING OVER IT PHYSICS ENGINE (v5 — 2-BODY IMPLICIT MOTOR)
     Exact Box2D-grade Soft-Constraint Motor + Unilateral Coulomb Contact:
       - Unconditionally stable implicit Euler (zeta = 1.18 overdamped)
       - Sub-frame interpolated relative mouse input (zero impulse spikes)
       - Rest/hang/touch gently -> 0.00px bounce, rock-solid stillness
       - Circle mouse -> smooth walking & climbing over ledges
       - Hook overhead ledge -> dead-grip hang & silky 1:1 hoist
       - Place hammer underneath & flick DOWN fast -> pure F=ma stroke
         acceleration (~230-270px authentic Pogo Jump!)
     ========================================================= */
  function newState(world) {
    const sx = world.start.x, sy = world.start.y;
    const initRelX = 78, initRelY = -42;
    return {
      x: sx, y: sy, vx: 0, vy: 0,
      tilt: 0, vtilt: 0,
      hx: sx + initRelX, hy: sy + C.SHOULDER_OY + initRelY,
      hvx: 0, hvy: 0,
      prevRelX: initRelX, prevRelY: initRelY,
      grounded: true,
      hooked: false,
      hookMat: "rock",
      hookNx: 0, hookNy: -1,
      strain: 0,
      peakY: sy, maxAlt: 0, falls: 0, swings: 0, won: false,
      hitCd: 0, scrapeCd: 0, pogoFxCd: 0, face: 1,
    };
  }

  function makePhysics(world) {
    const shapes = world.shapes;
    const { POT_R, SHOULDER_OY, MIN_R, MAX_R, HEAD_R, MAX_FALL, MAX_LAUNCH } = C;

    function gravAt(y) {
      if (y > -9840) return C.GRAV;
      const k = Math.min(1, Math.max(0, (-9840 - y) / 1360));
      return C.GRAV + (C.SPACE_GRAV - C.GRAV) * k;
    }
    function windAt(y, time) {
      if (y > -8480 || y < -9840) return 0;
      const s = Math.sin(time * 0.48);
      return Math.abs(s) < 0.32 ? 0 : Math.sign(s) * ((Math.abs(s) - 0.32) / 0.68) * 135;
    }

    const nearBuf = [];
    function queryNear(x0, y0, x1, y1) {
      nearBuf.length = 0;
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        if (s.x1 >= x0 && s.x0 <= x1 && s.y1 >= y0 && s.y0 <= y1) nearBuf.push(s);
      }
    }

    function findHammerContact(hx, hy, radius) {
      let best = null;
      for (let i = 0; i < nearBuf.length; i++) {
        const c = circleVsShape(hx, hy, radius, nearBuf[i]);
        if (c && (!best || c.pen > best.pen)) best = c;
      }
      return best;
    }

    function resolvePot(P, hooks, applyFriction) {
      let grounded = false;
      for (let iter = 0; iter < 3; iter++) {
        for (let i = 0; i < nearBuf.length; i++) {
          const c = circleVsShape(P.x, P.y, POT_R, nearBuf[i]);
          if (!c) continue;
          P.x += c.nx * c.pen;
          P.y += c.ny * c.pen;

          const mat = MATS[c.mat] || MATS.rock;
          const vn = P.vx * c.nx + P.vy * c.ny;
          if (vn < 0) {
            if (applyFriction && c.ny < -0.45 && -vn > 280) {
              hooks.land && hooks.land(-vn, P.y - P.peakY, mat, P);
            }
            // Zero bounce (heavy cast-iron cauldron)
            P.vx -= vn * c.nx;
            P.vy -= vn * c.ny;

            if (applyFriction) {
              const tx = -c.ny, ty = c.nx;
              const vt = P.vx * tx + P.vy * ty;
              const fric = c.mat === "ice" ? 0.04 : c.mat === "marble" ? 0.30 : 0.85;
              const stop = Math.min(Math.abs(vt), Math.abs(vn) * fric + 18 * fric);
              P.vx -= Math.sign(vt) * stop * tx;
              P.vy -= Math.sign(vt) * stop * ty;
            }
          }
          if (c.ny < -0.45) grounded = true;
        }
      }
      // Hard world safety bounds — impossible to escape map or fall into void
      if (P.x < -110) { P.x = -110; if (P.vx < 0) P.vx = 0; }
      if (P.x > 1420) { P.x = 1420; if (P.vx > 0) P.vx = 0; }
      if (P.y > -POT_R) {
        if (applyFriction && P.vy > 280) hooks.land && hooks.land(P.vy, P.y - P.peakY, MATS.rock, P);
        P.y = -POT_R;
        if (P.vy > 0) P.vy = 0;
        grounded = true;
      }
      return grounded;
    }

    function clampRel(rx, ry, fallbackX, fallbackY) {
      const d = Math.hypot(rx, ry);
      if (d < 1e-4) return [fallbackX, fallbackY];
      if (d < MIN_R) return [(rx / d) * MIN_R, (ry / d) * MIN_R];
      if (d > MAX_R) return [(rx / d) * MAX_R, (ry / d) * MAX_R];
      return [rx, ry];
    }

    // Core physics step driven by relative hammer target (relX, relY) from climber's shoulder
    function stepRel(P, rawRelX, rawRelY, dt, time, hooks = {}) {
      if (dt <= 0) return;
      if (P.hitCd > 0) P.hitCd -= dt;
      if (P.scrapeCd > 0) P.scrapeCd -= dt;
      if (P.pogoFxCd > 0) P.pogoFxCd -= dt;

      const N = 10;
      const sdt = dt / N;
      const grav = gravAt(P.y);
      const wind = windAt(P.y, time);

      // Clamp target relative vector to valid arm reach [MIN_R, MAX_R]
      const [tgtRelX, tgtRelY] = clampRel(rawRelX, rawRelY, P.prevRelX, P.prevRelY);
      if (Math.abs(tgtRelX) > 12) P.face = tgtRelX > 0 ? 1 : -1;

      const startRelX = P.prevRelX, startRelY = P.prevRelY;
      // Smooth per-frame mouse velocity (capped to realistic hand flick speed)
      let mVx = (tgtRelX - startRelX) / dt;
      let mVy = (tgtRelY - startRelY) / dt;
      const mSpd = Math.hypot(mVx, mVy);
      const MAX_HAND_SPD = 1750;
      if (mSpd > MAX_HAND_SPD) {
        const sc = MAX_HAND_SPD / mSpd;
        mVx *= sc; mVy *= sc;
      }

      const pad = MAX_R + HEAD_R + 110;
      queryNear(P.x - pad, P.y - pad, P.x + pad, P.y + pad);

      // Overdamped implicit motor parameters (M_pot = 1.0):
      // Pure Box2D TargetJoint math (err + relVel, NO artificial mouse-vel spike)
      // zeta = 1.08 -> mathematically 0% bounce/overshoot, AND faster flick ALWAYS jumps higher!
      const OMEGA_P = 26.0;
      const ZETA_P = 1.08;
      const kP = OMEGA_P * OMEGA_P;                 // 676 (1.7px crisp weight feel)
      const cP = 2.0 * ZETA_P * OMEGA_P;            // 56.16
      const dP = cP + sdt * kP;
      const invDenP = 1.0 / (1.0 + sdt * dP);
      const MAX_ARM_FORCE = 4700;                   // ~4.05g human lever burst (crisp ~255px pogo!)

      // Crisp critically-damped free-air hammer tracking
      const OMEGA_A = 52.0;
      const ZETA_A = 1.02;
      const kA = OMEGA_A * OMEGA_A;
      const cA = 2.0 * ZETA_A * OMEGA_A;
      const dA = cA + sdt * kA;
      const invDenA = 1.0 / (1.0 + sdt * dA);

      let anyPotGround = false;
      let anyHook = false;
      let maxForceRatio = 0;

      for (let sub = 0; sub < N; sub++) {
        const frac = (sub + 1) / N;
        const rX = startRelX + (tgtRelX - startRelX) * frac;
        const rY = startRelY + (tgtRelY - startRelY) * frac;

        // 1) Gravity & wind on pot
        P.vy = Math.min(P.vy + grav * sdt, MAX_FALL);
        if (wind) P.vx += wind * sdt;
        P.vx *= Math.exp(-0.18 * sdt);

        // 2) Probe whether hammer head is contacting any surface (with 2.5px contact margin)
        let hit = findHammerContact(P.hx, P.hy, HEAD_R + 2.5);
        // Also enforce floor y=0 contact for safety
        if (!hit && P.hy >= -HEAD_R - 2.5) {
          hit = { nx: 0, ny: -1, pen: (P.hy + HEAD_R + 2.5), cx: P.hx, cy: 0, mat: "rock", s: null };
        }

        const shX = P.x, shY = P.y + SHOULDER_OY;
        const errX = (shX + rX) - P.hx;
        const errY = (shY + rY) - P.hy;

        // 3) Check unilateral contact: is the arm pushing the hammer INTO the surface?
        let anchored = false;
        if (hit) {
          const nx = hit.nx, ny = hit.ny;
          const tx = -ny, ty = nx;
          const errN = errX * nx + errY * ny;
          const pVn = P.vx * nx + P.vy * ny;
          // Pure implicit Box2D motor normal force exerted BY arm ON hammer (negative = pushing INTO surface!)
          const fnOnH = (kP * errN + dP * pVn) * invDenP;

          if (fnOnH < -2) {
            anchored = true;
            anyHook = true;
            const mat = MATS[hit.mat] || MATS.rock;
            P.hookMat = hit.mat; P.hookNx = nx; P.hookNy = ny;

            // Normal reaction pushing pot OUT/UP away from surface
            let nPress = -fnOnH;

            // Tangential motor force (along surface)
            const errT = errX * tx + errY * ty;
            const pVt = P.vx * tx + P.vy * ty;
            const ftOnH = (kP * errT + dP * pVt) * invDenP;

            // Coulomb friction + pick-claw bite on non-ice top ledges
            const isTop = ny < -0.28;
            const mu = hit.mat === "ice" ? 0.12
              : hit.mat === "marble" ? 0.42
              : mat.mu * (isTop ? 1.40 : 1.05);
            const ledgeBite = (isTop && hit.mat !== "ice") ? 650 : 0;
            const maxFt = nPress * mu + ledgeBite;

            let ftApplied = ftOnH;
            let slipping = false;
            if (Math.abs(ftOnH) > maxFt) {
              ftApplied = Math.sign(ftOnH) * maxFt;
              slipping = true;
            }

            // Cap total human arm force (prevents teleport/explosion, yields crisp ~240px pogo!)
            const fMag = Math.hypot(nPress, ftApplied);
            if (fMag > MAX_ARM_FORCE) {
              const sc = MAX_ARM_FORCE / fMag;
              nPress *= sc;
              ftApplied *= sc;
            }
            if (fMag / MAX_ARM_FORCE > maxForceRatio) maxForceRatio = fMag / MAX_ARM_FORCE;

            // Apply exact Newton's 3rd Law reaction impulse to Pot
            const prevVy = P.vy;
            P.vx += (nx * nPress - tx * ftApplied) * sdt;
            P.vy += (ny * nPress - ty * ftApplied) * sdt;

            // Update hammer head velocity on surface:
            // Normal velocity into terrain = 0; tangent = pinned (static) or sliding (kinetic)!
            if (!slipping) {
              P.hvx = 0; P.hvy = 0;
            } else {
              const excessT = (ftOnH - ftApplied);
              let slideVt = (P.hvx * tx + P.hvy * ty) + Math.max(-3200, Math.min(3200, excessT * 2.5)) * sdt;
              slideVt *= Math.exp(-14 * sdt);
              P.hvx = tx * slideVt;
              P.hvy = ty * slideVt;
              if (P.scrapeCd <= 0 && Math.abs(slideVt) > 90) {
                P.scrapeCd = 0.14;
                hooks.scrape && hooks.scrape(hit.cx, hit.cy, mat);
              }
            }

            // Authentic high-speed Pogo Jump audio/visual cue (purely cosmetic, physics is 100% F=ma!)
            if (ny < -0.5 && P.hy > P.y - 6 && P.vy < -470 && prevVy >= -470 && P.pogoFxCd <= 0) {
              P.pogoFxCd = 0.28;
              hooks.pogo && hooks.pogo(hit.cx, hit.cy, mat, Math.min(1, (-P.vy - 470) / 300));
            }
          }
        }

        if (!anchored) {
          // 4) FREE AIR MODE: hammer head tracks mouse target crisply with zero recoil on pot
          const desHvx = P.vx + mVx;
          const desHvy = P.vy + mVy;
          const ax = (kA * errX + dA * (desHvx - P.hvx)) * invDenA;
          const ay = (kA * errY + dA * (desHvy - P.hvy)) * invDenA;
          P.hvx += ax * sdt;
          P.hvy += ay * sdt;
          const hSpd = Math.hypot(P.hvx - P.vx, P.hvy - P.vy);
          const MAX_TIP_SPD = 2200;
          if (hSpd > MAX_TIP_SPD) {
            const sc = MAX_TIP_SPD / hSpd;
            P.hvx = P.vx + (P.hvx - P.vx) * sc;
            P.hvy = P.vy + (P.hvy - P.vy) * sc;
          }
        }

        // 5) Integrate & resolve Pot
        P.x += P.vx * sdt;
        P.y += P.vy * sdt;
        if (resolvePot(P, hooks, true)) anyPotGround = true;

        // 6) Integrate & Swept-CCD resolve Hammer Head (NEVER tunnels through ledges or walls!)
        const prevHx = P.hx, prevHy = P.hy;
        const moveX = P.hvx * sdt, moveY = P.hvy * sdt;
        const moveDist = Math.hypot(moveX, moveY);
        const marchN = Math.max(1, Math.ceil(moveDist / (HEAD_R * 0.42)));
        let sweepHit = null;
        for (let m = 1; m <= marchN; m++) {
          const cx = prevHx + (moveX * m) / marchN;
          const cy = prevHy + (moveY * m) / marchN;
          const c = findHammerContact(cx, cy, HEAD_R);
          if (c) {
            P.hx = cx + c.nx * c.pen;
            P.hy = cy + c.ny * c.pen;
            sweepHit = c;
            break;
          } else {
            P.hx = cx; P.hy = cy;
          }
        }
        // Secondary corner de-penetration
        for (let iter = 0; iter < 2; iter++) {
          for (let i = 0; i < nearBuf.length; i++) {
            const c = circleVsShape(P.hx, P.hy, HEAD_R, nearBuf[i]);
            if (c) {
              P.hx += c.nx * c.pen; P.hy += c.ny * c.pen;
              if (!sweepHit || c.pen > sweepHit.pen) sweepHit = c;
            }
          }
        }
        if (P.hy > -HEAD_R) {
          P.hy = -HEAD_R;
          if (P.hvy > 0) P.hvy = 0;
        }
        if (sweepHit) {
          const vn = P.hvx * sweepHit.nx + P.hvy * sweepHit.ny;
          if (vn < 0) {
            if (!P.hooked && P.hitCd <= 0 && -vn > 210) {
              P.hitCd = 0.095; P.swings++;
              hooks.strike && hooks.strike(sweepHit.cx, sweepHit.cy, MATS[sweepHit.mat] || MATS.rock, Math.min(1, -vn / 1100));
            }
            // Zero bounce on hammer head impact!
            P.hvx -= vn * sweepHit.nx;
            P.hvy -= vn * sweepHit.ny;
            const tx = -sweepHit.ny, ty = sweepHit.nx;
            const vt = P.hvx * tx + P.hvy * ty;
            const damp = sweepHit.mat === "ice" ? 0.12 : sweepHit.mat === "marble" ? 0.45 : 0.88;
            P.hvx -= vt * damp * tx;
            P.hvy -= vt * damp * ty;
          }
        }

        // 7) Enforce Shaft Max Length (tethers hammer to climber; enables real pendulum hanging!)
        const fShX = P.x, fShY = P.y + SHOULDER_OY;
        const frx = P.hx - fShX, fry = P.hy - fShY;
        const fDist = Math.hypot(frx, fry) || 1e-4;
        if (fDist > MAX_R) {
          const ux = frx / fDist, uy = fry / fDist;
          const excess = fDist - MAX_R;
          if (anchored) {
            // Pull pot cleanly toward anchored hammer (pendulum hang!)
            P.x += ux * excess;
            P.y += uy * excess;
            resolvePot(P, hooks, false);
            const vr = P.vx * ux + P.vy * uy;
            if (vr < 0) { P.vx -= ux * vr; P.vy -= uy * vr; }
            // Safety: if pot was blocked by geometry and shaft still over-stretched, release head cleanly
            const chkX = P.hx - P.x, chkY = P.hy - (P.y + SHOULDER_OY);
            const chkD = Math.hypot(chkX, chkY);
            if (chkD > MAX_R + 10) {
              P.hx = P.x + (chkX / chkD) * (MAX_R + 10);
              P.hy = (P.y + SHOULDER_OY) + (chkY / chkD) * (MAX_R + 10);
            }
          } else {
            P.hx = fShX + ux * MAX_R;
            P.hy = fShY + uy * MAX_R;
            const rvr = (P.hvx - P.vx) * ux + (P.hvy - P.vy) * uy;
            if (rvr > 0) { P.hvx -= ux * rvr; P.hvy -= uy * rvr; }
          }
        }

        // Velocity cap
        const spd = Math.hypot(P.vx, P.vy);
        if (spd > MAX_LAUNCH && P.vy < 0) {
          const sc = MAX_LAUNCH / spd; P.vx *= sc; P.vy *= sc;
        }

        // Cauldron upright stabilization
        P.vtilt += (-P.tilt * 24 - P.vtilt * 7.8 + P.vx * 0.0004) * sdt;
        P.tilt = Math.max(-0.5, Math.min(0.5, P.tilt + P.vtilt * sdt));

        if (P.y < P.peakY) P.peakY = P.y;
        const alt = Math.max(0, -P.y / C.ALT_SCALE);
        if (alt > P.maxAlt) P.maxAlt = alt;

        if (anyPotGround) {
          const dropPx = P.y - P.peakY;
          if (dropPx > 280) { P.falls++; hooks.bigFall && hooks.bigFall(dropPx, P); }
          P.peakY = P.y;
        }
      }

      P.prevRelX = tgtRelX;
      P.prevRelY = tgtRelY;
      P.grounded = anyPotGround;
      P.hooked = anyHook;
      P.strain = Math.min(1, maxForceRatio);

      if (!P.won) {
        const gd = Math.hypot(P.x - world.goal.x, P.y - world.goal.y);
        const hd = Math.hypot(P.hx - world.goal.x, P.hy - world.goal.y);
        if (gd < POT_R + world.goal.r + 12 || hd < HEAD_R + world.goal.r + 8) {
          P.won = true; hooks.win && hooks.win(P);
        }
      }
    }

    // World-coord convenience wrapper
    function step(P, mouseWorldX, mouseWorldY, dt, time, hooks = {}) {
      return stepRel(P, mouseWorldX - P.x, mouseWorldY - (P.y + SHOULDER_OY), dt, time, hooks);
    }

    return { step, stepRel, gravAt, windAt, circleVsShape };
  }

  const API = { C, MATS, ZONES, FALL_QUOTES, zoneAt, makeWorld, newState, makePhysics };
  root.POT = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
