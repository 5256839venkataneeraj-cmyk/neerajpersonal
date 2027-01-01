(function loadYTAPI() {
  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  document.head.appendChild(tag);
})();

const PLAYLIST = [
  {
    id: 'ApXoWvfEYVU',
    title: 'Sunflower • Post Malone, Swae Lee',
    c1: [1.0, 0.12, 0.28],
    c2: [0.12, 0.48, 1.0],
    accent: [1.0, 0.68, 0.15],
  },
  {
    id: 'j8U06veqxdU',
    title: "What's Up Danger • Blackway & Black Caviar",
    c1: [0.98, 0.08, 0.22],
    c2: [0.05, 0.65, 1.0],
    accent: [0.75, 0.12, 0.95],
  },
  {
    id: 'E7H2c5l8xT4',
    title: 'Annihilate • Metro Boomin, Swae Lee, Lil Wayne',
    c1: [1.0, 0.15, 0.42],
    c2: [0.15, 0.38, 1.0],
    accent: [0.0, 0.85, 0.95],
  },
];

let currentIndex = 0;
let player = null;
let isPlaying = false;
let isLooping = false;
let activeColors = { ...PLAYLIST[0] };
let toastTimer = 0;

const reduceMotion =
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function showToast(msg) {
  const el = document.getElementById('pulse-toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2800);
}

// Smooth cross-page fade arrival & navigation (matches Home <-> Belt <-> Radar)
(function initPageTransitions() {
  const shellEl = document.querySelector('.pulse-shell');
  try {
    if (sessionStorage.getItem('fromExplore') === '1') {
      sessionStorage.removeItem('fromExplore');
      if (shellEl && !reduceMotion) {
        shellEl.classList.add('pulse-shell--explore-in');
      }
    }
  } catch {
    // ignore storage errors
  }

  const fade = document.getElementById('explore-fade');
  window.addEventListener('pageshow', (e) => {
    if (e.persisted && fade) fade.classList.remove('is-on');
  });

  document.querySelectorAll('a[data-fade-nav], a.brand').forEach((link) => {
    link.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      e.preventDefault();
      const href = link.getAttribute('href');
      try {
        sessionStorage.setItem('fromExplore', '1');
      } catch {
        // ignore storage errors
      }
      if (reduceMotion || !fade) {
        location.href = href;
        return;
      }
      fade.classList.add('is-on');
      setTimeout(() => {
        location.href = href;
      }, 420);
    });
  });
})();

const canvas = document.getElementById('glCanvas');
const gl = canvas.getContext('webgl2');
const playerDisc = document.getElementById('playerDisc');

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const vsSource = `#version 300 es
  in vec2 aPos;
  void main() {
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

const fsSource = `#version 300 es
  precision highp float;
  out vec4 fragColor;

  uniform vec2 uRes;
  uniform vec2 uCenter;
  uniform float uTime;
  uniform float uBeat;
  uniform float uShockwave;
  uniform float uRadiusPx;
  uniform vec3 uColor1;
  uniform vec3 uColor2;
  uniform vec3 uAccent;

  void main() {
    vec2 uv = gl_FragCoord.xy - uCenter;
    float dist = length(uv);
    float angle = atan(uv.y, uv.x);

    float blendFactor = 0.5 + 0.5 * sin(angle + uTime * 0.75 + sin(angle * 3.0 - uTime) * 0.35);
    vec3 baseGlowColor = mix(uColor1, uColor2, blendFactor);
    baseGlowColor = mix(baseGlowColor, uAccent, uBeat * 0.35 * (0.5 + 0.5 * cos(angle * 2.0 - uTime * 2.0)));

    float ringDist = abs(dist - uRadiusPx);
    float rimThickness = mix(5.0, 16.0, uBeat);
    float rim = exp(-ringDist / rimThickness) * (0.65 + uBeat * 1.45);

    float outerOnly = max(0.0, dist - uRadiusPx * 0.92);
    float ambientBloom = exp(-outerOnly / mix(65.0, 155.0, uBeat)) * (0.28 + uBeat * 0.65);

    float waveRadius = uRadiusPx + uShockwave * 240.0;
    float waveDist = abs(dist - waveRadius);
    float shockRing = exp(-waveDist / 12.0) * (1.0 - uShockwave) * 0.85 * step(uRadiusPx * 0.98, dist);

    float plasma = 0.85 + 0.15 * sin(angle * 8.0 + uTime * 3.0) * cos(angle * 5.0 - uTime * 2.0);

    vec3 finalCol = baseGlowColor * (rim * plasma + ambientBloom + shockRing);
    float alpha = clamp(rim + ambientBloom + shockRing, 0.0, 1.0);

    fragColor = vec4(finalCol, alpha);
  }
