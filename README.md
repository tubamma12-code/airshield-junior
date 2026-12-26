# AirShield Junior — SafePlay Air & Heat Guide for Kids

> **GenHacks 2026** • Track: **Healthcare & Environmental**  
> **Tagline:** *Check the air, beat the heat, play safe!*

## Problem
Children and teenagers love playing outdoors, yet raw environmental dashboards (like *"PM2.5 = 84 µg/m³"*, *"US AQI = 165"*, or *"Heat Index = 39°C"*) are hard for kids and parents to translate into everyday decisions:
- *Is it safe to play soccer outside right now?*
- *Do I need a mask on my walk to school?*
- *How many glasses of water should I drink today?*
- *Which hour today has the cleanest, coolest air?*

## Solution
**AirShield Junior** turns live environmental telemetry into clear, kid-friendly safety verdicts and actionable habits in real time:
1. **Live Global Data (Open-Meteo APIs):** Fetches real-time US AQI, PM2.5, UV Index, temperature, apparent ("feels like") temperature, and humidity for any searched city or GPS location.
2. **SafePlay Score (0–100) & Dynamic Mascot:** An expressive SVG shield buddy reacts visually to conditions (wearing a mask during high PM2.5, sunhat during high UV, or indoor caution on severe alerts).
3. **4 Kid Action Cards + Interactive Hydration Tracker:** Gives clear play-time limits, mask guidance, UV/shade tips, and a personalized daily water goal stored in `localStorage`.
4. **Asthma / Sensitive Lungs Mode & Activity Selector:** Tightens health thresholds automatically for kids with sensitive airways or high-intensity sports.
5. **12-Hour "Best Time to Play" Timeline:** Highlights the cleanest, coolest upcoming hour to help families plan outdoor play safely.
6. **Accessible by Design:** Includes **Web Speech API ("Read Aloud")**, an **English / বাংলা (Bengali)** toggle, a **Test Simulator** for emergency scenarios, and a **4-question AirShield Safety Challenge** quiz.

## Tech Stack
- **HTML5 / CSS3 / Vanilla JavaScript** (zero-dependency modular architecture, works directly via `index.html` or static hosting)
- **Open-Meteo Geocoding, Weather Forecast & Air Quality APIs** (free, open-access, no API key required)
- **Web Speech API** & **Browser Geolocation API**
- **LocalStorage** for daily hydration tracking

## Run Locally or Deploy
- **Instant Local View:** Double-click `index.html` in any modern browser.
- **Static Hosting:** Deploy directly to **GitHub Pages** or **Vercel** with zero build steps.

## Disclaimer
AirShield Junior provides educational and preventive environmental guidance only. For asthma or other medical conditions, always follow advice from a parent, school nurse, or doctor.
