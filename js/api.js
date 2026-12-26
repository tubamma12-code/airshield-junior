(function (global) {
  "use strict";

  const AirShield = (global.AirShield = global.AirShield || {});

  const GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search";
  const AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";
  const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

  async function fetchJson(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) {
        throw new Error("HTTP " + res.status);
      }
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function searchCities(query) {
    const clean = (query || "").trim();
    if (!clean) return [];
    const url = `${GEOCODE_URL}?name=${encodeURIComponent(clean)}&count=6&language=en&format=json`;
    const data = await fetchJson(url);
    return Array.isArray(data.results) ? data.results : [];
  }

  function buildOfflineFallback(cityName) {
    const now = new Date();
    const hourly = [];
    for (let i = 0; i < 12; i++) {
      const dt = new Date(now.getTime() + i * 3600 * 1000);
      const hr = dt.getHours();
      const label = formatHourLabel(hr);
      const baseAqi = hr >= 18 || hr <= 8 ? 145 : 108;
      const baseTemp = hr >= 11 && hr <= 15 ? 35 : 29;
      const baseUv = hr >= 10 && hr <= 15 ? 7 : 1;
      hourly.push({
        label,
        aqi: baseAqi,
        pm25: Math.round(baseAqi * 0.42),
        feelsLike: baseTemp,
        uv: baseUv
      });
    }

    return {
      source: "offline",
      cityName: cityName || "Dhaka, Bangladesh (Sample)",
      updatedAt: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      current: {
        usAqi: 132,
        pm25: 48.5,
        tempC: 31,
        feelsLikeC: 35,
        humidity: 68,
        uvIndex: 6.2,
        windKmh: 9
      },
      hourly
    };
  }

  function formatHourLabel(hour24) {
    const suffix = hour24 >= 12 ? "PM" : "AM";
    const h = hour24 % 12 === 0 ? 12 : hour24 % 12;
    return `${h}${suffix}`;
  }

  function extractNext12Hours(aqData, wxData) {
    const aqTimes = (aqData.hourly && aqData.hourly.time) || [];
    const wxTimes = (wxData.hourly && wxData.hourly.time) || [];
    const currentIso = (wxData.current && wxData.current.time) || (aqData.current && aqData.current.time) || "";
    const currentPrefix = currentIso.slice(0, 13);

    let startIdx = aqTimes.findIndex((t) => t.slice(0, 13) >= currentPrefix);
    if (startIdx < 0) startIdx = 0;

    const wxIndexMap = new Map();
    wxTimes.forEach((t, idx) => wxIndexMap.set(t.slice(0, 13), idx));

    const slice = [];
    for (let offset = 0; offset < 12; offset++) {
      const i = startIdx + offset;
      if (i >= aqTimes.length) break;
      const tStr = aqTimes[i];
      const wxIdx = wxIndexMap.get(tStr.slice(0, 13));
      const hourNum = Number(tStr.slice(11, 13));

      const aqi = aqData.hourly.us_aqi ? aqData.hourly.us_aqi[i] : null;
      const pm25 = aqData.hourly.pm2_5 ? aqData.hourly.pm2_5[i] : null;
      const aqUv = aqData.hourly.uv_index ? aqData.hourly.uv_index[i] : null;
      const wxUv = wxIdx !== undefined && wxData.hourly && wxData.hourly.uv_index ? wxData.hourly.uv_index[wxIdx] : null;
      const feelsLike =
        wxIdx !== undefined && wxData.hourly && wxData.hourly.apparent_temperature
          ? wxData.hourly.apparent_temperature[wxIdx]
          : null;

      slice.push({
        label: offset === 0 ? "Now" : formatHourLabel(Number.isFinite(hourNum) ? hourNum : 0),
        aqi: typeof aqi === "number" ? Math.round(aqi) : 50,
        pm25: typeof pm25 === "number" ? Math.round(pm25 * 10) / 10 : 12,
        feelsLike: typeof feelsLike === "number" ? Math.round(feelsLike) : 26,
        uv: typeof (aqUv ?? wxUv) === "number" ? Math.round((aqUv ?? wxUv) * 10) / 10 : 0
      });
    }
    return slice;
  }

  async function fetchEnvironmentalData(lat, lon, cityName) {
    const aqUrl =
      `${AIR_QUALITY_URL}?latitude=${lat}&longitude=${lon}` +
      `&current=us_aqi,european_aqi,pm10,pm2_5,uv_index` +
      `&hourly=us_aqi,pm2_5,uv_index&forecast_days=2&timezone=auto`;

    const wxUrl =
      `${WEATHER_URL}?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
      `&hourly=temperature_2m,apparent_temperature,uv_index&forecast_days=2&timezone=auto`;

    try {
      const [aqData, wxData] = await Promise.all([fetchJson(aqUrl), fetchJson(wxUrl)]);
      const hourly = extractNext12Hours(aqData, wxData);
      const aqCur = aqData.current || {};
      const wxCur = wxData.current || {};
      const fallbackHour = hourly[0] || {};

      const usAqi = typeof aqCur.us_aqi === "number" ? Math.round(aqCur.us_aqi) : (fallbackHour.aqi ?? 45);
      const pm25 = typeof aqCur.pm2_5 === "number" ? Math.round(aqCur.pm2_5 * 10) / 10 : (fallbackHour.pm25 ?? 10);
      const tempC = typeof wxCur.temperature_2m === "number" ? Math.round(wxCur.temperature_2m) : 25;
      const feelsLikeC = typeof wxCur.apparent_temperature === "number" ? Math.round(wxCur.apparent_temperature) : tempC;
      const humidity = typeof wxCur.relative_humidity_2m === "number" ? Math.round(wxCur.relative_humidity_2m) : 55;
      const uvIndex = typeof aqCur.uv_index === "number"
        ? Math.round(aqCur.uv_index * 10) / 10
        : (fallbackHour.uv ?? 0);
      const windKmh = typeof wxCur.wind_speed_10m === "number" ? Math.round(wxCur.wind_speed_10m) : 8;

      return {
        source: "live",
        cityName,
        updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        current: { usAqi, pm25, tempC, feelsLikeC, humidity, uvIndex, windKmh },
        hourly
      };
    } catch (err) {
      console.warn("Open-Meteo fetch failed, using offline sample:", err);
      return buildOfflineFallback(cityName);
    }
  }

  AirShield.API = {
    searchCities,
    fetchEnvironmentalData
  };
})(window);
