(() => {
  "use strict";

  const root = document.documentElement;
  const clockEl = document.getElementById("hp-clock");
  const greetingEl = document.getElementById("greeting-text");
  const moodButtons = document.querySelectorAll(".mood-btn");
  const toastEl = document.getElementById("toast");

  const runway = document.getElementById("scroll-runway");
  const folioScene = document.getElementById("folio-scene");
  const folioBook = document.getElementById("folio-book");
  const coverTrigger = document.getElementById("cover-trigger");
  const foldCloseBtn = document.getElementById("fold-close-btn");
  const infoSheet = document.getElementById("info-sheet");
  const stageCue = document.getElementById("stage-cue");
  const coverSubtitle = document.getElementById("cover-subtitle");
  const coverCta = document.getElementById("cover-cta");
  const scrollHintText = document.getElementById("scroll-hint-text");

  const railSteps = document.querySelectorAll(".rail-step");
  const railFill1 = document.getElementById("rail-fill");
  const railFill2 = document.getElementById("rail-fill-2");

  const polaroidTrigger = document.getElementById("polaroid-trigger");
  const reactionLayer = document.getElementById("reaction-layer");

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     1. Live Hai Phong Clock & Time-aware Greeting
     ------------------------------------------------------------------------ */
  function updateHaiPhongClock() {
    const now = new Date();
    const timeStr = new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(now);

    const hour = Number(
      new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour: "2-digit",
        hour12: false,
      }).format(now)
    );

    if (clockEl) {
      clockEl.textContent = timeStr;
      clockEl.setAttribute("datetime", now.toISOString());
    }

    if (greetingEl) {
      let greeting = "Tối chill nhé";
      if (hour >= 5 && hour < 11) greeting = "Sáng an lành";
      else if (hour >= 11 && hour < 14) greeting = "Trưa nghỉ xíu nhé";
      else if (hour >= 14 && hour < 18) greeting = "Chiều nhẹ nhàng";
      else if (hour >= 18 && hour < 23) greeting = "Tối chill nhé";
      else greeting = "Khuya tĩnh lặng";
      greetingEl.textContent = greeting;
    }
  }

  updateHaiPhongClock();
  setInterval(updateHaiPhongClock, 15000);

  /* ------------------------------------------------------------------------
     2. Scroll-Driven Open -> Read -> Close ("Mở và Úp lại") + Click Paper Flip
     ------------------------------------------------------------------------ */
  // Scroll curve:
  //   progress 0.00 -> 0.36 : Smoothly opens (flip 0 -> 1)
  //   progress 0.36 -> 0.64 : Open plateau (flip = 1, comfortable reading & clicking)
  //   progress 0.64 -> 1.00 : Smoothly folds/closes back shut ("úp lại", flip 1 -> 0)
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function computeTargetFlipFromScroll(p) {
    if (p <= 0.36) {
      return easeInOutCubic(clamp01(p / 0.36));
    }
    if (p <= 0.64) {
      return 1;
    }
    return 1 - easeInOutCubic(clamp01((p - 0.64) / 0.36));
  }

  function getScrollProgress() {
    if (!runway) return 0;
    const maxScroll = Math.max(1, runway.offsetHeight - window.innerHeight);
    return clamp01(window.scrollY / maxScroll);
  }

  function scrollToProgress(targetProgress) {
    if (!runway) return;
    const maxScroll = Math.max(1, runway.offsetHeight - window.innerHeight);
    const targetY = Math.round(maxScroll * targetProgress);
    window.scrollTo({
      top: targetY,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }

  let currentFlip = 0;
  let targetFlip = 0;
  let lastState = "cover";

  function updateUIForState(progress, flip) {
    let state = "cover";
    if (flip > 0.62) {
      state = "open";
    } else if (progress > 0.72) {
      state = "closed";
    }

    if (folioScene) folioScene.setAttribute("data-state", state);

    // Accessibility state for hidden info sheet
    const isOpen = flip > 0.55;
    if (coverTrigger) coverTrigger.setAttribute("aria-expanded", String(isOpen));
    if (infoSheet) infoSheet.setAttribute("aria-hidden", String(!isOpen));

    // Update subtle cues when state transitions
    if (state !== lastState) {
      lastState = state;
      railSteps.forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.jump === state);
      });

      if (state === "cover") {
        if (stageCue) stageCue.textContent = "Chạm vào bìa để lật giấy hoặc cuộn xuống để mở";
        if (coverSubtitle) coverSubtitle.textContent = "Bấm để lật mở trang thông tin";
        if (coverCta) coverCta.querySelector("span").textContent = "Lật mở";
        if (scrollHintText) scrollHintText.textContent = "Cuộn xuống để lật mở";
      } else if (state === "open") {
        if (stageCue) stageCue.textContent = "Đã lật mở trang giới thiệu — cuộn tiếp xuống để úp lại";
        if (scrollHintText) scrollHintText.textContent = "Cuộn tiếp để úp sổ lại";
      } else {
        if (stageCue) stageCue.textContent = "Trang sổ đã úp lại — chạm bìa hoặc cuộn lên để mở lại";
        if (coverSubtitle) coverSubtitle.textContent = "Đã úp gọn gàng, bấm để mở lại";
        if (coverCta) coverCta.querySelector("span").textContent = "Mở lại";
        if (scrollHintText) scrollHintText.textContent = "Cuộn lên để lật mở lại";
      }
    }

    // Side progress rail fills
    if (railFill1) {
      railFill1.style.height = `${clamp01(progress / 0.5) * 100}%`;
    }
    if (railFill2) {
      railFill2.style.height = `${clamp01((progress - 0.5) / 0.5) * 100}%`;
    }
  }

  function renderFolioLoop() {
    const progress = getScrollProgress();
    targetFlip = computeTargetFlipFromScroll(progress);

    // Smooth spring-like interpolation for silky paper physics
    const smoothing = prefersReducedMotion ? 1 : 0.14;
    currentFlip += (targetFlip - currentFlip) * smoothing;
    if (Math.abs(targetFlip - currentFlip) < 0.0008) {
      currentFlip = targetFlip;
    }

    const curl = Math.sin(currentFlip * Math.PI);
    root.style.setProperty("--flip", currentFlip.toFixed(4));
    root.style.setProperty("--curl", curl.toFixed(4));

    updateUIForState(progress, currentFlip);
    requestAnimationFrame(renderFolioLoop);
  }

  requestAnimationFrame(renderFolioLoop);

  // Subtle tactile 3D tilt when hovering around the closed/open book on desktop
  if (folioBook && !prefersReducedMotion) {
    window.addEventListener("pointermove", (e) => {
      if (window.innerWidth <= 920) return;
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      root.style.setProperty("--tilt-y", `${(nx * 5.5).toFixed(2)}deg`);
      root.style.setProperty("--tilt-x", `${(-ny * 4.5).toFixed(2)}deg`);
    });
  }

  // Click Cover -> Flip open into reading plateau (with soft paper rustle)
  function handleOpenFlip() {
    playPaperRustle(true);
    scrollToProgress(0.5);
  }

  function handleCloseFlip() {
    playPaperRustle(false);
    scrollToProgress(0);
  }

  if (coverTrigger) {
    coverTrigger.addEventListener("click", handleOpenFlip);
    coverTrigger.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleOpenFlip();
      }
    });
  }

  if (foldCloseBtn) {
    foldCloseBtn.addEventListener("click", handleCloseFlip);
  }

  railSteps.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.jump;
      playPaperRustle(target === "open");
      if (target === "cover") scrollToProgress(0);
      else if (target === "open") scrollToProgress(0.5);
      else scrollToProgress(1);
    });
  });

  /* ------------------------------------------------------------------------
     3. Mood Switcher (Đêm mưa / Hoàng hôn / Khuya tĩnh)
     ------------------------------------------------------------------------ */
  let currentMood = localStorage.getItem("dora-mood") || "rain";
  if (!["rain", "dusk", "midnight"].includes(currentMood)) currentMood = "rain";

  function applyMood(mood) {
    currentMood = mood;
    root.setAttribute("data-mood", mood);
    localStorage.setItem("dora-mood", mood);

    moodButtons.forEach((btn) => {
      const active = btn.dataset.moodTarget === mood;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    if (ambientEngine) ambientEngine.resetParticles(mood);
  }

  moodButtons.forEach((btn) => {
    btn.addEventListener("click", () => applyMood(btn.dataset.moodTarget));
  });

  /* ------------------------------------------------------------------------
     4. Toast Helper & Copy Buttons
     ------------------------------------------------------------------------ */
  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 2200);
  }

  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.dataset.copy;
      const label = btn.dataset.label || "đường dẫn";
      try {
        await navigator.clipboard.writeText(value);
        showToast(`Đã sao chép ${label}`);
      } catch {
        const input = document.createElement("input");
        input.value = value;
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        input.remove();
        showToast(`Đã sao chép ${label}`);
      }
    });
  });

  /* ------------------------------------------------------------------------
     5. Polaroid Click Easter Egg on Left Inner Page
     ------------------------------------------------------------------------ */
  const reactions = ["hehe", "chill thôi ♫", "Hải Phòng", "dora395", "ổn áp nhé"];
  let reactionIdx = 0;

  function triggerReaction(clientX, clientY) {
    if (!reactionLayer) return;
    const rect = reactionLayer.getBoundingClientRect();
    const bubble = document.createElement("span");
    bubble.className = "reaction-bubble";
    bubble.textContent = reactions[reactionIdx % reactions.length];
    reactionIdx += 1;

    const x = clientX ? clientX - rect.left : rect.width * 0.5;
    const y = clientY ? clientY - rect.top : rect.height * 0.45;
    bubble.style.left = `${Math.max(46, Math.min(rect.width - 46, x))}px`;
    bubble.style.top = `${Math.max(36, Math.min(rect.height - 36, y))}px`;

    reactionLayer.appendChild(bubble);
    bubble.addEventListener("animationend", () => bubble.remove());
  }

  if (polaroidTrigger) {
    polaroidTrigger.addEventListener("click", (e) => triggerReaction(e.clientX, e.clientY));
    polaroidTrigger.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerReaction(0, 0);
      }
    });
  }

  /* ------------------------------------------------------------------------
     6. Ambient Canvas Engine (Soft Rain / Warm Fireflies / Quiet Stars)
     ------------------------------------------------------------------------ */
  function createAmbientCanvas() {
    const canvas = document.getElementById("ambient-canvas");
    if (!canvas || prefersReducedMotion) return null;
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let particles = [];
    let mode = currentMood;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function spawn(m) {
      mode = m;
      const count = m === "rain" ? 56 : m === "dusk" ? 30 : 48;
      particles = Array.from({ length: count }, () => {
        if (m === "rain") {
          return {
            x: Math.random() * width,
            y: Math.random() * height,
            len: 14 + Math.random() * 20,
            speed: 3.1 + Math.random() * 3.3,
            opacity: 0.08 + Math.random() * 0.16,
          };
        }
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: m === "dusk" ? 1.4 + Math.random() * 2.4 : 0.8 + Math.random() * 1.5,
          vx: (Math.random() - 0.5) * 0.25,
          vy: m === "dusk" ? -0.18 - Math.random() * 0.25 : (Math.random() - 0.5) * 0.12,
          phase: Math.random() * Math.PI * 2,
          opacity: 0.14 + Math.random() * 0.35,
        };
      });
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);

      if (mode === "rain") {
        ctx.lineCap = "round";
        ctx.lineWidth = 1;
        for (const p of particles) {
          ctx.strokeStyle = `rgba(210, 195, 232, ${p.opacity})`;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 2.2, p.y + p.len);
          ctx.stroke();

          p.y += p.speed;
          p.x -= 0.55;
          if (p.y > height + 20) {
            p.y = -24;
            p.x = Math.random() * (width + 60);
          }
        }
      } else {
        const color = mode === "dusk" ? "246, 196, 152" : "183, 218, 242";
        for (const p of particles) {
          p.phase += 0.015;
          const alpha = p.opacity * (0.55 + 0.45 * Math.sin(p.phase));
          ctx.fillStyle = `rgba(${color}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();

          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -10) p.y = height + 10;
          if (p.y > height + 10) p.y = -10;
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
        }
      }

      requestAnimationFrame(draw);
    }

    resize();
    spawn(mode);
    window.addEventListener("resize", () => {
      resize();
      spawn(mode);
    });
    requestAnimationFrame(draw);

    return { resetParticles: spawn };
  }

  const ambientEngine = createAmbientCanvas();
  applyMood(currentMood);

  /* ------------------------------------------------------------------------
     7. Synthesized Web Audio: Soft Paper-Turn Whisper + Lo-fi Chill Player
     ------------------------------------------------------------------------ */
  const lofiToggle = document.getElementById("lofi-toggle");
  const deckPlayBtn = document.getElementById("deck-play-btn");
  const lofiPillLabel = document.getElementById("lofi-pill-label");
  const eqMini = document.getElementById("eq-mini");
  const lofiStatus = document.getElementById("lofi-status");
  const rainToggle = document.getElementById("rain-toggle");

  let audioCtx = null;
  let masterGain = null;
  let rainGain = null;
  let isPlaying = false;
  let rainEnabled = true;
  let chordTimer = null;
  let chordIndex = 0;

  const chords = [
    [174.61, 220.0, 261.63, 329.63, 392.0],
    [164.81, 196.0, 246.94, 293.66, 392.0],
    [146.83, 174.61, 220.0, 261.63, 329.63],
    [130.81, 196.0, 246.94, 329.63, 392.0],
  ];

  function ensureAudioContext() {
    if (audioCtx) return audioCtx;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();

    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(audioCtx.destination);

    // Filtered soft rain bed
    const bufferSize = audioCtx.sampleRate * 3;
    const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = data[i];
      data[i] *= 2.4;
    }

    const noiseSource = audioCtx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const rainFilter = audioCtx.createBiquadFilter();
    rainFilter.type = "bandpass";
    rainFilter.frequency.value = 720;
    rainFilter.Q.value = 0.65;

    rainGain = audioCtx.createGain();
    rainGain.gain.value = rainEnabled ? 0.14 : 0.0001;

    noiseSource.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(masterGain);
    noiseSource.start();
    return audioCtx;
  }

  // Soft synthesized paper-page turn sound on explicit click
  function playPaperRustle(opening) {
    try {
      const ctx = ensureAudioContext();
      if (!ctx) return;
      if (ctx.state === "suspended") ctx.resume();

      const now = ctx.currentTime;
      const duration = 0.22;
      const len = Math.floor(ctx.sampleRate * duration);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.sin((i / len) * Math.PI);
        ch[i] = (Math.random() * 2 - 1) * env * 0.22;
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(opening ? 900 : 1500, now);
      filter.frequency.exponentialRampToValueAtTime(opening ? 1900 : 760, now + duration);
      filter.Q.value = 1.2;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    } catch {
      // Ignore audio errors if blocked
    }
  }

  function playWarmChord() {
    if (!audioCtx || !isPlaying) return;
    const now = audioCtx.currentTime;
    const notes = chords[chordIndex % chords.length];
    chordIndex += 1;

    const chordFilter = audioCtx.createBiquadFilter();
    chordFilter.type = "lowpass";
    chordFilter.frequency.setValueAtTime(920, now);
    chordFilter.frequency.exponentialRampToValueAtTime(420, now + 4.4);
    chordFilter.connect(masterGain);

    notes.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const noteGain = audioCtx.createGain();
      osc.type = i === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 9, now);

      const onset = now + i * 0.045;
      const peak = i === 0 ? 0.055 : 0.032;
      noteGain.gain.setValueAtTime(0.0001, onset);
      noteGain.gain.linearRampToValueAtTime(peak, onset + 0.35);
      noteGain.gain.exponentialRampToValueAtTime(0.0008, onset + 4.6);

      osc.connect(noteGain);
      noteGain.connect(chordFilter);

      osc.start(onset);
      osc.stop(onset + 4.8);
    });
  }

  function syncAudioUI(playing) {
    isPlaying = playing;
    if (lofiToggle) lofiToggle.setAttribute("aria-pressed", String(playing));
    if (deckPlayBtn) deckPlayBtn.setAttribute("aria-pressed", String(playing));
    if (eqMini) eqMini.classList.toggle("is-playing", playing);
    if (lofiPillLabel) lofiPillLabel.textContent = playing ? "Đang chill" : "Nhạc chill";
    if (lofiStatus) {
      lofiStatus.textContent = playing
        ? rainEnabled
          ? "Đang phát nhạc và mưa"
          : "Đang phát hợp âm nhẹ"
        : "Nhạc nhẹ và tiếng mưa nền";
    }
  }

  async function toggleLofiPlayback() {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") await ctx.resume();

    const now = ctx.currentTime;
    if (!isPlaying) {
      syncAudioUI(true);
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
      masterGain.gain.linearRampToValueAtTime(0.85, now + 0.7);
      playWarmChord();
      chordTimer = setInterval(playWarmChord, 4200);
    } else {
      syncAudioUI(false);
      clearInterval(chordTimer);
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
    }
  }

  if (lofiToggle) lofiToggle.addEventListener("click", toggleLofiPlayback);
  if (deckPlayBtn) deckPlayBtn.addEventListener("click", toggleLofiPlayback);

  if (rainToggle) {
    rainToggle.addEventListener("click", () => {
      rainEnabled = !rainEnabled;
      rainToggle.classList.toggle("is-on", rainEnabled);
      rainToggle.setAttribute("aria-pressed", String(rainEnabled));

      if (audioCtx && rainGain) {
        const now = audioCtx.currentTime;
        rainGain.gain.cancelScheduledValues(now);
        rainGain.gain.setValueAtTime(rainGain.gain.value, now);
        rainGain.gain.linearRampToValueAtTime(rainEnabled ? 0.14 : 0.0001, now + 0.35);
      }

      if (isPlaying && lofiStatus) {
        lofiStatus.textContent = rainEnabled
          ? "Đang phát nhạc và mưa"
          : "Đang phát hợp âm nhẹ";
      }
    });
  }
})();
