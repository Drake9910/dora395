(() => {
  "use strict";

  const root = document.documentElement;
  const clockEl = document.getElementById("hp-clock");
  const greetingEl = document.getElementById("greeting-text");
  const moodButtons = document.querySelectorAll(".mood-btn");
  const avatarFrame = document.getElementById("avatar-frame");
  const avatarTrigger = document.getElementById("avatar-trigger");
  const reactionLayer = document.getElementById("reaction-layer");
  const toastEl = document.getElementById("toast");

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
     2. Mood Switcher (Đêm mưa / Hoàng hôn / Khuya tĩnh)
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
     3. Toast Helper & Copy Buttons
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
     4. Tactile Avatar Pointer Tilt & Click Reaction
     ------------------------------------------------------------------------ */
  const reactions = ["hehe", "chill thôi ♫", "Hải Phòng", "dora395", "ổn áp nhé"];
  let reactionIdx = 0;

  if (avatarFrame && !prefersReducedMotion) {
    avatarFrame.addEventListener("pointermove", (e) => {
      const rect = avatarFrame.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      avatarFrame.style.transform = `perspective(700px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`;
    });

    avatarFrame.addEventListener("pointerleave", () => {
      avatarFrame.style.transform = "";
    });
  }

  if (avatarTrigger && reactionLayer) {
    avatarTrigger.addEventListener("click", (e) => {
      const rect = reactionLayer.getBoundingClientRect();
      const bubble = document.createElement("span");
      bubble.className = "reaction-bubble";
      bubble.textContent = reactions[reactionIdx % reactions.length];
      reactionIdx += 1;

      const x = e.clientX ? e.clientX - rect.left : rect.width * 0.5;
      const y = e.clientY ? e.clientY - rect.top : rect.height * 0.45;
      bubble.style.left = `${Math.max(54, Math.min(rect.width - 54, x))}px`;
      bubble.style.top = `${Math.max(44, Math.min(rect.height - 44, y))}px`;

      reactionLayer.appendChild(bubble);
      bubble.addEventListener("animationend", () => bubble.remove());
    });
  }

  /* ------------------------------------------------------------------------
     5. Ambient Canvas Engine (Soft Rain / Warm Fireflies / Quiet Stars)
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
            speed: 3.2 + Math.random() * 3.4,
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
     6. Synthesized Web Audio API Lo-fi Chill Player (Zero external MP3 deps)
     Warm Rhodes-style chords + filtered soft rain texture
     ------------------------------------------------------------------------ */
  const lofiToggle = document.getElementById("lofi-toggle");
  const lofiStatus = document.getElementById("lofi-status");
  const rainToggle = document.getElementById("rain-toggle");
  const eqBars = document.getElementById("eq-bars");

  let audioCtx = null;
  let masterGain = null;
  let rainGain = null;
  let isPlaying = false;
  let rainEnabled = true;
  let chordTimer = null;
  let chordIndex = 0;

  // Warm lo-fi jazz chord progression: Fmaj7 -> Em7 -> Dm9 -> Cmaj7
  const chords = [
    [174.61, 220.0, 261.63, 329.63, 392.0],
    [164.81, 196.0, 246.94, 293.66, 392.0],
    [146.83, 174.61, 220.0, 261.63, 329.63],
    [130.81, 196.0, 246.94, 329.63, 392.0],
  ];

  function initAudio() {
    if (audioCtx) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();

    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(audioCtx.destination);

    // Gentle brown/pink-filtered rain loop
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
      // Subtle lo-fi detune for tape warmth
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

  function setPlayingState(playing) {
    isPlaying = playing;
    if (lofiToggle) lofiToggle.setAttribute("aria-pressed", String(playing));
    if (eqBars) eqBars.classList.toggle("is-playing", playing);
    if (lofiStatus) {
      lofiStatus.textContent = playing
        ? rainEnabled
          ? "Đang phát nhạc và mưa"
          : "Đang phát hợp âm nhẹ"
        : "Nhạc nhẹ và tiếng mưa nền";
    }
  }

  if (lofiToggle) {
    lofiToggle.addEventListener("click", async () => {
      initAudio();
      if (audioCtx.state === "suspended") {
        await audioCtx.resume();
      }

      const now = audioCtx.currentTime;
      if (!isPlaying) {
        setPlayingState(true);
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
        masterGain.gain.linearRampToValueAtTime(0.85, now + 0.7);
        playWarmChord();
        chordTimer = setInterval(playWarmChord, 4200);
      } else {
        setPlayingState(false);
        clearInterval(chordTimer);
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(masterGain.gain.value, now);
        masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
      }
    });
  }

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
