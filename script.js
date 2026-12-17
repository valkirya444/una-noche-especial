const game = document.querySelector('#game');
const chapter = document.querySelector('#chapter');
const snow = document.querySelector('#snow');
const toast = document.querySelector('#toast');
const giftModal = document.querySelector('#gift-modal');
const giftMessage = document.querySelector('#gift-message');
const audioButton = document.querySelector('#sound-toggle');
const volumeSlider = document.querySelector('#volume');

const heartPhrases = [
  'Tu sonrisa tiene un poquito de magia.',
  'Me encanta compartir risas con vos.',
  'Hasta una noche fría se siente cálida a tu lado.',
  'Qué lindo es coincidir en este mundo.',
  'Esta aventura es más bonita porque estás vos.'
];
const giftMessages = [
  'Tu forma de ser hace que los días comunes tengan algo lindo.',
  'Me encanta compartir risas y momentos con vos.',
  'Ojalá nunca nos falten motivos para celebrar juntos.'
];
const colors = ['#ff6f88', '#ffdc78', '#a9e7dc', '#b9a5ff', '#fff0c5', '#ff91a4'];
const heartSpots = [[8, 13], [72, 3], [39, 39], [80, 68], [5, 77]];
let foundHearts = 0;
let openedGifts = 0;
let litLights = 0;
let audioContext;
let musicTimer;
let noteIndex = 0;
let noteTick = 0;
let masterGain;

// Nieve hecha con elementos simples para no necesitar imágenes externas.
for (let i = 0; i < 44; i++) {
  const flake = document.createElement('i');
  flake.className = 'snowflake';
  flake.style.setProperty('--left', `${Math.random() * 100}%`);
  flake.style.setProperty('--size', `${2 + Math.random() * 4}px`);
  flake.style.setProperty('--opacity', `${0.45 + Math.random() * 0.5}`);
  flake.style.setProperty('--duration', `${5 + Math.random() * 8}s`);
  flake.style.setProperty('--delay', `${-Math.random() * 12}s`);
  flake.style.setProperty('--drift', `${Math.round(Math.random() * 90 - 45)}px`);
  snow.append(flake);
}

function showScene(id, label) {
  document.querySelectorAll('.scene-panel').forEach((panel) => {
    const active = panel.id === id;
    panel.hidden = !active;
    panel.classList.toggle('active', active);
  });
  game.dataset.scene = id;
  chapter.textContent = label;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 2100);
}

function playTone(frequency = 660, duration = 0.16, type = 'sine', level = 0.12) {
  if (!audioContext || !masterGain) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(level, audioContext.currentTime + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(masterGain);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration + 0.02);
}

function musicStep() {
  // Estribillo navideño en campanitas con acompañamiento suave.
  const tune = [
    [659.25, 2], [659.25, 2], [659.25, 4], [659.25, 2], [659.25, 2], [659.25, 4],
    [659.25, 2], [783.99, 2], [523.25, 3], [587.33, 1], [659.25, 6],
    [698.46, 2], [698.46, 2], [698.46, 3], [698.46, 1], [698.46, 2], [659.25, 2],
    [659.25, 2], [659.25, 1], [659.25, 1], [587.33, 2], [587.33, 2],
    [659.25, 2], [587.33, 2], [783.99, 4]
  ];
  const [frequency, beats] = tune[noteIndex];
  if (noteTick === 0) {
    const duration = beats * 0.26 * 0.9;
    playTone(frequency, duration, 'triangle', 0.055);
    playTone(frequency * 2, Math.min(duration, 0.2), 'sine', 0.012);
    if (noteIndex % 4 === 0) playTone(frequency / 2, duration * 1.3, 'sine', 0.018);
  }
  noteTick++;
  if (noteTick >= beats) {
    noteTick = 0;
    noteIndex = (noteIndex + 1) % tune.length;
  }
}

async function toggleMusic() {
  if (musicTimer) {
    window.clearInterval(musicTimer);
    musicTimer = undefined;
    audioButton.classList.remove('on');
    audioButton.textContent = '♫';
    audioButton.setAttribute('aria-label', 'Activar música');
    audioButton.title = 'Activar música';
    return;
  }
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    showToast('Este navegador no permite reproducir música.');
    return;
  }
  audioContext ??= new AudioContextClass();
  await audioContext.resume();
  masterGain ??= audioContext.createGain();
  masterGain.connect(audioContext.destination);
  masterGain.gain.value = Number(volumeSlider.value) / 100;
  noteIndex = 0;
  noteTick = 0;
  musicStep();
  musicTimer = window.setInterval(musicStep, 260);
  audioButton.classList.add('on');
  audioButton.textContent = '♫';
  audioButton.setAttribute('aria-label', 'Apagar música');
  audioButton.title = 'Apagar música';
}

audioButton.addEventListener('click', toggleMusic);
volumeSlider.addEventListener('input', () => {
  if (masterGain) masterGain.gain.value = Number(volumeSlider.value) / 100;
});

function buildHearts() {
  const field = document.querySelector('#heart-field');
  field.replaceChildren();
  heartSpots.forEach(([x, y], index) => {
    const heart = document.createElement('button');
    heart.type = 'button';
    heart.className = 'collect-heart';
    heart.textContent = '♥';
    heart.style.setProperty('--x', `${x}%`);
    heart.style.setProperty('--y', `${y}%`);
    heart.style.animationDelay = `${index * -0.2}s`;
    heart.setAttribute('aria-label', `Encontrar corazón ${index + 1}`);
    heart.addEventListener('click', () => {
      if (heart.classList.contains('collected')) return;
      heart.classList.add('collected');
      heart.disabled = true;
      foundHearts++;
      document.querySelector('#heart-count').textContent = foundHearts;
      playTone(660 + foundHearts * 55, 0.22, 'sine', 0.1);
      showToast(heartPhrases[index]);
      if (foundHearts === heartSpots.length) {
        document.querySelector('#to-memories').hidden = false;
        showToast('¡Encontraste todos! La aventura sigue…');
      }
    });
    field.append(heart);
  });
}

