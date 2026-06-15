/* SYSTEM JAVASCRIPT - MØRSE C1RCU1T */

// -------------------------------------------------------------
// DICCIONARIOS Y CONFIGURACIÓN GENERAL
// -------------------------------------------------------------
const MORSE_DICT = {
  'A': '.-', 'B': '-...', 'C': '-.-.', 'D': '-..', 'E': '.', 'F': '..-.', 'G': '--.', 'H': '....',
  'I': '..', 'J': '.---', 'K': '-.-', 'L': '.-..', 'M': '--', 'N': '-.', 'O': '---', 'P': '.--.',
  'Q': '--.-', 'R': '.-.', 'S': '...', 'T': '-', 'U': '..-', 'V': '...-', 'W': '.--', 'X': '-..-',
  'Y': '-.--', 'Z': '--..',
  '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....',
  '6': '-....', '7': '--...', '8': '---..', '9': '----.', '0': '-----',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--', '/': '-..-.',
  '@': '.--.-.'
};

// Generar diccionario inverso para decodificación rápida
const REVERSE_MORSE_DICT = {};
Object.entries(MORSE_DICT).forEach(([char, morse]) => {
  REVERSE_MORSE_DICT[morse] = char;
});

// Estructura de niveles de la Academia
const ACADEMY_LEVELS = [
  { name: "1. Letras Básicas (E, T, I, M)", items: ["E", "T", "I", "M"] },
  { name: "2. Letras Cortas (A, N, S, O)", items: ["A", "N", "S", "O"] },
  { name: "3. Letras Medias (H, V, U, D, B)", items: ["H", "V", "U", "D", "B"] },
  { name: "4. Letras Complejas (R, L, P, F, G)", items: ["R", "L", "P", "F", "G"] },
  { name: "5. Letras Raras (C, K, Q, W, X, Y, Z)", items: ["C", "K", "Q", "W", "X", "Y", "Z"] },
  { name: "6. Números 1 a 5", items: ["1", "2", "3", "4", "5"] },
  { name: "7. Números 6 a 0", items: ["6", "7", "8", "9", "0"] },
  { name: "8. Transmisión SOS", items: ["SOS", "HOLA", "MORSE", "RADIO", "TELEGRAFO"] }
];

// Banco de palabras para el juego Desafío
const CHALLENGE_WORDS = {
  easy: ["SOS", "HOLA", "DIA", "LUZ", "MAR", "SOL", "UNO", "RED", "AVE", "GAS"],
  medium: ["CABLE", "RADIO", "NEON", "LLAVE", "PULSO", "ONDA", "MORSE", "CODIGO", "CANAL", "SEÑAL"],
  hard: ["TELEGRAFO", "OSCILOSCOPIO", "TRANSISOR", "FRECUENCIA", "CIRCUITO", "VOLTAJE", "ANTENA", "RECEPTOR", "EMISOR"]
};

// -------------------------------------------------------------
// ESTADO GLOBAL DE LA APLICACIÓN
// -------------------------------------------------------------
const state = {
  powerOn: true,
  theme: 'amber',
  frequency: 600,
  wpm: 12,
  volume: 0.5, // 0.0 a 1.0
  activeTab: 'academy',
  
  // Web Audio Context
  audioCtx: null,
  oscillator: null,
  gainNode: null,
  analyser: null,
  
  // Detección Morse Manual
  isKeyPressed: false,
  pressStartTime: 0,
  releaseStartTime: 0,
  morseCharBuffer: '', // acumula '.' y '-' de la letra actual
  morseWordBuffer: '', // acumula letras separadas por espacio
  spaceDetectorTimeout: null,
  wordDetectorTimeout: null,
  
  // Estado Academia
  currentLevelIndex: 0,
  currentItemIndex: 0,
  academyUserProgress: 0, // índice de pulso actual en el patrón
  
  // Estado Juego Desafío
  gameActive: false,
  gameScore: 0,
  gameLives: 3,
  gameDifficulty: 'easy',
  gameCurrentWord: '',
  gameTargetMorse: '',
  gameWordProgress: '', // letras acertadas hasta ahora
  gameTimer: null,
  gameTimeLimit: 10000, // ms para completar la palabra
  gameTimeRemaining: 10000,
  
  // Transmisión Automática (Modo Laboratorio)
  isAutoplayActive: false,
  autoplayQueue: [],
  autoplayTimeout: null
};

