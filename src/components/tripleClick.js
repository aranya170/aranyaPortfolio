// Returns a click handler that calls onTriple after `count` clicks within `windowMs`.
export function makeMultiClick(onTriple, count = 3, windowMs = 1500) {
  let clicks = [];
  return (event) => {
    const now = Date.now();
    clicks = clicks.filter((t) => now - t < windowMs).concat(now);
    if (clicks.length >= count) {
      clicks = [];
      onTriple(event);
    }
  };
}

// Restart a one-shot CSS animation class on an element
export function replayClass(el, className) {
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth; // force reflow so the animation runs again
  el.classList.add(className);
}
