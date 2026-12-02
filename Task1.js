(() => {
  "use strict";

  const root = document.documentElement;
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  const store = {
    get(key) {
      try { return localStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch { /* storage unavailable */ }
    }
  };

  /* ----------------------------------------------------------
     Toasts
     ---------------------------------------------------------- */
  const toastWrap = document.getElementById("toastWrap");

  function toast(message, type = "info") {
    if (!toastWrap) return;
    if (toastWrap.children.length >= 3) toastWrap.firstElementChild.remove();

    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = message;
    toastWrap.appendChild(el);

    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 320);
    }, 3200);
  }

  /* ----------------------------------------------------------
     Theme
     ---------------------------------------------------------- */
  const themeToggle = document.getElementById("theme-toggle");
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

  function applyThemeLabel() {
    if (!themeToggle) return;
    const dark = root.dataset.theme === "dark";
    themeToggle.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    themeColorMeta?.setAttribute("content", dark ? "#08080f" : "#f5f5fb");
  }

  if (!root.dataset.theme) {
    root.dataset.theme = store.get("yn-theme") || (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  }
  applyThemeLabel();

  themeToggle?.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    store.set("yn-theme", root.dataset.theme);
    applyThemeLabel();
  });

  /* ----------------------------------------------------------
     Navigation: mobile menu + scrolled state + scroll spy
     ---------------------------------------------------------- */
  const navWrap = document.getElementById("navWrap");
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");

  function closeMenu() {
    if (!navToggle || !navLinks) return;
    navLinks.classList.remove("open");
    navToggle.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  }

  navToggle?.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    navToggle.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", String(open));
  });

  navLinks?.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  const spyLinks = new Map();
  document.querySelectorAll('.nav-links a[href^="#"]').forEach((link) => {
    spyLinks.set(link.getAttribute("href").slice(1), link);
  });

  const spyObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      spyLinks.forEach((link) => link.classList.remove("active"));
      spyLinks.get(entry.target.id)?.classList.add("active");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });

  document.querySelectorAll("main > section[id]").forEach((section) => spyObserver.observe(section));

  /* ----------------------------------------------------------
     Scroll: progress bar, nav shadow, back-to-top
     ---------------------------------------------------------- */
  const progressBar = document.getElementById("scrollProgress");
  const toTop = document.getElementById("toTop");
  let scrollQueued = false;

  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;

    if (progressBar) progressBar.style.width = `${max > 0 ? (y / max) * 100 : 0}%`;
    navWrap?.classList.toggle("scrolled", y > 24);
    toTop?.classList.toggle("show", y > 600);
  }

  window.addEventListener("scroll", () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      onScroll();
      scrollQueued = false;
    });
  }, { passive: true });

  onScroll();

  toTop?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
  });

  /* ----------------------------------------------------------
     Typing effect
     ---------------------------------------------------------- */
  const typedEl = document.getElementById("typed");

  if (typedEl) {
    const words = ["designer–developer.", "creative coder.", "detail obsessive.", "lifelong learner."];

    if (prefersReduced) {
      typedEl.textContent = words[0];
    } else {
      let wordIndex = 0;
      let charIndex = 0;
      let deleting = false;

      const tick = () => {
        const word = words[wordIndex];
        charIndex += deleting ? -1 : 1;
        typedEl.textContent = word.slice(0, charIndex);

        let delay = deleting ? 45 : 85;

        if (!deleting && charIndex === word.length) {
          deleting = true;
          delay = 1900;
        } else if (deleting && charIndex === 0) {
          deleting = false;
          wordIndex = (wordIndex + 1) % words.length;
          delay = 350;
        }

        setTimeout(tick, delay);
      };

      setTimeout(tick, 500);
    }
  }

  /* ----------------------------------------------------------
     Reveal-on-scroll (with stagger)
     ---------------------------------------------------------- */
  document.querySelectorAll(".reveal").forEach((el) => {
    const delay = Number.parseInt(el.dataset.delay || "0", 10);
    el.style.setProperty("--reveal-delay", `${Math.min(delay, 6) * 80}ms`);
  });

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("in");
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });

  document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

  /* ----------------------------------------------------------
     Animated counters
     ---------------------------------------------------------- */
  function animateCounter(el) {
    const target = Number.parseFloat(el.dataset.count || "0");
    const suffix = el.dataset.suffix || "";
    const duration = 1600;
    const start = performance.now();

    if (prefersReduced) {
      el.textContent = target.toLocaleString("en-US") + suffix;
      return;
    }

    const frame = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased).toLocaleString("en-US") + suffix;
      if (progress < 1) requestAnimationFrame(frame);
    };

    requestAnimationFrame(frame);
  }

  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      animateCounter(entry.target);
      counterObserver.unobserve(entry.target);
    });
  }, { threshold: 0.6 });

  document.querySelectorAll("[data-count]").forEach((el) => counterObserver.observe(el));

  /* ----------------------------------------------------------
     Greeting button + confetti
     ---------------------------------------------------------- */
  const greetBtn = document.getElementById("greet-btn");
  const greeting = document.getElementById("greeting");

  const messages = [
    "Nice to meet you! 😊",
    "Thanks for stopping by — grab a coffee. ☕",
    "Glad you're here. Let's build something. 🎉",
    "Welcome to my little corner of the internet."
  ];

  let messageIndex = -1;

  function confettiBurst(origin) {
    if (prefersReduced) return;

    const colors = ["#7c5cff", "#22d3ee", "#f472b6", "#facc15", "#34d399"];
    const rect = origin.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;

    for (let i = 0; i < 28; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti";
      piece.style.left = `${originX}px`;
      piece.style.top = `${originY}px`;
      piece.style.background = colors[i % colors.length];
      document.body.appendChild(piece);

      if (typeof piece.animate !== "function") {
        piece.remove();
        continue;
      }

      const angle = Math.random() * Math.PI * 2;
      const distance = 60 + Math.random() * 150;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance - 50;
      const rotation = Math.random() * 360;

      const animation = piece.animate([
        { transform: "translate(-50%, -50%) scale(1) rotate(0deg)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.2) rotate(${rotation}deg)`, opacity: 0 }
      ], {
        duration: 700 + Math.random() * 500,
        easing: "cubic-bezier(0.2, 0.7, 0.3, 1)"
      });

      animation.onfinish = () => piece.remove();
    }
  }

  greetBtn?.addEventListener("click", () => {
    if (!greeting) return;
    messageIndex = (messageIndex + 1) % messages.length;
    greeting.textContent = messages[messageIndex];
    greeting.classList.remove("pop");
    void greeting.offsetWidth;
    greeting.classList.add("pop");
    confettiBurst(greetBtn);
  });

  /* ----------------------------------------------------------
     Project filtering
     ---------------------------------------------------------- */
  const filterButtons = document.querySelectorAll(".filter-btn");
  const projects = document.querySelectorAll(".project");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      filterButtons.forEach((btn) => {
        const isActive = btn === button;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
      });

      const filter = button.dataset.filter;

      projects.forEach((project) => {
        const show = filter === "all" || project.dataset.category === filter;
        project.classList.toggle("is-hidden", !show);

        if (show) {
          project.classList.remove("is-shown");
          void project.offsetWidth;
          project.classList.add("is-shown");
        }
      });
    });
  });

  /* ----------------------------------------------------------
     Project links (demo)
     ---------------------------------------------------------- */
  document.querySelectorAll(".project-link").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      toast("🛠️ Case study coming soon!");
    });
  });

  /* ----------------------------------------------------------
     Tilt on cards
     ---------------------------------------------------------- */
  if (finePointer && !prefersReduced) {
    document.querySelectorAll(".tilt").forEach((card) => {
      const max = 7;

      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.setProperty("--ry", `${px * max * 2}deg`);
        card.style.setProperty("--rx", `${-py * max * 2}deg`);
      });

      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* ----------------------------------------------------------
     Cursor glow
     ---------------------------------------------------------- */
  const glow = document.getElementById("cursorGlow");

  if (glow) {
    if (finePointer && !prefersReduced) {
      let targetX = window.innerWidth / 2;
      let targetY = window.innerHeight / 2;
      let currentX = targetX;
      let currentY = targetY;

      window.addEventListener("pointermove", (event) => {
        targetX = event.clientX;
        targetY = event.clientY;
      }, { passive: true });

      const loop = () => {
        currentX += (targetX - currentX) * 0.12;
        currentY += (targetY - currentY) * 0.12;
        glow.style.transform = `translate(${currentX - 310}px, ${currentY - 310}px)`;
        requestAnimationFrame(loop);
      };

      requestAnimationFrame(loop);
    } else {
      glow.remove();
    }
  }

  /* ----------------------------------------------------------
     Contact: copy email + form validation
     ---------------------------------------------------------- */
  const contactMail = document.querySelector(".contact-mail");

  contactMail?.addEventListener("click", (event) => {
    if (!navigator.clipboard) return;
    event.preventDefault();
    const email = contactMail.dataset.email || contactMail.textContent.trim();

    navigator.clipboard.writeText(email)
      .then(() => toast("✉️ Email copied to clipboard!"))
      .catch(() => {
        window.location.href = `mailto:${email}`;
      });
  });

  const form = document.getElementById("contactForm");

  function validateField(field) {
    const value = field.value.trim();

    if (field.id === "name" && value.length < 2) return "Please enter your name (at least 2 characters).";
    if (field.id === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Please enter a valid email address.";
    if (field.id === "message" && value.length < 10) return "Tell me a little more (at least 10 characters).";
    return "";
  }

  function setFieldError(field, message) {
    const wrapper = field.closest(".field");
    const errorEl = wrapper?.querySelector(".field-error");
    wrapper?.classList.toggle("invalid", Boolean(message));
    if (errorEl) errorEl.textContent = message;
  }

  form?.addEventListener("submit", (event) => {
    event.preventDefault();

    const fields = [...form.querySelectorAll("input, textarea")];
    let valid = true;

    fields.forEach((field) => {
      const error = validateField(field);
      setFieldError(field, error);
      if (error) valid = false;
    });

    if (!valid) {
      toast("Please fix the highlighted fields.", "error");
      return;
    }

    form.reset();
    fields.forEach((field) => setFieldError(field, ""));
    toast("Message sent! I'll get back to you soon. ✨", "success");
  });

  form?.querySelectorAll("input, textarea").forEach((field) => {
    field.addEventListener("input", () => {
      if (field.closest(".field")?.classList.contains("invalid")) setFieldError(field, "");
    });
  });

  /* ----------------------------------------------------------
     Footer year
     ---------------------------------------------------------- */
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