// -------------------------------------------------------------
// SELECCIÓN DE ELEMENTOS DEL DOM
// -------------------------------------------------------------
const DOM = {
  // Generales
  powerSwitch: document.getElementById('power-switch'),
  ledPower: document.getElementById('led-power'),
  ledTx: document.getElementById('led-tx'),
  systemMessage: document.getElementById('system-terminal-message'),
  
  // Sliders
  freqSlider: document.getElementById('freq-slider'),
  freqVal: document.getElementById('freq-val'),
  wpmSlider: document.getElementById('wpm-slider'),
  wpmVal: document.getElementById('wpm-val'),
  dotDurationVal: document.getElementById('dot-duration-val'),
  volSlider: document.getElementById('vol-slider'),
  volVal: document.getElementById('vol-val'),
  
  // Temas
  btnThemeAmber: document.getElementById('btn-theme-amber'),
  btnThemeCyan: document.getElementById('btn-theme-cyan'),
  btnThemePlasma: document.getElementById('btn-theme-plasma'),
  
  // Diccionario
  dictSearch: document.getElementById('dict-search'),
  dictGrid: document.getElementById('dict-grid'),
  
  // Osciloscopio & Instrumentación
  canvas: document.getElementById('oscilloscope-canvas'),
  signalTape: document.getElementById('signal-tape'),
  clearTapeBtn: document.getElementById('clear-tape-btn'),
  telegraphKey: document.getElementById('telegraph-key'),
  vacuumTube: document.getElementById('vacuum-tube'),
  
  // Navegación Pestañas
  tabBtns: document.querySelectorAll('.mode-tab'),
  tabContents: document.querySelectorAll('.tab-content'),
  
  // Academia DOM
  levelSelect: document.getElementById('academy-level-select'),
  progressFill: document.getElementById('academy-progress-fill'),
  targetChar: document.getElementById('target-char'),
  targetMorse: document.getElementById('target-morse'),
  targetVisualGuide: document.getElementById('target-visual-guide'),
  hearTargetBtn: document.getElementById('hear-target-btn'),
  userMorseBuffer: document.getElementById('user-morse-buffer'),
  academyMessage: document.getElementById('academy-message'),
  
  // Laboratorio DOM
  labInputText: document.getElementById('lab-input-text'),
  labTranslatedMorse: document.getElementById('lab-translated-morse'),
  labPlayBtn: document.getElementById('lab-play-btn'),
  labStopBtn: document.getElementById('lab-stop-btn'),
  labDecodedText: document.getElementById('lab-decoded-text'),
  labDecodedMorse: document.getElementById('lab-decoded-morse'),
  labClearBtn: document.getElementById('lab-clear-btn'),
  
  // Desafío DOM
  challengeSetupScreen: document.getElementById('challenge-setup-screen'),
  challengeGameplayScreen: document.getElementById('challenge-gameplay-screen'),
  challengeGameOverScreen: document.getElementById('challenge-gameover-screen'),
  btnDiffEasy: document.getElementById('btn-diff-easy'),
  btnDiffMedium: document.getElementById('btn-diff-medium'),
  btnDiffHard: document.getElementById('btn-diff-hard'),
  startChallengeBtn: document.getElementById('start-challenge-btn'),
  abortChallengeBtn: document.getElementById('abort-challenge-btn'),
  restartChallengeBtn: document.getElementById('restart-challenge-btn'),
  gameScoreDisplay: document.getElementById('game-score'),
  gameLivesDisplay: document.getElementById('game-lives'),
  gameTimerFill: document.getElementById('game-timer-fill'),
  gameTargetWord: document.getElementById('game-target-word'),
  gameTargetMorse: document.getElementById('game-target-morse'),
  gameUserMorse: document.getElementById('game-user-morse'),
  gameDecodedChar: document.getElementById('game-decoded-char'),
  gameMessage: document.getElementById('game-message'),
  gameFinalScore: document.getElementById('game-final-score')
};

// -------------------------------------------------------------
// SINTETIZADOR DE AUDIO (WEB AUDIO API)
// -------------------------------------------------------------
function initAudio() {
  if (state.audioCtx) return;
  
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    state.audioCtx = new AudioContextClass();
    
    // Analizador de señal para el osciloscopio
    state.analyser = state.audioCtx.createAnalyser();
    state.analyser.fftSize = 512;
  } catch (e) {
    console.error("Web Audio API no está soportada en este navegador", e);
    showSystemMessage("ERROR DE AUDIO: NAVEGADOR NO SOPORTADO");
  }
}

function startTone() {
  if (!state.powerOn) return;
  initAudio();
  
  if (!state.audioCtx) return;
  if (state.audioCtx.state === 'suspended') {
    state.audioCtx.resume();
  }
  
  // Si ya hay un oscilador activo por seguridad, detenerlo
  stopTone();
  
  try {
    state.oscillator = state.audioCtx.createOscillator();
    state.gainNode = state.audioCtx.createGain();
    
    state.oscillator.type = 'sine';
    state.oscillator.frequency.value = state.frequency;
    
    // Suavizado anti-pop al iniciar la onda
    state.gainNode.gain.setValueAtTime(0, state.audioCtx.currentTime);
    state.gainNode.gain.linearRampToValueAtTime(state.volume, state.audioCtx.currentTime + 0.006);
    
    state.oscillator.connect(state.gainNode);
    state.gainNode.connect(state.analyser);
    state.analyser.connect(state.audioCtx.destination);
    
    state.oscillator.start();
    
    // Encender LED de Transmisión TX
    DOM.ledTx.classList.add('active');
    DOM.vacuumTube.classList.add('active');
  } catch (err) {
    console.error(err);
  }
}

function stopTone() {
  // Apagar LED TX
  DOM.ledTx.classList.remove('active');
  DOM.vacuumTube.classList.remove('active');
  
  if (!state.oscillator) return;
  
  try {
    const curTime = state.audioCtx.currentTime;
    // Suavizado anti-pop al detener la onda
    state.gainNode.gain.setValueAtTime(state.volume, curTime);
    state.gainNode.gain.linearRampToValueAtTime(0, curTime + 0.008);
    
    state.oscillator.stop(curTime + 0.01);
  } catch (e) {
    // Capturar posibles errores menores si ya fue detenido
  } finally {
    state.oscillator = null;
    state.gainNode = null;
  }
}

// -------------------------------------------------------------
// DIBUJO DEL OSCILOSCOPIO (CANVAS ANIMACIÓN EN VIVO)
// -------------------------------------------------------------
const ctx = DOM.canvas.getContext('2d');
let animationFrameId = null;

function resizeCanvas() {
  DOM.canvas.width = DOM.canvas.offsetWidth * window.devicePixelRatio;
  DOM.canvas.height = DOM.canvas.offsetHeight * window.devicePixelRatio;
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
}

