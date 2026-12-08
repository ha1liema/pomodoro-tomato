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
const todoForm = document.querySelector('#todo-form');
const todoInput = document.querySelector('#todo-input');
const todoList = document.querySelector('#todo-list');
const todoEmpty = document.querySelector('#todo-empty');
const TODO_STORAGE_KEY = 'pomodoro-todo-list';

let remainingSeconds = DEFAULT_MINUTES * 60;
let endTime = null;
let intervalId = null;
let todos = JSON.parse(localStorage.getItem(TODO_STORAGE_KEY) || '[]');
let sparkleAudioContext = null;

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
    playSparkleSound();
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

function saveTodos() {
  localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(todos));
}

function renderTodos() {
  todoList.replaceChildren();

  todos.forEach(todo => {
    const item = document.createElement('li');
    item.className = `todo-item${todo.completed ? ' completed' : ''}`;

    const checkbox = document.createElement('input');
    checkbox.className = 'todo-check';
    checkbox.type = 'checkbox';
    checkbox.checked = todo.completed;
    checkbox.setAttribute('aria-label', `Mark ${todo.text} ${todo.completed ? 'incomplete' : 'complete'}`);
    checkbox.addEventListener('change', () => {
      todo.completed = checkbox.checked;
      saveTodos();
      renderTodos();
    });

    const text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;

    const deleteButton = document.createElement('button');
    deleteButton.className = 'todo-delete';
    deleteButton.type = 'button';
    deleteButton.textContent = '×';
    deleteButton.setAttribute('aria-label', `Delete ${todo.text}`);
    deleteButton.addEventListener('click', () => {
      todos = todos.filter(entry => entry.id !== todo.id);
      saveTodos();
      renderTodos();
    });

    item.append(checkbox, text, deleteButton);
    todoList.append(item);
  });

  todoEmpty.hidden = todos.length > 0;
}

todoForm.addEventListener('submit', event => {
  event.preventDefault();
  const text = todoInput.value.trim();
  if (!text) return;

  todos.push({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    text,
    completed: false
  });

  todoInput.value = '';
  saveTodos();
  renderTodos();
  todoInput.focus();
});

function playSparkleSound() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;

  if (!sparkleAudioContext) {
    sparkleAudioContext = new AudioContext();
  }

  if (sparkleAudioContext.state === 'suspended') {
    sparkleAudioContext.resume();
  }

  const now = sparkleAudioContext.currentTime;
  const masterGain = sparkleAudioContext.createGain();
  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.exponentialRampToValueAtTime(0.22, now + 0.02);
  masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
  masterGain.connect(sparkleAudioContext.destination);

  [880, 1174.66, 1318.51, 1760].forEach((frequency, index) => {
    const oscillator = sparkleAudioContext.createOscillator();
    const gain = sparkleAudioContext.createGain();
    const start = now + index * 0.09;

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.015, start + 0.18);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.32 / (index + 1), start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.7);

    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start(start);
    oscillator.stop(start + 0.72);
  });
}

renderTimer();
renderTodos();
