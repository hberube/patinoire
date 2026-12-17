// feature: christmas (config.features.christmas; false turns it off). Holiday look from Dec 1 to Jan 6:
// snow on the banner, a string of lights under it, a greeting and festive accents (css: "Christmas theme").
// Add ?xmas to the address to see it outside those dates.
import { applyStatic, t } from "./i18n.js?v=20261216202923";

export function inSeason(d = new Date()) {
  const m = d.getMonth() + 1, day = d.getDate();
  return m === 12 || (m === 1 && day <= 6);
}

export function applySeason() {
  if (!inSeason() && !new URLSearchParams(location.search).has("xmas")) return;
  document.body.classList.add("xmas");
  const icon = document.querySelector('link[rel="icon"]');
  if (icon) icon.href = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🎄</text></svg>";
  const hero = document.querySelector(".hero");
  if (!hero) return;

  // The greeting sits under the pool name and follows the FR/EN toggle (data-i18n)
  const h1 = hero.querySelector("h1");
  if (h1 && !hero.querySelector(".xmas-greet")) {
    // (a wrapper, since the app rewrites the h1's text with the pool name)
    const wrap = document.createElement("div");
    wrap.className = "xmas-title";
    h1.before(wrap);
    wrap.appendChild(h1);
    const g = document.createElement("div");
    g.className = "xmas-greet";
    g.dataset.i18n = "xmasGreeting";
    wrap.appendChild(g);
    applyStatic(hero);
  }

  // A string of lights along the bottom of the banner
  const lights = document.createElement("div");
  lights.className = "xmas-lights";
  lights.setAttribute("aria-hidden", "true");
  lights.innerHTML = Array.from({ length: 40 }, (_, i) => `<i style="--i:${i % 4}"></i>`).join("");
  hero.appendChild(lights);

  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) snow(hero);
  musicButton();
}

// 🎶 in the top bar: plays the music box (js/xmas_music.js, loaded only when first wanted).
function musicButton() {
  const lang = document.getElementById("btn-lang");
  if (!lang || document.getElementById("btn-music")) return;
  const btn = document.createElement("button");
  btn.id = "btn-music";
  btn.className = "btn btn-sm btn-ghost";
  lang.before(btn);
  let mod;
  const load = async () => (mod ||= await import("./xmas_music.js?v=20261216202923"));
  const show = on => {
    btn.textContent = "🎶";
    btn.title = btn.ariaLabel = t(on ? "xmasMusicOff" : "xmasMusicOn");
    btn.classList.toggle("on", on);
  };
  const set = async on => {
    const m = await load();
    on ? m.startMusic() : m.stopMusic();
    show(on);
  };
  show(false);
  btn.addEventListener("click", () => {
    const on = !(mod && mod.isPlaying());
    localStorage.setItem("xmasMusic", on ? "on" : "off");
    set(on);
  });
  // On by default: it starts at the first tap or key press anywhere (browsers allow no sound before),
  // unless this visitor turned it off. A first tap on 🎶 itself is left to the button.
  if (localStorage.getItem("xmasMusic") !== "off") {
    const first = e => {
      document.removeEventListener("click", first, true);
      document.removeEventListener("keydown", first, true);
      if (!e.target.closest?.("#btn-music")) set(true);
    };
    document.addEventListener("click", first, true);
    document.addEventListener("keydown", first, true);
  }
  // Any other sound (the radio show, the arena) stops the music box
  // (the radio's player is never added to the page, so this wraps play() rather than listening for events)
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...args) {
    if (mod?.isPlaying()) set(false);
    return play.apply(this, args);
  };
}

// Light snowfall drawn on a canvas inside the banner only (it never covers the standings)
function snow(hero) {
  const c = document.createElement("canvas");
  c.className = "xmas-snow";
  c.setAttribute("aria-hidden", "true");
  hero.appendChild(c);
  const ctx = c.getContext("2d");
  let w = 0, h = 0, flakes = [];
  const size = () => {
    const r = Math.min(window.devicePixelRatio || 1, 2);
    w = hero.clientWidth; h = hero.clientHeight;
    c.width = w * r; c.height = h * r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
    const n = Math.round(Math.min(110, w / 9));
    flakes = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: .8 + Math.random() * 2.2, s: .25 + Math.random() * .7, p: Math.random() * 6.28,
    }));
  };
  size();
  window.addEventListener("resize", size);
  let last = 0;
  const frame = t => {
    const dt = Math.min(50, t - (last || t)) / 16.7; last = t;
    // Stop drawing while the banner is scrolled away or the tab is hidden
    if (document.visibilityState === "visible" && hero.getBoundingClientRect().bottom > 0) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.beginPath();
      for (const f of flakes) {
        f.y += f.s * dt; f.p += .015 * dt;
        f.x += Math.sin(f.p) * .35 * dt;
        if (f.y > h + 3) { f.y = -3; f.x = Math.random() * w; }
        ctx.moveTo(f.x + f.r, f.y);
        ctx.arc(f.x, f.y, f.r, 0, 6.2832);
      }
      ctx.fill();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