// Dibujar una onda sinusoidal simulada si el Audio Context no está listo o analizando
function drawOscilloscope() {
  animationFrameId = requestAnimationFrame(drawOscilloscope);
  
  const width = DOM.canvas.width / window.devicePixelRatio;
  const height = DOM.canvas.height / window.devicePixelRatio;
  
  ctx.clearRect(0, 0, width, height);
  
  // Establecer color de la traza según el tema activo
  let traceColor = 'rgba(255, 162, 26, 0.9)'; // Ámbar por defecto
  let glowColor = 'rgba(255, 162, 26, 0.4)';
  if (state.theme === 'cyan') {
    traceColor = 'rgba(0, 245, 245, 0.95)';
    glowColor = 'rgba(0, 245, 245, 0.4)';
  } else if (state.theme === 'plasma') {
    traceColor = 'rgba(255, 26, 255, 0.95)';
    glowColor = 'rgba(255, 26, 255, 0.4)';
  }
  
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = traceColor;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 10;
  
  ctx.beginPath();
  
  const midY = height / 2;
  
  if (state.powerOn && state.analyser && (DOM.ledTx.classList.contains('active') || state.isAutoplayActive)) {
    // Si hay audio activo, leer del AnalyserNode real
    const bufferLength = state.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    state.analyser.getByteTimeDomainData(dataArray);
    
    const sliceWidth = width / bufferLength;
    let x = 0;
    
    for (let i = 0; i < bufferLength; i++) {
      // Normalizar el valor del byte [0-255] a un rango [-1.0, 1.0]
      const v = dataArray[i] / 128.0;
      const y = v * midY;
      
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
      
      x += sliceWidth;
    }
  } else if (state.powerOn) {
    // Si la consola está encendida pero inactiva: Mostrar línea plana con ruido blanco vintage muy sutil
    ctx.moveTo(0, midY);
    for (let x = 0; x < width; x += 3) {
      const noise = (Math.random() - 0.5) * 1.5; // Ruido menor a 1.5px
      ctx.lineTo(x, midY + noise);
    }
  } else {
    // Consola apagada: Línea muerta
    ctx.moveTo(0, midY);
    ctx.lineTo(width, midY);
  }
  
  ctx.stroke();
  ctx.shadowBlur = 0; // Reset sombra para rendimiento
}

// -------------------------------------------------------------
// CONTROL DE TIEMPOS DE CÓDIGO MORSE Y DECODIFICACIÓN
// -------------------------------------------------------------
function getDotDuration() {
  // París estándar: Duración del punto = 1200 / WPM ms
  return 1200 / state.wpm;
}

// Maneja la finalización de una pulsación física
function handleKeyRelease() {
  if (!state.isKeyPressed) return;
  state.isKeyPressed = false;
  DOM.telegraphKey.classList.remove('pressed');
  stopTone();
  
  const pressDuration = Date.now() - state.pressStartTime;
  const dotDur = getDotDuration();
  
  // Ignorar clicks espurios extremadamente cortos (menores a 25ms)
  if (pressDuration < 25) return;
  
  // Decodificar si es Punto o Raya
  // Regla: Raya es 3x Punto. Usamos umbral intermedio de 2x Dot.
  let symbol = '';
  if (pressDuration < dotDur * 2) {
    symbol = '.';
    appendTapeBlock('dot');
  } else {
    symbol = '-';
    appendTapeBlock('dash');
  }
  
  // Registrar el fin de esta pulsación
  state.releaseStartTime = Date.now();
  
  // Procesar el símbolo según el modo activo
  if (state.activeTab === 'academy') {
    handleAcademyInput(symbol);
  } else if (state.activeTab === 'challenge') {
    handleChallengeInput(symbol);
  } else {
    // Modo libre Laboratorio
    appendSymbolToDecoder(symbol);
  }
  
  // Iniciar temporizador de espacios automáticos para el decodificador
  setupSpaceDetectors();
}

function handleKeyPress() {
  if (state.isKeyPressed || !state.powerOn) return;
  
  // Cancelar timeouts de espacio silenciador anteriores
  clearTimeout(state.spaceDetectorTimeout);
  clearTimeout(state.wordDetectorTimeout);
  
  state.isKeyPressed = true;
  DOM.telegraphKey.classList.add('pressed');
  state.pressStartTime = Date.now();
  
  // Añadir un micro espacio en la cinta si corresponde
  if (state.releaseStartTime > 0) {
    const elapsedSilence = state.pressStartTime - state.releaseStartTime;
    const dotDur = getDotDuration();
    
    // Si hubo silencio y es una nueva pulsación en la misma letra
    if (elapsedSilence > dotDur * 0.8 && elapsedSilence < dotDur * 2.5) {
      appendTapeBlock('element-space');
    }
  }
  
  startTone();
}

// Agrega un bloque visual a la cinta oscilante (signal tape)
function appendTapeBlock(type) {
  const block = document.createElement('div');
  block.className = `tape-block ${type}`;
  DOM.signalTape.appendChild(block);
  
  // Auto-scroll al final de la cinta
  const viewport = DOM.signalTape.parentElement;
  viewport.scrollLeft = viewport.scrollWidth;
}

// -------------------------------------------------------------
// DETECTOR AUTOMÁTICO DE ESPACIOS (SILENCIO)
// -------------------------------------------------------------
function setupSpaceDetectors() {
  const dotDur = getDotDuration();
  
  // 1. Detector de ESPACIO ENTRE LETRAS (3 * dotDur)
  state.spaceDetectorTimeout = setTimeout(() => {
    if (state.morseCharBuffer.length > 0) {
      const decodedChar = REVERSE_MORSE_DICT[state.morseCharBuffer] || '?';
      
      if (state.activeTab === 'lab') {
        // En modo Laboratorio: plasmar el carácter
        appendDecodedCharacter(decodedChar);
        appendTapeBlock('letter-space');
      } else if (state.activeTab === 'academy') {
        // En modo Academia: verificar si terminó la letra y no coincide
        checkAcademyLetterComplete();
      } else if (state.activeTab === 'challenge') {
        checkChallengeLetterComplete();
      }
      
      state.morseCharBuffer = '';
    }
  }, dotDur * 2.8); // Ajuste empírico cercano a 3T
  
  // 2. Detector de ESPACIO ENTRE PALABRAS (7 * dotDur)
  state.wordDetectorTimeout = setTimeout(() => {
    if (state.activeTab === 'lab') {
      // Solo en modo laboratorio libre insertamos espacio
      const textElement = DOM.labDecodedText;
      if (textElement.textContent.length > 0 && textElement.textContent.slice(-1) !== ' ') {
        textElement.textContent += ' ';
        DOM.labDecodedMorse.textContent += '   ';
        appendTapeBlock('word-space');
      }
    }
  }, dotDur * 6.5); // Ajuste cercano a 7T
}

// -------------------------------------------------------------
// DECODIFICADOR MODO LIBRE (LABORATORIO)
// -------------------------------------------------------------
function appendSymbolToDecoder(symbol) {
  state.morseCharBuffer += symbol;
  
  // Actualizar buffer visual Morse en vivo
  DOM.labDecodedMorse.textContent += symbol;
}

