/**
 * audio.js - 三國大富翁 國風水墨音效與雅樂引擎 (Web Audio API 抗卡頓版)
 * 無外部音檔依賴，完整相容本機、靜態網頁與 Streamlit iframe。
 * 抗卡頓設計：
 * - 使用 AudioContext({ latencyHint: 'playback' }) 增大音訊緩衝，杜絕斷續
 * - 背景雅樂透過 OfflineAudioContext 預先合成為無縫循環 AudioBuffer，交由獨立音訊執行緒硬體播放（完全不受主執行緒與動畫影響）
 * - 主匯流排加上 DynamicsCompressorNode 防止多音效疊加破音
 * - 所有音效加入 15ms 安全前瞻排程與 onended 自動釋放節點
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

    const LOOKAHEAD = 0.018; // 18ms 安全前瞻，防止音訊量子邊界爆音或掉拍

    let ctx = null;
    let compressor = null;
    let masterGain = null;
    let sfxGain = null;
    let bgmGain = null;
    let noiseBuffer = null;

    let bgmBuffer = null;
    let bgmRendering = false;
    let bgmSource = null;

    let muted = false;
    let bgmEnabled = true;

    try {
        muted = localStorage.getItem(STORAGE_SFX_KEY) === 'true';
        const savedBgm = localStorage.getItem(STORAGE_BGM_KEY);
        bgmEnabled = savedBgm === null ? true : savedBgm === 'true';
    } catch (e) { /* ignore storage errors */ }

    function ensureContext() {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        if (!ctx) {
            try {
                ctx = new AudioCtx({ latencyHint: 'playback' });
            } catch (e) {
                ctx = new AudioCtx();
            }

            // 主匯流排壓縮器：避免多音效重疊造成破音或削波
            if (typeof ctx.createDynamicsCompressor === 'function') {
                compressor = ctx.createDynamicsCompressor();
                compressor.threshold.value = -14;
                compressor.knee.value = 18;
                compressor.ratio.value = 4;
                compressor.attack.value = 0.005;
                compressor.release.value = 0.15;
                compressor.connect(ctx.destination);
            }

            masterGain = ctx.createGain();
            masterGain.gain.value = 0.88;
            masterGain.connect(compressor || ctx.destination);

            sfxGain = ctx.createGain();
            sfxGain.gain.value = muted ? 0 : 0.85;
            sfxGain.connect(masterGain);

            bgmGain = ctx.createGain();
            bgmGain.gain.value = bgmEnabled ? 0.34 : 0.0001;
            bgmGain.connect(masterGain);

            // 預先建立 1.2 秒白噪音 Buffer，供骰子、毛筆、烈火、戰鼓衝擊使用
            const sampleRate = ctx.sampleRate;
            noiseBuffer = ctx.createBuffer(1, Math.floor(sampleRate * 1.2), sampleRate);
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
        return !!(c && c.state !== 'closed');
    }

    // ------------------------------------------------------------
    // 基礎國風樂器合成器（同時支援即時 AudioContext 與離線 OfflineAudioContext）
    // ------------------------------------------------------------

    /** 古箏撥弦音色（帶泛音與自然衰減，播放完畢自動斷開釋放） */
    function synthGuzheng(targetCtx, targetBus, freq, startTime, duration = 1.15, vol = 0.28) {
        const osc1 = targetCtx.createOscillator();
        const osc2 = targetCtx.createOscillator();
        const osc2Gain = targetCtx.createGain();
        const filter = targetCtx.createBiquadFilter();
        const gain = targetCtx.createGain();

        osc1.type = 'triangle';
        osc1.frequency.setValueAtTime(freq, startTime);
        osc1.frequency.exponentialRampToValueAtTime(freq * 0.998, startTime + duration);

        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(freq * 2, startTime);
        osc2Gain.gain.value = 0.28;

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(freq * 5.5, 4200), startTime);
        filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.35, 380), startTime + duration * 0.85);

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(vol, startTime + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0006, startTime + duration);

        osc1.connect(filter);
        osc2.connect(osc2Gain);
        osc2Gain.connect(filter);
        filter.connect(gain);
        gain.connect(targetBus);

        const stopAt = startTime + duration + 0.04;
        osc1.start(startTime);
        osc2.start(startTime);
        osc1.stop(stopAt);
        osc2.stop(stopAt);

        osc1.onended = () => {
            try { osc1.disconnect(); osc2.disconnect(); osc2Gain.disconnect(); filter.disconnect(); gain.disconnect(); } catch (e) {}
        };
    }

    /** 溫潤竹簫長音（帶柔和揉弦） */
    function synthXiao(targetCtx, targetBus, freq, startTime, duration = 3.0, vol = 0.095) {
        const osc = targetCtx.createOscillator();
        const lfo = targetCtx.createOscillator();
        const lfoGain = targetCtx.createGain();
        const filter = targetCtx.createBiquadFilter();
        const gain = targetCtx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);

        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(4.5, startTime);
        lfoGain.gain.setValueAtTime(freq * 0.007, startTime);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1350, startTime);

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(vol, startTime + 0.6);
        gain.gain.setValueAtTime(vol * 0.88, Math.max(startTime + 0.7, startTime + duration - 0.75));
        gain.gain.exponentialRampToValueAtTime(0.0005, startTime + duration);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(targetBus);

        const stopAt = startTime + duration + 0.05;
        osc.start(startTime);
        lfo.start(startTime);
        osc.stop(stopAt);
        lfo.stop(stopAt);

        osc.onended = () => {
            try { osc.disconnect(); lfo.disconnect(); lfoGain.disconnect(); filter.disconnect(); gain.disconnect(); } catch (e) {}
        };
    }

    function playGuzheng(freq, delay = 0, duration = 1.15, vol = 0.28, targetBus = null) {
        const c = ensureContext();
        if (!c) return;
        synthGuzheng(c, targetBus || sfxGain, freq, c.currentTime + LOOKAHEAD + delay, duration, vol);
    }

    /** 戰鼓低沉鼓聲 */
    function playDrum(pitch = 115, delay = 0, vol = 0.52, duration = 0.42) {
        const c = ensureContext();
        if (!c) return;
        const t = c.currentTime + LOOKAHEAD + delay;

        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(pitch * 1.45, t);
        osc.frequency.exponentialRampToValueAtTime(pitch * 0.48, t + duration);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

        osc.connect(gain);
        gain.connect(sfxGain);
        osc.start(t);
        osc.stop(t + duration + 0.03);
        osc.onended = () => { try { osc.disconnect(); gain.disconnect(); } catch (e) {} };

        if (noiseBuffer) {
            const n = c.createBufferSource();
            n.buffer = noiseBuffer;
            const bp = c.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(360, t);
            bp.Q.value = 1.6;
            const ng = c.createGain();
            ng.gain.setValueAtTime(vol * 0.22, t);
            ng.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
            n.connect(bp);
            bp.connect(ng);
            ng.connect(sfxGain);
            n.start(t);
            n.stop(t + 0.1);
            n.onended = () => { try { n.disconnect(); bp.disconnect(); ng.disconnect(); } catch (e) {} };
        }
    }

    /** 青銅古鐘／銅鑼共鳴 */
    function playBell(baseFreq = 260, delay = 0, duration = 1.6, vol = 0.24) {
        const c = ensureContext();
        if (!c) return;
        const t = c.currentTime + LOOKAHEAD + delay;
        const partials = [1, 2.02, 2.98];
        const weights = [1, 0.42, 0.22];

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
            osc.onended = () => { try { osc.disconnect(); g.disconnect(); } catch (e) {} };
        });
    }

    /** 濾波噪音（骰子碰撞、毛筆揮毫、箭矢破空） */
    function playNoiseBurst(filterFreq = 1200, q = 2.0, delay = 0, duration = 0.08, vol = 0.2, type = 'bandpass') {
        const c = ensureContext();
        if (!c || !noiseBuffer) return;
        const t = c.currentTime + LOOKAHEAD + delay;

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
        src.onended = () => { try { src.disconnect(); filter.disconnect(); gain.disconnect(); } catch (e) {} };
    }

    // ------------------------------------------------------------
    // 遊戲事件音效
    // ------------------------------------------------------------

    function playClick() {
        if (!canPlaySfx()) return;
        playGuzheng(PENTA.A4, 0, 0.09, 0.14);
        playNoiseBurst(2100, 3.5, 0, 0.025, 0.08);
    }

    function playGameStart() {
        if (!canPlaySfx()) return;
        const notes = [PENTA.D4, PENTA.E4, PENTA.Fs4, PENTA.A4, PENTA.B4, PENTA.D5];
        notes.forEach((n, i) => playGuzheng(n, i * 0.075, 1.35, 0.24));
        playDrum(95, 0.05, 0.4, 0.5);
    }

    function playDiceRoll() {
        if (!canPlaySfx()) return;
        const times = [0.0, 0.075, 0.16, 0.25, 0.36, 0.48];
        times.forEach((t, i) => {
            const freq = 1450 + (i % 3) * 300;
            playNoiseBurst(freq, 4.0, t, 0.042, 0.22 - i * 0.015);
            playGuzheng(680 + i * 55, t, 0.04, 0.07);
        });
    }

    function playDiceLand(val) {
        if (!canPlaySfx()) return;
        playNoiseBurst(980, 3.0, 0, 0.06, 0.24);
        const pitch = val === 0 ? PENTA.E4 : [PENTA.D4, PENTA.E4, PENTA.Fs4, PENTA.A4, PENTA.B4, PENTA.D5][(val - 1) % 6];
        playGuzheng(pitch, 0.02, 0.45, 0.22);
    }

    function playPieceHop(stepIdx = 0) {
        if (!canPlaySfx()) return;
        const scale = [PENTA.D4, PENTA.E4, PENTA.Fs4, PENTA.A4, PENTA.B4, PENTA.D5];
        const f = scale[stepIdx % scale.length];
        playNoiseBurst(1600, 4.5, 0, 0.032, 0.16);
        playGuzheng(f, 0, 0.14, 0.14);
    }

    function playCoin(isGain = true) {
        if (!canPlaySfx()) return;
        if (isGain) {
            playBell(PENTA.A5, 0, 0.36, 0.14);
            playBell(PENTA.D6, 0.08, 0.42, 0.16);
        } else {
            playBell(PENTA.A4, 0, 0.3, 0.13);
            playBell(PENTA.E4, 0.09, 0.36, 0.12);
        }
    }

    function playCaptureCity() {
        if (!canPlaySfx()) return;
        playDrum(105, 0, 0.48, 0.45);
        playDrum(130, 0.16, 0.42, 0.38);
        playGuzheng(PENTA.D4, 0.08, 0.85, 0.22);
        playGuzheng(PENTA.Fs4, 0.16, 0.85, 0.22);
        playGuzheng(PENTA.A4, 0.24, 1.05, 0.26);
        playGuzheng(PENTA.D5, 0.34, 1.3, 0.28);
    }

    function playUpgradeCity() {
        if (!canPlaySfx()) return;
        playNoiseBurst(900, 2.5, 0, 0.05, 0.2);
        playNoiseBurst(1100, 2.5, 0.1, 0.05, 0.2);
        playGuzheng(PENTA.E4, 0.12, 0.7, 0.22);
        playGuzheng(PENTA.A4, 0.22, 0.9, 0.24);
    }

    function playItemUse(itemId) {
        if (!canPlaySfx()) return;
        if (itemId === 4 || itemId === 8 || itemId === 11) {
            playNoiseBurst(2200, 1.2, 0, 0.2, 0.24, 'highpass');
            playDrum(95, 0.08, 0.4, 0.35);
            playGuzheng(PENTA.E3, 0.1, 0.8, 0.24);
            playGuzheng(PENTA.D3, 0.22, 0.9, 0.24);
        } else if (itemId === 7 || itemId === 10) {
            [PENTA.D5, PENTA.Fs5, PENTA.A5, PENTA.D6].forEach((n, i) => {
                playGuzheng(n, i * 0.09, 1.25, 0.2);
            });
            playBell(PENTA.A5, 0.28, 1.0, 0.12);
        } else if (itemId === 3) {
            playNoiseBurst(900, 0.9, 0, 0.26, 0.2, 'bandpass');
            playGuzheng(PENTA.A4, 0.06, 0.6, 0.2);
            playGuzheng(PENTA.D5, 0.16, 0.8, 0.24);
        } else {
            playNoiseBurst(1600, 1.5, 0, 0.12, 0.14);
            playGuzheng(PENTA.D4, 0.04, 0.85, 0.22);
            playGuzheng(PENTA.A4, 0.12, 0.95, 0.24);
            playGuzheng(PENTA.B4, 0.2, 1.05, 0.22);
        }
    }

    function playShieldBlock() {
        if (!canPlaySfx()) return;
        playBell(440, 0, 1.35, 0.28);
        playBell(660, 0.04, 0.95, 0.15);
    }

    function playSiegeStart() {
        if (!canPlaySfx()) return;
        playDrum(92, 0, 0.5, 0.38);
        playDrum(92, 0.18, 0.46, 0.34);
        playDrum(118, 0.36, 0.55, 0.48);
    }

    function playSiegeWin() {
        if (!canPlaySfx()) return;
        playDrum(110, 0, 0.5, 0.45);
        [PENTA.D4, PENTA.Fs4, PENTA.A4, PENTA.D5, PENTA.Fs5].forEach((n, i) => {
            playGuzheng(n, 0.06 + i * 0.08, 1.3, 0.24);
        });
        playBell(PENTA.D5, 0.38, 1.3, 0.15);
    }

    function playSiegeLose() {
        if (!canPlaySfx()) return;
        playDrum(82, 0, 0.5, 0.52);
        playGuzheng(PENTA.A4, 0.08, 0.8, 0.2);
        playGuzheng(PENTA.Fs4, 0.22, 0.85, 0.2);
        playGuzheng(PENTA.D4, 0.38, 1.05, 0.22);
    }

    function playCharmRetreat() {
        if (!canPlaySfx()) return;
        [PENTA.A4, PENTA.B4, PENTA.D5, PENTA.E5, PENTA.Fs5, PENTA.A5].forEach((n, i) => {
            playGuzheng(n, i * 0.065, 1.2, 0.2);
        });
    }

    function playReversal() {
        if (!canPlaySfx()) return;
        playBell(196, 0, 1.7, 0.3);
        [PENTA.D4, PENTA.A4, PENTA.B4, PENTA.D5, PENTA.A5].forEach((n, i) => {
            playGuzheng(n, 0.12 + i * 0.065, 1.15, 0.24);
        });
    }

    function playAwakening(isBreakthrough = false) {
        if (!canPlaySfx()) return;
        const seq = isBreakthrough
            ? [PENTA.D4, PENTA.Fs4, PENTA.A4, PENTA.D5, PENTA.Fs5, PENTA.A5, PENTA.D6]
            : [PENTA.D4, PENTA.A4, PENTA.D5, PENTA.Fs5, PENTA.A5];
        seq.forEach((n, i) => playGuzheng(n, i * 0.07, 1.4, 0.22));
        playBell(isBreakthrough ? PENTA.A5 : PENTA.D5, 0.3, 1.4, 0.14);
    }

    function playRecruit() {
        if (!canPlaySfx()) return;
        [PENTA.E4, PENTA.Fs4, PENTA.A4, PENTA.D5].forEach((n, i) => {
            playGuzheng(n, i * 0.085, 1.1, 0.22);
        });
    }

    function playAlliance() {
        if (!canPlaySfx()) return;
        playBell(PENTA.D4, 0, 1.5, 0.18);
        [PENTA.D4, PENTA.A4, PENTA.D5, PENTA.E5, PENTA.A5].forEach((n, i) => {
            playGuzheng(n, 0.06 + i * 0.09, 1.4, 0.22);
        });
    }

    function playDeath() {
        if (!canPlaySfx()) return;
        playBell(130, 0, 2.0, 0.32);
        playDrum(72, 0.06, 0.44, 0.58);
    }

    function playBankrupt() {
        if (!canPlaySfx()) return;
        playDrum(70, 0, 0.52, 0.68);
        playBell(146.83, 0.12, 2.2, 0.3);
        playGuzheng(PENTA.E3, 0.35, 1.35, 0.2);
        playGuzheng(PENTA.D3, 0.65, 1.5, 0.22);
    }

    function playVictory() {
        if (!canPlaySfx()) return;
        const melody = [
            [PENTA.D4, 0.0], [PENTA.Fs4, 0.14], [PENTA.A4, 0.28], [PENTA.D5, 0.44],
            [PENTA.B4, 0.66], [PENTA.A4, 0.82], [PENTA.D5, 1.02], [PENTA.Fs5, 1.24], [PENTA.A5, 1.46]
        ];
        melody.forEach(([n, t]) => playGuzheng(n, t, 1.5, 0.26));
        playDrum(105, 0.0, 0.48, 0.45);
        playDrum(105, 0.44, 0.48, 0.45);
        playDrum(125, 1.02, 0.52, 0.52);
        playBell(PENTA.D5, 1.46, 2.0, 0.18);
    }

    // ------------------------------------------------------------
    // 離線預渲染「古箏＋竹簫＋古琴」無縫循環背景雅樂 (Zero-Stutter BGM)
    // ------------------------------------------------------------
    const BGM_PHRASES = [
        [PENTA.D4, PENTA.Fs4, PENTA.A4, PENTA.B4, PENTA.A4, PENTA.Fs4, PENTA.E4, PENTA.D4],
        [PENTA.A3, PENTA.D4, PENTA.E4, PENTA.Fs4, PENTA.A4, PENTA.D5, PENTA.B4, PENTA.A4],
        [PENTA.E4, PENTA.Fs4, PENTA.A4, PENTA.D5, PENTA.E5, PENTA.D5, PENTA.B4, PENTA.A4],
        [PENTA.Fs4, PENTA.E4, PENTA.D4, PENTA.B3, PENTA.A3, PENTA.D4, PENTA.E4, PENTA.D4]
    ];
    const XIAO_HARMONY = [PENTA.A4, PENTA.D5, PENTA.B4, PENTA.Fs4];

    /**
     * 使用 OfflineAudioContext 一次性合成 28.8 秒無縫循環國風配樂，
     * 之後全程交由 AudioBufferSourceNode 在獨立音訊執行緒循環，徹底消除卡頓。
     */
    function buildSeamlessBgmBuffer(sampleRate) {
        const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
        if (!OfflineCtx) return Promise.resolve(null);

        const beatSec = 0.85;
        const phraseBeats = 8.5; // 4 個樂句，總長約 28.9 秒
        const loopDuration = phraseBeats * BGM_PHRASES.length * beatSec;
        const totalFrames = Math.ceil(loopDuration * sampleRate);

        const offCtx = new OfflineCtx(2, totalFrames, sampleRate);
        const bus = offCtx.createGain();
        bus.gain.value = 0.9;
        bus.connect(offCtx.destination);

        // 輕微左右延遲立體聲迴響感
        const delayL = offCtx.createDelay();
        delayL.delayTime.value = 0.24;
        const delayGain = offCtx.createGain();
        delayGain.gain.value = 0.22;
        bus.connect(delayL);
        delayL.connect(delayGain);
        delayGain.connect(offCtx.destination);

        let curTime = 0.15;
        BGM_PHRASES.forEach((phrase, pIdx) => {
            // 每樂句開頭加上悠長竹簫和聲與低音古琴
            synthXiao(offCtx, bus, XIAO_HARMONY[pIdx], curTime + 0.1, 3.6, 0.11);
            synthGuzheng(offCtx, bus, phrase[0] * 0.5, curTime, 3.2, 0.19);

            phrase.forEach((note, nIdx) => {
                // 主古箏撥弦
                synthGuzheng(offCtx, bus, note, curTime, 2.1, 0.27);
                if (nIdx === 4) {
                    // 樂句中段低音古琴 + 高八度古箏點綴
                    synthGuzheng(offCtx, bus, note * 0.5, curTime + 0.04, 2.6, 0.15);
                    synthGuzheng(offCtx, bus, note * 2, curTime + 0.18, 1.35, 0.095);
                }
                const stepDur = (nIdx === 3 || nIdx === 7) ? beatSec * 1.25 : beatSec;
                curTime += stepDur;
            });
        });

        return offCtx.startRendering().then((rendered) => {
            // 首尾 0.08 秒極柔和淡入淡出，確保循環接縫 100% 無爆音
            const fadeSamples = Math.min(Math.floor(sampleRate * 0.08), Math.floor(rendered.length / 4));
            for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
                const d = rendered.getChannelData(ch);
                for (let i = 0; i < fadeSamples; i++) {
                    const k = i / fadeSamples;
                    d[i] *= k;
                    d[d.length - 1 - i] *= k;
                }
            }
            return rendered;
        }).catch(() => null);
    }

    function playRenderedBgm() {
        if (!bgmEnabled || !ctx || !bgmBuffer) return;
        if (bgmSource) return; // 已在播放中

        const src = ctx.createBufferSource();
        src.buffer = bgmBuffer;
        src.loop = true;
        src.connect(bgmGain);

        const now = ctx.currentTime;
        bgmGain.gain.cancelScheduledValues(now);
        bgmGain.gain.setValueAtTime(Math.max(bgmGain.gain.value, 0.0001), now);
        bgmGain.gain.exponentialRampToValueAtTime(0.36, now + 0.45);

        src.start(now + LOOKAHEAD);
        bgmSource = src;
        src.onended = () => {
            if (bgmSource === src) bgmSource = null;
            try { src.disconnect(); } catch (e) {}
        };
    }

    function startBgmLoop() {
        if (!bgmEnabled) return;
        const c = ensureContext();
        if (!c) return;

        if (bgmBuffer) {
            playRenderedBgm();
            return;
        }
        if (bgmRendering) return;
        bgmRendering = true;

        buildSeamlessBgmBuffer(c.sampleRate || 44100).then((buf) => {
            bgmRendering = false;
            if (buf) {
                bgmBuffer = buf;
                if (bgmEnabled) playRenderedBgm();
            }
        });
    }

    function stopBgmLoop() {
        if (bgmGain && ctx) {
            const now = ctx.currentTime;
            bgmGain.gain.cancelScheduledValues(now);
            bgmGain.gain.setValueAtTime(Math.max(bgmGain.gain.value, 0.0001), now);
            bgmGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
        }
        if (bgmSource) {
            const oldSrc = bgmSource;
            bgmSource = null;
            setTimeout(() => {
                try { oldSrc.stop(); oldSrc.disconnect(); } catch (e) {}
            }, 240);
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
            sfxGain.gain.setTargetAtTime(muted ? 0 : 0.85, c.currentTime, 0.04);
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

        // 首次點擊或按鍵時解鎖 AudioContext 並啟動無縫背景雅樂
        const unlockOnce = () => {
            const c = ensureContext();
            if (c && c.state === 'suspended') {
                c.resume().then(() => {
                    if (bgmEnabled) startBgmLoop();
                }).catch(() => {});
            } else if (bgmEnabled) {
                startBgmLoop();
            }
            window.removeEventListener('pointerdown', unlockOnce);
            window.removeEventListener('keydown', unlockOnce);
        };
        window.addEventListener('pointerdown', unlockOnce, { passive: true });
        window.addEventListener('keydown', unlockOnce, { passive: true });

        // 分頁切到背景時暫停音訊節省資源，切回時自動恢復
        if (typeof document.addEventListener === 'function' && !window.__audioVisBound) {
            window.__audioVisBound = true;
            document.addEventListener('visibilitychange', () => {
                if (!ctx) return;
                if (document.hidden) {
                    ctx.suspend().catch(() => {});
                } else if (bgmEnabled || !muted) {
                    ctx.resume().catch(() => {});
                }
            });
        }

        // 為一般按鈕加上輕巧玉石點擊聲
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
