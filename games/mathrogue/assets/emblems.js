/* MathRogue Inline SVG Emblems & Relic Stat Pills (zero external assets, zero gradient ID collisions) */
(() => {
  'use strict';

  const svgWrap = (inner) =>
    `<svg viewBox="0 0 56 56" width="56" height="56" fill="none" aria-hidden="true" focusable="false">${inner}</svg>`;

  const FALLBACK = svgWrap(
    `<polygon points="28,6 46,20 39,46 17,46 10,20" fill="#22D3EE" fill-opacity="0.24" stroke="#67E8F9" stroke-width="2.6" stroke-linejoin="round"/>
     <polygon points="28,13 38,22 33,39 23,39 18,22" fill="#A5F3FC" fill-opacity="0.35"/>`
  );

  const RELIC_SVGS = {
    'prime-reactor': svgWrap(
      `<ellipse cx="28" cy="28" rx="20" ry="8" stroke="#38BDF8" stroke-width="2.4" transform="rotate(-30 28 28)"/>
       <ellipse cx="28" cy="28" rx="20" ry="8" stroke="#A78BFA" stroke-width="2.4" transform="rotate(30 28 28)"/>
       <ellipse cx="28" cy="28" rx="20" ry="8" stroke="#22D3EE" stroke-width="2.4" transform="rotate(90 28 28)"/>
       <circle cx="28" cy="28" r="6" fill="#00F5D4" stroke="#FFFFFF" stroke-width="2"/>`
    ),
    'multiplier-hoarder': svgWrap(
      `<circle cx="38" cy="38" r="10" fill="#F59E0B" stroke="#FDE68A" stroke-width="2.2"/>
       <circle cx="41" cy="35" r="8" fill="#FBBF24" stroke="#FEF3C7" stroke-width="1.8"/>
       <path d="M13 13L31 31M31 13L13 31" stroke="#FF4D80" stroke-width="5.5" stroke-linecap="round"/>
       <path d="M13 13L31 31M31 13L13 31" stroke="#FFE4EC" stroke-width="2" stroke-linecap="round"/>`
    ),
    'glass-lens': svgWrap(
      `<circle cx="28" cy="26" r="17" fill="#38BDF8" fill-opacity="0.28" stroke="#BAE6FD" stroke-width="2.6"/>
       <path d="M21 15L34 25L25 32L32 41" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
       <path d="M18 19A11 11 0 0 1 28 13" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
       <path d="M18 47H38L34 42H22L18 47Z" fill="#A78BFA" stroke="#DDD6FE" stroke-width="2" stroke-linejoin="round"/>`
    ),
    'golden-ratio': svgWrap(
      `<rect x="10" y="13" width="36" height="30" rx="5" fill="#F59E0B" fill-opacity="0.16" stroke="#FDE68A" stroke-width="2.4"/>
       <path d="M28 13V43M10 28H28M20 28V43M20 35H28" stroke="#FBBF24" stroke-width="1.8"/>
       <path d="M10 43A18 18 0 0 1 28 25A10 10 0 0 1 38 35A6 6 0 0 1 32 41A3 3 0 0 1 29 38" stroke="#FEF08A" stroke-width="2.6" stroke-linecap="round"/>
       <text x="38" y="24" fill="#FDE68A" font-family="JetBrains Mono,monospace" font-weight="800" font-size="13" text-anchor="middle">φ</text>`
    ),
    'discard-engine': svgWrap(
      `<path d="M28 10L39 27H32V34H24V27H17L28 10Z" fill="#34D399" fill-opacity="0.3" stroke="#6EE7B7" stroke-width="2.2" stroke-linejoin="round"/>
       <path d="M14 42C11 36 12 28 17 24M42 42C45 36 44 28 39 24M19 45H37" stroke="#22D3EE" stroke-width="3" stroke-linecap="round"/>
       <polygon points="39,45 33,41 33,49" fill="#22D3EE"/>`
    ),
    'minimalist': svgWrap(
      `<circle cx="28" cy="28" r="19" fill="#0F172A" stroke="#38BDF8" stroke-width="2.4"/>
       <circle cx="28" cy="28" r="12" fill="#1E293B" stroke="#FB7185" stroke-width="2.4"/>
       <circle cx="28" cy="28" r="5" fill="#F43F5E" stroke="#FFE4EC" stroke-width="2"/>`
    ),
    'even-engine': svgWrap(
      `<circle cx="28" cy="28" r="14" fill="#22D3EE" fill-opacity="0.22" stroke="#67E8F9" stroke-width="3"/>
       <path d="M28 8V13M28 43V48M8 28H13M43 28H48M14 14L18 18M38 38L42 42M42 14L38 18M18 38L14 42" stroke="#67E8F9" stroke-width="3.6" stroke-linecap="round"/>
       <text x="28" y="33" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-weight="800" font-size="14" text-anchor="middle">2n</text>`
    ),
    'odd-spark': svgWrap(
      `<polygon points="31,7 14,30 26,30 22,49 42,24 30,24" fill="#FACC15" stroke="#FEF08A" stroke-width="2.4" stroke-linejoin="round"/>
       <circle cx="42" cy="14" r="3" fill="#FF4D80"/>
       <circle cx="14" cy="40" r="2.5" fill="#38BDF8"/>`
    ),
    'operator-core': svgWrap(
      `<polygon points="28,7 46,17 46,39 28,49 10,39 10,17" fill="#8B5CF6" fill-opacity="0.28" stroke="#C4B5FD" stroke-width="2.6" stroke-linejoin="round"/>
       <text x="28" y="35" fill="#FCD34D" font-family="JetBrains Mono,monospace" font-weight="800" font-size="24" text-anchor="middle">±</text>`
    ),
    'division-alchemist': svgWrap(
      `<path d="M22 10H34M24 10V20L13 40C11.5 43 13.5 46 17 46H39C42.5 46 44.5 43 43 40L32 20V10" fill="#A855F7" fill-opacity="0.26" stroke="#E9D5FF" stroke-width="2.4" stroke-linejoin="round"/>
       <path d="M16 37H40" stroke="#00F5D4" stroke-width="2.4" stroke-linecap="round"/>
       <circle cx="28" cy="31" r="2.2" fill="#FFFFFF"/>
       <circle cx="28" cy="42" r="2.2" fill="#FFFFFF"/>`
    ),
    'palindrome-mirror': svgWrap(
      `<rect x="13" y="8" width="30" height="40" rx="15" fill="#38BDF8" fill-opacity="0.22" stroke="#E2E8F0" stroke-width="2.8"/>
       <line x1="28" y1="12" x2="28" y2="44" stroke="#94A3B8" stroke-width="1.6" stroke-dasharray="3 3"/>
       <path d="M24 23H18M18 23L21 20M18 23L21 26" stroke="#67E8F9" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
       <path d="M32 33H38M38 33L35 30M38 33L35 36" stroke="#FF4D80" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
    ),
    'chain-capacitor': svgWrap(
      `<rect x="10" y="21" width="16" height="14" rx="7" stroke="#67E8F9" stroke-width="3.2" transform="rotate(-25 18 28)"/>
       <rect x="20" y="21" width="16" height="14" rx="7" stroke="#A78BFA" stroke-width="3.2"/>
       <rect x="30" y="21" width="16" height="14" rx="7" stroke="#F472B6" stroke-width="3.2" transform="rotate(25 38 28)"/>`
    ),
    'century-forge': svgWrap(
      `<path d="M10 24H46L41 34H17L10 24Z" fill="#F59E0B" fill-opacity="0.32" stroke="#FDE68A" stroke-width="2.4" stroke-linejoin="round"/>
       <path d="M22 34L19 45H37L34 34" fill="#B45309" stroke="#FDE68A" stroke-width="2.2" stroke-linejoin="round"/>
       <text x="28" y="20" fill="#FEF08A" font-family="JetBrains Mono,monospace" font-weight="800" font-size="14" text-anchor="middle">100</text>`
    ),
    'zero-shield': svgWrap(
      `<path d="M28 7L45 13V26C45 37 37 45 28 49C19 45 11 37 11 26V13L28 7Z" fill="#22D3EE" fill-opacity="0.22" stroke="#67E8F9" stroke-width="2.6" stroke-linejoin="round"/>
       <text x="28" y="34" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-weight="800" font-size="20" text-anchor="middle">0</text>`
    ),
    'foil-amplifier': svgWrap(
      `<path d="M28 7L32 21L46 25L32 29L28 43L24 29L10 25L24 21L28 7Z" fill="#38BDF8" fill-opacity="0.35" stroke="#BAE6FD" stroke-width="2.2" stroke-linejoin="round"/>
       <path d="M42 35L44 40L49 42L44 44L42 49L40 44L35 42L40 40L42 35Z" fill="#F472B6"/>
       <circle cx="15" cy="14" r="2.5" fill="#FDE68A"/>`
    ),
    'gold-mint': svgWrap(
      `<circle cx="28" cy="28" r="18" fill="#F59E0B" fill-opacity="0.35" stroke="#FDE68A" stroke-width="2.8"/>
       <circle cx="28" cy="28" r="13" stroke="#FEF08A" stroke-width="1.4" stroke-dasharray="3 2"/>
       <text x="28" y="35" fill="#FEF9C3" font-family="JetBrains Mono,monospace" font-weight="800" font-size="20" text-anchor="middle">$</text>`
    ),
    'twin-echo': svgWrap(
      `<circle cx="22" cy="28" r="12" fill="#38BDF8" fill-opacity="0.28" stroke="#7DD3FC" stroke-width="2.6"/>
       <circle cx="34" cy="28" r="12" fill="#C084FC" fill-opacity="0.28" stroke="#E9D5FF" stroke-width="2.6"/>
       <path d="M28 19A12 12 0 0 1 28 37A12 12 0 0 1 28 19Z" fill="#FFFFFF" fill-opacity="0.25"/>`
    ),
    'lucky-seven': svgWrap(
      `<circle cx="28" cy="16" r="7" fill="#10B981" fill-opacity="0.45" stroke="#6EE7B7" stroke-width="2"/>
       <circle cx="18" cy="28" r="7" fill="#10B981" fill-opacity="0.45" stroke="#6EE7B7" stroke-width="2"/>
       <circle cx="38" cy="28" r="7" fill="#10B981" fill-opacity="0.45" stroke="#6EE7B7" stroke-width="2"/>
       <path d="M28 34C28 41 25 46 21 48" stroke="#6EE7B7" stroke-width="2.8" stroke-linecap="round"/>
       <text x="28" y="32" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-weight="800" font-size="16" text-anchor="middle">7</text>`
    ),
    'high-roller': svgWrap(
      `<path d="M10 39L14 17L23 26L28 13L33 26L42 17L46 39H10Z" fill="#F59E0B" fill-opacity="0.42" stroke="#FDE68A" stroke-width="2.5" stroke-linejoin="round"/>
       <rect x="11" y="41" width="34" height="6" rx="2.5" fill="#FBBF24" stroke="#FEF08A" stroke-width="1.8"/>
       <circle cx="28" cy="31" r="2.8" fill="#FF4D80"/>`
    ),
    'interest-vault': svgWrap(
      `<polygon points="28,8 47,18 9,18" fill="#38BDF8" fill-opacity="0.32" stroke="#BAE6FD" stroke-width="2.4" stroke-linejoin="round"/>
       <rect x="14" y="21" width="5" height="19" rx="1.5" fill="#93C5FD"/>
       <rect x="25.5" y="21" width="5" height="19" rx="1.5" fill="#93C5FD"/>
       <rect x="37" y="21" width="5" height="19" rx="1.5" fill="#93C5FD"/>
       <rect x="9" y="41" width="38" height="6" rx="2" fill="#E2E8F0"/>`
    ),
    'chaos-prism': svgWrap(
      `<polygon points="28,9 46,43 10,43" fill="#C4B5FD" fill-opacity="0.24" stroke="#FFFFFF" stroke-width="2.6" stroke-linejoin="round"/>
       <line x1="6" y1="27" x2="18" y2="27" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
       <line x1="36" y1="23" x2="50" y2="17" stroke="#22D3EE" stroke-width="2.6" stroke-linecap="round"/>
       <line x1="38" y1="28" x2="51" y2="28" stroke="#FACC15" stroke-width="2.6" stroke-linecap="round"/>
       <line x1="36" y1="33" x2="50" y2="39" stroke="#FF4D80" stroke-width="2.6" stroke-linecap="round"/>`
    ),
    'omega-calculus': svgWrap(
      `<circle cx="28" cy="28" r="20" fill="#8B5CF6" fill-opacity="0.24" stroke="#FDE68A" stroke-width="2.4"/>
       <text x="28" y="34" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-weight="800" font-size="22" text-anchor="middle">∞</text>`
    )
  };

  const BOOSTER_SVGS = {
    enhanceFoil: svgWrap(
      `<rect x="13" y="9" width="30" height="38" rx="6" fill="#0EA5E9" fill-opacity="0.3" stroke="#7DD3FC" stroke-width="2.6"/>
       <path d="M28 16L31 24L39 27L31 30L28 38L25 30L17 27L25 24L28 16Z" fill="#E0F2FE" stroke="#FFFFFF" stroke-width="1.6"/>`
    ),
    enhanceGold: svgWrap(
      `<rect x="13" y="9" width="30" height="38" rx="6" fill="#F59E0B" fill-opacity="0.34" stroke="#FDE68A" stroke-width="2.6"/>
       <circle cx="28" cy="28" r="9" fill="#FBBF24" stroke="#FEF9C3" stroke-width="2"/>
       <text x="28" y="33" fill="#451A03" font-family="JetBrains Mono,monospace" font-weight="800" font-size="14" text-anchor="middle">$</text>`
    ),
    enhanceMult: svgWrap(
      `<rect x="13" y="9" width="30" height="38" rx="6" fill="#8B5CF6" fill-opacity="0.36" stroke="#DDD6FE" stroke-width="2.6"/>
       <text x="28" y="34" fill="#FF4D80" font-family="JetBrains Mono,monospace" font-weight="800" font-size="17" text-anchor="middle">×2</text>`
    ),
    addUpgraded: svgWrap(
      `<rect x="11" y="11" width="26" height="34" rx="5" fill="#14B8A6" fill-opacity="0.28" stroke="#5EEAD4" stroke-width="2.4"/>
       <circle cx="38" cy="20" r="10" fill="#0F172A" stroke="#5EEAD4" stroke-width="2.2"/>
       <path d="M38 15V25M33 20H43" stroke="#5EEAD4" stroke-width="2.6" stroke-linecap="round"/>`
    ),
    removeCard: svgWrap(
      `<rect x="14" y="9" width="28" height="38" rx="5" fill="#F43F5E" fill-opacity="0.22" stroke="#FDA4AF" stroke-width="2.4" stroke-dasharray="4 3"/>
       <path d="M18 18L38 38M38 18L18 38" stroke="#FB7185" stroke-width="3.4" stroke-linecap="round"/>`
    )
  };

  const RELIC_STATS = {
    'prime-reactor': '+50 · ×1.5',
    'multiplier-hoarder': '+0.5 / ×',
    'glass-lens': '×2.5 MULT',
    'golden-ratio': '×2 FIB',
    'discard-engine': '+12 / DISC',
    'minimalist': '+40 · +0.75',
    'even-engine': '+18 EVEN',
    'odd-spark': '+0.4 ODD',
    'operator-core': '+25 / ±',
    'division-alchemist': '×1.8 · +$2',
    'palindrome-mirror': '×1.5 · +35',
    'chain-capacitor': '+0.6 / CARD',
    'century-forge': '×2.2 ≥100',
    'zero-shield': 'SHIELD',
    'foil-amplifier': '+0.5 / FOIL',
    'gold-mint': '+$1 · +4/$',
    'twin-echo': '×1.6 PAIR',
    'lucky-seven': '+25 · +0.5',
    'high-roller': '+120 · ×1.5',
    'interest-vault': '$10 CAP',
    'chaos-prism': '×1.75',
    'omega-calculus': '×1.25 / COMBO'
  };

  window.MathRogueEmblems = {
    FALLBACK,
    relic(id) {
      return RELIC_SVGS[id] || FALLBACK;
    },
    booster(key) {
      return BOOSTER_SVGS[key] || FALLBACK;
    },
    stat(id) {
      return RELIC_STATS[id] || 'RELIC';
    }
  };
})();