function appendDecodedCharacter(char) {
  DOM.labDecodedText.textContent += char;
  DOM.labDecodedMorse.textContent += ' '; // Espacio de separación entre caracteres
  
  // Notificar en consola
  showSystemMessage(`DECODIFICADO: "${char}"`);
}

function clearManualDecoder() {
  DOM.labDecodedText.textContent = '';
  DOM.labDecodedMorse.textContent = '';
  state.morseCharBuffer = '';
  showSystemMessage("DECODIFICADOR VACÍADO");
}

// -------------------------------------------------------------
// MODO ACADEMIA (LECCIONES DE CLAVE MORSE)
// -------------------------------------------------------------
function loadAcademyLevels() {
  DOM.levelSelect.innerHTML = '';
  ACADEMY_LEVELS.forEach((level, idx) => {
    const opt = document.createElement('option');
    opt.value = idx;
    opt.textContent = level.name;
    DOM.levelSelect.appendChild(opt);
  });
  
  // Escuchar cambio de nivel
  DOM.levelSelect.addEventListener('change', (e) => {
    state.currentLevelIndex = parseInt(e.target.value);
    state.currentItemIndex = 0;
    setupAcademyTask();
  });
  
  setupAcademyTask();
}

function setupAcademyTask() {
  const level = ACADEMY_LEVELS[state.currentLevelIndex];
  const target = level.items[state.currentItemIndex];
  
  // Resetear buffers del usuario
  state.morseCharBuffer = '';
  state.academyUserProgress = 0;
  DOM.userMorseBuffer.textContent = 'ESPERANDO SEÑAL...';
  
  DOM.targetChar.textContent = target;
  
  // Obtener código Morse correspondiente
  let targetMorseCode = '';
  if (target.length === 1) {
    targetMorseCode = MORSE_DICT[target] || '';
  } else {
    // Si es palabra (ej SOS), concatenamos con espacios
    targetMorseCode = target.split('').map(c => MORSE_DICT[c] || '').join(' ');
  }
  
  DOM.targetMorse.textContent = targetMorseCode;
  
  // Actualizar barra de progreso del nivel
  const progressPercent = ((state.currentItemIndex) / level.items.length) * 100;
  DOM.progressFill.style.width = `${progressPercent}%`;
  
  // Construir la guía visual paso a paso de círculos y rayas
  buildVisualGuide(targetMorseCode);
  
  DOM.academyMessage.className = "feedback-msg";
  DOM.academyMessage.textContent = `Transmite la señal para "${target}".`;
}

function buildVisualGuide(morseCode) {
  DOM.targetVisualGuide.innerHTML = '';
  
  // Separamos por espacios (para soportar palabras también)
  const symbols = morseCode.replace(/\s+/g, '').split('');
  
  symbols.forEach((symbol, idx) => {
    const guideItem = document.createElement('div');
    guideItem.className = symbol === '.' ? 'guide-dot' : 'guide-dash';
    guideItem.id = `guide-step-${idx}`;
    DOM.targetVisualGuide.appendChild(guideItem);
  });
}

// Analiza la entrada del usuario en tiempo real elemento por elemento
function handleAcademyInput(symbol) {
  const level = ACADEMY_LEVELS[state.currentLevelIndex];
  const target = level.items[state.currentItemIndex];
  
  // Clave Morse esperada sin espacios
  const expectedMorseStr = (target.length === 1 ? MORSE_DICT[target] : target.split('').map(c => MORSE_DICT[c]).join('')).replace(/\s+/g, '');
  
  // Acumular la pulsación en el buffer
  state.morseCharBuffer += symbol;
  
  // Actualizar vista visual
  DOM.userMorseBuffer.textContent = state.morseCharBuffer;
  
  const currentStep = state.academyUserProgress;
  const expectedSymbol = expectedMorseStr[currentStep];
  
  if (symbol === expectedSymbol) {
    // ¡Acierto en este pulso!
    const stepEl = document.getElementById(`guide-step-${currentStep}`);
    if (stepEl) stepEl.classList.add('completed');
    
    state.academyUserProgress++;
    
    // ¿Completó todo el carácter/palabra?
    if (state.academyUserProgress === expectedMorseStr.length) {
      triggerAcademySuccess();
    } else {
      DOM.academyMessage.className = "feedback-msg success";
      DOM.academyMessage.textContent = "¡Buen pulso! Sigue transmitiendo...";
    }
  } else {
    // Error en el patrón
    triggerAcademyError();
  }
}

// Verifica si la letra terminó y no se llegó al final
function checkAcademyLetterComplete() {
  const level = ACADEMY_LEVELS[state.currentLevelIndex];
  const target = level.items[state.currentItemIndex];
  const expectedMorseStr = (target.length === 1 ? MORSE_DICT[target] : target.split('').map(c => MORSE_DICT[c]).join('')).replace(/\s+/g, '');
  
  if (state.academyUserProgress < expectedMorseStr.length && state.academyUserProgress > 0) {
    triggerAcademyError("Letra incompleta o pausa demasiado larga.");
  }
}

function triggerAcademySuccess() {
  clearTimeout(state.spaceDetectorTimeout);
  clearTimeout(state.wordDetectorTimeout);
  
  DOM.academyMessage.className = "feedback-msg success";
  DOM.academyMessage.innerHTML = "<strong>¡CORRECTO! TRANSMISIÓN COMPLETADA</strong>";
  
  // Destello verde en la pantalla
  flashStatusDisplay("TRANSMISIÓN EXITOSA");
  
  // Esperar un momento y pasar al siguiente
  setTimeout(() => {
    const level = ACADEMY_LEVELS[state.currentLevelIndex];
    state.currentItemIndex++;
    
    if (state.currentItemIndex >= level.items.length) {
      // Fin del nivel
      DOM.progressFill.style.width = "100%";
      DOM.academyMessage.className = "feedback-msg success";
      DOM.academyMessage.innerHTML = "<strong>¡LECCIÓN COMPLETADA! Excelente operador.</strong>";
      
      // Auto avanzar de nivel si es posible
      if (state.currentLevelIndex < ACADEMY_LEVELS.length - 1) {
        setTimeout(() => {
          state.currentLevelIndex++;
          state.currentItemIndex = 0;
          DOM.levelSelect.value = state.currentLevelIndex;
          setupAcademyTask();
        }, 2000);
      }
    } else {
      setupAcademyTask();
    }
  }, 1200);
}

