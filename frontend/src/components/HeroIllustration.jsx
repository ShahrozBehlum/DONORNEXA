// Hero picture for the home page: a blood drop with a heart and a heartbeat line.
// It is an inline SVG, so it loads instantly on slow connections.
function HeroIllustration() {
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label="A blood drop with a heart inside and a heartbeat line" className="mx-auto w-full max-w-md">
      <circle cx="200" cy="200" r="185" fill="#D4AF37" fillOpacity="0.18" />
      <circle cx="200" cy="205" r="145" fill="#FFFFFF" />

      {/* big gold drop */}
      <path d="M200 55 C200 55 105 165 105 238 A95 95 0 0 0 295 238 C295 165 200 55 200 55 Z" fill="#D4AF37" />
      {/* black heart inside the drop */}
      <path
        d="M200 278 C168 254 157 237 157 221 C157 207 167 198 179 198 C188 198 196 203 200 211 C204 203 212 198 221 198 C233 198 243 207 243 221 C243 237 232 254 200 278 Z"
        fill="#111111"
      />

      {/* heartbeat line */}
      <path d="M35 335 L120 335 L140 303 L165 360 L190 318 L205 335 L365 335" fill="none" stroke="#111111" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />

      {/* small drops */}
      <path d="M333 105 C333 105 318 124 318 135 A15 15 0 0 0 348 135 C348 124 333 105 333 105 Z" fill="#111111" />
      <path d="M70 150 C70 150 58 166 58 175 A12 12 0 0 0 82 175 C82 166 70 150 70 150 Z" fill="#D4AF37" />

      {/* plus signs */}
      <path d="M85 80 h22 M96 69 v22" stroke="#111111" strokeWidth="5" strokeLinecap="round" />
      <path d="M318 250 h18 M327 241 v18" stroke="#D4AF37" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export default HeroIllustration;