`;

function compileShader(type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  return sh;
}

let program, uResLoc, uCenterLoc, uTimeLoc, uBeatLoc, uShockLoc, uRadLoc, uC1Loc, uC2Loc, uAccLoc;
if (gl) {
  program = gl.createProgram();
  gl.attachShader(program, compileShader(gl.VERTEX_SHADER, vsSource));
  gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, fsSource));
  gl.linkProgram(program);
  gl.useProgram(program);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const aPos = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  uResLoc = gl.getUniformLocation(program, 'uRes');
  uCenterLoc = gl.getUniformLocation(program, 'uCenter');
  uTimeLoc = gl.getUniformLocation(program, 'uTime');
  uBeatLoc = gl.getUniformLocation(program, 'uBeat');
  uShockLoc = gl.getUniformLocation(program, 'uShockwave');
  uRadLoc = gl.getUniformLocation(program, 'uRadiusPx');
  uC1Loc = gl.getUniformLocation(program, 'uColor1');
  uC2Loc = gl.getUniformLocation(program, 'uColor2');
  uAccLoc = gl.getUniformLocation(program, 'uAccent');
}

let audioCtx = null;
let analyser = null;
let freqData = null;
let hasLiveAudio = false;
let beatEnergy = 0;
let shockwaveProgress = 1.0;
let lastBeatTime = 0;

document.getElementById('syncAudioBtn').addEventListener('click', async () => {
  const btn = document.getElementById('syncAudioBtn');
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: true,
    });
    const audioTracks = stream.getAudioTracks();
    if (!audioTracks.length) {
      showToast("Enable 'Share tab audio' when picking the browser tab.");
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    stream.getVideoTracks().forEach((t) => t.stop());

    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const src = audioCtx.createMediaStreamSource(new MediaStream(audioTracks));
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    src.connect(analyser);
    freqData = new Uint8Array(analyser.frequencyBinCount);
    hasLiveAudio = true;

    btn.textContent = 'Live Beat Synced';
    btn.classList.add('active');
    showToast('Tab audio bass detection active');
  } catch {
    showToast('Tab audio capture cancelled');
  }
});

function computeBeat(nowSec) {
  if (reduceMotion) {
    beatEnergy = isPlaying ? 0.25 : 0.12;
    shockwaveProgress = 1.0;
    return;
  }

  if (hasLiveAudio && analyser) {
    analyser.getByteFrequencyData(freqData);
    let bassSum = 0;
    for (let i = 1; i <= 6; i++) bassSum += freqData[i];
    const bassNorm = bassSum / 6 / 255.0;

    if (bassNorm > 0.68 && nowSec - lastBeatTime > 0.24) {
      beatEnergy = 1.0;
      shockwaveProgress = 0.0;
      lastBeatTime = nowSec;
    } else {
      beatEnergy = Math.max(beatEnergy * 0.88, Math.pow(bassNorm, 2.2));
    }
  } else if (isPlaying) {
    const beatPhase = (nowSec * 1.96) % 1.0;
    if (beatPhase < 0.08 && nowSec - lastBeatTime > 0.35) {
      beatEnergy = 0.95;
      shockwaveProgress = 0.0;
      lastBeatTime = nowSec;
    } else {
      beatEnergy *= 0.9;
    }
  } else {
    beatEnergy = 0.12 + 0.06 * Math.sin(nowSec * 1.5);
  }

  if (shockwaveProgress < 1.0) {
    shockwaveProgress = Math.min(1.0, shockwaveProgress + 0.022);
  }
}

const digits = {
  m1: document.getElementById('m1'),
  m2: document.getElementById('m2'),
  s1: document.getElementById('s1'),
  s2: document.getElementById('s2'),
};

function setFlipDigit(el, val) {
  if (el.textContent !== val) {
    el.textContent = val;
    if (!reduceMotion) {
      el.classList.remove('flipping');
      void el.offsetWidth;
      el.classList.add('flipping');
    }
  }
}

function formatTime(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateClockFromSeconds(sec) {
  const str = formatTime(sec);
  setFlipDigit(digits.m1, str[0]);
  setFlipDigit(digits.m2, str[1]);
  setFlipDigit(digits.s1, str[3]);
  setFlipDigit(digits.s2, str[4]);
}

function extractYouTubeId(input) {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

function generateSongPalette(videoId) {
  let hash = 0;
  for (let i = 0; i < videoId.length; i++) {
    hash = videoId.charCodeAt(i) + ((hash << 5) - hash);
  }
  const shift = Math.abs(hash % 100) / 100;
  return {
    c1: [1.0, 0.1 + shift * 0.25, 0.25 + (1 - shift) * 0.2],
    c2: [0.08 + shift * 0.2, 0.42 + (1 - shift) * 0.35, 1.0],
    accent: [0.95, 0.35 + shift * 0.5, 0.15 + (1 - shift) * 0.6],
  };
}

window.onYouTubeIframeAPIReady = function () {
  player = new YT.Player('ytPlayer', {
    height: '1',
    width: '1',
    videoId: PLAYLIST[0].id,
    playerVars: {
      autoplay: 0,
      controls: 0,
      rel: 0,
      playsinline: 1,
    },
    events: {
      onReady: () => {
        document.getElementById('trackTitle').textContent = PLAYLIST[0].title;
      },
      onStateChange: (e) => {
        const playIcon = document.getElementById('playIcon');
        if (e.data === YT.PlayerState.PLAYING) {
          isPlaying = true;
          playIcon.innerHTML =
            '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>';
          const data = player.getVideoData();
          if (data && data.title) {
            document.getElementById('trackTitle').textContent = data.title;
          }
        } else if (e.data === YT.PlayerState.PAUSED || e.data === YT.PlayerState.ENDED) {
          isPlaying = false;
          playIcon.innerHTML = '<polygon points="6 4 20 12 6 20 6 4"/>';
          if (e.data === YT.PlayerState.ENDED && isLooping) {
            player.seekTo(0);
            player.playVideo();
          }
        }
      },
    },
  });
};

document.getElementById('playPauseBtn').addEventListener('click', () => {
  if (!player) {
    showToast('YouTube player is still loading…');
    return;
  }
  isPlaying ? player.pauseVideo() : player.playVideo();
});

document.getElementById('prevBtn').addEventListener('click', () => {
  if (!player) return;
  if (player.getCurrentTime() > 4) {
    player.seekTo(0);
  } else {
    currentIndex = (currentIndex - 1 + PLAYLIST.length) % PLAYLIST.length;
    loadPreset(currentIndex);
  }
});

document.getElementById('nextBtn').addEventListener('click', () => {
  currentIndex = (currentIndex + 1) % PLAYLIST.length;
  loadPreset(currentIndex);
});

document.getElementById('loopBtn').addEventListener('click', (e) => {
  isLooping = !isLooping;
  e.currentTarget.classList.toggle('active-toggle', isLooping);
});

document.getElementById('shuffleBtn').addEventListener('click', () => {
  currentIndex = Math.floor(Math.random() * PLAYLIST.length);
  loadPreset(currentIndex);
});

function loadPreset(idx) {
  const item = PLAYLIST[idx];
  activeColors = { ...item };
  document.getElementById('trackTitle').textContent = item.title;
  if (player) player.loadVideoById(item.id);
}

function loadCustomYouTube() {
  const val = document.getElementById('ytUrlInput').value;
  const vidId = extractYouTubeId(val);
  if (!vidId) {
    showToast('Enter a valid YouTube link or 11-character video ID.');
    return;
  }
  const pal = generateSongPalette(vidId);
  activeColors = { ...pal };
  document.getElementById('trackTitle').textContent = 'Loading YouTube Track…';
  if (player) player.loadVideoById(vidId);
}

document.getElementById('loadYtBtn').addEventListener('click', loadCustomYouTube);
document.getElementById('ytUrlInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') loadCustomYouTube();
});

document.getElementById('scrubber').addEventListener('click', (e) => {
  if (!player) return;
  const rect = e.currentTarget.getBoundingClientRect();
  const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  const dur = player.getDuration() || 0;
  player.seekTo(pct * dur, true);
});

function animate(ms) {
  const nowSec = ms * 0.001;
  computeBeat(nowSec);

  const scale = reduceMotion ? 1.0 : 1.0 + beatEnergy * 0.018;
  playerDisc.style.transform = `scale(${scale.toFixed(4)})`;

  if (gl && program) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = playerDisc.getBoundingClientRect();
    const cx = (rect.left + rect.width * 0.5) * dpr;
    const cy = (window.innerHeight - (rect.top + rect.height * 0.5)) * dpr;
    const discRadiusPx = rect.width * 0.5 * dpr;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uResLoc, canvas.width, canvas.height);
    gl.uniform2f(uCenterLoc, cx, cy);
    gl.uniform1f(uTimeLoc, nowSec);
    gl.uniform1f(uBeatLoc, beatEnergy);
    gl.uniform1f(uShockLoc, shockwaveProgress);
    gl.uniform1f(uRadLoc, discRadiusPx);
    gl.uniform3fv(uC1Loc, activeColors.c1);
    gl.uniform3fv(uC2Loc, activeColors.c2);
    gl.uniform3fv(uAccLoc, activeColors.accent);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  if (player && typeof player.getCurrentTime === 'function') {
    const cur = player.getCurrentTime() || 0;
    const dur = player.getDuration() || 0;
    updateClockFromSeconds(cur);
    document.getElementById('currTime').textContent = formatTime(cur);
    document.getElementById('durTime').textContent = formatTime(dur);
    if (dur > 0) {
      document.getElementById('scrubberFill').style.width = `${(cur / dur) * 100}%`;
    }
  }

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
