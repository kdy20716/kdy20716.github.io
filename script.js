// Portfolio Editorial Noir 2.0 — Interactions & Rich Inspector
document.addEventListener("DOMContentLoaded", () => {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const root = document.documentElement;

  const scenes = Array.from(document.querySelectorAll(".scene"));
  const navbar = document.getElementById("navbar");
  const progressBar = document.getElementById("scroll-progress");
  const navLinks = Array.from(document.querySelectorAll(".nav-links a"));
  const dots = Array.from(document.querySelectorAll(".scene-dots a"));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isDesktopPointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // --- 1. Scroll-linked scene transition (tall-section & hash-jump safe) ---
  let ticking = false;
  const rvNodes = Array.from(document.querySelectorAll(".rv"));

  const revealInViewport = () => {
    const vh = window.innerHeight;
    rvNodes.forEach((el) => {
      if (el.classList.contains("in")) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 1.05 && r.bottom > -60) {
        el.classList.add("in");
      }
    });
  };

  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    const y = window.scrollY;

    if (!reduceMotion) {
      scenes.forEach((scene) => {
        const r = scene.getBoundingClientRect();
        if (r.bottom < -180 || r.top > vh + 180) {
          scene.style.opacity = 0.08;
          scene.style.transform = "";
          scene.style.pointerEvents = "";
          return;
        }
        const enter = easeOut(clamp((vh - r.top) / (vh * 0.34)));
        const exit = easeOut(clamp(r.bottom / (vh * 0.32)));
        const rawO = scene.classList.contains("hero") ? exit : Math.min(enter, exit);
        const o = Math.max(0.22, rawO);
        const ty = (1 - enter) * 32 - (1 - exit) * 20;
        const sc = 1 - (1 - exit) * 0.018;
        scene.style.opacity = o.toFixed(3);
        scene.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
        scene.style.pointerEvents = "";
      });
    }

    revealInViewport();

    const scrollT = clamp(y / (vh * 0.85));
    const dim = 0.3 + 0.48 * scrollT;
    const blur = 4.5 * scrollT;
    root.style.setProperty("--dim", dim.toFixed(3));
    root.style.setProperty("--bg-blur", `${blur.toFixed(2)}px`);

    if (navbar) navbar.classList.toggle("scrolled", y > 40);
    if (progressBar) {
      const max = root.scrollHeight - vh;
      progressBar.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
    }

    let current = scenes[0] ? scenes[0].id : "";
    scenes.forEach((scene) => {
      const r = scene.getBoundingClientRect();
      if (r.top <= vh * 0.45 && r.bottom > vh * 0.45) current = scene.id;
    });
    navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + current));
    dots.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + current));
  };

  const requestUpdate = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  window.addEventListener("load", () => { update(); setTimeout(update, 150); });
  window.addEventListener("hashchange", () => { update(); setTimeout(update, 150); });
  update();

  // --- 2. Staggered inner reveal -------------------------------------------
  scenes.forEach((scene) => {
    scene.querySelectorAll(".rv").forEach((el, i) => el.style.setProperty("--d", (i % 4) * 0.08 + "s"));
  });
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.05, rootMargin: "0px 0px 4% 0px" },
  );
  rvNodes.forEach((el) => io.observe(el));

  // --- 3. Mobile menu ------------------------------------------------------
  const menuToggle = document.querySelector(".menu-toggle");
  const navList = document.querySelector(".nav-links");
  if (menuToggle && navList) {
    menuToggle.addEventListener("click", () => navList.classList.toggle("active"));
    navLinks.forEach((a) => a.addEventListener("click", () => navList.classList.remove("active")));
  }

  // --- 4. Typing effect ----------------------------------------------------
  class TypeWriter {
    constructor(el, words, wait = 2200) {
      this.el = el;
      this.words = words;
      this.txt = "";
      this.i = 0;
      this.wait = parseInt(wait, 10);
      this.deleting = false;
      this.type();
    }
    type() {
      const full = this.words[this.i % this.words.length];
      this.txt = this.deleting ? full.substring(0, this.txt.length - 1) : full.substring(0, this.txt.length + 1);
      this.el.textContent = this.txt;
      let speed = this.deleting ? 50 : 95;
      if (!this.deleting && this.txt === full) {
        speed = this.wait;
        this.deleting = true;
      } else if (this.deleting && this.txt === "") {
        this.deleting = false;
        this.i++;
        speed = 320;
      }
      setTimeout(() => this.type(), speed);
    }
  }
  const typeEl = document.querySelector(".txt-type");
  if (typeEl) {
    try {
      new TypeWriter(typeEl, JSON.parse(typeEl.dataset.words), typeEl.dataset.wait);
    } catch (e) {
      console.error(e);
    }
  }

  // --- 5. Cursor glow + Spotlight cards + Magnetic buttons -----------------
  if (isDesktopPointer && !reduceMotion) {
    const glow = document.querySelector(".cursor-glow");
    if (glow) {
      let tx = -999, ty = -999, cx = -999, cy = -999;
      window.addEventListener("mousemove", (e) => {
        tx = e.clientX;
        ty = e.clientY;
      });
      const loop = () => {
        cx += (tx - cx) * 0.08;
        cy += (ty - cy) * 0.08;
        glow.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
        requestAnimationFrame(loop);
      };
      loop();
    }

    // Radial cursor spotlight inside cards
    document.querySelectorAll(".spotlight-card").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
        card.style.setProperty("--my", `${e.clientY - rect.top}px`);
      });
    });

    // Subtle magnetic buttons
    document.querySelectorAll(".magnetic").forEach((btn) => {
      btn.addEventListener("mousemove", (e) => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.14;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.18;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener("mouseleave", () => {
        btn.style.transform = "";
      });
    });
  }

  // --- 6. Email copy -------------------------------------------------------
  const copyEmail = () => {
    const emailPopup = document.getElementById("email-popup");
    navigator.clipboard.writeText("kdy20716@gmail.com").then(() => {
      if (emailPopup) {
        emailPopup.style.display = "inline-block";
        setTimeout(() => (emailPopup.style.display = "none"), 1800);
      }
    });
  };
  const emailBtn = document.getElementById("email-btn");
  if (emailBtn) emailBtn.addEventListener("click", copyEmail);

  // --- 7. Interactive Stage Tabs (all project showcases) -------------------
  document.querySelectorAll(".feature-visual").forEach((visual) => {
    const tabs = Array.from(visual.querySelectorAll(".stage-tab"));
    const views = Array.from(visual.querySelectorAll(".stage-view"));
    const urlLabel = visual.querySelector(".stage-url");
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const target = tab.dataset.target;
        tabs.forEach((t) => t.classList.toggle("active", t === tab));
        views.forEach((v) => v.classList.toggle("active", v.dataset.stage === target));
        if (urlLabel && tab.dataset.label) urlLabel.textContent = tab.dataset.label;
      });
    });
  });

  // --- 8. Sequential Multi-Video Background Playlist -----------------------
  // 재생 순서: 루미 스텔라 → 말랑블라스트 → 웹 게임 → 처음부터 반복.
  // 나중에 각 게임 영상을 촬영해 아래 경로에 넣은 뒤 enabled: true 로 바꾸면 순서대로 자동 재생됩니다.
  const BG_VIDEO_PLAYLIST = [
    { src: "asset/bg-videos/00_lumistella.mp4", label: "Lumi Stella", enabled: true },
    { src: "asset/bg-videos/01_mallang.mp4", label: "Mallang Blast", enabled: true },
    { src: "asset/bg-videos/02_unreal.mp4", label: "Heir to the Sky (UE5)", enabled: false },
    { src: "asset/bg-videos/03_roblox.mp4", label: "Roblox Games", enabled: false },
    { src: "asset/포트폴리오.mp4", label: "Web Games", enabled: true },
  ];

  const activePlaylist = BG_VIDEO_PLAYLIST.filter((v) => v.enabled);
  const vidA = document.getElementById("bg-video-a");
  const vidB = document.getElementById("bg-video-b");

  if (vidA && vidB && activePlaylist.length > 0) {
    let currentTrack = 0;
    let front = vidA;
    let back = vidB;
    let isSwitching = false;

    const loadInto = (el, src) => {
      el.innerHTML = "";
      el.src = src;
      el.load();
    };

    const advanceVideo = () => {
      if (isSwitching) return;
      if (activePlaylist.length === 1) {
        front.currentTime = 0;
        front.play().catch(() => {});
        return;
      }
      isSwitching = true;
      currentTrack = (currentTrack + 1) % activePlaylist.length;
      const nextSrc = activePlaylist[currentTrack].src;
      loadInto(back, nextSrc);

      const finishSwap = () => {
        back.play().catch(() => {});
        back.classList.add("active");
        front.classList.remove("active");
        const prev = front;
        front = back;
        back = prev;
        setTimeout(() => {
          prev.pause();
          isSwitching = false;
        }, 950);
      };

      const onCanPlay = () => {
        back.removeEventListener("canplay", onCanPlay);
        back.removeEventListener("error", onError);
        finishSwap();
      };
      const onError = () => {
        back.removeEventListener("canplay", onCanPlay);
        back.removeEventListener("error", onError);
        isSwitching = false;
        advanceVideo();
      };
      back.addEventListener("canplay", onCanPlay, { once: true });
      back.addEventListener("error", onError, { once: true });
    };

    [vidA, vidB].forEach((v) => {
      v.addEventListener("ended", () => {
        if (v === front) advanceVideo();
      });
      v.addEventListener("error", () => {
        if (v === front && activePlaylist.length > 1) advanceVideo();
      });
    });

    // Ensure initial track plays cleanly
    front.play().catch(() => {});
  }

  const projectRows = Array.from(document.querySelectorAll(".project-row"));

  // --- 9. Rich Project Inspector Modal -------------------------------------
  const PROJECT_DETAILS = {
    "heir-to-the-sky": {
      title: "천공의 계승자",
      sub: "Skybound: Heirs of the Sky · Unreal Engine 5.8 · Steamworks",
      chips: [
        { text: "제작중 · In Development", cls: "chip-steam" },
        { text: "Steamworks 개설", cls: "chip-steam" },
        { text: "2027 여름 정식 출시 예정", cls: "chip-accent" },
      ],
      desc: "젤다의 전설 특유의 광활한 어드벤처 감성과 온리업(Only Up) 스타일의 수직 등반을 결합한 3인칭 액션 어드벤처입니다. 패러세일 하나로 지상 초원에서 하늘 끝 10,000m 왕좌까지 오르며, 현재 Steamworks 개설을 완료해 개발 과정을 유저들과 소통하며 순차 공개할 예정입니다.",
      images: [
        { src: "asset/heir-to-the-sky/high_tower.png", cap: "10,000m 수직 하늘섬 등반 타워" },
        { src: "asset/heir-to-the-sky/high_vista.png", cap: "절차 생성 발판 & 광활한 초원 원경" },
        { src: "asset/heir-to-the-sky/vista_air.jpg", cap: "260km 지형 반경 & 성층권 상승 경로" },
        { src: "asset/heir-to-the-sky/vista_ground.jpg", cap: "지상 초원에서 올려다본 첫 하늘섬" },
        { src: "asset/heir-to-the-sky/title.jpg", cap: "천공의 계승자 타이틀 화면 (난이도 · 이어하기)" },
      ],
      sections: [
        {
          title: "GAME DESIGN · 4종 고도별 해금 기술",
          body: "500m 바람 대시(4m 돌진) · 1,000m 차징 점프(최대 13m) · 2,000m 바람 로프(50m 3회) · 3,000m 천공 대포(최대 60m). 아이템 대신 고도마다 새 기술을 해금하고, 바로 이어지는 '시험의 길'과 1km마다 변화하는 10개 하늘 바이옴을 돌파합니다.",
        },
        {
          title: "TECH STACK · UNREAL ENGINE 5.8",
          body: "C++ 약 10,500줄(33개 파일) + Python 15개 자동화 스크립트. 시드 기반 ASkyboundLevelGenerator로 12,000 발판을 2초 내 생성하며, Megascans·Lumen·Nanite 사실적 배경 위에 Custom Stencil 툰 캐릭터를 결합했습니다.",
        },
        {
          title: "RELEASE PLAN · STEAMWORKS",
          body: "Steamworks 파트너 등록 및 페이지 개설을 마쳤으며, 미완성 개발 단계부터 유저 피드백과 데모 빌드를 순차 공개하며 함께 완성해 2027년 여름 정식 출시를 목표로 하고 있습니다.",
        },
      ],
      actions: [
        { label: "GitHub 저장소", href: "https://github.com/kdy20716/Heir_to_the_Sky", icon: "fab fa-github", primary: true },
      ],
    },
    skydash: {
      title: "Sky Dash",
      sub: "Roblox 공개 출시 · 1인 10일 풀사이클 개발",
      chips: [
        { text: "Roblox Live", cls: "chip-roblox" },
        { text: "Luau 12,800+줄", cls: "" },
        { text: "14개 언어 · 56개 상품", cls: "chip-accent" },
      ],
      desc: "달릴수록 레벨이 올라 이동속도가 빨라지고, 빨라질수록 더 큰 숫자의 벽을 부수며 성장하는 로블록스 러닝 시뮬레이터입니다.",
      images: [
        { src: "asset/skydash/hero.jpg", cap: "숫자 46 벽을 돌파하며 질주하는 돌파 트랙" },
        { src: "asset/skydash/island.jpg", cap: "8개 월드 중 첫 하늘섬 & 러닝머신 라운지" },
        { src: "asset/skydash/pets.jpg", cap: "8종 알 부화 & 36종 펫 수집 시스템" },
      ],
      sections: [
        {
          title: "GAME DESIGN · 성장 & 밸런스 설계",
          body: "레벨 1당 이동속도 +2.2 상승, '장애물 간격 = 이동속도 × 1.8초' 규칙으로 속도가 빨라져도 반응 시간을 일정하게 유지했습니다. 자체 밸런스 시뮬레이터로 10분 만렙 폭주 원인을 잡아내어 첫 환생 7분 ~ Lv.50 35시간의 성장 곡선을 완성했습니다.",
        },
        {
          title: "CORE SKILLS · ROBLOX STUDIO & LUAU",
          body: "Roblox Studio · Luau(12,800+줄) · Rojo · Open Cloud API · Meshy AI. 서버 권한 판정 및 DataStore 세션 잠금, 코드 기반 맵 절차 생성 및 씬 단위 스트리밍(5.5만 부품 → 1.4만 최적화), 14개 언어 번역 검사 자동화.",
        },
      ],
      actions: [
        { label: "포트폴리오 PDF 보기", href: "asset/skydash/SkyDash_Portfolio.pdf", icon: "fas fa-file-pdf", primary: true },
        { label: "Roblox에서 플레이", href: "https://www.roblox.com/games/112202436911534", icon: "fas fa-arrow-up-right-from-square" },
        { label: "GitHub", href: "https://github.com/kdy20716/Roblox-game", icon: "fab fa-github" },
      ],
    },
    "ox-game": {
      title: "OX Quiz Survival",
      sub: "지옥의 100인 OX 퀴즈 · Roblox 공개 출시 v23",
      chips: [
        { text: "Roblox Live · v23", cls: "chip-roblox" },
        { text: "100인 동시 서바이벌", cls: "chip-accent" },
        { text: "6개 언어 · 1,156문항", cls: "" },
      ],
      desc: "최대 100명이 10초 안에 O·X를 선택하고, 유리벽이 닫힌 뒤 오답 쪽 바닥 타일이 하나씩 용암으로 무너지는 긴장감 넘치는 서바이벌 퀴즈 게임입니다.",
      images: [
        { src: "asset/ox-game/thumbnail1.png", cap: "OX Quiz Survival 대표 키아트" },
        { src: "asset/ox-game/overview.jpg", cap: "오답 바닥 타일 붕괴 & 용암 지옥 경기장" },
        { src: "asset/ox-game/thumbnail2.png", cap: "100인 서바이벌 · 6개 언어 글로벌 대응" },
      ],
      sections: [
        {
          title: "GAME DESIGN · 긴장감 & 역전 기믹",
          body: "1,156문항(킬러 문제 107개 포함)과 O:X 50:50 출제로 찍기를 방지했습니다. 생존자 5명 이하 '투명 모드', 한 명 결제로 탈락자 전원 복귀 '패자부활', 칭호 25종·코디 22종·글로벌 TOP 100 랭킹을 제공합니다.",
        },
        {
          title: "CORE SKILLS · ROBLOX STUDIO & LUAU",
          body: "Roblox Studio · Luau(11,000+줄, 서버10/클라14/공용6 모듈) · Rojo · Meshy AI. 서버 권한 판정 및 오답 존 버티기 치트 처형('지옥의 눈'), 개인 언어별 실시간 전광판, DataStore 2분 자동저장/세션 락, 영수증 ID 결제 중복 방지.",
        },
      ],
      actions: [
        { label: "Roblox에서 플레이", href: "https://www.roblox.com/games/136856742713632", icon: "fas fa-play", primary: true },
        { label: "포트폴리오 PDF 보기", href: "asset/ox-game/OX_Quiz_Survival_Portfolio.pdf", icon: "fas fa-file-pdf" },
        { label: "GitHub", href: "https://github.com/kdy20716/OX-Game", icon: "fab fa-github" },
      ],
    },
    "lumi-stella": {
      title: "루미 스텔라: 별빛의 씨앗",
      sub: "Lumi Stella: Seeds of Starlight · 2.5D 픽셀 힐링 멀티플레이 웹 RPG",
      chips: [
        { text: "검은망고 정식 등록 · 2026.12", cls: "chip-steam" },
        { text: "무료 · PC/모바일 브라우저", cls: "chip-accent" },
        { text: "18개 마을 · 178개 맵 · 루미 122종", cls: "" },
      ],
      desc: "몬스터 수집·턴제 배틀 RPG에 농사·채집·채광·낚시·요리·제작 생활을 결합한 2.5D 픽셀 힐링 멀티플레이 웹 게임입니다. 설치 없이 브라우저에서 무료로 즐기고, 구글 로그인 클라우드 저장으로 PC와 모바일을 오가며 이어 할 수 있습니다. 2026년 12월 서비스 마켓 검은망고와 협업해 정식 등록·출시했습니다.",
      images: [
        { src: "asset/lumi-stella/00_preview.jpg", cap: "루미 스텔라: 별빛의 씨앗 — 대표 키아트" },
        { src: "asset/lumi-stella/02_starlight_farm.png", cap: "별빛 농장 — 스타듀밸리형 자급자족 개인 공간" },
        { src: "asset/lumi-stella/03_diorama_town.png", cap: "Phaser 3 + Three.js 2.5D/3D 디오라마 마을" },
        { src: "asset/lumi-stella/09_legendary_battle.png", cap: "전설의 루미 '별무리' 턴제 배틀 연출" },
        { src: "asset/lumi-stella/01_title_screen.png", cap: "멀티플레이 & 스토리 모드 타이틀 화면" },
      ],
      sections: [
        {
          title: "GAME DESIGN · 자급자족 RPG 순환 루프",
          body: "회복약·도핑약·포획볼을 상점 대신 내 별빛 농장과 17개 마을 특산물·광산에서 직접 제작해 8대 체육관 기믹 퍼즐과 루미 리그, 포스트게임 전설 루미까지 도전하는 순환 구조를 설계했습니다.",
        },
        {
          title: "TECH STACK · FULL-STACK PROCEDURAL WEB",
          body: "TypeScript 43,000+줄(110파일) · Phaser 3 + Three.js 하이브리드 렌더링 · Node.js/Socket.io 권한 서버(싱글·멀티 Authority 추상화) · Firebase 클라우드 저장 · 서버 절전 모드 & Firestore 폴백 · 별빛 교도소 안티치트.",
        },
        {
          title: "CONTENT · 오리지널 IP & 출시",
          body: "캐릭터 247명 전원 일러스트 · 오리지널 BGM 28곡 · 공식 트레일러 V3 제작 · 스토리 모드와 실시간 멀티플레이(채팅·감정표현·농장 초대) · 2026년 12월 검은망고 서비스 마켓 정식 등록.",
        },
      ],
      actions: [
        { label: "검은망고에서 보기", href: "https://www.mangomarket.ai.kr/service/lumi-stella", icon: "fas fa-arrow-up-right-from-square", primary: true },
        { label: "무료로 플레이", href: "https://lumistella.vercel.app/", icon: "fas fa-arrow-up-right-from-square" },
        { label: "포트폴리오 PDF 보기", href: "asset/lumi-stella/Lumi-Stella-Portfolio.pdf", icon: "fas fa-file-pdf" },
        { label: "GitHub", href: "https://github.com/kdy20716/Lumi-Stella", icon: "fab fa-github" },
      ],
    },
    pickpick: {
      title: "픽픽 (PickPick)",
      sub: "1 vs 1 이미지 투표 커뮤니티 웹 서비스",
      chips: [
        { text: "Web Service", cls: "chip-accent" },
        { text: "기획 · 설계 · 개발", cls: "" },
      ],
      desc: "사소한 일상에서 결정을 내리기 힘들 때 두 가지 선택지를 이미지로 비교하고 투표 한 번으로 사람들의 선택을 빠르게 확인할 수 있는 웹 서비스입니다.",
      images: [
        { src: "asset/pickpick/pickpick_banner.png", cap: "픽픽 서비스 메인 화면" },
        { src: "asset/pickpick/pickpick_main.png", cap: "1 vs 1 투표 인터페이스" },
        { src: "asset/pickpick/pickpick_role.png", cap: "서비스 설계 및 역할 구조" },
      ],
      sections: [
        {
          title: "SERVICE DESIGN · 핵심 기능",
          body: "1 vs 1 이미지 투표 · 누구나 투표 주제 직접 생성 · 실시간 인기 투표 랭킹 및 상세 결과 리포트 · 서비스 기획 및 화면 설계서 PDF 전체 문서화.",
        },
      ],
      actions: [
        { label: "기획서 · 상세 소개서 PDF", href: "asset/pickpick/픽픽.pdf", icon: "fas fa-file-pdf", primary: true },
        { label: "서비스 바로가기", href: "https://pickpick.dev/", icon: "fas fa-arrow-up-right-from-square" },
      ],
    },
  };

  const pModal = document.getElementById("project-modal");
  const pmImg = document.getElementById("pm-img");
  const pmCaption = document.getElementById("pm-caption");
  const pmThumbs = document.getElementById("pm-thumbs");
  const pmChips = document.getElementById("pm-chips");
  const pmTitle = document.getElementById("pm-title");
  const pmSub = document.getElementById("pm-sub");
  const pmDesc = document.getElementById("pm-desc");
  const pmSections = document.getElementById("pm-sections");
  const pmActions = document.getElementById("pm-actions");

  const openProjectModal = (id) => {
    const data = PROJECT_DETAILS[id];
    if (!data || !pModal) return;

    pmTitle.textContent = data.title;
    pmSub.textContent = data.sub;
    pmDesc.textContent = data.desc;

    pmChips.innerHTML = data.chips
      .map((c) => `<span class="chip ${c.cls || ""}">${c.text}</span>`)
      .join("");

    pmSections.innerHTML = data.sections
      .map((s) => `<div class="pm-sec-card"><h4>${s.title}</h4><p>${s.body}</p></div>`)
      .join("");

    pmActions.innerHTML = data.actions
      .map(
        (a) =>
          `<a href="${a.href}" target="_blank" rel="noopener" class="btn btn-sm ${a.primary ? "btn-primary" : "btn-ghost"}"><i class="${a.icon}"></i> ${a.label}</a>`,
      )
      .join("");

    const selectPhoto = (idx) => {
      const item = data.images[idx];
      if (!item) return;
      pmImg.src = item.src;
      pmImg.alt = item.cap;
      pmCaption.textContent = item.cap;
      pmThumbs.querySelectorAll(".pm-thumb").forEach((t, i) => t.classList.toggle("active", i === idx));
    };

    pmThumbs.innerHTML = data.images
      .map(
        (img, i) =>
          `<button type="button" class="pm-thumb${i === 0 ? " active" : ""}" data-idx="${i}"><img src="${img.src}" alt="${img.cap}" /></button>`,
      )
      .join("");
    pmThumbs.querySelectorAll(".pm-thumb").forEach((btn) => {
      btn.addEventListener("click", () => selectPhoto(parseInt(btn.dataset.idx, 10)));
    });
    selectPhoto(0);

    pModal.style.display = "flex";
    pModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };

  const closeProjectModal = () => {
    if (!pModal) return;
    pModal.style.display = "none";
    pModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  document.querySelectorAll(".open-project-modal").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openProjectModal(btn.dataset.projectId);
    });
  });

  // Also allow clicking the row's media image to open detail modal
  projectRows.forEach((row) => {
    const media = row.querySelector(".bento-media");
    if (media) {
      media.style.cursor = "pointer";
      media.addEventListener("click", () => openProjectModal(row.dataset.projectId));
    }
  });

  if (pModal) {
    pModal.querySelector(".close-modal").addEventListener("click", closeProjectModal);
    pModal.querySelector(".modal-backdrop").addEventListener("click", closeProjectModal);
  }

  // --- 10. Arcade Game cards + modal ---------------------------------------
  const modal = document.getElementById("portfolio-modal");
  const mImg = modal.querySelector(".modal-img");
  const mTitle = modal.querySelector(".modal-title");
  const mText = modal.querySelector(".modal-text");
  const mLink = modal.querySelector(".modal-link");
  const cards = Array.from(document.querySelectorAll(".game-card"));
  let idx = 0;

  const openModal = (i) => {
    idx = (i + cards.length) % cards.length;
    const card = cards[idx];
    const img = card.querySelector("img");
    mTitle.textContent = card.dataset.title || "";
    mText.textContent = card.dataset.desc || "";
    if (img && img.style.display !== "none") {
      mImg.src = img.src;
      mImg.parentElement.style.display = "block";
    } else {
      mImg.parentElement.style.display = "none";
    }
    const url = card.dataset.url;
    if (url && url !== "#") {
      mLink.href = url;
      mLink.style.display = "inline-flex";
    } else {
      mLink.style.display = "none";
    }
    modal.style.display = "flex";
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };
  const closeModal = () => {
    modal.style.display = "none";
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  cards.forEach((card, i) => {
    const url = card.dataset.url;
    card.querySelector(".view-desc").addEventListener("click", (e) => {
      e.stopPropagation();
      openModal(i);
    });
    card.querySelector(".play-now").addEventListener("click", (e) => {
      e.stopPropagation();
      if (url) window.open(url, "_blank", "noopener");
    });
    card.addEventListener("click", () => openModal(i));
  });

  modal.querySelector(".close-modal").addEventListener("click", closeModal);
  modal.querySelector(".modal-backdrop").addEventListener("click", closeModal);
  modal.querySelector(".prev-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    openModal(idx - 1);
  });
  modal.querySelector(".next-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    openModal(idx + 1);
  });

  // --- 11. Command Palette / Quick Jump (Ctrl+K) ---------------------------
  const cmdOverlay = document.getElementById("cmd-palette");
  const cmdInput = document.getElementById("cmd-input");
  const cmdList = document.getElementById("cmd-list");
  const cmdTrigger = document.getElementById("cmd-trigger");
  const heroCmdBtn = document.getElementById("hero-cmd-btn");

  const CMD_ITEMS = [
    { title: "말랑블라스트 (Mallang Blast v1.2.9)", sub: "Google Play Live · Unity 6", badge: "Section", icon: "fab fa-google-play", keywords: "말랑 mallang unity google play", run: () => scrollToSection("#mallang-blast") },
    { title: "말랑블라스트 v1.2.9 발표자료 PDF", sub: "12슬라이드 최신 발표 덱 열기", badge: "PDF", icon: "fas fa-file-pdf", keywords: "말랑 pdf 발표자료 기획서", run: () => window.open("asset/mallang/Mallang_Blast_Presentation.pdf", "_blank", "noopener") },
    { title: "천공의 계승자 (Heir to the Sky)", sub: "Unreal 5.8 · Steamworks · 2027 여름 예정", badge: "Detail", icon: "fab fa-steam", keywords: "천공 계승자 언리얼 unreal steam 젤다 온리업", run: () => { scrollToSection("#projects"); setTimeout(() => openProjectModal("heir-to-the-sky"), 260); } },
    { title: "Sky Dash (스카이 대시) — PDF", sub: "Roblox 러닝 성장 시뮬레이터", badge: "PDF", icon: "fas fa-file-pdf", keywords: "로블록스 roblox sky dash 스카이대시 pdf", run: () => window.open("asset/skydash/SkyDash_Portfolio.pdf", "_blank", "noopener") },
    { title: "OX Quiz Survival (지옥의 100인 OX) — Roblox 플레이", sub: "Roblox 공개 출시 v23 바로 플레이", badge: "Play", icon: "fas fa-play", keywords: "로블록스 roblox ox 퀴즈 서바이벌 플레이", run: () => window.open("https://www.roblox.com/games/136856742713632", "_blank", "noopener") },
    { title: "OX Quiz Survival (지옥의 100인 OX) — PDF", sub: "Roblox 100인 서바이벌 퀴즈", badge: "PDF", icon: "fas fa-file-pdf", keywords: "로블록스 roblox ox 퀴즈 서바이벌 pdf", run: () => window.open("asset/ox-game/OX_Quiz_Survival_Portfolio.pdf", "_blank", "noopener") },
    { title: "루미 스텔라 (Lumi Stella) — PDF", sub: "몬스터 수집 × 농장 생활 웹 RPG (검은망고 출시)", badge: "PDF", icon: "fas fa-file-pdf", keywords: "루미 스텔라 스타듀밸리 포켓몬 웹게임 검은망고 pdf", run: () => window.open("asset/lumi-stella/Lumi-Stella-Portfolio.pdf", "_blank", "noopener") },
    { title: "픽픽 (PickPick) — 기획서 PDF", sub: "1 vs 1 이미지 투표 웹 서비스", badge: "PDF", icon: "fas fa-file-pdf", keywords: "픽픽 pickpick 투표 웹서비스 pdf", run: () => window.open("asset/pickpick/픽픽.pdf", "_blank", "noopener") },
    { title: "Web Arcade (HTML5 미니게임 8종)", sub: "수박게임 · 테트리스 · 점프킹 등", badge: "Section", icon: "fas fa-gamepad", keywords: "아케이드 웹게임 수박 테트리스 점프킹", run: () => scrollToSection("#web-games") },
    { title: "Skills & Tools", sub: "Unity · UE5 · Roblox · Web · AI", badge: "Section", icon: "fas fa-code", keywords: "스킬 기술 스택 tools", run: () => scrollToSection("#skills") },
    { title: "이메일 복사 (kdy20716@gmail.com)", sub: "클립보드에 복사하기", badge: "Action", icon: "fas fa-envelope", keywords: "이메일 연락처 email contact", run: () => { copyEmail(); alert("이메일(kdy20716@gmail.com)이 복사되었습니다!"); } },
  ];

  let cmdFiltered = [...CMD_ITEMS];
  let cmdIndex = 0;

  const scrollToSection = (sel) => {
    const el = document.querySelector(sel);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const renderCmdList = () => {
    if (!cmdList) return;
    if (cmdFiltered.length === 0) {
      cmdList.innerHTML = `<li class="cmd-empty">일치하는 항목이 없습니다.</li>`;
      return;
    }
    cmdList.innerHTML = cmdFiltered
      .map(
        (item, i) => `
        <li class="cmd-item${i === cmdIndex ? " selected" : ""}" data-idx="${i}">
          <div class="cmd-item-main">
            <i class="${item.icon}"></i>
            <div>
              <span class="cmd-item-title">${item.title}</span>
              <span class="cmd-item-sub">${item.sub}</span>
            </div>
          </div>
          <span class="cmd-badge">${item.badge}</span>
        </li>`,
      )
      .join("");
    cmdList.querySelectorAll(".cmd-item").forEach((li) => {
      li.addEventListener("click", () => {
        const i = parseInt(li.dataset.idx, 10);
        const chosen = cmdFiltered[i];
        closeCmd();
        if (chosen) chosen.run();
      });
    });
  };

  const openCmd = () => {
    if (!cmdOverlay) return;
    cmdOverlay.classList.add("open");
    cmdOverlay.setAttribute("aria-hidden", "false");
    cmdInput.value = "";
    cmdFiltered = [...CMD_ITEMS];
    cmdIndex = 0;
    renderCmdList();
    setTimeout(() => cmdInput.focus(), 30);
    document.body.style.overflow = "hidden";
  };

  const closeCmd = () => {
    if (!cmdOverlay) return;
    cmdOverlay.classList.remove("open");
    cmdOverlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  if (cmdTrigger) cmdTrigger.addEventListener("click", openCmd);
  if (heroCmdBtn) heroCmdBtn.addEventListener("click", openCmd);
  if (cmdOverlay) cmdOverlay.querySelector(".cmd-backdrop").addEventListener("click", closeCmd);
  if (cmdInput) {
    cmdInput.addEventListener("input", () => {
      const q = cmdInput.value.trim().toLowerCase();
      cmdFiltered = CMD_ITEMS.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.sub.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q),
      );
      cmdIndex = 0;
      renderCmdList();
    });
  }

  // Global keyboard shortcuts
  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (cmdOverlay && cmdOverlay.classList.contains("open")) closeCmd();
      else openCmd();
      return;
    }

    if (cmdOverlay && cmdOverlay.classList.contains("open")) {
      if (e.key === "Escape") closeCmd();
      else if (e.key === "ArrowDown") {
        e.preventDefault();
        cmdIndex = (cmdIndex + 1) % Math.max(1, cmdFiltered.length);
        renderCmdList();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        cmdIndex = (cmdIndex - 1 + Math.max(1, cmdFiltered.length)) % Math.max(1, cmdFiltered.length);
        renderCmdList();
      } else if (e.key === "Enter" && cmdFiltered[cmdIndex]) {
        e.preventDefault();
        const chosen = cmdFiltered[cmdIndex];
        closeCmd();
        chosen.run();
      }
      return;
    }

    if (pModal && pModal.style.display === "flex") {
      if (e.key === "Escape") closeProjectModal();
      return;
    }

    if (modal && modal.style.display === "flex") {
      if (e.key === "Escape") closeModal();
      if (e.key === "ArrowLeft") openModal(idx - 1);
      if (e.key === "ArrowRight") openModal(idx + 1);
    }
  });
});
