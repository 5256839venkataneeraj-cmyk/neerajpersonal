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
  uniform float uOrbitAngle;
  uniform float uSoundLevel;
  uniform float uHigh;
  uniform float uRadiusPx;
  uniform vec3 uColor1;
  uniform vec3 uColor2;
  uniform vec3 uAccent;

  void main() {
    vec2 uv = gl_FragCoord.xy - uCenter;
    float dist = length(uv);
    float angle = atan(uv.y, uv.x);

    // Position of the single orbiting point light source right on the sphere's rim
    vec2 lightPos = vec2(cos(uOrbitAngle), sin(uOrbitAngle)) * uRadiusPx;
    float dToLight = length(uv - lightPos);

    // Smooth inverse-square-like falloff from the point light source
    float rNorm = max(uRadiusPx, 1.0);
    float ld = dToLight / rNorm;

    // Hot white-tinted point core right at the light source
    float core = exp(-(ld * ld) / 0.011) * (0.55 + 0.75 * uSoundLevel);

    // Tight bright inner halo wrapping the glass edge around the point light
    float nearHalo = exp(-ld / 0.24) * (0.42 + 0.52 * uSoundLevel);

    // Soft wide atmospheric light spill from that point source (no harsh ring)
    float wideSpill = exp(-ld / mix(0.45, 0.72, uHigh)) * (0.18 + 0.34 * uSoundLevel + 0.22 * uHigh);

    // Gentle rim illumination strongest on the side facing the point light
    vec2 rimDir = dist > 0.001 ? normalize(uv) : vec2(1.0, 0.0);
    vec2 lightDir = vec2(cos(uOrbitAngle), sin(uOrbitAngle));
    float facing = 0.5 + 0.5 * dot(rimDir, lightDir);
    float ringDist = abs(dist - uRadiusPx);
    float rimCatch = exp(-ringDist / mix(3.5, 8.0, facing)) * (0.18 + 0.72 * pow(facing, 2.2)) * (0.35 + 0.65 * uSoundLevel);

    // Very subtle silky trail just behind the moving point light
    float behind = mod(uOrbitAngle - angle, 6.28318530);
    float trail = exp(-behind / 0.85) * exp(-ringDist / 9.0) * (0.28 * uSoundLevel);

    // Subtle smooth fade aura when high notes arrive (soft, never speaker-like)
    float outerOnly = max(0.0, dist - uRadiusPx * 0.96);
    float highMist = exp(-outerOnly / 140.0) * uHigh * (0.24 + 0.26 * facing);

    // Color blend shifts naturally as the point light moves around the sphere
    vec3 orbTint = mix(uColor1, uColor2, 0.5 + 0.5 * sin(uOrbitAngle * 0.5 + uTime * 0.15));
    vec3 rimCol = mix(uColor2, uColor1, facing);
    vec3 highCol = mix(orbTint, uAccent, 0.65);

    vec3 finalCol =
      vec3(1.0, 0.98, 0.96) * core * 1.15 +
      mix(orbTint, vec3(1.0, 0.96, 0.94), 0.38) * nearHalo +
      orbTint * wideSpill +
      rimCol * (rimCatch + trail) +
      highCol * highMist;

    float alpha = clamp(core + nearHalo * 0.9 + wideSpill * 0.75 + rimCatch * 0.95 + trail + highMist, 0.0, 1.0);
    fragColor = vec4(finalCol, alpha);
  }
`;

function compileShader(type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  return sh;
}

let program, uResLoc, uCenterLoc, uTimeLoc, uOrbitLoc, uSoundLoc, uHighLoc, uRadLoc, uC1Loc, uC2Loc, uAccLoc;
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
  uOrbitLoc = gl.getUniformLocation(program, 'uOrbitAngle');
  uSoundLoc = gl.getUniformLocation(program, 'uSoundLevel');
  uHighLoc = gl.getUniformLocation(program, 'uHigh');
  uRadLoc = gl.getUniformLocation(program, 'uRadiusPx');
  uC1Loc = gl.getUniformLocation(program, 'uColor1');
  uC2Loc = gl.getUniformLocation(program, 'uColor2');
  uAccLoc = gl.getUniformLocation(program, 'uAccent');
}

let audioCtx = null;
let analyser = null;
let freqData = null;
let hasLiveAudio = false;
let soundLevel = 0.0;
let highEnergy = 0.0;
let orbitAngle = 1.2;
let lastFrameSec = 0;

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

function computeBeat(nowSec, dt) {
  if (reduceMotion) {
    soundLevel = isPlaying ? 0.45 : 0.15;
    highEnergy = 0.0;
    return;
  }

  let targetSound = 0.0;
  let targetHigh = 0.0;
  let hasSound = false;

  if (hasLiveAudio && analyser) {
    analyser.getByteFrequencyData(freqData);
    // Overall audible RMS across frequency bins — rotate smoothly whenever sound is present
    let totalSum = 0;
    const count = Math.min(freqData.length, 64);
    for (let i = 1; i < count; i++) totalSum += freqData[i];
    const avgNorm = totalSum / Math.max(1, count - 1) / 255.0;

    if (avgNorm > 0.025) {
      hasSound = true;
      targetSound = Math.min(1.0, (avgNorm - 0.02) / 0.45);
    }

    // Upper frequencies: soft fading ambient aura when highs come in (never like a speaker)
    let highSum = 0;
    for (let i = 18; i < count; i++) highSum += freqData[i];
    const highNorm = highSum / Math.max(1, count - 18) / 255.0;
    targetHigh = Math.min(1.0, Math.max(0.0, (highNorm - 0.1) / 0.5));
  } else if (isPlaying) {
    // When playing YouTube without tab audio capture: steady continuous orbit
    hasSound = true;
    targetSound = 0.72;
    targetHigh = 0.22 * (0.5 + 0.5 * Math.sin(nowSec * 1.1));
  }

  // Smooth fade in when sound starts, gentle slow fade down when sound stops
  const soundLerp = targetSound > soundLevel ? 1 - Math.exp(-dt * 5.0) : 1 - Math.exp(-dt * 1.8);
  soundLevel += (targetSound - soundLevel) * soundLerp;

  const highLerp = targetHigh > highEnergy ? 1 - Math.exp(-dt * 5.5) : 1 - Math.exp(-dt * 1.6);
  highEnergy += (targetHigh - highEnergy) * highLerp;

  // Constant calm rotation as long as sound is present; smoothly coasts to a stop on silence
  if (hasSound || soundLevel > 0.01) {
    const angularSpeed = soundLevel * 1.15; // steady, graceful orbit (no beat jerking)
    orbitAngle = (orbitAngle + dt * angularSpeed) % (Math.PI * 2);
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
  const dt = lastFrameSec > 0 ? Math.min(0.05, Math.max(0.001, nowSec - lastFrameSec)) : 0.016;
  lastFrameSec = nowSec;
  computeBeat(nowSec, dt);

  // Keep the circular glass sphere steady (no speaker-style pumping/scaling)
  playerDisc.style.transform = 'none';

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
    gl.uniform1f(uOrbitLoc, orbitAngle);
    gl.uniform1f(uSoundLoc, soundLevel);
    gl.uniform1f(uHighLoc, highEnergy);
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
