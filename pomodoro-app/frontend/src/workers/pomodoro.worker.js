// pomodoro.worker.js — Runs in background, keeps ticking even when tab is hidden
let interval = null;
let remaining = 0;
let total = 0;
let running = false;

self.onmessage = (e) => {
  const { type, payload } = e.data;

  switch (type) {
    case 'START':
      remaining = payload.seconds;
      total = payload.seconds;
      running = true;
      clearInterval(interval);
      interval = setInterval(() => {
        if (!running) return;
        remaining--;
        self.postMessage({ type: 'TICK', remaining, total });
        if (remaining <= 0) {
          clearInterval(interval);
          running = false;
          self.postMessage({ type: 'DONE' });
        }
      }, 1000);
      break;

    case 'PAUSE':
      running = false;
      clearInterval(interval);
      self.postMessage({ type: 'PAUSED', remaining });
      break;

    case 'RESUME':
      running = true;
      clearInterval(interval);
      interval = setInterval(() => {
        if (!running) return;
        remaining--;
        self.postMessage({ type: 'TICK', remaining, total });
        if (remaining <= 0) {
          clearInterval(interval);
          running = false;
          self.postMessage({ type: 'DONE' });
        }
      }, 1000);
      break;

    case 'RESET':
      clearInterval(interval);
      running = false;
      remaining = total;
      self.postMessage({ type: 'RESET', remaining });
      break;

    case 'SET':
      clearInterval(interval);
      running = false;
      remaining = payload.seconds;
      total = payload.seconds;
      self.postMessage({ type: 'SET', remaining });
      break;
  }
};