function triggerAcademyError(customMsg = "Secuencia incorrecta. Inténtalo de nuevo.") {
  clearTimeout(state.spaceDetectorTimeout);
  clearTimeout(state.wordDetectorTimeout);
  
  // Reiniciar progreso del usuario en este carácter
  state.academyUserProgress = 0;
  state.morseCharBuffer = '';
  
  DOM.academyMessage.className = "feedback-msg error";
  DOM.academyMessage.textContent = customMsg;
  
  // Quitar la clase completada de la guía
  const level = ACADEMY_LEVELS[state.currentLevelIndex];
  const target = level.items[state.currentItemIndex];
  const expectedMorseStr = (target.length === 1 ? MORSE_DICT[target] : target.split('').map(c => MORSE_DICT[c]).join('')).replace(/\s+/g, '');
  
  for (let i = 0; i < expectedMorseStr.length; i++) {
    const stepEl = document.getElementById(`guide-step-${i}`);
    if (stepEl) stepEl.classList.remove('completed');
  }
  
  flashStatusDisplay("ERROR DE FRECUENCIA / TRANSMISIÓN RESETEADA");
}

// -------------------------------------------------------------
// ESCUCHAR CARÁCTER AUTOMÁTICAMENTE (AUDIO TUTORIAL)
// -------------------------------------------------------------
function playTargetMorseSequence() {
  if (state.isAutoplayActive || !state.powerOn) return;
  
  const level = ACADEMY_LEVELS[state.currentLevelIndex];
  const target = level.items[state.currentItemIndex];
  let morseCode = '';
  
  if (target.length === 1) {
    morseCode = MORSE_DICT[target];
  } else {
    morseCode = target.split('').map(c => MORSE_DICT[c]).join(' ');
  }
  
  playMorseSoundSequence(morseCode);
}

// -------------------------------------------------------------
// TRANSLATOR LIBRE (MODO LABORATORIO TEXTO -> MORSE)
// -------------------------------------------------------------
function translateLabText() {
  const text = DOM.labInputText.value.toUpperCase();
  const morseArray = [];
  
  for (let char of text) {
    if (char === ' ' || char === '\n') {
      morseArray.push(' ');
    } else if (MORSE_DICT[char]) {
      morseArray.push(MORSE_DICT[char]);
    } else {
      morseArray.push('?');
    }
  }
  
  DOM.labTranslatedMorse.textContent = morseArray.join(' ');
}

// Reproducción auditiva automatizada de una cadena Morse
function playMorseSoundSequence(morseCodeString) {
  if (state.isAutoplayActive) return;
  initAudio();
  
  state.isAutoplayActive = true;
  DOM.labPlayBtn.disabled = true;
  DOM.labStopBtn.disabled = false;
  
  showSystemMessage("TX AUTOMÁTICA EN PROGRESO...");
  
  const dotDur = getDotDuration();
  
  // Transformar Morse string a una secuencia temporal de encendido/apagado
  // Cada elemento es un objeto { action: 'start'|'stop', time: ms }
  const sequence = [];
  let relativeTime = 0;
  
  // Limpiar cinta antes de transmitir de forma automática
  DOM.signalTape.innerHTML = '';
  
  const words = morseCodeString.split('   '); // 3 espacios representa espacio entre palabras en el string del lab
  
  words.forEach((word, wIdx) => {
    if (wIdx > 0) {
      // Espacio entre palabras: 7 unidades (ya llevamos 3 del fin de letra anterior, agregamos 4)
      relativeTime += dotDur * 4;
      sequence.push({ action: 'word-space', delay: dotDur * 4 });
    }
    
    const chars = word.split(' ');
    chars.forEach((char, cIdx) => {
      if (cIdx > 0) {
        // Espacio entre letras: 3 unidades (ya llevamos 1 de la última pulsación, agregamos 2)
        relativeTime += dotDur * 2;
        sequence.push({ action: 'letter-space', delay: dotDur * 2 });
      }
      
      const elements = char.split('');
      elements.forEach((elem, eIdx) => {
        if (eIdx > 0) {
          // Espacio entre elementos de la misma letra: 1 unidad
          relativeTime += dotDur * 1;
          sequence.push({ action: 'element-space', delay: dotDur * 1 });
        }
        
        const duration = elem === '.' ? dotDur : dotDur * 3;
        
        sequence.push({ 
          action: 'tone-on', 
          duration: duration, 
          symbol: elem,
          delay: 0
        });
        
        relativeTime += duration;
        
        sequence.push({ 
          action: 'tone-off', 
          delay: 0 
        });
      });
    });
  });
  
  // Ejecutar cola de reproducción secuencialmente con timeouts encadenados
  let currentSeqIndex = 0;
  
  function runNextSequenceItem() {
    if (!state.isAutoplayActive) {
      stopAutoplay();
      return;
    }
    
    if (currentSeqIndex >= sequence.length) {
      stopAutoplay();
      showSystemMessage("SISTEMA ONLINE - EN ESPERA");
      return;
    }
    
    const item = sequence[currentSeqIndex];
    let nextDelay = 0;
    
    if (item.action === 'tone-on') {
      startTone();
      appendTapeBlock(item.symbol === '.' ? 'dot' : 'dash');
      nextDelay = item.duration;
    } else if (item.action === 'tone-off') {
      stopTone();
      nextDelay = 0;
    } else if (item.action === 'element-space') {
      appendTapeBlock('element-space');
      nextDelay = item.delay;
    } else if (item.action === 'letter-space') {
      appendTapeBlock('letter-space');
      nextDelay = item.delay;
    } else if (item.action === 'word-space') {
      appendTapeBlock('word-space');
      nextDelay = item.delay;
    }
    
    currentSeqIndex++;
    state.autoplayTimeout = setTimeout(runNextSequenceItem, nextDelay);
  }
  
  runNextSequenceItem();
}

