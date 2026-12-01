/** Tock the owl: simple original shapes; emotion is a static CSS state. */
export function tockSvg(className = 'tock'): string {
  return `<svg class="${className}" viewBox="0 0 120 140" aria-hidden="true" focusable="false" data-mood="idle">
  <g class="tock-body">
    <path class="feet" d="M42 128h12M66 128h12"/>
    <ellipse class="owl" cx="60" cy="88" rx="38" ry="42"/>
    <ellipse class="belly" cx="60" cy="100" rx="24" ry="30"/>
    <path class="belly-lines" d="M50 92q10 6 20 0M48 104q12 7 24 0M51 116q9 5 18 0"/>
    <ellipse class="owl wing wing-l" cx="26" cy="94" rx="10" ry="26"/>
    <ellipse class="owl wing wing-r" cx="94" cy="94" rx="10" ry="26"/>
    <g class="tock-head">
      <path class="owl" d="M32 38 28 14l20 12zM88 38l4-24-20 12z"/>
      <circle class="owl" cx="60" cy="50" r="32"/>
      <circle class="eye-white" cx="46" cy="48" r="13"/><circle class="eye-white" cx="74" cy="48" r="13"/>
      <circle class="pupil" cx="46" cy="49" r="6"/><circle class="pupil" cx="74" cy="49" r="6"/>
      <circle class="shine" cx="48" cy="46" r="2"/><circle class="shine" cx="76" cy="46" r="2"/>
      <path class="brow" d="M34 32q12-8 22 0M64 32q12-8 22 0"/>
      <path class="beak" d="M53 58h14l-7 13z"/>
    </g>
  </g>
</svg>`;
}

/** Sky, sun/moon, stars, hills and a little house. Positions are set from scene(). */
export function sceneSvg(): string {
  const stars = [[30, 18], [90, 40], [150, 14], [210, 30], [270, 12], [330, 36], [370, 20], [60, 60], [240, 62], [310, 70]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8"/>`).join('');
  return `<svg class="sky-art" viewBox="0 0 400 140" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">
  <g class="stars">${stars}</g>
  <path class="hill far" d="M0 120q60-40 130-14t140-8q70 10 130-12v54H0z"/>
  <path class="hill near" d="M0 132q90-26 180-8t220-6v22H0z"/>
  <g class="house"><rect x="318" y="94" width="40" height="30"/><path d="M312 96l26-24 26 24z" class="roof"/><rect class="window" x="332" y="104" width="10" height="12"/></g>
</svg>`;
}

/** Sun and moon are HTML so the sky can place them by percentage without cropping. */
export function skyBodies(): string {
  return `<span class="sun-body"><svg viewBox="-34 -34 68 68" aria-hidden="true" focusable="false"><circle r="16"/><path d="M0-26v-8M0 26v8M-26 0h-8M26 0h8M-18-18l-5-5M18 18l5 5M-18 18l-5 5M18-18l5-5"/></svg></span>
  <span class="moon-body"><svg viewBox="-34 -34 68 68" aria-hidden="true" focusable="false"><circle r="14"/><circle cx="-4" cy="-3" r="3" class="crater"/><circle cx="5" cy="5" r="2" class="crater"/></svg></span>`;
}
