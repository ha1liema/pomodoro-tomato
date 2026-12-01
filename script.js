const DEFAULT_MINUTES = 25;
const ADJUSTMENT_SECONDS = 30;
const MIN_SECONDS = 10;
const MAX_SECONDS = 99 * 60 + 30;

const minuteDisplay = document.querySelector('#minutes');
const secondDisplay = document.querySelector('#seconds');
const timerDisplay = document.querySelector('#timer');
const statusDisplay = document.querySelector('#status');
const tomatoStage = document.querySelector('#tomato-stage');
const tomatoImage = document.querySelector('#tomato-image');
const toggleButton = document.querySelector('#toggle-button');
const addButton = document.querySelector('#add-button');
const subtractButton = document.querySelector('#subtract-button');

let remainingSeconds = DEFAULT_MINUTES * 60;
let endTime = null;
let intervalId = null;

function setTomatoState(state) {
  tomatoStage.classList.toggle('is-running', state === 'working');
  tomatoStage.classList.toggle('is-complete', state === 'complete');

  if (state === 'working') {
    tomatoImage.src = 'working.png';
    tomatoImage.alt = 'Tomato working';
  } else if (state === 'complete') {
    tomatoImage.src = 'done!.png';
    tomatoImage.alt = 'Happy tomato celebrating';
  } else {
    tomatoImage.src = 'Untitled.png';
    tomatoImage.alt = 'Tomato';
  }
}

function renderTimer() {
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  if (document.activeElement !== minuteDisplay) {
    minuteDisplay.value = String(minutes).padStart(2, '0');
  }
  if (document.activeElement !== secondDisplay) {
    secondDisplay.value = String(seconds).padStart(2, '0');
  }
  timerDisplay.setAttribute('aria-label', `${minutes} minutes and ${seconds} seconds remaining`);
  subtractButton.disabled = remainingSeconds <= MIN_SECONDS;
  addButton.disabled = remainingSeconds >= MAX_SECONDS;
}

function applyTypedTime() {
  const minutes = Math.min(99, Math.max(0, Number.parseInt(minuteDisplay.value, 10) || 0));
  const seconds = Math.min(59, Math.max(0, Number.parseInt(secondDisplay.value, 10) || 0));
  remainingSeconds = Math.min(
    MAX_SECONDS,
    Math.max(MIN_SECONDS, minutes * 60 + seconds)
  );

  if (intervalId !== null) {
    endTime = Date.now() + remainingSeconds * 1000;
  }

  renderTimer();
}

[minuteDisplay, secondDisplay].forEach(input => {
  input.addEventListener('input', () => {
    input.value = input.value.replace(/\D/g, '').slice(0, 2);
  });

  input.addEventListener('blur', applyTypedTime);
  input.addEventListener('change', applyTypedTime);
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      applyTypedTime();
      input.blur();
    } else if (event.key === 'Escape') {
      renderTimer();
      input.blur();
    }
  });
});

function stopTimer(status, completed = false) {
  window.clearInterval(intervalId);
  intervalId = null;
  endTime = null;
  toggleButton.textContent = 'Start';
  toggleButton.setAttribute('aria-pressed', 'false');
  toggleButton.classList.remove('is-running');
  statusDisplay.textContent = status;
  setTomatoState(completed ? 'complete' : 'idle');
}

function updateCountdown() {
  remainingSeconds = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
  renderTimer();

  if (remainingSeconds === 0) {
    stopTimer('Focus session complete!', true);
  }
}

function startTimer() {
  if (remainingSeconds === 0) {
    remainingSeconds = DEFAULT_MINUTES * 60;
  }

  endTime = Date.now() + remainingSeconds * 1000;
  intervalId = window.setInterval(updateCountdown, 200);
  toggleButton.textContent = 'Pause';
  toggleButton.setAttribute('aria-pressed', 'true');
  toggleButton.classList.add('is-running');
  statusDisplay.textContent = 'Focusing ...';
  setTomatoState('working');
  renderTimer();
}

function pauseTimer() {
  updateCountdown();
  if (intervalId !== null) {
    stopTimer('Timer paused');
  }
}

toggleButton.addEventListener('click', () => {
  if (intervalId === null) {
    startTimer();
  } else {
    pauseTimer();
  }
});

function adjustTimer(changeInSeconds) {
  if (intervalId !== null) {
    remainingSeconds = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
  }

  remainingSeconds = Math.min(
    MAX_SECONDS,
    Math.max(MIN_SECONDS, remainingSeconds + changeInSeconds)
  );

  if (intervalId !== null) {
    endTime = Date.now() + remainingSeconds * 1000;
  }

  renderTimer();
}

addButton.addEventListener('click', () => adjustTimer(ADJUSTMENT_SECONDS));
subtractButton.addEventListener('click', () => adjustTimer(-ADJUSTMENT_SECONDS));

document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target === minuteDisplay || event.target === secondDisplay) return;

  if (['ArrowUp', '+', '=', 'Add'].includes(event.key)) {
    event.preventDefault();
    adjustTimer(ADJUSTMENT_SECONDS);
  } else if (['ArrowDown', '-', '_', 'Subtract'].includes(event.key)) {
    event.preventDefault();
    adjustTimer(-ADJUSTMENT_SECONDS);
  }
});

renderTimer();
