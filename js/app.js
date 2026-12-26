(function (global) {
  "use strict";

  const AirShield = (global.AirShield = global.AirShield || {});

  const STORAGE_KEY_WATER = "airshield_water_v1";

  const state = {
    lang: "en",
    lat: 23.8103,
    lon: 90.4125,
    cityName: "Dhaka, Bangladesh",
    asthmaMode: false,
    activity: "sports",
    simMode: false,
    envData: null,
    waterCount: 0,
    lastSpeechText: "",
    isSpeaking: false
  };

  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function loadWaterCount() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_WATER);
      if (!raw) return 0;
      const parsed = JSON.parse(raw);
      return parsed.date === getTodayKey() ? Number(parsed.count) || 0 : 0;
    } catch {
      return 0;
    }
  }

  function saveWaterCount(count) {
    try {
      localStorage.setItem(
        STORAGE_KEY_WATER,
        JSON.stringify({ date: getTodayKey(), count })
      );
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

  function el(id) {
    return document.getElementById(id);
  }

  function showBanner(msg) {
    const banner = el("status-banner");
    if (!banner) return;
    if (!msg) {
      banner.classList.add("hidden");
      banner.textContent = "";
      return;
    }
    banner.textContent = msg;
    banner.classList.remove("hidden");
  }

  function applyStaticTranslations() {
    const dict = AirShield.Safety.I18N[state.lang] || AirShield.Safety.I18N.en;
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.getAttribute("data-i18n");
      if (dict[key]) node.textContent = dict[key];
    });
  }

  function renderWaterWidget(targetGlasses) {
    const row = el("glasses-row");
    const countEl = el("hydration-count");
    if (!row || !countEl) return;

    let html = "";
    for (let i = 0; i < targetGlasses; i++) {
      const filled = i < state.waterCount ? "filled" : "";
      html += `<span class="water-cup ${filled}" title="Glass ${i + 1}"></span>`;
    }
    row.innerHTML = html;
    countEl.textContent = `${state.waterCount} / ${targetGlasses}`;
  }

  function getActiveMetrics() {
    if (state.simMode) {
      const usAqi = Number(el("sim-aqi").value);
      const feelsLikeC = Number(el("sim-temp").value);
      const uvIndex = Number(el("sim-uv").value);
      const pm25 = Math.round(usAqi * 0.43 * 10) / 10;
      return {
        source: "sim",
        cityName: `${state.cityName} (Simulated)`,
        updatedAt: "Simulator Active",
        current: {
          usAqi,
          pm25,
          tempC: feelsLikeC - 2,
          feelsLikeC,
          humidity: 65,
          uvIndex,
          windKmh: 6
        },
        hourly: buildSimulatedHourly(usAqi, feelsLikeC, uvIndex)
      };
    }
    return state.envData;
  }

  function buildSimulatedHourly(aqi, feels, uv) {
    const hours = [];
    for (let i = 0; i < 12; i++) {
      const factor = i >= 6 ? 0.65 : 1 - i * 0.04;
      hours.push({
        label: i === 0 ? "Now" : `+${i}h`,
        aqi: Math.max(18, Math.round(aqi * factor)),
        feelsLike: Math.max(16, Math.round(feels - i * 0.5)),
        uv: Math.max(0, Math.round((uv - i * 0.6) * 10) / 10)
      });
    }
    return hours;
  }

  function renderAll() {
    applyStaticTranslations();
    const data = getActiveMetrics();
    if (!data) return;

    const cur = data.current;
    const safety = AirShield.Safety.evaluateSafety(cur, {
      asthmaMode: state.asthmaMode,
      activity: state.activity,
      lang: state.lang
    });

    state.lastSpeechText = safety.speechText;

    // Hero styling & text
    const hero = el("verdict-hero");
    hero.className = `verdict-hero card level-${safety.level}`;

    const badge = el("data-source-badge");
    if (data.source === "live") {
      badge.className = "source-badge live";
      badge.textContent = "● LIVE OPEN-METEO";
    } else if (data.source === "sim") {
      badge.className = "source-badge sim";
      badge.textContent = "🧪 SIMULATOR";
    } else {
      badge.className = "source-badge offline";
      badge.textContent = "⚡ OFFLINE SAMPLE";
    }

    el("location-name").textContent = data.cityName;
    el("updated-time").textContent = data.updatedAt;
    el("verdict-pill").textContent = safety.verdictPill;
    el("safety-score").textContent = String(safety.score);
    el("verdict-headline").textContent = safety.headline;
    el("verdict-summary").textContent = safety.summary;

    el("metric-aqi").textContent = `${cur.usAqi}`;
    el("metric-pm25").textContent = `${cur.pm25} µg/m³`;
    el("metric-temp").textContent = `${cur.feelsLikeC}°C`;
    el("metric-uv").textContent = `${cur.uvIndex}`;
    el("metric-humidity").textContent = `${cur.humidity}%`;

    // Mascot
    AirShield.Mascot.renderMascot(el("mascot-container"), safety);

    // 4 Action Cards
    updateActionCard("play", safety.play);
    updateActionCard("mask", safety.mask);
    updateActionCard("water", safety.water);
    updateActionCard("sun", safety.sun);
    renderWaterWidget(safety.water.glassesTarget);

    // Hourly timeline
    AirShield.Chart.renderTimeline(
      el("hourly-timeline"),
      el("best-window-text"),
      data.hourly,
      { asthmaMode: state.asthmaMode, activity: state.activity },
      state.lang
    );

    // Quiz
    AirShield.Quiz.initQuiz(el("quiz-container"), el("quiz-score"), state.lang);
  }

  function updateActionCard(prefix, info) {
    const tagEl = el(`${prefix}-tag`);
    const bodyEl = el(`${prefix}-advice`);
    if (tagEl) {
      tagEl.textContent = info.tag;
      tagEl.className = `tag ${info.level || "good"}`;
    }
    if (bodyEl) bodyEl.textContent = info.text;
  }

  async function loadLocation(lat, lon, cityName) {
    state.lat = lat;
    state.lon = lon;
    state.cityName = cityName;
    state.simMode = false;
    el("simulator-drawer").classList.add("hidden");
    showBanner("");
    el("updated-time").textContent = "Fetching live data...";

    state.envData = await AirShield.API.fetchEnvironmentalData(lat, lon, cityName);
    if (state.envData.source === "offline") {
      showBanner(
        state.lang === "bn"
          ? "ইন্টারনেট সংযোগ না থাকায় নমুনা ডেটা দেখানো হচ্ছে। লাইভ ডেটার জন্য অনলাইনে পেজ রিফ্রেশ করুন।"
          : "Live API unreachable right now — showing built-in offline sample data. Connect to internet for live Open-Meteo readings."
      );
    }
    renderAll();
  }

  function bindEvents() {
    // Quick city preset chips
    document.querySelectorAll(".quick-cities .chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll(".quick-cities .chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        loadLocation(Number(chip.dataset.lat), Number(chip.dataset.lon), chip.dataset.name);
      });
    });

    // City search form
    const searchForm = el("city-search-form");
    const searchInput = el("city-input");
    const dropdown = el("search-results");

    searchForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const q = searchInput.value.trim();
      if (!q) return;
      dropdown.innerHTML = "";
      dropdown.classList.add("hidden");
      showBanner("");
      try {
        const results = await AirShield.API.searchCities(q);
        if (!results.length) {
          showBanner(`No city matched "${q}". Try another spelling like "Dhaka" or "London".`);
          return;
        }
        if (results.length === 1) {
          const r = results[0];
          const label = [r.name, r.admin1, r.country].filter(Boolean).join(", ");
          loadLocation(r.latitude, r.longitude, label);
          return;
        }
        dropdown.innerHTML = results
          .map((r, idx) => {
            const label = [r.name, r.admin1, r.country].filter(Boolean).join(", ");
            return `<li><button type="button" data-idx="${idx}">${label}</button></li>`;
          })
          .join("");
        dropdown.classList.remove("hidden");
        dropdown.querySelectorAll("button").forEach((btn) => {
          btn.addEventListener("click", () => {
            const chosen = results[Number(btn.dataset.idx)];
            const label = [chosen.name, chosen.admin1, chosen.country].filter(Boolean).join(", ");
            dropdown.classList.add("hidden");
            searchInput.value = chosen.name;
            loadLocation(chosen.latitude, chosen.longitude, label);
          });
        });
      } catch {
        showBanner("Could not search cities right now (check internet connection). You can still use Quick Compare or Test Simulator!");
      }
    });

    document.addEventListener("click", (e) => {
      if (!searchForm.contains(e.target)) dropdown.classList.add("hidden");
    });

    // GPS button
    el("btn-gps").addEventListener("click", () => {
      if (!navigator.geolocation) {
        showBanner("GPS is not supported in this browser. Please search your city instead.");
        return;
      }
      showBanner("Finding your GPS coordinates...");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Math.round(pos.coords.latitude * 1000) / 1000;
          const lon = Math.round(pos.coords.longitude * 1000) / 1000;
          loadLocation(lat, lon, `My Location (${lat}, ${lon})`);
        },
        () => {
          showBanner("Location permission denied or unavailable. Select a city above instead.");
        },
        { timeout: 8000 }
      );
    });

    // Profile controls
    el("asthma-toggle").addEventListener("change", (e) => {
      state.asthmaMode = e.target.checked;
      renderAll();
    });

    el("activity-select").addEventListener("change", (e) => {
      state.activity = e.target.value;
      renderAll();
    });

    // Language toggle
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".lang-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.lang = btn.dataset.lang;
        if ("speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
        state.isSpeaking = false;
        renderAll();
      });
    });

    // Water tracker
    el("btn-drink-water").addEventListener("click", () => {
      state.waterCount += 1;
      saveWaterCount(state.waterCount);
      renderAll();
    });

    el("btn-reset-water").addEventListener("click", () => {
      state.waterCount = 0;
      saveWaterCount(0);
      renderAll();
    });

    // Read Aloud via Web Speech API (kid-friendly voice + Stop toggle)
    function updateReadButtonUI() {
      const btn = el("btn-read-aloud");
      if (!btn) return;
      const iconSpan = btn.querySelector("span[aria-hidden='true']");
      const textSpan = btn.querySelector("[data-i18n='readAloud']");
      const dict = AirShield.Safety.I18N[state.lang] || AirShield.Safety.I18N.en;
      if (state.isSpeaking) {
        if (iconSpan) iconSpan.textContent = "⏹️";
        if (textSpan) textSpan.textContent = state.lang === "bn" ? "থামাও" : "Stop Voice";
      } else {
        if (iconSpan) iconSpan.textContent = "🔊";
        if (textSpan) textSpan.textContent = dict.readAloud;
      }
    }

    function pickKidFriendlyVoice(lang) {
      const voices = window.speechSynthesis.getVoices() || [];
      const prefix = lang === "bn" ? "bn" : "en";
      const matching = voices.filter((v) => (v.lang || "").toLowerCase().startsWith(prefix));
      if (!matching.length) return null;

      const preferred = ["ana", "aria", "jenny", "zira", "samantha", "google", "natural", "nabanita", "tanisha", "female"];
      let best = matching[0];
      let bestScore = -1;
      for (const v of matching) {
        const name = (v.name || "").toLowerCase();
        let score = 0;
        preferred.forEach((kw, idx) => {
          if (name.includes(kw)) score += preferred.length - idx;
        });
        if (score > bestScore) {
          bestScore = score;
          best = v;
        }
      }
      return best;
    }

    if ("speechSynthesis" in window && typeof window.speechSynthesis.getVoices === "function") {
      window.speechSynthesis.getVoices();
    }

    el("btn-read-aloud").addEventListener("click", () => {
      if (!("speechSynthesis" in window)) {
        showBanner("Voice reading is not supported in this browser.");
        return;
      }
      if (state.isSpeaking || window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        state.isSpeaking = false;
        updateReadButtonUI();
        return;
      }

      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(state.lastSpeechText);
      const chosenVoice = pickKidFriendlyVoice(state.lang);
      if (chosenVoice) utter.voice = chosenVoice;
      utter.lang = state.lang === "bn" ? "bn-BD" : "en-US";
      utter.pitch = 1.22;
      utter.rate = 0.98;

      utter.onend = () => {
        state.isSpeaking = false;
        updateReadButtonUI();
      };
      utter.onerror = () => {
        state.isSpeaking = false;
        updateReadButtonUI();
      };

      state.isSpeaking = true;
      updateReadButtonUI();
      window.speechSynthesis.speak(utter);
    });

    // Simulator drawer
    const simDrawer = el("simulator-drawer");
    el("btn-open-sim").addEventListener("click", () => {
      const opening = simDrawer.classList.toggle("hidden") === false;
      state.simMode = opening;
      renderAll();
    });

    el("btn-exit-sim").addEventListener("click", () => {
      simDrawer.classList.add("hidden");
      state.simMode = false;
      renderAll();
    });

    ["sim-aqi", "sim-temp", "sim-uv"].forEach((id) => {
      el(id).addEventListener("input", () => {
        el("sim-aqi-val").textContent = el("sim-aqi").value;
        el("sim-temp-val").textContent = el("sim-temp").value;
        el("sim-uv-val").textContent = el("sim-uv").value;
        state.simMode = true;
        renderAll();
      });
    });

    document.querySelectorAll(".sim-preset").forEach((btn) => {
      btn.addEventListener("click", () => {
        el("sim-aqi").value = btn.dataset.aqi;
        el("sim-temp").value = btn.dataset.feels;
        el("sim-uv").value = btn.dataset.uv;
        el("sim-aqi-val").textContent = btn.dataset.aqi;
        el("sim-temp-val").textContent = btn.dataset.feels;
        el("sim-uv-val").textContent = btn.dataset.uv;
        state.simMode = true;
        renderAll();
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    state.waterCount = loadWaterCount();
    bindEvents();
    const firstPreset = document.querySelector(".quick-cities .chip");
    if (firstPreset) firstPreset.classList.add("active");
    loadLocation(state.lat, state.lon, state.cityName);
  });
})(window);