function stopAutoplay() {
  clearTimeout(state.autoplayTimeout);
  stopTone();
  state.isAutoplayActive = false;
  DOM.labPlayBtn.disabled = false;
  DOM.labStopBtn.disabled = true;
  showSystemMessage("TX AUTOMÁTICA DETENIDA");
}

// -------------------------------------------------------------
// MODO JUEGO DESAFÍO (TACTICAL GAMEPLAY)
// -------------------------------------------------------------
function selectDifficulty(diff) {
  state.gameDifficulty = diff;
  DOM.btnDiffEasy.classList.remove('active');
  DOM.btnDiffMedium.classList.remove('active');
  DOM.btnDiffHard.classList.remove('active');
  
  if (diff === 'easy') DOM.btnDiffEasy.classList.add('active');
  if (diff === 'medium') DOM.btnDiffMedium.classList.add('active');
  if (diff === 'hard') DOM.btnDiffHard.classList.add('active');
}

function startGame() {
  initAudio();
  state.gameActive = true;
  state.gameScore = 0;
  state.gameLives = 3;
  
  DOM.challengeSetupScreen.classList.add('hidden');
  DOM.challengeGameplayScreen.classList.remove('hidden');
  DOM.challengeGameOverScreen.classList.add('hidden');
  
  updateGameStats();
  loadNewChallengeWord();
}

function loadNewChallengeWord() {
  state.morseCharBuffer = '';
  DOM.gameUserMorse.textContent = 'ESPERANDO SEÑAL...';
  
  // Seleccionar palabra aleatoria según dificultad
  const wordList = CHALLENGE_WORDS[state.gameDifficulty];
  const randWord = wordList[Math.floor(Math.random() * wordList.length)];
  
  state.gameCurrentWord = randWord;
  state.gameWordProgress = ''; // Ninguna letra resuelta
  
  // Morse esperado de la palabra completa
  state.gameTargetMorse = randWord.split('').map(c => MORSE_DICT[c]).join(' ');
  
  DOM.gameTargetWord.textContent = randWord;
  DOM.gameTargetMorse.textContent = state.gameTargetMorse;
  DOM.gameDecodedChar.textContent = '_';
  
  // Establecer límite de tiempo: 3 segundos base + 2.5 seg por cada letra (ajustable con la WPM)
  // A mayor velocidad WPM, menor tiempo disponible
  const baseTimePerLetter = (1200 / state.wpm) * 12; // Aprox 12 dots por letra
  state.gameTimeLimit = Math.max(5000, randWord.length * baseTimePerLetter + 4000);
  state.gameTimeRemaining = state.gameTimeLimit;
  
  DOM.gameMessage.className = "game-msg";
  DOM.gameMessage.textContent = "Transmite letra a letra en Morse...";
  
  startChallengeTimer();
}

function startChallengeTimer() {
  clearInterval(state.gameTimer);
  
  const tickInterval = 50; // actualizar cada 50ms
  state.gameTimer = setInterval(() => {
    if (!state.gameActive) {
      clearInterval(state.gameTimer);
      return;
    }
    
    state.gameTimeRemaining -= tickInterval;
    const percent = (state.gameTimeRemaining / state.gameTimeLimit) * 100;
    DOM.gameTimerFill.style.width = `${percent}%`;
    
    // Cambiar color del timer a rojo en estado crítico
    if (percent < 30) {
      DOM.gameTimerFill.style.backgroundColor = '#ef4444';
      DOM.gameTimerFill.style.boxShadow = '0 0 8px #ef4444';
    } else {
      DOM.gameTimerFill.style.backgroundColor = 'var(--accent)';
      DOM.gameTimerFill.style.boxShadow = '0 0 8px var(--accent)';
    }
    
    if (state.gameTimeRemaining <= 0) {
      clearInterval(state.gameTimer);
      handleGameLifeLost("¡TIEMPO AGOTADO!");
    }
  }, tickInterval);
}

// Analizar la transmisión manual en el juego
function handleChallengeInput(symbol) {
  if (!state.gameActive) return;
  
  state.morseCharBuffer += symbol;
  DOM.gameUserMorse.textContent = state.morseCharBuffer;
}

// Cuando detectamos pausa de letra en el juego
function checkChallengeLetterComplete() {
  if (!state.gameActive || state.morseCharBuffer.length === 0) return;
  
  // Determinar la letra que el usuario tecleó
  const userLetter = REVERSE_MORSE_DICT[state.morseCharBuffer] || '?';
  
  // Letra que se necesita actualmente
  const nextTargetCharIndex = state.gameWordProgress.length;
  const nextTargetChar = state.gameCurrentWord[nextTargetCharIndex];
  
  if (userLetter === nextTargetChar) {
    // ¡Acierto!
    state.gameWordProgress += userLetter;
    DOM.gameDecodedChar.textContent = state.gameWordProgress;
    
    // Resaltar en la pantalla de la palabra
    // Generamos un HTML donde las letras resueltas se muestran en verde/blanco brillante
    let displayHTML = '';
    for (let i = 0; i < state.gameCurrentWord.length; i++) {
      if (i < state.gameWordProgress.length) {
        displayHTML += `<span style="color:var(--accent); text-shadow: 0 0 8px var(--accent-glow);">${state.gameCurrentWord[i]}</span>`;
      } else {
        displayHTML += `<span>${state.gameCurrentWord[i]}</span>`;
      }
    }
    DOM.gameTargetWord.innerHTML = displayHTML;
    
    DOM.gameMessage.className = "game-msg success";
    DOM.gameMessage.textContent = `¡Excelente! Detectada la letra "${userLetter}".`;
    
    // ¿Completó toda la palabra?
    if (state.gameWordProgress === state.gameCurrentWord) {
      clearInterval(state.gameTimer);
      
      // Sumar puntuación
      const basePoints = state.gameDifficulty === 'easy' ? 100 : (state.gameDifficulty === 'medium' ? 250 : 500);
      const speedBonus = Math.floor((state.gameTimeRemaining / state.gameTimeLimit) * basePoints);
      state.gameScore += (basePoints + speedBonus);
      
      updateGameStats();
      DOM.gameMessage.innerHTML = `<strong>¡PALABRA COMPLETADA! +${basePoints + speedBonus} PUNTOS</strong>`;
      
      flashStatusDisplay("TRANSMISIÓN RECIBIDA CON ÉXITO");
      
      setTimeout(loadNewChallengeWord, 1500);
    }
  } else {
    // Error de transmisión de la letra
    handleGameLifeLost(`LETRA INCORRECTA: "${userLetter}" en lugar de "${nextTargetChar}"`);
  }
  
  state.morseCharBuffer = '';
}

