(function (global) {
  "use strict";

  const AirShield = (global.AirShield = global.AirShield || {});

  const QUESTIONS = {
    en: [
      {
        q: "1. If US AQI is 165 outside, what is the smartest choice for soccer practice?",
        options: [
          "Play harder so you finish early",
          "Move practice indoors or wait for a cleaner hour",
          "Ignore it because the sky looks blue"
        ],
        answer: 1,
        explain: "Running makes you breathe 10x more air! When AQI > 150, move intense sports indoors."
      },
      {
        q: "2. How big is one PM2.5 air pollution particle compared to your hair?",
        options: [
          "About 30 times thinner than a human hair",
          "The same size as a grain of sand",
          "Bigger than a raindrop"
        ],
        answer: 0,
        explain: "PM2.5 is tiny (2.5 micrometers), so it can travel deep into lungs unless filtered."
      },
      {
        q: "3. Why does high humidity make 34°C feel much hotter and more tiring?",
        options: [
          "Humidity freezes your sweat",
          "Sweat evaporates slowly, so your body cools down slower",
          "Air gets heavier and blocks sunlight"
        ],
        answer: 1,
        explain: "Your body cools down when sweat evaporates. Humid air slows that down—so drink extra water!"
      },
      {
        q: "4. When UV Index is 8 or higher, which combo keeps you safest outdoors?",
        options: [
          "Cap + sunscreen + playing in shade",
          "Dark heavy jacket only",
          "Drinking juice without a hat"
        ],
        answer: 0,
        explain: "Shade, a wide cap, and sunscreen protect skin and eyes during strong midday UV rays."
      }
    ],
    bn: [
      {
        q: "১. বাইরে US AQI যদি ১৬৫ হয়, ফুটবল খেলার জন্য সবচেয়ে বুদ্ধিমানের কাজ কী?",
        options: [
          "তাড়াতাড়ি শেষ করতে আরও জোরে দৌড়ানো",
          "ঘরের ভেতরে খেলা বা বাতাস ভালো হওয়ার সময় পর্যন্ত অপেক্ষা করা",
          "আকাশ নীল দেখাচ্ছে তাই কোনো সমস্যা নেই ভাবা"
        ],
        answer: 1,
        explain: "দৌড়ালে আমরা অনেক বেশি শ্বাস নিই! AQI ১৫০-এর বেশি হলে ঘরের ভেতরে খেলাই নিরাপদ।"
      },
      {
        q: "২. একটি PM2.5 ধূলিকণা আমাদের মাথার চুলের তুলনায় কত ছোট?",
        options: [
          "একটি চুলের চেয়ে প্রায় ৩০ গুণ সরু",
          "বালির দানার সমান",
          "বৃষ্টির ফোঁটার চেয়ে বড়"
        ],
        answer: 0,
        explain: "PM2.5 এতই সূক্ষ্ম যে সাধারণ চোখে দেখা যায় না এবং সরাসরি ফুসফুসে ঢুকে যেতে পারে।"
      },
      {
        q: "৩. বাতাসে আর্দ্রতা বেশি থাকলে ৩৪°C তাপমাত্রাও কেন বেশি গরম মনে হয়?",
        options: [
          "আর্দ্রতা ঘাম জমিয়ে দেয়",
          "ঘাম সহজে শুকাতে পারে না, ফলে শরীর ঠান্ডা হতে দেরি হয়",
          "বাতাস সূর্যের আলো বাড়িয়ে দেয়"
        ],
        answer: 1,
        explain: "ঘাম শুকালেই শরীর ঠান্ডা হয়। তাই ভ্যাপসা গরমে বেশি বেশি পানি খাওয়া জরুরি!"
      },
      {
        q: "৪. UV ইনডেক্স ৮ বা তার বেশি হলে বাইরে যাওয়ার সেরা সুরক্ষা কোনটি?",
        options: [
          "টুপি + সানস্ক্রিন + ছায়ায় খেলা",
          "ভারী কালো জ্যাকেট পরা",
          "টুপি ছাড়াই শুধু জুস খাওয়া"
        ],
        answer: 0,
        explain: "ছায়া, টুপি ও সানস্ক্রিন রোদের ক্ষতিকর UV রশ্মি থেকে ত্বক ও চোখকে বাঁচায়।"
      }
    ]
  };

  let answeredState = {};

  function initQuiz(container, scoreEl, lang) {
    if (!container) return;
    const list = QUESTIONS[lang] || QUESTIONS.en;

    function updateScore() {
      let score = 0;
      list.forEach((item, idx) => {
        if (answeredState[idx] === item.answer) score++;
      });
      if (scoreEl) scoreEl.textContent = String(score);
    }

    container.innerHTML = list
      .map((item, idx) => {
        const chosen = answeredState[idx];
        const isDone = chosen !== undefined;
        return `
          <div class="quiz-item" data-q="${idx}">
            <p class="quiz-q">${item.q}</p>
            <div class="quiz-options">
              ${item.options
                .map((opt, oIdx) => {
                  let cls = "quiz-opt";
                  if (isDone) {
                    if (oIdx === item.answer) cls += " correct";
                    else if (oIdx === chosen) cls += " wrong";
                  }
                  return `<button type="button" class="${cls}" data-q="${idx}" data-opt="${oIdx}" ${isDone ? "disabled" : ""}>${opt}</button>`;
                })
                .join("")}
            </div>
            <p class="quiz-feedback">${isDone ? (chosen === item.answer ? "✅ " : "💡 ") + item.explain : ""}</p>
          </div>
        `;
      })
      .join("");

    container.querySelectorAll(".quiz-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qIdx = Number(btn.dataset.q);
        const oIdx = Number(btn.dataset.opt);
        answeredState[qIdx] = oIdx;
        initQuiz(container, scoreEl, lang);
      });
    });

    updateScore();
  }

  AirShield.Quiz = { initQuiz };
})(window);
