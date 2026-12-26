(function (global) {
  "use strict";

  const AirShield = (global.AirShield = global.AirShield || {});

  function renderMascot(container, safety) {
    if (!container || !safety) return;

    const bgMap = {
      good: "#D1FAE5",
      moderate: "#FEF3C7",
      caution: "#FFEDD5",
      danger: "#FEE2E2"
    };
    const shieldMap = {
      good: "#10B981",
      moderate: "#F59E0B",
      caution: "#F97316",
      danger: "#EF4444"
    };

    const halo = bgMap[safety.level] || bgMap.good;
    const accent = shieldMap[safety.level] || shieldMap.good;
    const needsMask = safety.mask && safety.mask.needsMask;
    const needsHat = safety.sun && safety.sun.needsHat;
    const isDanger = safety.level === "danger";

    const hatSvg = needsHat
      ? `
        <path d="M58 68 C62 42, 138 42, 142 68 Z" fill="#FACC15" stroke="#CA8A04" stroke-width="3"/>
        <ellipse cx="100" cy="69" rx="55" ry="9" fill="#FDE047" stroke="#CA8A04" stroke-width="3"/>
      `
      : "";

    const mouthOrMaskSvg = needsMask
      ? `
        <rect x="74" y="103" width="52" height="27" rx="10" fill="#FFFFFF" stroke="#0284C7" stroke-width="3"/>
        <line x1="74" y1="112" x2="60" y2="107" stroke="#0284C7" stroke-width="2.5"/>
        <line x1="126" y1="112" x2="140" y2="107" stroke="#0284C7" stroke-width="2.5"/>
        <path d="M84 114 H116 M84 121 H116" stroke="#BAE6FD" stroke-width="2" stroke-linecap="round"/>
      `
      : isDanger
        ? `<path d="M86 118 Q100 108 114 118" fill="none" stroke="#102A43" stroke-width="3.5" stroke-linecap="round"/>`
        : `<path d="M84 111 Q100 125 116 111" fill="none" stroke="#102A43" stroke-width="3.5" stroke-linecap="round"/>`;

    const badgeIcon = isDanger ? "🏠" : needsMask ? "🛡️" : "⚽";

    container.innerHTML = `
      <svg viewBox="0 0 200 200" role="img" aria-label="AirShield Junior Mascot">
        <circle cx="100" cy="100" r="88" fill="${halo}" />
        <!-- Shield body -->
        <path d="M100 24 L152 44 V96 C152 135 128 164 100 176 C72 164 48 135 48 96 V44 Z"
              fill="#FFFFFF" stroke="${accent}" stroke-width="5"/>
        <!-- Face -->
        <circle cx="100" cy="102" r="40" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2.5"/>
        <!-- Cheeks -->
        <circle cx="77" cy="108" r="5" fill="#FDA4AF" opacity="0.7"/>
        <circle cx="123" cy="108" r="5" fill="#FDA4AF" opacity="0.7"/>
        <!-- Eyes -->
        <circle cx="85" cy="94" r="5" fill="#102A43"/>
        <circle cx="115" cy="94" r="5" fill="#102A43"/>
        <circle cx="86.5" cy="92.5" r="1.6" fill="#FFFFFF"/>
        <circle cx="116.5" cy="92.5" r="1.6" fill="#FFFFFF"/>
        ${mouthOrMaskSvg}
        ${hatSvg}
        <!-- Bottom status pill -->
        <circle cx="148" cy="148" r="22" fill="${accent}" stroke="#FFFFFF" stroke-width="3"/>
        <text x="148" y="155" text-anchor="middle" font-size="20">${badgeIcon}</text>
      </svg>
    `;
  }

  AirShield.Mascot = { renderMascot };
})(window);