function handleGameLifeLost(reasonMessage) {
  clearInterval(state.gameTimer);
  state.gameLives--;
  
  updateGameStats();
  
  DOM.gameMessage.className = "game-msg error";
  DOM.gameMessage.textContent = reasonMessage;
  
  flashStatusDisplay("PULSO INCORRECTO - ERROR DE SINCRONÍA");
  
  if (state.gameLives <= 0) {
    endGame();
  } else {
    // Reintentar la misma palabra tras un breve retraso
    setTimeout(() => {
      state.gameWordProgress = '';
      DOM.gameTargetWord.textContent = state.gameCurrentWord;
      DOM.gameDecodedChar.textContent = '_';
      state.gameTimeRemaining = state.gameTimeLimit;
      DOM.gameMessage.textContent = "Inténtalo de nuevo...";
      startChallengeTimer();
    }, 1500);
  }
}

function updateGameStats() {
  DOM.gameScoreDisplay.textContent = String(state.gameScore).padStart(4, '0');
  
  // Renderizar corazones
  DOM.gameLivesDisplay.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const heart = document.createElement('span');
    heart.className = i < state.gameLives ? 'heart active' : 'heart';
    heart.textContent = '❤️';
    DOM.gameLivesDisplay.appendChild(heart);
  }
}

function endGame() {
  state.gameActive = false;
  clearInterval(state.gameTimer);
  
  DOM.challengeGameplayScreen.classList.add('hidden');
  DOM.challengeGameOverScreen.classList.remove('hidden');
  DOM.gameFinalScore.textContent = state.gameScore;
  
  showSystemMessage("TRANSMISIÓN PERDIDA // FIN DEL JUEGO");
}

function abortGame() {
  state.gameActive = false;
  clearInterval(state.gameTimer);
  
  DOM.challengeSetupScreen.classList.remove('hidden');
  DOM.challengeGameplayScreen.classList.add('hidden');
  DOM.challengeGameOverScreen.classList.add('hidden');
  
  showSystemMessage("DESAFÍO ABORTADO POR EL OPERADOR");
}

// -------------------------------------------------------------
// DICCIONARIO DE CONSULTA INTERACTIVO (Rellenado)
// -------------------------------------------------------------
function buildDictionaryGrid() {
  DOM.dictGrid.innerHTML = '';
  
  // Ordenar caracteres: Letras primero, luego números
  const sortedKeys = Object.keys(MORSE_DICT).sort((a, b) => {
    const isNumA = !isNaN(a);
    const isNumB = !isNaN(b);
    if (isNumA && !isNumB) return 1;
    if (!isNumA && isNumB) return -1;
    return a.localeCompare(b);
  });
  
  sortedKeys.forEach(char => {
    const morse = MORSE_DICT[char];
    
    const item = document.createElement('div');
    item.className = 'dict-item';
    item.setAttribute('data-char', char);
    
    item.innerHTML = `
      <span class="dict-char">${char}</span>
      <span class="dict-morse">${morse}</span>
    `;
    
    // Si hace click en la tarjeta de diccionario, reproduce su sonido
    item.addEventListener('click', () => {
      if (state.powerOn && !state.isAutoplayActive) {
        playMorseSoundSequence(morse);
        showSystemMessage(`DICCIONARIO: PLAY "${char}" (${morse})`);
      }
    });
    
    DOM.dictGrid.appendChild(item);
  });
}

function filterDictionary() {
  const query = DOM.dictSearch.value.toUpperCase();
  const items = DOM.dictGrid.querySelectorAll('.dict-item');
  
  items.forEach(item => {
    const char = item.getAttribute('data-char');
    const morse = MORSE_DICT[char];
    
    if (char.includes(query) || morse.includes(query)) {
      item.style.display = 'flex';
    } else {
      item.style.display = 'none';
    }
  });
}

