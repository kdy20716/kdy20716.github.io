// Portfolio interactions — scroll-linked scene transitions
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

  // --- 1. Scroll-linked scene transition ------------------------------------
  // Current scene slowly fades out as it leaves, next scene fades/rises in.
  let ticking = false;

  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    const y = window.scrollY;

    // scene fade in / out
    if (!reduceMotion) {
      scenes.forEach((scene) => {
        const r = scene.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) {
          scene.style.opacity = 0;
          scene.style.pointerEvents = "none";
          return;
        }
        const enter = easeOut(clamp((vh - r.top) / (vh * 0.55)));
        const exit = easeOut(clamp(r.bottom / (vh * 0.8)));
        const o = scene.classList.contains("hero") ? exit : Math.min(enter, exit);
        const ty = (1 - enter) * 70 - (1 - exit) * 50;
        const sc = 1 - (1 - exit) * 0.04;
        scene.style.opacity = o.toFixed(3);
        scene.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
        scene.style.pointerEvents = o < 0.08 ? "none" : "";
      });
    }

    // background dim: bright on intro, deeper on content scenes
    const dim = 0.3 + 0.45 * clamp(y / (vh * 0.85));
    root.style.setProperty("--dim", dim.toFixed(3));

    // navbar + progress
    if (navbar) navbar.classList.toggle("scrolled", y > 50);
    if (progressBar) {
      const max = root.scrollHeight - vh;
      progressBar.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
    }

    // active scene
    let current = scenes[0] ? scenes[0].id : "";
    scenes.forEach((scene) => {
      const r = scene.getBoundingClientRect();
      if (r.top <= vh * 0.5 && r.bottom > vh * 0.5) current = scene.id;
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
  update();

  // --- 2. Staggered inner reveal -------------------------------------------
  scenes.forEach((scene) => {
    scene.querySelectorAll(".rv").forEach((el, i) => el.style.setProperty("--d", (i % 4) * 0.09 + "s"));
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
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
  );
  document.querySelectorAll(".rv").forEach((el) => io.observe(el));

  // --- 3. Mobile menu --------------------------------------------------------
  const menuToggle = document.querySelector(".menu-toggle");
  const navList = document.querySelector(".nav-links");
  if (menuToggle && navList) {
    menuToggle.addEventListener("click", () => navList.classList.toggle("active"));
    navLinks.forEach((a) => a.addEventListener("click", () => navList.classList.remove("active")));
  }

  // --- 4. Typing effect ----------------------------------------------------
  class TypeWriter {
    constructor(el, words, wait = 2500) {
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
      let speed = this.deleting ? 55 : 110;
      if (!this.deleting && this.txt === full) {
        speed = this.wait;
        this.deleting = true;
      } else if (this.deleting && this.txt === "") {
        this.deleting = false;
        this.i++;
        speed = 350;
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

  // --- 5. Cursor glow (desktop only) ------------------------------------------
  const glow = document.querySelector(".cursor-glow");
  if (glow && window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reduceMotion) {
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

  // --- 6. Email copy ---------------------------------------------------------
  const emailBtn = document.getElementById("email-btn");
  const emailPopup = document.getElementById("email-popup");
  if (emailBtn && emailPopup) {
    emailBtn.addEventListener("click", () => {
      navigator.clipboard.writeText("kdy20716@gmail.com").then(() => {
        emailPopup.style.display = "inline-block";
        setTimeout(() => (emailPopup.style.display = "none"), 1800);
      });
    });
  }

  // --- 7. Game cards + modal ---------------------------------------------------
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
    document.body.style.overflow = "hidden";
  };
  const closeModal = () => {
    modal.style.display = "none";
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
  window.addEventListener("keydown", (e) => {
    if (modal.style.display !== "flex") return;
    if (e.key === "Escape") closeModal();
    if (e.key === "ArrowLeft") openModal(idx - 1);
    if (e.key === "ArrowRight") openModal(idx + 1);
  });
});
