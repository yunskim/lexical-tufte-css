const demo = document.querySelector('.link-demo');
const button = demo.querySelector('button');
const motion = demo.querySelector('.link-motion');
const typing = demo.querySelector('.link-typing');
const menu = demo.querySelector('.link-menu');
const lines = demo.querySelectorAll('.link-lines div');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const searches = ['[[page:reading', '[[asset:five mornings'];
let step = 0;
let timer;
let autoplay = !reduced.matches;

function stop(label) {
  clearInterval(timer);
  timer = undefined;
  button.textContent = label;
}

function finish() {
  stop('Replay demo');
  step = 0;
  autoplay = false;
  motion.hidden = true;
  demo.classList.remove('playing');
}

function frame() {
  let tick = step++;
  typing.replaceChildren();
  for (const [index, query] of searches.entries()) {
    const line = lines[index];
    const title = line.querySelector('a').textContent;
    const prefix = line.firstChild.textContent;
    // Hold the match for reading, then show the Tab keystroke.
    if (tick < query.length + 21) {
      typing.append(prefix + query.slice(0, tick));
      menu.querySelector('span').textContent = title;
      menu.querySelector('small').textContent = index ? 'Asset' : 'Page';
      menu.classList.toggle('visible', tick >= query.indexOf(':') + 4);
      menu.classList.toggle('accept', tick >= query.length + 16);
      return;
    }
    const link = document.createElement('span');
    link.textContent = title;
    typing.append(prefix, link, document.createTextNode('.'));
    menu.classList.remove('visible');
    tick -= query.length + 21;
    if (index === 0) {
      if (tick < 8) return;
      typing.append(document.createElement('br'));
      tick -= 8;
    }
  }
  finish();
}

function play() {
  autoplay = false;
  motion.hidden = false;
  demo.classList.add('playing');
  button.textContent = 'Pause demo';
  frame();
  if (!motion.hidden) timer = setInterval(frame, 110);
}

button.addEventListener('click', () => timer ? stop('Resume demo') : play());
demo.querySelector('.link-lines').addEventListener('focusin', finish);
reduced.addEventListener('change', finish);
new IntersectionObserver(([entry]) => {
  if (entry.intersectionRatio >= 0.5 && autoplay) play();
  else if (!entry.isIntersecting && timer) {
    stop('Resume demo');
    autoplay = true;
  }
}, {threshold: [0, 0.5]}).observe(demo);
demo.classList.add('ready');
button.hidden = false;