// -------------------------------------------------------------
// INTERFAZ DE USUARIO: DIALES, PESTAÑAS Y TEMAS
// -------------------------------------------------------------
function setupUIEventListeners() {
  // 1. Interruptor General de Corriente
  DOM.powerSwitch.addEventListener('change', (e) => {
    state.powerOn = e.target.checked;
    if (state.powerOn) {
      DOM.ledPower.classList.add('active');
      DOM.systemMessage.style.opacity = '1';
      showSystemMessage("CONEXIÓN ESTABLECIDA // LISTO");
      DOM.freqSlider.disabled = false;
      DOM.wpmSlider.disabled = false;
      DOM.volSlider.disabled = false;
    } else {
      stopTone();
      stopAutoplay();
      state.gameActive = false;
      clearInterval(state.gameTimer);
      
      DOM.ledPower.classList.remove('active');
      DOM.ledTx.classList.remove('active');
      DOM.vacuumTube.classList.remove('active');
      DOM.systemMessage.style.opacity = '0.2';
      DOM.systemMessage.textContent = "SISTEMA DESCONECTADO (OFF)";
      
      DOM.freqSlider.disabled = true;
      DOM.wpmSlider.disabled = true;
      DOM.volSlider.disabled = true;
    }
  });

  // 2. Controladores Deslizantes
  DOM.freqSlider.addEventListener('input', (e) => {
    state.frequency = parseInt(e.target.value);
    DOM.freqVal.textContent = `${state.frequency} Hz`;
  });
  
  DOM.wpmSlider.addEventListener('input', (e) => {
    state.wpm = parseInt(e.target.value);
    DOM.wpmVal.textContent = state.wpm;
    DOM.dotDurationVal.textContent = Math.round(getDotDuration());
    showSystemMessage(`AJUSTE DE VELOCIDAD: ${state.wpm} WPM`);
  });
  
  DOM.volSlider.addEventListener('input', (e) => {
    state.volume = parseInt(e.target.value) / 100;
    DOM.volVal.textContent = `${e.target.value}%`;
  });

  // 3. Selección de Temas de Neón
  const themes = ['amber', 'cyan', 'plasma'];
  
  function applyTheme(themeName) {
    state.theme = themeName;
    document.body.setAttribute('data-theme-active', themeName);
    
    DOM.btnThemeAmber.classList.remove('active');
    DOM.btnThemeCyan.classList.remove('active');
    DOM.btnThemePlasma.classList.remove('active');
    
    if (themeName === 'amber') DOM.btnThemeAmber.classList.add('active');
    if (themeName === 'cyan') DOM.btnThemeCyan.classList.add('active');
    if (themeName === 'plasma') DOM.btnThemePlasma.classList.add('active');
    
    showSystemMessage(`CIRCUITO: MODO NEÓN ${themeName.toUpperCase()}`);
  }
  
  DOM.btnThemeAmber.addEventListener('click', () => applyTheme('amber'));
  DOM.btnThemeCyan.addEventListener('click', () => applyTheme('cyan'));
  DOM.btnThemePlasma.addEventListener('click', () => applyTheme('plasma'));

  // 4. Búsqueda en el Diccionario
  DOM.dictSearch.addEventListener('input', filterDictionary);

  // 5. Navegación por Pestañas
  DOM.tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabName = btn.getAttribute('data-tab');
      
      // Cancelar cualquier juego o audio automático activo al cambiar de pestaña
      if (state.gameActive) abortGame();
      if (state.isAutoplayActive) stopAutoplay();
      
      DOM.tabBtns.forEach(b => b.classList.remove('active'));
      DOM.tabContents.forEach(c => c.classList.remove('active'));
      
      btn.classList.add('active');
      document.getElementById(`content-${tabName}`).classList.add('active');
      
      state.activeTab = tabName;
      showSystemMessage(`NÚCLEO: CARGANDO MÓDULO ${tabName.toUpperCase()}`);
      
      // Inicializar según el tab seleccionado
      if (tabName === 'academy') {
        setupAcademyTask();
      }
    });
  });

  // 6. Manipulación de Teclado (Barra Espaciadora)
  window.addEventListener('keydown', (e) => {
    // Evitar scroll de pantalla con barra espaciadora en el navegador
    if (e.code === 'Space') {
      // Ignorar si el usuario está escribiendo en el textarea de traducción
      if (document.activeElement === DOM.labInputText || document.activeElement === DOM.dictSearch) {
        return;
      }
      e.preventDefault();
      handleKeyPress();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      if (document.activeElement === DOM.labInputText || document.activeElement === DOM.dictSearch) {
        return;
      }
      e.preventDefault();
      handleKeyRelease();
    }
    
    // Limpieza rápida con tecla Esc
    if (e.code === 'Escape') {
      if (state.activeTab === 'lab') {
        clearManualDecoder();
      } else if (state.activeTab === 'challenge' && state.gameActive) {
        abortGame();
      }
    }
  });

  // 7. Manipulación con Ratón en el Telégrafo Físico
  DOM.telegraphKey.addEventListener('mousedown', (e) => {
    e.preventDefault();
    handleKeyPress();
  });
  
  window.addEventListener('mouseup', () => {
    handleKeyRelease();
  });
  
  DOM.telegraphKey.addEventListener('touchstart', (e) => {
    e.preventDefault();
    handleKeyPress();
  });
  
  DOM.telegraphKey.addEventListener('touchend', (e) => {
    e.preventDefault();
    handleKeyRelease();
  });

  // 8. Limpiar la cinta manual
  DOM.clearTapeBtn.addEventListener('click', () => {
    DOM.signalTape.innerHTML = '';
    showSystemMessage("CINTA DE SEÑALES LIMPIADA");
  });

  // 9. Acciones Academia
  DOM.hearTargetBtn.addEventListener('click', playTargetMorseSequence);

  // 10. Acciones Laboratorio
  DOM.labInputText.addEventListener('input', translateLabText);
  DOM.labPlayBtn.addEventListener('click', () => {
    const code = DOM.labTranslatedMorse.textContent.trim();
    if (code.length > 0) {
      playMorseSoundSequence(code);
    } else {
      showSystemMessage("ERROR: ESCRIBE TEXTO ANTES DE TRANSMITIR");
    }
  });
  DOM.labStopBtn.addEventListener('click', stopAutoplay);
  DOM.labClearBtn.addEventListener('click', clearManualDecoder);

  // 11. Acciones Desafío
  DOM.btnDiffEasy.addEventListener('click', () => selectDifficulty('easy'));
  DOM.btnDiffMedium.addEventListener('click', () => selectDifficulty('medium'));
  DOM.btnDiffHard.addEventListener('click', () => selectDifficulty('hard'));
  DOM.startChallengeBtn.addEventListener('click', startGame);
  DOM.abortChallengeBtn.addEventListener('click', abortGame);
  DOM.restartChallengeBtn.addEventListener('click', startGame);
}

// -------------------------------------------------------------
// MENSAJES Y RETROALIMENTACIÓN DE CONSOLA
// -------------------------------------------------------------
function showSystemMessage(msg) {
  DOM.systemMessage.textContent = msg;
}

function flashStatusDisplay(tempMsg) {
  const original = DOM.systemMessage.textContent;
  DOM.systemMessage.textContent = `>>> ${tempMsg} <<<`;
  DOM.systemMessage.style.color = '#ffffff';
  DOM.systemMessage.style.textShadow = '0 0 10px #ffffff';
  
  setTimeout(() => {
    DOM.systemMessage.textContent = original;
    DOM.systemMessage.style.color = '';
    DOM.systemMessage.style.textShadow = '';
  }, 1500);
}

// -------------------------------------------------------------
// INICIALIZACIÓN COMPLETA
// -------------------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  
  // Dibujar osciloscopio
  drawOscilloscope();
  
  // Cargar datos
  buildDictionaryGrid();
  loadAcademyLevels();
  
  // Listeners
  setupUIEventListeners();
  
  // Establecer LED general prendido
  DOM.ledPower.classList.add('active');
  
  console.log("¡Mørse C1rcu1t inicializado con éxito!");
});
