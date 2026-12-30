/**
 * audio.js - 三國大富翁 國風水墨音效與雅樂引擎 (Web Audio API)
 * 無外部音檔依賴，完整相容本機、靜態網頁與 Streamlit iframe。
 * 特色：
 * - 五聲音階（宮商角徵羽）合成古箏撥弦、青銅編鐘、戰鼓、木質落子與銅錢聲
 * - 支援音效靜音開關與可選「古箏雅樂」背景氛圍循環（偏好記憶於 localStorage）
 * - 自動於首次使用者互動時解鎖 AudioContext
 */

(function () {
    const STORAGE_SFX_KEY = 'RICH3_SFX_MUTED';
    const STORAGE_BGM_KEY = 'RICH3_BGM_ENABLED';

    // D 大調中國五聲音階頻率表 (D, E, F#, A, B)
    const PENTA = {
        D3: 146.83, E3: 164.81, Fs3: 185.00, A3: 220.00, B3: 246.94,
        D4: 293.66, E4: 329.63, Fs4: 369.99, A4: 440.00, B4: 493.88,
        D5: 587.33, E5: 659.25, Fs5: 739.99, A5: 880.00, B5: 987.77,
        D6: 1174.66
    };

    let ctx = null;
    let masterGain = null;
    let sfxGain = null;
    let bgmGain = null;
    let noiseBuffer = null;

    let muted = false;
    let bgmEnabled = true;
    let bgmTimer = null;
    let bgmStep = 0;

    try {
        muted = localStorage.getItem(STORAGE_SFX_KEY) === 'true';
        const savedBgm = localStorage.getItem(STORAGE_BGM_KEY);
        bgmEnabled = savedBgm === null ? true : savedBgm === 'true';
    } catch (e) { /* ignore storage errors */ }

    function ensureContext() {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        if (!ctx) {
            ctx = new AudioCtx();
            masterGain = ctx.createGain();
            masterGain.gain.value = 0.85;
            masterGain.connect(ctx.destination);

            sfxGain = ctx.createGain();
            sfxGain.gain.value = muted ? 0 : 0.85;
            sfxGain.connect(masterGain);

            bgmGain = ctx.createGain();
            bgmGain.gain.value = bgmEnabled ? 0.22 : 0;
            bgmGain.connect(masterGain);

            // 預先建立 1.5 秒白噪音 Buffer，供骰子、毛筆、烈火、戰鼓衝擊使用
            const sampleRate = ctx.sampleRate;
            noiseBuffer = ctx.createBuffer(1, Math.floor(sampleRate * 1.5), sampleRate);
            const data = noiseBuffer.getChannelData(0);
            for (let i = 0; i < data.length; i++) {
                data[i] = Math.random() * 2 - 1;
            }
        }
        if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
        }
        return ctx;
    }

    function canPlaySfx() {
        if (muted) return false;
        const c = ensureContext();
        return !!c;
    }

    // ------------------------------------------------------------
    // 基礎國風樂器合成器
    // ------------------------------------------------------------

    /** 古箏撥弦音色（帶泛音與自然衰減） */
    function playGuzheng(freq, delay = 0, duration = 1.15, vol = 0.28, targetBus = null) {
        const c = ensureContext();
        if (!c) return;
        const bus = targetBus || sfxGain;
        const t = c.currentTime + delay;

        const osc1 = c.createOscillator();
        const osc2 = c.createOscillator();
        const filter = c.createBiquadFilter();
        const gain = c.createGain();

        osc1.type = 'triangle';
        osc1.frequency.setValueAtTime(freq, t);
        // 輕微古箏餘韻微顫
        osc1.frequency.exponentialRampToValueAtTime(freq * 0.998, t + duration);

        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(freq * 2, t);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(freq * 6, 4800), t);
        filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.4, 420), t + duration * 0.85);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);

        const osc2Gain = c.createGain();
        osc2Gain.gain.value = 0.32;

        osc1.connect(filter);
        osc2.connect(osc2Gain);
        osc2Gain.connect(filter);
        filter.connect(gain);
        gain.connect(bus);

        osc1.start(t);
        osc2.start(t);
        osc1.stop(t + duration + 0.04);
        osc2.stop(t + duration + 0.04);
    }

    /** 戰鼓低沉鼓聲 */
    function playDrum(pitch = 115, delay = 0, vol = 0.55, duration = 0.42) {
        const c = ensureContext();
        if (!c) return;
        const t = c.currentTime + delay;

        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(pitch * 1.45, t);
        osc.frequency.exponentialRampToValueAtTime(pitch * 0.48, t + duration);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

        osc.connect(gain);
        gain.connect(sfxGain);
        osc.start(t);
        osc.stop(t + duration + 0.03);

        // 鼓皮敲擊質感
        if (noiseBuffer) {
            const n = c.createBufferSource();
            n.buffer = noiseBuffer;
            const bp = c.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(360, t);
            bp.Q.value = 1.6;
            const ng = c.createGain();
            ng.gain.setValueAtTime(vol * 0.25, t);
            ng.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
            n.connect(bp);
            bp.connect(ng);
            ng.connect(sfxGain);
            n.start(t);
            n.stop(t + 0.1);
        }
    }

    /** 青銅古鐘／銅鑼共鳴 */
    function playBell(baseFreq = 260, delay = 0, duration = 1.8, vol = 0.26) {
        const c = ensureContext();
        if (!c) return;
        const t = c.currentTime + delay;
        const partials = [1, 2.02, 2.98, 4.16];
        const weights = [1, 0.45, 0.24, 0.14];

        partials.forEach((ratio, idx) => {
            const osc = c.createOscillator();
            const g = c.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(baseFreq * ratio, t);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(vol * weights[idx], t + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0006, t + duration / (1 + idx * 0.35));
            osc.connect(g);
            g.connect(sfxGain);
            osc.start(t);
            osc.stop(t + duration + 0.05);
        });
    }

    /** 濾波噪音（骰子碰撞、毛筆揮毫、箭矢破空） */
    function playNoiseBurst(filterFreq = 1200, q = 2.0, delay = 0, duration = 0.08, vol = 0.22, type = 'bandpass') {
        const c = ensureContext();
        if (!c || !noiseBuffer) return;
        const t = c.currentTime + delay;

        const src = c.createBufferSource();
        src.buffer = noiseBuffer;
        const filter = c.createBiquadFilter();
        filter.type = type;
        filter.frequency.setValueAtTime(filterFreq, t);
        filter.Q.value = q;

        const gain = c.createGain();
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(sfxGain);
        src.start(t);
        src.stop(t + duration + 0.02);
    }

    // ------------------------------------------------------------
    // 遊戲事件音效
    // ------------------------------------------------------------

    function playClick() {
        if (!canPlaySfx()) return;
        // 溫潤玉石／木軸輕敲
        playGuzheng(PENTA.A4, 0, 0.09, 0.14);
        playNoiseBurst(2100, 3.5, 0, 0.025, 0.09);
    }

    function playGameStart() {
        if (!canPlaySfx()) return;
        const notes = [PENTA.D4, PENTA.E4, PENTA.Fs4, PENTA.A4, PENTA.B4, PENTA.D5];
        notes.forEach((n, i) => playGuzheng(n, i * 0.075, 1.4, 0.26));
        playDrum(95, 0.05, 0.42, 0.5);
    }

    function playDiceRoll() {
        if (!canPlaySfx()) return;
        // 模擬象牙骰子在木碗中滾動 6 次輕撞
        const times = [0.0, 0.07, 0.15, 0.24, 0.34, 0.46];
        times.forEach((t, i) => {
            const freq = 1450 + (i % 3) * 320 + Math.random() * 180;
            playNoiseBurst(freq, 4.2, t, 0.045, 0.24 - i * 0.015);
            playGuzheng(680 + i * 55, t, 0.04, 0.08);
        });
    }

    function playDiceLand(val) {
        if (!canPlaySfx()) return;
        playNoiseBurst(980, 3.0, 0, 0.06, 0.26);
        const pitch = val === 0 ? PENTA.E4 : [PENTA.D4, PENTA.E4, PENTA.Fs4, PENTA.A4, PENTA.B4, PENTA.D5][(val - 1) % 6];
        playGuzheng(pitch, 0.02, 0.45, 0.22);
    }

    function playPieceHop(stepIdx = 0) {
        if (!canPlaySfx()) return;
        // 棋子叩擊木棋盤的清脆落子聲
        const scale = [PENTA.D4, PENTA.E4, PENTA.Fs4, PENTA.A4, PENTA.B4, PENTA.D5];
        const f = scale[stepIdx % scale.length];
        playNoiseBurst(1600, 4.5, 0, 0.032, 0.18);
        playGuzheng(f, 0, 0.14, 0.15);
    }

    function playCoin(isGain = true) {
        if (!canPlaySfx()) return;
        if (isGain) {
            playBell(PENTA.A5, 0, 0.38, 0.15);
            playBell(PENTA.D6, 0.08, 0.45, 0.17);
        } else {
            playBell(PENTA.A4, 0, 0.32, 0.14);
            playBell(PENTA.E4, 0.09, 0.38, 0.13);
        }
    }

    function playCaptureCity() {
        if (!canPlaySfx()) return;
        playDrum(105, 0, 0.52, 0.45);
        playDrum(130, 0.16, 0.45, 0.38);
        playGuzheng(PENTA.D4, 0.08, 0.9, 0.24);
        playGuzheng(PENTA.Fs4, 0.16, 0.9, 0.24);
        playGuzheng(PENTA.A4, 0.24, 1.1, 0.28);
        playGuzheng(PENTA.D5, 0.34, 1.35, 0.3);
    }

    function playUpgradeCity() {
        if (!canPlaySfx()) return;
        playNoiseBurst(900, 2.5, 0, 0.05, 0.22);
        playNoiseBurst(1100, 2.5, 0.1, 0.05, 0.22);
        playGuzheng(PENTA.E4, 0.12, 0.7, 0.22);
        playGuzheng(PENTA.A4, 0.22, 0.9, 0.25);
    }

    function playItemUse(itemId) {
        if (!canPlaySfx()) return;
        if (itemId === 4 || itemId === 8 || itemId === 11) {
            // 暗箭傷人／殺人放火／離間之計：凌厲破空 + 緊湊低弦
            playNoiseBurst(2200, 1.2, 0, 0.22, 0.28, 'highpass');
            playDrum(95, 0.08, 0.42, 0.35);
            playGuzheng(PENTA.E3, 0.1, 0.8, 0.25);
            playGuzheng(PENTA.D3, 0.22, 0.9, 0.25);
        } else if (itemId === 7 || itemId === 10) {
            // 迴光返照／起死回生：空靈清越仙樂
            [PENTA.D5, PENTA.Fs5, PENTA.A5, PENTA.D6].forEach((n, i) => {
                playGuzheng(n, i * 0.09, 1.3, 0.22);
            });
            playBell(PENTA.A5, 0.28, 1.1, 0.12);
        } else if (itemId === 3) {
            // 暗度陳倉：清風傳送
            playNoiseBurst(900, 0.9, 0, 0.28, 0.22, 'bandpass');
            playGuzheng(PENTA.A4, 0.06, 0.6, 0.22);
            playGuzheng(PENTA.D5, 0.16, 0.8, 0.25);
        } else {
            // 瞞天過海／以逸待勞／天下為公／臨陣磨槍：錦囊展卷古箏和弦
            playNoiseBurst(1600, 1.5, 0, 0.12, 0.14);
            playGuzheng(PENTA.D4, 0.04, 0.9, 0.24);
            playGuzheng(PENTA.A4, 0.12, 1.0, 0.26);
            playGuzheng(PENTA.B4, 0.2, 1.1, 0.24);
        }
    }

    function playShieldBlock() {
        if (!canPlaySfx()) return;
        // 無懈可擊：清亮青銅古鐘擋下
        playBell(440, 0, 1.4, 0.3);
        playBell(660, 0.04, 1.0, 0.16);
    }

    function playSiegeStart() {
        if (!canPlaySfx()) return;
        // 戰鼓三通
        playDrum(92, 0, 0.55, 0.4);
        playDrum(92, 0.18, 0.5, 0.35);
        playDrum(118, 0.36, 0.6, 0.5);
    }

    function playSiegeWin() {
        if (!canPlaySfx()) return;
        playDrum(110, 0, 0.55, 0.45);
        [PENTA.D4, PENTA.Fs4, PENTA.A4, PENTA.D5, PENTA.Fs5].forEach((n, i) => {
            playGuzheng(n, 0.06 + i * 0.08, 1.35, 0.26);
        });
        playBell(PENTA.D5, 0.38, 1.4, 0.16);
    }

    function playSiegeLose() {
        if (!canPlaySfx()) return;
        playDrum(82, 0, 0.52, 0.55);
        playGuzheng(PENTA.A4, 0.08, 0.8, 0.22);
        playGuzheng(PENTA.Fs4, 0.22, 0.85, 0.22);
        playGuzheng(PENTA.D4, 0.38, 1.1, 0.24);
    }

    function playCharmRetreat() {
        if (!canPlaySfx()) return;
        // 傾國傾城／名德眾望：柔美古箏流水滑音
        [PENTA.A4, PENTA.B4, PENTA.D5, PENTA.E5, PENTA.Fs5, PENTA.A5].forEach((n, i) => {
            playGuzheng(n, i * 0.065, 1.25, 0.21);
        });
    }

    function playReversal() {
        if (!canPlaySfx()) return;
        // 神機妙算／神鬼莫測：驚天古鑼 + 急轉上行五聲
        playBell(196, 0, 1.8, 0.32);
        [PENTA.D4, PENTA.A4, PENTA.B4, PENTA.D5, PENTA.A5].forEach((n, i) => {
            playGuzheng(n, 0.12 + i * 0.065, 1.2, 0.25);
        });
    }

    function playAwakening(isBreakthrough = false) {
        if (!canPlaySfx()) return;
        const seq = isBreakthrough
            ? [PENTA.D4, PENTA.Fs4, PENTA.A4, PENTA.D5, PENTA.Fs5, PENTA.A5, PENTA.D6]
            : [PENTA.D4, PENTA.A4, PENTA.D5, PENTA.Fs5, PENTA.A5];
        seq.forEach((n, i) => playGuzheng(n, i * 0.07, 1.5, 0.24));
        playBell(isBreakthrough ? PENTA.A5 : PENTA.D5, 0.3, 1.5, 0.15);
    }

    function playRecruit() {
        if (!canPlaySfx()) return;
        [PENTA.E4, PENTA.Fs4, PENTA.A4, PENTA.D5].forEach((n, i) => {
            playGuzheng(n, i * 0.085, 1.15, 0.24);
        });
    }

    function playAlliance() {
        if (!canPlaySfx()) return;
        playBell(PENTA.D4, 0, 1.6, 0.2);
        [PENTA.D4, PENTA.A4, PENTA.D5, PENTA.E5, PENTA.A5].forEach((n, i) => {
            playGuzheng(n, 0.06 + i * 0.09, 1.5, 0.24);
        });
    }

    function playDeath() {
        if (!canPlaySfx()) return;
        playBell(130, 0, 2.2, 0.34);
        playDrum(72, 0.06, 0.45, 0.6);
    }

    function playBankrupt() {
        if (!canPlaySfx()) return;
        playDrum(70, 0, 0.55, 0.7);
        playBell(146.83, 0.12, 2.4, 0.32);
        playGuzheng(PENTA.E3, 0.35, 1.4, 0.22);
        playGuzheng(PENTA.D3, 0.65, 1.6, 0.24);
    }

    function playVictory() {
        if (!canPlaySfx()) return;
        const melody = [
            [PENTA.D4, 0.0], [PENTA.Fs4, 0.14], [PENTA.A4, 0.28], [PENTA.D5, 0.44],
            [PENTA.B4, 0.66], [PENTA.A4, 0.82], [PENTA.D5, 1.02], [PENTA.Fs5, 1.24], [PENTA.A5, 1.46]
        ];
        melody.forEach(([n, t]) => playGuzheng(n, t, 1.6, 0.28));
        playDrum(105, 0.0, 0.5, 0.45);
        playDrum(105, 0.44, 0.5, 0.45);
        playDrum(125, 1.02, 0.55, 0.55);
        playBell(PENTA.D5, 1.46, 2.2, 0.2);
    }

    // ------------------------------------------------------------
    // 國風古箏＋竹簫背景雅樂 (Ambient Pentatonic BGM)
    // ------------------------------------------------------------

    /** 溫潤竹簫／古笛長音（帶輕微氣息與慢速揉音） */
    function playXiao(freq, delay = 0, duration = 2.6, vol = 0.085, targetBus = null) {
        const c = ensureContext();
        if (!c) return;
        const bus = targetBus || bgmGain;
        const t = c.currentTime + delay;

        const osc = c.createOscillator();
        const lfo = c.createOscillator();
        const lfoGain = c.createGain();
        const filter = c.createBiquadFilter();
        const gain = c.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);

        // 柔和笛音揉弦 (vibrato)
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(4.6, t);
        lfoGain.gain.setValueAtTime(freq * 0.008, t);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, t);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.55);
        gain.gain.setValueAtTime(vol * 0.88, t + duration - 0.7);
        gain.gain.exponentialRampToValueAtTime(0.0005, t + duration);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(bus);

        osc.start(t);
        lfo.start(t);
        osc.stop(t + duration + 0.05);
        lfo.stop(t + duration + 0.05);
    }

    const BGM_PHRASES = [
        [PENTA.D4, PENTA.Fs4, PENTA.A4, PENTA.B4, PENTA.A4, PENTA.Fs4, PENTA.E4, PENTA.D4],
        [PENTA.A3, PENTA.D4, PENTA.E4, PENTA.Fs4, PENTA.A4, PENTA.D5, PENTA.B4, PENTA.A4],
        [PENTA.E4, PENTA.Fs4, PENTA.A4, PENTA.D5, PENTA.E5, PENTA.D5, PENTA.B4, PENTA.A4],
        [PENTA.Fs4, PENTA.E4, PENTA.D4, PENTA.B3, PENTA.A3, PENTA.D4, PENTA.E4, PENTA.D4]
    ];

    const XIAO_HARMONY = [PENTA.A4, PENTA.D5, PENTA.B4, PENTA.Fs4];

    function scheduleBgmNote() {
        if (!bgmEnabled) return;
        const c = ensureContext();
        if (!c || c.state !== 'running') {
            bgmTimer = setTimeout(scheduleBgmNote, 1000);
            return;
        }
        const phraseIdx = Math.floor(bgmStep / 8) % BGM_PHRASES.length;
        const posInPhrase = bgmStep % 8;
        const phrase = BGM_PHRASES[phraseIdx];
        const note = phrase[posInPhrase];

        // 古箏主旋律
        playGuzheng(note, 0, 2.3, 0.25, bgmGain);

        // 樂句開頭加上古箏輕掃琶音與竹簫悠長和聲
        if (posInPhrase === 0) {
            playGuzheng(note * 0.5, 0.03, 3.2, 0.16, bgmGain);
            playXiao(XIAO_HARMONY[phraseIdx], 0.15, 3.4, 0.09, bgmGain);
        } else if (posInPhrase === 4) {
            // 中段補一聲柔和低音古琴與八度高音點綴
            playGuzheng(note * 0.5, 0.04, 2.6, 0.13, bgmGain);
            playGuzheng(note * 2, 0.16, 1.4, 0.09, bgmGain);
        }

        bgmStep++;
        const nextDelay = (posInPhrase === 3 || posInPhrase === 7) ? 1450 : 880;
        bgmTimer = setTimeout(scheduleBgmNote, nextDelay);
    }

    function startBgmLoop() {
        if (bgmTimer) clearTimeout(bgmTimer);
        if (!bgmEnabled) return;
        ensureContext();
        if (bgmGain && ctx) {
            bgmGain.gain.setTargetAtTime(0.26, ctx.currentTime, 0.18);
        }
        scheduleBgmNote();
    }

    function stopBgmLoop() {
        if (bgmTimer) {
            clearTimeout(bgmTimer);
            bgmTimer = null;
        }
        if (bgmGain && ctx) {
            bgmGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
        }
    }

    // ------------------------------------------------------------
    // UI 狀態與控制按鈕
    // ------------------------------------------------------------
    function syncAudioButtons() {
        const sfxBtn = document.getElementById('btn-toggle-sfx');
        if (sfxBtn) {
            sfxBtn.textContent = muted ? '🔇 音效關' : '🔊 音效開';
            sfxBtn.classList.toggle('audio-off', muted);
        }
        const bgmBtn = document.getElementById('btn-toggle-bgm');
        if (bgmBtn) {
            bgmBtn.textContent = bgmEnabled ? '🎵 雅樂開' : '🎵 雅樂關';
            bgmBtn.classList.toggle('audio-on', bgmEnabled);
        }
    }

    function toggleMute() {
        muted = !muted;
        try { localStorage.setItem(STORAGE_SFX_KEY, String(muted)); } catch (e) {}
        const c = ensureContext();
        if (c && sfxGain) {
            sfxGain.gain.setTargetAtTime(muted ? 0 : 0.85, c.currentTime, 0.05);
        }
        syncAudioButtons();
        if (!muted) playClick();
    }

    function toggleBGM() {
        bgmEnabled = !bgmEnabled;
        try { localStorage.setItem(STORAGE_BGM_KEY, String(bgmEnabled)); } catch (e) {}
        ensureContext();
        if (bgmEnabled) startBgmLoop();
        else stopBgmLoop();
        syncAudioButtons();
        if (!muted) playClick();
    }

    function init() {
        syncAudioButtons();
        const sfxBtn = document.getElementById('btn-toggle-sfx');
        if (sfxBtn && !sfxBtn.dataset.audioBound) {
            sfxBtn.dataset.audioBound = '1';
            sfxBtn.addEventListener('click', toggleMute);
        }
        const bgmBtn = document.getElementById('btn-toggle-bgm');
        if (bgmBtn && !bgmBtn.dataset.audioBound) {
            bgmBtn.dataset.audioBound = '1';
            bgmBtn.addEventListener('click', toggleBGM);
        }

        // 首次點擊畫面任意處時解鎖 AudioContext（符合瀏覽器自動播放規範）
        const unlockOnce = () => {
            ensureContext();
            if (bgmEnabled && !bgmTimer) startBgmLoop();
            window.removeEventListener('pointerdown', unlockOnce);
            window.removeEventListener('keydown', unlockOnce);
        };
        window.addEventListener('pointerdown', unlockOnce, { passive: true });
        window.addEventListener('keydown', unlockOnce, { passive: true });

        // 為一般按鈕加上輕巧木質點擊聲（避免干擾特定大音效按鈕）
        document.addEventListener('click', (e) => {
            const btn = e.target && e.target.closest ? e.target.closest('button, .faction-hero-card') : null;
            if (!btn || btn.disabled) return;
            if (btn.id === 'btn-toggle-sfx' || btn.id === 'btn-toggle-bgm' || btn.id === 'btn-roll') return;
            playClick();
        }, { passive: true });
    }

    window.SoundFX = {
        init,
        toggleMute,
        toggleBGM,
        syncAudioButtons,
        isMuted: () => muted,
        isBgmOn: () => bgmEnabled,
        playClick,
        playGameStart,
        playDiceRoll,
        playDiceLand,
        playPieceHop,
        playCoin,
        playCaptureCity,
        playUpgradeCity,
        playItemUse,
        playShieldBlock,
        playSiegeStart,
        playSiegeWin,
        playSiegeLose,
        playCharmRetreat,
        playReversal,
        playAwakening,
        playRecruit,
        playAlliance,
        playDeath,
        playBankrupt,
        playVictory
    };
})();