function buildGifts() {
  const field = document.querySelector('#gift-field');
  field.replaceChildren();
  giftMessages.forEach((message, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gift-button';
    button.setAttribute('aria-label', `Abrir regalo ${index + 1}`);
    button.innerHTML = '<span class="gift-bow" aria-hidden="true">⌘</span><span class="gift-lid" aria-hidden="true"></span><span class="gift-box" aria-hidden="true"></span>';
    button.addEventListener('click', () => {
      if (button.classList.contains('opened')) return;
      button.classList.add('opened');
      button.disabled = true;
      openedGifts++;
      document.querySelector('#gift-count').textContent = openedGifts;
      giftMessage.textContent = message;
      giftModal.hidden = false;
      playTone(784, 0.3, 'triangle', 0.09);
      if (openedGifts === giftMessages.length) document.querySelector('#to-tree').hidden = false;
      document.querySelector('#close-gift').focus();
    });
    field.append(button);
  });
}

function buildLights() {
  const field = document.querySelector('#tree-lights');
  field.replaceChildren();
  colors.forEach((color, index) => {
    const light = document.createElement('button');
    light.type = 'button';
    light.className = 'tree-light';
    light.textContent = '○';
    light.style.setProperty('--light-color', color);
    light.setAttribute('aria-label', `Encender luz ${index + 1}`);
    light.addEventListener('click', () => {
      if (light.classList.contains('lit')) return;
      light.classList.add('lit');
      light.textContent = '●';
      light.setAttribute('aria-label', `Luz ${index + 1} encendida`);
      light.disabled = true;
      litLights++;
      document.querySelector('#light-count').textContent = litLights;
      playTone([523, 659, 784, 880, 1046][index], 0.3, 'sine', 0.1);
      if (litLights === colors.length) {
        game.dataset.scene = 'tree-scene';
        document.querySelector('#to-final').hidden = false;
        showToast('¡La Navidad ya está iluminada!');
      }
    });
    field.append(light);
  });
}

function typeFinalMessage() {
  const line = document.querySelector('#type-line');
  const question = document.querySelector('#big-question');
  const answers = document.querySelector('#answer-buttons');
  const message = 'La mejor parte de esta noche… es compartirla con vos.';
  let index = 0;
  line.textContent = '';
  question.hidden = true;
  answers.hidden = true;
  const timer = window.setInterval(() => {
    line.textContent += message[index];
    index++;
    if (index >= message.length) {
      window.clearInterval(timer);
      window.setTimeout(() => {
        question.hidden = false;
        answers.hidden = false;
      }, 650);
    }
  }, 45);
}

function celebrate() {
  game.classList.add('hugging');
  document.querySelector('#answer-buttons').hidden = true;
  document.querySelector('#big-question').hidden = true;
  document.querySelector('#type-line').textContent = '';
  document.querySelector('#happy-ending').hidden = false;
  const burst = document.querySelector('#final-hearts');
  burst.replaceChildren();
  for (let i = 0; i < 24; i++) {
    const heart = document.createElement('span');
    heart.className = 'burst-heart';
    heart.textContent = i % 4 === 0 ? '✦' : '♥';
    heart.style.setProperty('--x', `${8 + Math.random() * 84}%`);
    heart.style.setProperty('--drift', `${Math.round(Math.random() * 130 - 65)}px`);
    heart.style.animationDelay = `${Math.random() * 1.2}s`;
    burst.append(heart);
  }
  playTone(880, 0.8, 'sine', 0.12);
  window.setTimeout(() => playTone(1046, 1, 'sine', 0.1), 160);
}

document.querySelector('[data-action="start"]').addEventListener('click', () => {
  showScene('hearts', 'NIVEL 1 · RECOLECTANDO AMOR');
  buildHearts();
});
document.querySelector('#to-memories').addEventListener('click', () => {
  showScene('memories', 'NIVEL 2 · NUESTROS RECUERDOS');
  buildGifts();
});
document.querySelector('#close-gift').addEventListener('click', () => {
  giftModal.hidden = true;
  if (openedGifts === giftMessages.length) document.querySelector('#to-tree').focus();
});
giftModal.addEventListener('click', (event) => {
  if (event.target === giftModal) giftModal.hidden = true;
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !giftModal.hidden) giftModal.hidden = true;
});
document.querySelector('#to-tree').addEventListener('click', () => {
  showScene('tree-scene', 'NIVEL 3 · ENCENDIENDO LA NAVIDAD');
  buildLights();
});
document.querySelector('#to-final').addEventListener('click', () => {
  showScene('final', 'UNA ÚLTIMA PREGUNTA');
  window.setTimeout(typeFinalMessage, 350);
});
document.querySelectorAll('[data-answer]').forEach((button) => button.addEventListener('click', celebrate));
document.querySelector('[data-action="replay"]').addEventListener('click', () => {
  foundHearts = 0;
  openedGifts = 0;
  litLights = 0;
  game.classList.remove('hugging');
  giftModal.hidden = true;
  document.querySelector('#heart-count').textContent = '0';
  document.querySelector('#gift-count').textContent = '0';
  document.querySelector('#light-count').textContent = '0';
  document.querySelector('#to-memories').hidden = true;
  document.querySelector('#to-tree').hidden = true;
  document.querySelector('#to-final').hidden = true;
  document.querySelector('#happy-ending').hidden = true;
  document.querySelector('#final-hearts').replaceChildren();
  showScene('intro', 'UNA NOCHE ESPECIAL');
});
