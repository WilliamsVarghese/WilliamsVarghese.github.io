const hero = document.querySelector(".hero");
const cover = hero.querySelector(".cover");
const canvas = hero.querySelector(".cursor-dust");
const ctx = canvas.getContext("2d");
const pause = document.querySelector("#pause-motion");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(any-pointer: fine)");
const layers = [...cover.querySelectorAll("h1, .tracing")].map(layer => [...layer.children]);
const words = layers[0].map(span => span.textContent);
const particles = [];
let frame = 0;
let timer = 0;
let lastPoint;
let visible = true;

function enabled() {
  return visible && !document.hidden && !pause.checked && !reduced.matches;
}

function scramble(step = 0) {
  if (!enabled()) return;
  const alphabet = "BCDEFGHJKLMNPRSTUVWXYZ";
  words.forEach((word, row) => {
    const text = [...word].map((letter, i) => {
      if (i < step || i > step + 2 || letter === ".") return letter;
      const replacement = alphabet[Math.floor(Math.random() * alphabet.length)];
      return letter === letter.toLowerCase() ? replacement.toLowerCase() : replacement;
    }).join("");
    for (const spans of layers) spans[row].textContent = text;
  });
  timer = step < Math.max(...words.map(word => word.length))
    ? setTimeout(() => scramble(step + 1), 220)
    : setTimeout(scramble, 10000);
}

function draw(now) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    const age = Math.max(0, (now - p.born) / 1000);
    const life = 1 - age / p.duration;
    if (life <= 0) { particles.splice(i, 1); continue; }
    ctx.globalAlpha = life * .8;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x + p.dx * age, p.y + p.dy * age + 12 * age * age, p.radius * (.4 + .6 * life), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  frame = particles.length ? requestAnimationFrame(draw) : 0;
}

hero.addEventListener("pointermove", event => {
  if (!ctx || !enabled() || event.pointerType !== "mouse" || !finePointer.matches) return;
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(devicePixelRatio || 1, 2);
  const width = Math.round(rect.width * scale);
  const height = Math.round(rect.height * scale);
  if (width !== canvas.width || height !== canvas.height) {
    canvas.width = width;
    canvas.height = height;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  if (lastPoint && Math.hypot(x - lastPoint.x, y - lastPoint.y) < 3) return;
  lastPoint = { x, y };
  const born = performance.now();
  for (let i = 0; i < 7; i++) {
    particles.push({ x, y, born, dx:(Math.random() - .5) * 100, dy:(Math.random() - .55) * 95,
      duration:.4 + Math.random() * .55, radius:.8 + Math.random() * 1.3,
      color:i % 3 === 0 ? "#313131" : "#bf602c" });
  }
  if (particles.length > 240) particles.splice(0, particles.length - 240);
  if (!frame) frame = requestAnimationFrame(draw);
});
hero.addEventListener("pointerleave", () => { lastPoint = null; });

function syncMotion() {
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  frame = 0;
  particles.length = 0;
  lastPoint = null;
  ctx?.clearRect(0, 0, canvas.width, canvas.height);
  for (const spans of layers) spans.forEach((span, i) => { span.textContent = words[i]; });
  if (enabled()) timer = setTimeout(scramble, 2500);
}
pause.addEventListener("change", syncMotion);
reduced.addEventListener("change", syncMotion);
document.addEventListener("visibilitychange", syncMotion);
if ("IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncMotion();
  }).observe(hero);
}
syncMotion();
