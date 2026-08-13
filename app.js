(function () {
  const STORAGE_KEY = "shunting-yard-settings";
  const PLAY_MS = 750;
  const math = window.ShuntingYard;
  const KEYPAD = ["+", "−", "×", "÷", "^", "(", ")", "√(", "π", "e", "sin(", "cos(", "ln(", "abs("];

  const els = {
    form: document.getElementById("parse-form"),
    input: document.getElementById("expression"),
    parseBtn: document.getElementById("parse-btn"),
    examples: document.getElementById("examples"),
    keypad: document.getElementById("keypad"),
    angleGroup: document.getElementById("angle-group"),
    error: document.getElementById("error"),
    yard: document.getElementById("view-yard"),
    phaseText: document.getElementById("phase-text"),
    progress: document.getElementById("progress"),
    postfixText: document.getElementById("postfix-text"),
    convertYard: document.getElementById("convert-yard"),
    evalYard: document.getElementById("eval-yard"),
    convertUnread: document.getElementById("convert-unread"),
    convertStack: document.getElementById("convert-stack"),
    convertOutput: document.getElementById("convert-output"),
    evalUnread: document.getElementById("eval-unread"),
    evalStack: document.getElementById("eval-stack"),
    log: document.getElementById("log"),
    stepBtn: document.getElementById("step-btn"),
    playBtn: document.getElementById("play-btn"),
    finishBtn: document.getElementById("finish-btn"),
    resetBtn: document.getElementById("reset-btn"),
    copyBtn: document.getElementById("copy-btn"),
    result: document.getElementById("result"),
    resultValue: document.getElementById("result-value"),
    live: document.getElementById("live"),
  };

  const state = {
    config: math.normalizeConfig(loadSettings()),
    parsed: null,
    index: 0,
    playing: false,
    playId: null,
  };

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.config));
    } catch {
      // Ignore quota / private-mode failures.
    }
  }

  function announce(text) {
    els.live.textContent = text;
  }

  function hideError() {
    els.error.hidden = true;
    els.error.textContent = "";
  }

  function showError(error) {
    els.error.hidden = false;
    els.error.innerHTML = "";
    const message = document.createElement("span");
    message.textContent = error.message;
    els.error.appendChild(message);
    if (error.source) {
      const caret = document.createElement("code");
      caret.textContent = math.caretLine(error.source, error.index);
      els.error.appendChild(caret);
    }
    announce(error.message);
  }

  function insertAtCursor(text) {
    const input = els.input;
    const start = input.selectionStart == null ? input.value.length : input.selectionStart;
    const end = input.selectionEnd == null ? input.value.length : input.selectionEnd;
    input.value = input.value.slice(0, start) + text + input.value.slice(end);
    const cursor = start + text.length;
    input.setSelectionRange(cursor, cursor);
    input.focus();
  }

  function carClass(token) {
    if (!token) {
      return "car";
    }
    if (token.type === "number") {
      return "car car-number";
    }
    if (token.type === "constant") {
      return "car car-constant";
    }
    if (token.type === "function") {
      return "car car-function";
    }
    if (token.type === "operator") {
      return "car car-operator";
    }
    return "car car-paren";
  }

  function renderCars(node, tokens, currentToken) {
    node.innerHTML = "";
    if (!tokens || !tokens.length) {
      const empty = document.createElement("span");
      empty.className = "empty-track";
      empty.textContent = "empty";
      node.appendChild(empty);
      return;
    }
    tokens.forEach((token) => {
      const car = document.createElement("span");
      car.className = carClass(token);
      if (
        currentToken &&
        token.index === currentToken.index &&
        token.type === currentToken.type &&
        (token.value || token.text) === (currentToken.value || currentToken.text)
      ) {
        car.classList.add("is-current");
      }
      car.textContent = math.tokenLabel(token);
      node.appendChild(car);
    });
  }

  function renderValues(node, values) {
    node.innerHTML = "";
    if (!values || !values.length) {
      const empty = document.createElement("span");
      empty.className = "empty-track";
      empty.textContent = "empty";
      node.appendChild(empty);
      return;
    }
    values.forEach((value) => {
      const car = document.createElement("span");
      car.className = "car car-value";
      car.textContent = math.formatNumber(value);
      node.appendChild(car);
    });
  }

  function currentStep() {
    if (!state.parsed) {
      return null;
    }
    return state.parsed.steps[state.index];
  }

  function atEnd() {
    return state.parsed && state.index >= state.parsed.steps.length - 1;
  }

  function stopPlay() {
    state.playing = false;
    if (state.playId) {
      window.clearInterval(state.playId);
      state.playId = null;
    }
    els.playBtn.textContent = "Play";
  }

  function renderStep() {
    const parsed = state.parsed;
    if (!parsed) {
      return;
    }
    const step = currentStep();
    const converting = step.phase === "convert";
    els.convertYard.hidden = !converting;
    els.evalYard.hidden = converting;
    els.phaseText.textContent = converting ? "Conversion" : "Evaluation";
    els.progress.textContent = state.index + 1 + " / " + parsed.steps.length;
    els.postfixText.textContent = math.formatTokens(parsed.postfix);
    els.log.textContent = step.message;

    if (converting) {
      renderCars(els.convertUnread, step.unread, step.token);
      renderCars(els.convertStack, step.opStack, step.token);
      renderCars(els.convertOutput, step.output, step.token);
    } else {
      renderCars(els.evalUnread, step.unread, step.token);
      renderValues(els.evalStack, step.valueStack);
    }

    const failed = !parsed.ok && atEnd();
    const done = parsed.ok && step.kind === "done" && step.phase === "evaluate";
    if (done || failed) {
      els.result.hidden = false;
      els.result.classList.toggle("is-error", Boolean(failed));
      els.resultValue.textContent = failed
        ? parsed.error.message
        : math.formatNumber(parsed.value);
    } else {
      els.result.hidden = true;
    }

    els.stepBtn.disabled = atEnd();
    els.finishBtn.disabled = atEnd();
    els.playBtn.disabled = atEnd();
    if (atEnd()) {
      stopPlay();
    }
  }

  function showYard() {
    els.yard.hidden = false;
    renderStep();
  }

  function parseExpression() {
    hideError();
    stopPlay();
    state.config.expression = els.input.value;
    saveSettings();
    const parsed = math.parse(els.input.value, state.config);
    if (!parsed.ok && !parsed.steps) {
      state.parsed = null;
      els.yard.hidden = true;
      showError(parsed.error);
      return;
    }
    state.parsed = parsed;
    state.index = 0;
    showYard();
    announce(currentStep().message);
    els.stepBtn.focus();
  }

  function stepOnce() {
    if (!state.parsed || atEnd()) {
      stopPlay();
      return;
    }
    state.index += 1;
    renderStep();
    announce(currentStep().message);
  }

  function finish() {
    if (!state.parsed) {
      return;
    }
    stopPlay();
    state.index = state.parsed.steps.length - 1;
    renderStep();
    announce(currentStep().message);
  }

  function togglePlay() {
    if (!state.parsed || atEnd()) {
      return;
    }
    if (state.playing) {
      stopPlay();
      return;
    }
    state.playing = true;
    els.playBtn.textContent = "Pause";
    stepOnce();
    state.playId = window.setInterval(stepOnce, PLAY_MS);
  }

  function resetYard() {
    stopPlay();
    state.parsed = null;
    state.index = 0;
    els.yard.hidden = true;
    hideError();
    els.input.focus();
  }

  function copyPostfix() {
    if (!state.parsed) {
      return;
    }
    const text = math.formatTokens(state.parsed.postfix);
    const done = function () {
      els.copyBtn.textContent = "Copied";
      window.setTimeout(function () {
        els.copyBtn.textContent = "Copy postfix";
      }, 1200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(done);
    } else {
      done();
    }
  }

  function renderExamples() {
    els.examples.innerHTML = "";
    math.EXAMPLES.forEach((example) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip";
      btn.textContent = example.label;
      btn.addEventListener("click", () => {
        els.input.value = example.source;
        parseExpression();
      });
      els.examples.appendChild(btn);
    });
  }

  function renderKeypad() {
    els.keypad.innerHTML = "";
    KEYPAD.forEach((key) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip";
      btn.textContent = key;
      btn.addEventListener("click", () => insertAtCursor(key));
      els.keypad.appendChild(btn);
    });
  }

  function renderAngles() {
    els.angleGroup.innerHTML = "";
    math.ANGLE_MODES.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.setAttribute("aria-pressed", String(state.config.angleMode === item.id));
      btn.innerHTML =
        '<span class="choice-label">' +
        item.label +
        '</span><span class="choice-blurb">' +
        item.blurb +
        "</span>";
      btn.addEventListener("click", () => {
        state.config.angleMode = item.id;
        saveSettings();
        renderAngles();
        if (state.parsed) {
          parseExpression();
        }
      });
      els.angleGroup.appendChild(btn);
    });
  }

  function onDocumentKey(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      resetYard();
      return;
    }
    if (event.target === els.input) {
      return;
    }
    if (event.key === "ArrowRight" && state.parsed) {
      event.preventDefault();
      stepOnce();
    } else if (event.key === " " && state.parsed) {
      event.preventDefault();
      togglePlay();
    }
  }

  function init() {
    els.input.value = state.config.expression;
    renderExamples();
    renderKeypad();
    renderAngles();
    els.form.addEventListener("submit", (event) => {
      event.preventDefault();
      parseExpression();
    });
    els.stepBtn.addEventListener("click", stepOnce);
    els.playBtn.addEventListener("click", togglePlay);
    els.finishBtn.addEventListener("click", finish);
    els.resetBtn.addEventListener("click", resetYard);
    els.copyBtn.addEventListener("click", copyPostfix);
    document.addEventListener("keydown", onDocumentKey);
  }

  init();
})();
