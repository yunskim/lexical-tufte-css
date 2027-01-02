const demo = document.querySelector('.link-demo');
const controls = demo.querySelector('.link-controls');
const [playback, picker] = controls.querySelectorAll('button');
const motion = demo.querySelector('.link-motion');
const typing = demo.querySelector('.link-typing');
const menu = demo.querySelector('.link-menu');
const list = menu.querySelector('[role=listbox]');
const [down, tab] = menu.querySelectorAll('strong');
const lines = demo.querySelector('.link-lines');
const figure = demo.querySelector('.link-figure');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const query = '[[five mornings';
let step = 0;
let selected = 0;
let timer;
let autoplay = !reduced.matches;

const options = Array.from(lines.children, (line, index) => {
  const option = document.createElement('div');
  option.role = 'option';
  option.id = 'link-option-' + index;
  const title = document.createElement('span');
  title.textContent = line.querySelector('a').textContent;
  const kind = document.createElement('small');
  kind.textContent = line.firstChild.textContent.split(' ·')[0];
  option.append(title, kind);
  option.onmousedown = event => event.preventDefault();
  option.onclick = () => finish(index);
  list.append(option);
  return option;
});

function select(index) {
  selected = (index + options.length) % options.length;
  options.forEach((option, i) => option.setAttribute('aria-selected', String(i === selected)));
  picker.setAttribute('aria-activedescendant', options[selected].id);
}

function stop(label) {
  clearInterval(timer);
  timer = undefined;
  playback.textContent = label;
}

function finish(index, linkOnly = false) {
  stop('Replay demo');
  step = 0;
  autoplay = false;
  motion.hidden = true;
  picker.setAttribute('aria-expanded', 'false');
  picker.removeAttribute('aria-activedescendant');
  Array.from(lines.children).forEach((line, i) => line.hidden = index != null && i !== index);
  figure.hidden = index !== 1 || linkOnly;
  lines.hidden = !figure.hidden;
}

function render(length, index) {
  figure.hidden = true;
  lines.hidden = true;
  motion.hidden = false;
  typing.textContent = query.slice(0, length);
  menu.hidden = length < 6;
  picker.setAttribute('aria-expanded', String(!menu.hidden));
  if (!menu.hidden) select(index);
  down.classList.toggle('pressed', length >= query.length + 10 && length < query.length + 15);
  tab.classList.toggle('pressed', length >= query.length + 25);
}

function frame() {
  if (step >= query.length + 30) return finish(selected);
  render(step, step >= query.length + 10 ? 1 : 0);
  step++;
}

function play() {
  autoplay = false;
  playback.textContent = 'Pause demo';
  frame();
  if (!motion.hidden) timer = setInterval(frame, 110);
}

function manual(index) {
  autoplay = false;
  stop('Replay demo');
  step = 0;
  render(query.length, index);
  picker.focus({preventScroll: true});
}

playback.onclick = () => timer ? stop('Resume demo') : play();
picker.onclick = () => manual(0);
controls.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || (event.shiftKey && event.key !== 'Enter')) return;
  const key = event.key;
  if (key === 'ArrowDown' || key === 'ArrowUp') {
    event.preventDefault();
    manual(motion.hidden || menu.hidden ? 0 : selected + (key === 'ArrowDown' ? 1 : -1));
  } else if (!motion.hidden && key === 'Escape') {
    event.preventDefault();
    finish();
  } else if (event.target === picker && step === 0 && !motion.hidden && !menu.hidden &&
             (key === 'Tab' || key === 'Enter')) {
    event.preventDefault();
    finish(selected, event.shiftKey);
  }
});
reduced.addEventListener('change', () => finish());
new IntersectionObserver(([entry]) => {
  if (entry.intersectionRatio >= 0.5 && autoplay) play();
  else if (!entry.isIntersecting && timer) {
    stop('Resume demo');
    autoplay = true;
  }
}, {threshold: [0, 0.5]}).observe(demo);
demo.classList.add('ready');
controls.hidden = false;

const libraryPreview = document.querySelector('.library img');
function syncPreviewLink() {
  if (libraryPreview.currentSrc) libraryPreview.closest('a').href = libraryPreview.currentSrc;
}
libraryPreview.addEventListener('load', syncPreviewLink);
syncPreviewLink();
