(function (global) {
  "use strict";

  const AirShield = (global.AirShield = global.AirShield || {});

  const I18N = {
    en: {
      tagline: "SafePlay: Live Air & Heat Guide for Kids",
      readAloud: "Read Aloud",
      testMode: "Test Simulator",
      checkBtn: "Check Safety",
      useGps: "Use My Location",
      quickCompare: "Quick Compare:",
      asthmaMode: "Asthma / Sensitive Lungs",
      activityLabel: "Activity:",
      simTitle: "Demo & Emergency Scenario Simulator",
      simDesc: "Test how AirShield Junior protects kids during extreme pollution or heatwaves, then return to live data anytime.",
      backToLive: "Return to Live Data",
      tempLabel: "Feels Like",
      humidityLabel: "Humidity",
      playTitle: "Outdoor Play & Sports",
      maskTitle: "Mask Shield",
      waterTitle: "Water Tracker",
      sunTitle: "Sun & Heat Shield",
      timelineTitle: "Next 12 Hours: Best Time to Play",
      scienceTitle: "What Do These Numbers Mean?",
      scienceSub: "Simple science behind your SafePlay score",
      quizTitle: "Quick AirShield Safety Challenge",
      quizSub: "Test your outdoor smarts in 4 fun questions and earn your Junior Guardian badge!",
      scoreLabel: "Badge Score:",
      sci1Title: "Tiny Invisible Dust",
      sci1Body: "PM2.5 specks are 30x thinner than one strand of your hair! Breathing too many makes lungs tired during running.",
      sci2Title: "\"Feels Like\" Temperature",
      sci2Body: "High humidity stops sweat from cooling your skin, so 34°C can feel like 41°C to your body. Water keeps your engine cool!",
      sci3Title: "Sun Ray Strength",
      sci3Body: "Even on cloudy days, UV above 6 can sunburn skin in 20 minutes. A hat and shade keep outdoor play safe."
    },
    bn: {
      tagline: "সেফপ্লে: শিশুদের লাইভ বায়ু ও তাপপ্রবাহ গাইড",
      readAloud: "শুনে নাও",
      testMode: "টেস্ট সিমুলেটর",
      checkBtn: "নিরাপত্তা দেখো",
      useGps: "আমার অবস্থান",
      quickCompare: "দ্রুত তুলনা:",
      asthmaMode: "অ্যাজমা / সংবেদনশীল ফুসফুস",
      activityLabel: "কাজের ধরন:",
      simTitle: "ডেমো ও জরুরি পরিস্থিতি সিমুলেটর",
      simDesc: "অতিরিক্ত দূষণ বা তাপপ্রবাহে অ্যাপ কীভাবে শিশুদের সতর্ক করে তা পরীক্ষা করুন, এরপর লাইভ ডেটায় ফিরুন।",
      backToLive: "লাইভ ডেটায় ফিরুন",
      tempLabel: "অনুভূত তাপ",
      humidityLabel: "আর্দ্রতা",
      playTitle: "বাইরে খেলাধুলা",
      maskTitle: "মাস্ক সুরক্ষা",
      waterTitle: "পানি পানের হিসাব",
      sunTitle: "রোদ ও তাপ সুরক্ষা",
      timelineTitle: "পরবর্তী ১২ ঘণ্টা: খেলার সেরা সময়",
      scienceTitle: "এই সংখ্যাগুলোর মানে কী?",
      scienceSub: "সহজ বিজ্ঞানে জানো পরিবেশের অবস্থা",
      quizTitle: "ছোট্ট সেফটি কুইজ চ্যালেঞ্জ",
      quizSub: "৪টি মজার প্রশ্নের উত্তর দিয়ে জিতে নাও জুনিয়র গার্ডিয়ান ব্যাজ!",
      scoreLabel: "স্কোর:",
      sci1Title: "অদৃশ্য সূক্ষ্ম ধূলিকণা",
      sci1Body: "PM2.5 কণা আমাদের চুলের চেয়ে প্রায় ৩০ গুণ সরু! দৌড়ানোর সময় এটি ফুসফুসকে ক্লান্ত করে দেয়।",
      sci2Title: "\"অনুভূত\" তাপমাত্রা",
      sci2Body: "বাতাসে আর্দ্রতা বেশি থাকলে ঘাম শুকায় না, ফলে ৩৪°C তাপমাত্রাও ৪১°C-এর মতো গরম লাগে। তাই পানি খাওয়া জরুরি!",
      sci3Title: "সূর্যের UV রশ্মি",
      sci3Body: "মেঘলা দিনেও UV ৬-এর বেশি হলে ত্বকের ক্ষতি হতে পারে। টুপি ও ছায়ায় খেললে সুরক্ষা থাকে।"
    }
  };

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  /**
   * Computes a 0-100 SafePlay score shared by the hero card and the 12-hour forecast chart.
   */
  function computeHourScore(aqi, feelsLikeC, uvIndex, asthmaMode, activity) {
    const asthmaBoost = asthmaMode ? 1.28 : 1.0;
    const activityMult = activity === "sports" ? 1.15 : activity === "play" ? 1.0 : 0.85;

    let aqiPenalty = 0;
    if (aqi > 50) {
      aqiPenalty = ((aqi - 50) / 150) * 58 * asthmaBoost * activityMult;
    }

    let heatPenalty = 0;
    if (feelsLikeC >= 30) {
      heatPenalty = ((feelsLikeC - 29) / 15) * 40 * activityMult;
    } else if (feelsLikeC <= 5) {
      heatPenalty = ((6 - feelsLikeC) / 10) * 18;
    }

    let uvPenalty = 0;
    if (uvIndex >= 6) {
      uvPenalty = ((uvIndex - 5) / 7) * 18;
    }

    return Math.round(clamp(100 - aqiPenalty - heatPenalty - uvPenalty, 5, 100));
  }

  function evaluateSafety(metrics, options) {
    const { usAqi, pm25, feelsLikeC, humidity, uvIndex } = metrics;
    const { asthmaMode = false, activity = "sports", lang = "en" } = options || {};

    const score = computeHourScore(usAqi, feelsLikeC, uvIndex, asthmaMode, activity);
    const aqiDangerLine = asthmaMode ? 105 : 151;
    const aqiWarnLine = asthmaMode ? 65 : 101;
    const heatDangerLine = activity === "sports" ? 39 : 41;
    const heatWarnLine = activity === "sports" ? 33 : 35;

    let level = "good";
    if (score < 45 || usAqi >= aqiDangerLine || feelsLikeC >= heatDangerLine) {
      level = "danger";
    } else if (score < 65 || usAqi >= aqiWarnLine || feelsLikeC >= heatWarnLine) {
      level = "caution";
    } else if (score < 82 || usAqi > 50 || uvIndex >= 6 || feelsLikeC >= 30) {
      level = "moderate";
    }

    const needsMask = usAqi >= aqiWarnLine;
    const strongMask = usAqi >= aqiDangerLine;
    const needsHat = uvIndex >= 5 || feelsLikeC >= 31;

    // Personalized hydration goal (glasses of ~250ml water)
    let glassesTarget = 6;
    if (feelsLikeC >= 38) glassesTarget = 11;
    else if (feelsLikeC >= 33) glassesTarget = 9;
    else if (feelsLikeC >= 28) glassesTarget = 8;
    else if (feelsLikeC >= 22) glassesTarget = 7;
    if (activity === "sports") glassesTarget += 1;
    if (humidity >= 75 && feelsLikeC >= 30) glassesTarget += 1;
    glassesTarget = clamp(glassesTarget, 6, 12);

    if (lang === "bn") {
      return buildBengaliAdvice({
        level, score, usAqi, pm25, feelsLikeC, uvIndex,
        asthmaMode, needsMask, strongMask, needsHat, glassesTarget
      });
    }
    return buildEnglishAdvice({
      level, score, usAqi, pm25, feelsLikeC, uvIndex,
      asthmaMode, needsMask, strongMask, needsHat, glassesTarget
    });
  }

  function buildEnglishAdvice(d) {
    const pills = {
      good: "GREAT FOR PLAY",
      moderate: "PLAY WITH CARE",
      caution: "SHORT BREAKS & SHIELD",
      danger: "STAY INDOORS"
    };

    const headlines = {
      good: "Green Light! Safe for Outdoor Fun",
      moderate: "Mostly Safe — Just Pack Water & Shade",
      caution: d.asthmaMode
        ? "Yellow Alert for Sensitive Lungs — Take It Easy"
        : "Take Short Breaks — Air or Heat Is Getting Heavy",
      danger: "Red Alert! Better to Play Indoors Today"
    };

    const summaries = {
      good: `Air quality is clean (AQI ${d.usAqi}) and temperature feels like ${d.feelsLikeC}°C. Great weather for outdoor games!`,
      moderate: `Conditions are okay (AQI ${d.usAqi}, feels like ${d.feelsLikeC}°C). Stay hydrated and rest in shade every 20 minutes.`,
      caution: `Air (AQI ${d.usAqi}) or heat (${d.feelsLikeC}°C) can tire kids out faster. Keep play short and follow the shield tips below.`,
      danger: `High health load today (AQI ${d.usAqi}, feels like ${d.feelsLikeC}°C). Switch soccer or running to indoor games and keep rescue inhalers handy if needed.`
    };

    const play =
      d.level === "good"
        ? { tag: "Unlimited Play", level: "good", text: "Go enjoy soccer, cycling, or park games! Take quick sips of water during breaks." }
        : d.level === "moderate"
          ? { tag: "Up to 60 mins", level: "moderate", text: "Outdoor sports are fine, with 5-minute shade & water breaks every 20 minutes." }
          : d.level === "caution"
            ? { tag: "Max 20–30 mins", level: "caution", text: "Choose light games instead of intense sprinting. Stop immediately if you cough or feel dizzy." }
            : { tag: "Indoor Games Only", level: "danger", text: "Skip outdoor PE/sports right now. Try indoor stretching, board games, or wait for a cleaner hour below." };

    const mask = !d.needsMask
      ? { tag: "No Mask Needed", level: "good", text: `PM2.5 is ${d.pm25} µg/m³ — clean enough to breathe comfortably without a mask.`, needsMask: false }
      : !d.strongMask
        ? { tag: "Mask Recommended", level: "caution", text: `AQI is ${d.usAqi}. Wear a comfortable surgical or KN95 kids' mask while walking or commuting outdoors.`, needsMask: true }
        : { tag: "N95 / KN95 Required", level: "danger", text: `Heavy particle pollution (PM2.5 ${d.pm25} µg/m³). Wear a well-fitted KN95/N95 mask if you must go outside.`, needsMask: true };

    const water = {
      tag: `${d.glassesTarget} glasses today`,
      level: d.feelsLikeC >= 35 ? "caution" : "good",
      glassesTarget: d.glassesTarget,
      text:
        d.feelsLikeC >= 33
          ? `Because it feels like ${d.feelsLikeC}°C, drink ${d.glassesTarget} glasses today — 1 glass before going out and sips every 15 minutes!`
          : `Aim for ${d.glassesTarget} glasses of water today to keep your energy and focus sharp.`
    };

    const sun =
      d.uvIndex >= 8
        ? { tag: `Very High UV (${d.uvIndex})`, level: "danger", needsHat: true, text: "Wear sunscreen, sunglasses, and a wide cap. Avoid direct noon sun between 11 AM and 3 PM." }
        : d.uvIndex >= 5
          ? { tag: `Moderate-High UV (${d.uvIndex})`, level: "moderate", needsHat: true, text: "Put on a cap and sunscreen before heading to the playground, and play in shaded areas." }
          : d.feelsLikeC >= 33
            ? { tag: `Heat Caution (${d.feelsLikeC}°C)`, level: "caution", needsHat: true, text: "Wear light cotton clothes and stick to shaded spots to avoid heat exhaustion." }
            : { tag: `Low UV (${d.uvIndex})`, level: "good", needsHat: false, text: "Gentle sun! Comfortable clothes are enough right now." };

    return {
      level: d.level,
      score: d.score,
      verdictPill: pills[d.level],
      headline: headlines[d.level],
      summary: summaries[d.level],
      play,
      mask,
      water,
      sun,
      speechText: `${headlines[d.level]}. SafePlay score is ${d.score} out of 100. ${play.text} ${mask.text} Drink ${d.glassesTarget} glasses of water today.`
    };
  }

  function buildBengaliAdvice(d) {
    const pills = {
      good: "খেলার জন্য নিরাপদ",
      moderate: "সতর্ক হয়ে খেলো",
      caution: "কম সময় ও সুরক্ষা নাও",
      danger: "ঘরের ভেতরে থাকো"
    };

    const headlines = {
      good: "সবুজ সংকেত! বাইরে খেলাধুলা সম্পূর্ণ নিরাপদ",
      moderate: "মোটামুটি নিরাপদ — পানি ও ছায়ায় বিশ্রাম নিও",
      caution: d.asthmaMode
        ? "সংবেদনশীল ফুসফুসের জন্য সতর্কতা — হালকা খেলা বেছে নাও"
        : "বাতাস বা তাপ কিছুটা বেশি — অল্প সময় বাইরে খেলো",
      danger: "লাল সংকেত! আজ বাইরে নয়, ঘরের ভেতরে খেলো"
    };

    const summaries = {
      good: `বাতাস পরিষ্কার (AQI ${d.usAqi}) এবং অনুভূত তাপমাত্রা ${d.feelsLikeC}°C। ফুটবল বা সাইক্লিংয়ের জন্য দারুণ আবহাওয়া!`,
      moderate: `অবস্থা মোটামুটি ভালো (AQI ${d.usAqi}, অনুভূত তাপ ${d.feelsLikeC}°C)। প্রতি ২০ মিনিট পরপর ছায়ায় পানি খাও।`,
      caution: `দূষণ (AQI ${d.usAqi}) বা গরম (${d.feelsLikeC}°C) শিশুদের দ্রুত ক্লান্ত করতে পারে। নিচের নির্দেশনা মেনে চলো।`,
      danger: `আজ স্বাস্থ্যঝুঁকি বেশি (AQI ${d.usAqi}, অনুভূত তাপ ${d.feelsLikeC}°C)। বাইরে দৌড়ঝাঁপ বাদ দিয়ে ঘরের ভেতরে থাকাই নিরাপদ।`
    };

    const play =
      d.level === "good"
        ? { tag: "স্বাভাবিক খেলা", level: "good", text: "ফুটবল, ক্রিকেট বা পার্কে খেলা যাবে। মাঝে মাঝে পানি খেতে ভুলো না।" }
        : d.level === "moderate"
          ? { tag: "সর্বোচ্চ ৬০ মিনিট", level: "moderate", text: "বাইরে খেলা যাবে, তবে প্রতি ২০ মিনিটে ৫ মিনিট ছায়ায় বিশ্রাম নাও।" }
          : d.level === "caution"
            ? { tag: "২০–৩০ মিনিট", level: "caution", text: "ভারী দৌড়াদৌড়ির বদলে হালকা খেলা খেলো। কাশি বা মাথা ঘোরলে সাথে সাথে থেমে যাও।" }
            : { tag: "শুধু ঘরের ভেতর", level: "danger", text: "এই মুহূর্তে বাইরে খেলা বন্ধ রাখো। নিচের সময়সূচি দেখে পরিষ্কার সময়ের জন্য অপেক্ষা করো।" };

    const mask = !d.needsMask
      ? { tag: "মাস্ক লাগবে না", level: "good", text: `PM2.5 এখন ${d.pm25} µg/m³ — মাস্ক ছাড়াই আরামে শ্বাস নেওয়া যাবে।`, needsMask: false }
      : !d.strongMask
        ? { tag: "মাস্ক পরা ভালো", level: "caution", text: `AQI ${d.usAqi}। স্কুল বা রাস্তায় বের হলে শিশুদের আরামদায়ক সার্জিক্যাল বা KN95 মাস্ক পরো।`, needsMask: true }
        : { tag: "KN95 / N95 মাস্ক জরুরি", level: "danger", text: `বাতাসে সূক্ষ্ম ধূলিকণা বেশি (PM2.5 ${d.pm25} µg/m³)। বাইরে বের হতেই হলে ভালো মানের মাস্ক পরো।`, needsMask: true };

    const water = {
      tag: `আজ ${d.glassesTarget} গ্লাস পানি`,
      level: d.feelsLikeC >= 35 ? "caution" : "good",
      glassesTarget: d.glassesTarget,
      text:
        d.feelsLikeC >= 33
          ? `অনুভূত তাপ ${d.feelsLikeC}°C হওয়ায় আজ কমপক্ষে ${d.glassesTarget} গ্লাস পানি খাও — বাইরে যাওয়ার আগে ১ গ্লাস ও প্রতি ১৫ মিনিটে চুমুক দাও!`
          : `শরীর সতেজ রাখতে আজ সারা দিনে ${d.glassesTarget} গ্লাস পানি পান করার লক্ষ্য রাখো।`
    };

    const sun =
      d.uvIndex >= 8
        ? { tag: `অতি তীব্র UV (${d.uvIndex})`, level: "danger", needsHat: true, text: "ক্যাপ ও সানস্ক্রিন ব্যবহার করো। দুপুর ১১টা থেকে ৩টা পর্যন্ত সরাসরি রোদ এড়িয়ে চলো।" }
        : d.uvIndex >= 5
          ? { tag: `মাঝারি-বেশি UV (${d.uvIndex})`, level: "moderate", needsHat: true, text: "বাইরে গেলে মাথায় টুপি পরো এবং ছায়াযুক্ত জায়গায় খেলো।" }
          : d.feelsLikeC >= 33
            ? { tag: `তাপ সতর্কতা (${d.feelsLikeC}°C)`, level: "caution", needsHat: true, text: "হালকা সুতির জামা পরো ও ছায়ায় থাকো যাতে হিট-স্ট্রেস না হয়।" }
            : { tag: `স্বাভাবিক UV (${d.uvIndex})`, level: "good", needsHat: false, text: "রোদের তেজ কম, সাধারণ পোশাকেই আরামে থাকা যাবে।" };

    return {
      level: d.level,
      score: d.score,
      verdictPill: pills[d.level],
      headline: headlines[d.level],
      summary: summaries[d.level],
      play,
      mask,
      water,
      sun,
      speechText: `${headlines[d.level]}. সেফপ্লে স্কোর ১০০ এর মধ্যে ${d.score}. ${play.text} আজ ${d.glassesTarget} গ্লাস পানি খাও।`
    };
  }

  AirShield.Safety = {
    I18N,
    computeHourScore,
    evaluateSafety
  };
})(window);
