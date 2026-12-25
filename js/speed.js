// One speed scale for everything that moves. Speeds in the game are world units a second,
// and this is the only place that says what they are in miles an hour: every top speed
// goes through `units`, and every speedometer and price tag comes back through `mph`.
//
// The scale is squeezed (a square root): four times the mph is twice as fast on screen.
// More mph is always faster, but a jet does not cross the screen in a blink and a pedal
// bike does not crawl. Walking comes out at 4 mph and sprinting at 19.
const Speed = (() => {
  const SCALE = 60;
  return {
    units: mph => SCALE * Math.sqrt(Math.max(0, mph)),
    mph: units => (units / SCALE) ** 2,
  };
})();
