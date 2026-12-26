(function (global) {
  "use strict";

  const AirShield = (global.AirShield = global.AirShield || {});

  function renderTimeline(container, bestTextEl, hourly, profile, lang) {
    if (!container || !Array.isArray(hourly) || hourly.length === 0) return;

    const scored = hourly.slice(0, 12).map((h) => {
      const score = AirShield.Safety.computeHourScore(
        h.aqi,
        h.feelsLike,
        h.uv,
        profile.asthmaMode,
        profile.activity
      );
      return { ...h, score };
    });

    let bestHour = scored[0];
    scored.forEach((item) => {
      if (item.score > bestHour.score) bestHour = item;
    });

    if (bestTextEl) {
      if (lang === "bn") {
        bestTextEl.textContent =
          `আজকের সেরা সময়: ${bestHour.label} (সেফপ্লে স্কোর ${bestHour.score}/100, AQI ${bestHour.aqi}, তাপ ${bestHour.feelsLike}°C)`;
      } else {
        bestTextEl.textContent =
          `Best upcoming play window: ${bestHour.label} (Score ${bestHour.score}/100 • AQI ${bestHour.aqi} • Feels like ${bestHour.feelsLike}°C)`;
      }
    }

    container.innerHTML = scored
      .map((item) => {
        const cls = item.score >= 75 ? "good" : item.score >= 50 ? "moderate" : "unhealthy";
        const isBest = item === bestHour;
        const heightPct = Math.max(14, item.score);
        return `
          <div class="hour-col ${isBest ? "best-hour" : ""}" title="${item.label}: Score ${item.score}/100, AQI ${item.aqi}, Feels ${item.feelsLike}°C, UV ${item.uv}">
            ${isBest ? `<span class="best-star">★ Best</span>` : `<span class="best-star">&nbsp;</span>`}
            <span class="hour-score">${item.score}</span>
            <div class="bar-wrap">
              <div class="hour-bar ${cls}" style="height: ${heightPct}%"></div>
            </div>
            <span class="hour-label">${item.label}</span>
          </div>
        `;
      })
      .join("");
  }

  AirShield.Chart = { renderTimeline };
})(window);
