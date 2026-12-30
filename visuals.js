/**
 * visuals.js - 三國大富翁 水墨丹青圖形引擎
 * 提供：
 * - 勢力水墨畫像與礦物色設定 (FACTION_VISUALS)
 * - 20 格動態水墨建築 SVG（中式城樓／日本天守閣／水鏡莊／奇珍閣，隨開發等級進化）
 * - 11 種錦囊計謀專屬水墨 SVG 紋章
 * - 中式象牙紅點骰子 SVG
 * - 攻城對決水墨插畫抬頭 (buildSiegeVersusHeader)
 * - 棋子逐格跳動路徑動畫與水墨漣漪特效
 * - 宣紙背景水墨煙嵐與落梅粒子 Canvas
 */

const FACTION_VISUALS = {
    1: { id: 1, name: '劉備', clan: '蜀漢', seal: '蜀', color: '#2d6a4f', dark: '#1b4332', soft: 'rgba(45, 106, 79, 0.16)', portrait: 'assets/lord_1.jpg' },
    2: { id: 2, name: '曹操', clan: '曹魏', seal: '魏', color: '#244c7a', dark: '#152e4d', soft: 'rgba(36, 76, 122, 0.16)', portrait: 'assets/lord_2.jpg' },
    3: { id: 3, name: '孫權', clan: '東吳', seal: '吳', color: '#a62c2b', dark: '#721918', soft: 'rgba(166, 44, 43, 0.16)', portrait: 'assets/lord_3.jpg' },
    4: { id: 4, name: '董卓', clan: '群雄', seal: '董', color: '#6b3654', dark: '#461e36', soft: 'rgba(107, 54, 84, 0.16)', portrait: 'assets/lord_4.jpg' },
    5: { id: 5, name: '信長', clan: '戰國', seal: '織', color: '#b86b1b', dark: '#7d4409', soft: 'rgba(184, 107, 27, 0.16)', portrait: 'assets/lord_5.jpg' }
};

const JAPAN_CITY_IDS = new Set([16, 17, 18, 19]);

/**
 * 依據城池類型、區域（漢地／戰國）與建設等級，產生專屬水墨建築 SVG
 */
function getCityArchitectureSVG(land) {
    const lv = land.development || 0;
    const ownerVis = land.owner ? FACTION_VISUALS[land.owner] : null;
    const accent = ownerVis ? ownerVis.color : '#6e6456';
    const roofInk = ownerVis ? '#221d17' : '#574f45';
    const wallFill = ownerVis ? '#efe6d5' : '#e6dcc8';
    const goldRoof = lv >= 5 ? '#c4912d' : roofInk;

    // 1. 起點：水鏡莊（山水草廬亭閣與松枝）
    if (land.type === 'START') {
        return `
        <svg class="city-svg" viewBox="0 0 80 54" aria-hidden="true">
            <path d="M4 44 Q18 18 35 32 Q50 12 76 44 Z" fill="rgba(45,106,79,0.14)"/>
            <path d="M8 46 Q24 26 42 46" fill="none" stroke="#5b5145" stroke-width="1.3" opacity="0.5"/>
            <!-- 亭閣 -->
            <path d="M22 25 Q40 12 58 25 Q40 21 22 25 Z" fill="#2a241d"/>
            <path d="M27 24 L27 42 M53 24 L53 42 M35 23 L35 42 M45 23 L45 42" stroke="#3c3329" stroke-width="2"/>
            <path d="M20 42 L60 42 L64 47 L16 47 Z" fill="#5e5243"/>
            <!-- 松樹與朱砂日 -->
            <circle cx="63" cy="14" r="6" fill="#b52a23" opacity="0.72"/>
            <path d="M14 45 Q13 33 17 28 M11 33 Q17 30 22 33 M10 28 Q16 25 21 28" stroke="#2d6a4f" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        </svg>`;
    }

    // 2. 奇珍閣（多層寶閣與朱紅燈籠）
    if (land.type === 'ITEM_SHOP') {
        return `
        <svg class="city-svg" viewBox="0 0 80 54" aria-hidden="true">
            <circle cx="40" cy="24" r="17" fill="rgba(184,134,43,0.15)"/>
            <!-- 頂層飛簷 -->
            <path d="M26 17 Q40 7 54 17 Q40 14 26 17 Z" fill="#2a231c"/>
            <line x1="40" y1="6" x2="40" y2="11" stroke="#b8862b" stroke-width="2"/>
            <circle cx="40" cy="6" r="2.2" fill="#b52a23"/>
            <!-- 中層飛簷 -->
            <rect x="31" y="17" width="18" height="10" fill="#efe4cd" stroke="#2a231c" stroke-width="1.3"/>
            <path d="M18 28 Q40 20 62 28 Q40 25 18 28 Z" fill="#2a231c"/>
            <!-- 底層店堂 -->
            <rect x="24" y="28" width="32" height="15" fill="#e8d8b7" stroke="#2a231c" stroke-width="1.4"/>
            <rect x="35" y="33" width="10" height="10" rx="4" fill="#8b2620"/>
            <!-- 兩側燈籠 -->
            <line x1="21" y1="28" x2="21" y2="33" stroke="#5a4938" stroke-width="1"/>
            <ellipse cx="21" cy="35" rx="2.6" ry="3.4" fill="#b52a23"/>
            <line x1="59" y1="28" x2="59" y2="33" stroke="#5a4938" stroke-width="1"/>
            <ellipse cx="59" cy="35" rx="2.6" ry="3.4" fill="#b52a23"/>
            <path d="M16 43 L64 43 L67 48 L13 48 Z" fill="#4f4437"/>
        </svg>`;
    }

    // 3. 日本戰國城池（天守閣風格）
    if (JAPAN_CITY_IDS.has(land.id)) {
        const tier3 = lv >= 3;
        const tier5 = lv >= 5;
        return `
        <svg class="city-svg" viewBox="0 0 80 54" aria-hidden="true">
            ${tier5 ? `<circle cx="40" cy="22" r="19" fill="rgba(196,145,45,0.2)"/>` : ''}
            <!-- 淡墨遠山 -->
            <path d="M6 46 Q20 26 36 38 Q56 22 74 46 Z" fill="rgba(35,30,24,0.08)"/>
            <!-- 石垣基座 -->
            <path d="M18 47 L23 36 L57 36 L62 47 Z" fill="#6b6256" stroke="#2b251e" stroke-width="1.2"/>
            <path d="M22 41 L58 41 M30 36 L28 47 M40 36 L40 47 M50 36 L52 47" stroke="rgba(239,230,213,0.35)" stroke-width="0.9"/>
            <!-- 下層城樓 -->
            <rect x="25" y="27" width="30" height="9" fill="${wallFill}" stroke="#2a241d" stroke-width="1.2"/>
            <path d="M16 28 Q26 24 40 23 Q54 24 64 28 L57 30 L23 30 Z" fill="${roofInk}"/>
            ${lv >= 1 ? `
            <!-- 二重天守 -->
            <rect x="30" y="18" width="20" height="7" fill="${wallFill}" stroke="#2a241d" stroke-width="1.2"/>
            <path d="M22 19 Q31 15 40 14 Q49 15 58 19 L52 21 L28 21 Z" fill="${tier5 ? goldRoof : roofInk}"/>
            ` : ''}
            ${tier3 ? `
            <!-- 三重望樓與金鯱 -->
            <rect x="34" y="11" width="12" height="5" fill="${wallFill}" stroke="#2a241d" stroke-width="1.1"/>
            <path d="M27 12 Q40 5 53 12 L48 13.5 L32 13.5 Z" fill="${goldRoof}"/>
            <path d="M33 7 L35 10 M47 7 L45 10" stroke="#c4912d" stroke-width="1.5" stroke-linecap="round"/>
            ` : ''}
            ${ownerVis ? `<path d="M19 36 L19 18 L27 21 L19 24" fill="${accent}" stroke="${accent}" stroke-width="1.2"/>` : ''}
        </svg>`;
    }

    // 4. 中原三國城池（城牆、箭樓、重簷宮殿，依 Lv 進化）
    const isOwned = !!ownerVis;
    const isMid = lv >= 1;
    const isGrand = lv >= 3;
    const isImperial = lv >= 5;

    return `
    <svg class="city-svg" viewBox="0 0 80 54" aria-hidden="true">
        ${isImperial ? `<circle cx="40" cy="22" r="20" fill="rgba(196,145,45,0.22)"/>` : ''}
        <!-- 遠山淡墨 -->
        <path d="M4 46 Q24 26 42 38 Q58 24 76 46 Z" fill="rgba(35,30,24,0.08)"/>
        <!-- 城牆與女牆垛口 -->
        <path d="M12 47 L15 32 L21 32 L21 35 L25 35 L25 32 L31 32 L31 35 L49 35 L49 32 L55 32 L55 35 L59 35 L59 32 L65 32 L68 47 Z"
              fill="${isOwned ? '#7c7060' : '#a89d8c'}" stroke="#2a241d" stroke-width="1.2"/>
        <!-- 城門洞 -->
        <path d="M34 47 L34 40 Q40 35 46 40 L46 47 Z" fill="#231e18"/>
        ${isOwned ? `<rect x="15" y="44" width="50" height="3" fill="${accent}" opacity="0.85"/>` : ''}
        ${isMid || isOwned ? `
        <!-- 主城樓 -->
        <rect x="27" y="22" width="26" height="11" fill="${wallFill}" stroke="#2a241d" stroke-width="1.2"/>
        <line x1="34" y1="22" x2="34" y2="33" stroke="#574d41" stroke-width="1"/>
        <line x1="46" y1="22" x2="46" y2="33" stroke="#574d41" stroke-width="1"/>
        <path d="M19 23 Q40 14 61 23 Q40 20 19 23 Z" fill="${isImperial ? goldRoof : roofInk}"/>
        ` : `
        <!-- 無主古關殘樓 -->
        <rect x="30" y="25" width="20" height="8" fill="#dfd5c2" stroke="#5c5246" stroke-width="1.1"/>
        <path d="M24 26 Q40 19 56 26 Z" fill="#5c5246"/>
        `}
        ${isGrand ? `
        <!-- 重簷高樓 -->
        <rect x="32" y="13" width="16" height="7" fill="${wallFill}" stroke="#2a241d" stroke-width="1.1"/>
        <path d="M24 14 Q40 6 56 14 Q40 11.5 24 14 Z" fill="${isImperial ? goldRoof : roofInk}"/>
        <!-- 兩側角樓 -->
        <path d="M11 32 L17 26 L23 32 Z" fill="${roofInk}"/>
        <path d="M57 32 L63 26 L69 32 Z" fill="${roofInk}"/>
        ` : ''}
    </svg>`;
}

/**
 * 更新單一或全部地圖格子的水墨視覺內容（城池建築、旗幟、駐軍盾牌、連橫與等級印記）
 */
function renderInkBoardCells() {
    if (typeof MAP_DATA === 'undefined') return;
    MAP_DATA.forEach(land => {
        const cell = document.getElementById(`cell-${land.id}`);
        if (!cell) return;

        // 記錄地格類別 class
        cell.classList.remove('cell-start', 'cell-shop', 'cell-japan', 'cell-owned', 'cell-owned-1', 'cell-owned-2', 'cell-owned-3', 'cell-owned-4', 'cell-owned-5');
        if (land.type === 'START') cell.classList.add('cell-start');
        else if (land.type === 'ITEM_SHOP') cell.classList.add('cell-shop');
        if (JAPAN_CITY_IDS.has(land.id)) cell.classList.add('cell-japan');
        if (land.owner) {
            cell.classList.add('cell-owned', `cell-owned-${land.owner}`);
        }

        const ownerVis = land.owner ? FACTION_VISUALS[land.owner] : null;
        const cityValue = land.type === 'LAND' && typeof getCityValue === 'function' ? getCityValue(land) : 0;
        const lv = land.development || 0;
        const chainBonus = (land.type === 'LAND' && land.owner && typeof getCityChainLength === 'function')
            ? getCityChainLength(land.owner, land.id)
            : 0;

        // 駐軍圖示（1~3 個兵符盾牌，若重傷 >50% 標紅警告）
        let garrisonHtml = '';
        if (land.type === 'LAND' && land.owner && land.defenders && land.defenders.length > 0) {
            const pips = land.defenders.map(id => {
                const o = typeof getOfficer === 'function' ? getOfficer(id) : null;
                if (!o || o.isDead) return '';
                const wounded = (o.injuryRate || 0) > 50;
                return `<span class="garrison-pip ${wounded ? 'wounded' : ''}" title="${o.name}${wounded ? ' (重傷)' : ''}"></span>`;
            }).join('');
            if (pips) garrisonHtml = `<div class="cell-garrison">${pips}</div>`;
        }

        // 勢力旗幟印章（右上角）
        const flagHtml = ownerVis
            ? `<div class="cell-flag" style="background:${ownerVis.color};" title="${ownerVis.clan}・${ownerVis.name}">${ownerVis.seal}</div>`
            : '';

        // 等級與連橫徽章（左上角）
        let topLeftBadges = '';
        if (land.type === 'LAND' && lv > 0) {
            topLeftBadges += `<span class="cell-lv-badge">Lv.${lv}</span>`;
        }
        if (chainBonus > 0) {
            topLeftBadges += `<span class="cell-chain-badge" title="連橫地利 +${chainBonus}%">連+${chainBonus}%</span>`;
        }
        const badgeWrap = topLeftBadges ? `<div class="cell-badges">${topLeftBadges}</div>` : '';

        // 副標文字
        let subText = '';
        if (land.type === 'LAND') subText = `$${cityValue}`;
        else if (land.type === 'START') subText = '招賢・領賞';
        else if (land.type === 'ITEM_SHOP') subText = '招賢・奇寶';

        const nameSpan = cell.querySelector('.city-name');
        if (nameSpan) {
            nameSpan.innerHTML = `
                ${badgeWrap}
                ${flagHtml}
                <div class="cell-art-wrap">${getCityArchitectureSVG(land)}</div>
                <div class="cell-title-row">
                    <span class="cell-city-title">${land.name}</span>
                    <small class="cell-city-price">${subText}</small>
                </div>
                ${garrisonHtml}
            `;
        }
    });
}

/**
 * 11 種錦囊計謀專屬水墨 SVG 圖標
 */
function getItemIconSVG(itemId) {
    const stroke = 'currentColor';
    switch (itemId) {
        case 1: // 瞞天過海（雙步雲紋）
            return `<svg viewBox="0 0 36 36" class="item-svg"><path d="M6 24 Q14 16 22 22 Q28 26 32 18" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round"/><path d="M10 14 Q17 8 24 13" fill="none" stroke="${stroke}" stroke-width="2" stroke-dasharray="3 2.5"/><circle cx="12" cy="21" r="2.6" fill="#b52a23"/><circle cx="25" cy="17" r="2.6" fill="#b52a23"/></svg>`;
        case 2: // 以逸待勞（山水茶亭）
            return `<svg viewBox="0 0 36 36" class="item-svg"><path d="M6 17 Q18 8 30 17 Z" fill="${stroke}"/><path d="M11 17 L11 28 M25 17 L25 28 M7 28 L29 28" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/><circle cx="18" cy="22" r="2.5" fill="#b52a23"/></svg>`;
        case 3: // 暗度陳倉（飛雲傳送）
            return `<svg viewBox="0 0 36 36" class="item-svg"><path d="M6 24 Q18 6 29 14" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round"/><path d="M24 10 L30 14 L25 19" fill="none" stroke="#b52a23" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 27 Q14 23 20 27 Q25 24 30 27" fill="none" stroke="${stroke}" stroke-width="1.5" opacity="0.6"/></svg>`;
        case 4: // 暗箭傷人（雙羽暗箭）
            return `<svg viewBox="0 0 36 36" class="item-svg"><line x1="7" y1="29" x2="28" y2="8" stroke="${stroke}" stroke-width="2.3" stroke-linecap="round"/><path d="M21 8 L28 8 L28 15" fill="none" stroke="#b52a23" stroke-width="2.3" stroke-linejoin="round"/><path d="M6 24 L11 25 L12 30" fill="none" stroke="${stroke}" stroke-width="1.8"/></svg>`;
        case 5: // 臨陣磨槍（長槍鋒芒）
            return `<svg viewBox="0 0 36 36" class="item-svg"><line x1="8" y1="28" x2="26" y2="10" stroke="${stroke}" stroke-width="2.4"/><path d="M24 7 L31 5 L29 12 Z" fill="#b52a23"/><path d="M19 13 Q23 11 25 16" fill="none" stroke="#b52a23" stroke-width="1.8"/></svg>`;
        case 6: // 無懈可擊（八卦盾牌）
            return `<svg viewBox="0 0 36 36" class="item-svg"><path d="M18 5 L29 10 V19 C29 25.5 24 29.5 18 32 C12 29.5 7 25.5 7 19 V10 Z" fill="none" stroke="${stroke}" stroke-width="2.2"/><circle cx="18" cy="18" r="4" fill="none" stroke="#b52a23" stroke-width="2"/></svg>`;
        case 7: // 迴光返照（神醫青蓮）
            return `<svg viewBox="0 0 36 36" class="item-svg"><path d="M18 7 C22 13 22 20 18 26 C14 20 14 13 18 7 Z" fill="#2d6a4f" opacity="0.85"/><path d="M18 26 C11 23 8 18 9 12 C14 14 17 19 18 26 Z" fill="#2d6a4f" opacity="0.55"/><path d="M18 26 C25 23 28 18 27 12 C22 14 19 19 18 26 Z" fill="#2d6a4f" opacity="0.55"/><line x1="10" y1="29" x2="26" y2="29" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round"/></svg>`;
        case 8: // 殺人放火（烈焰焚城）
            return `<svg viewBox="0 0 36 36" class="item-svg"><path d="M18 5 C23 12 27 16 26 23 C25 28 22 31 18 31 C13 31 10 27 10 22 C10 17 14 14 15 10 C16 13 17 14 18 5 Z" fill="#b52a23" opacity="0.88"/><path d="M18 16 C21 20 22 23 21 26 C20 28 19 29 18 29 C16 29 15 27 15 25 C15 22 17 20 18 16 Z" fill="#f3c552"/></svg>`;
        case 9: // 天下為公（古幣天平）
            return `<svg viewBox="0 0 36 36" class="item-svg"><line x1="18" y1="8" x2="18" y2="29" stroke="${stroke}" stroke-width="2.2"/><line x1="8" y1="13" x2="28" y2="13" stroke="${stroke}" stroke-width="2.2"/><path d="M8 13 L5 21 H11 Z M28 13 L25 21 H31 Z" fill="none" stroke="#b8862b" stroke-width="1.8" stroke-linejoin="round"/><line x1="12" y1="29" x2="24" y2="29" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round"/></svg>`;
        case 10: // 起死回生（金光丹爐）
            return `<svg viewBox="0 0 36 36" class="item-svg"><circle cx="18" cy="18" r="10" fill="none" stroke="#b8862b" stroke-width="2.2"/><path d="M18 11 V25 M11 18 H25" stroke="#b52a23" stroke-width="2.4" stroke-linecap="round"/><circle cx="18" cy="18" r="14" fill="none" stroke="${stroke}" stroke-width="1" stroke-dasharray="2 3"/></svg>`;
        case 11: // 離間之計（碎裂同盟印）
            return `<svg viewBox="0 0 36 36" class="item-svg"><path d="M7 9 H16 L14 18 L17 27 H7 Z" fill="none" stroke="${stroke}" stroke-width="2"/><path d="M29 9 H20 L22 18 L19 27 H29 Z" fill="none" stroke="#b52a23" stroke-width="2"/><path d="M18 6 L15 18 L20 18 L17 30" fill="none" stroke="#b52a23" stroke-width="1.8"/></svg>`;
        default:
            return `<svg viewBox="0 0 36 36" class="item-svg"><circle cx="18" cy="18" r="11" fill="none" stroke="${stroke}" stroke-width="2"/></svg>`;
    }
}

/**
 * 渲染傳統中式象牙紅點骰子 SVG（1 與 4 為朱砂紅點）
 */
function renderInkDice(val) {
    const diceEl = document.getElementById('dice');
    if (!diceEl) return;

    if (val === 0) {
        diceEl.innerHTML = `
        <svg viewBox="0 0 64 64" class="dice-svg" aria-label="原地休整">
            <rect x="5" y="5" width="54" height="54" rx="11" fill="#f7efde" stroke="#2c241b" stroke-width="2.6"/>
            <rect x="9" y="9" width="46" height="46" rx="8" fill="none" stroke="rgba(184,134,43,0.45)" stroke-width="1.2"/>
            <text x="32" y="40" text-anchor="middle" font-size="24" font-family="'Ma Shan Zheng', 'Noto Serif TC', serif" fill="#2d6a4f" font-weight="bold">逸</text>
        </svg>`;
        return;
    }

    const pipsMap = {
        1: [[32, 32, 7.2, '#b52a23']],
        2: [[20, 20, 4.8, '#231e18'], [44, 44, 4.8, '#231e18']],
        3: [[19, 19, 4.6, '#231e18'], [32, 32, 4.8, '#231e18'], [45, 45, 4.6, '#231e18']],
        4: [[20, 20, 4.8, '#b52a23'], [44, 20, 4.8, '#b52a23'], [20, 44, 4.8, '#b52a23'], [44, 44, 4.8, '#b52a23']],
        5: [[19, 19, 4.5, '#231e18'], [45, 19, 4.5, '#231e18'], [32, 32, 4.8, '#b52a23'], [19, 45, 4.5, '#231e18'], [45, 45, 4.5, '#231e18']],
        6: [[20, 17, 4.3, '#231e18'], [44, 17, 4.3, '#231e18'], [20, 32, 4.3, '#231e18'], [44, 32, 4.3, '#231e18'], [20, 47, 4.3, '#231e18'], [44, 47, 4.3, '#231e18']]
    };
    const pips = pipsMap[val] || pipsMap[1];
    const circles = pips.map(([cx, cy, r, fill]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`).join('');

    diceEl.innerHTML = `
    <svg viewBox="0 0 64 64" class="dice-svg" aria-label="骰子 ${val} 點">
        <defs>
            <linearGradient id="ivoryGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#fbf5e6"/>
                <stop offset="100%" stop-color="#e4d4b4"/>
            </linearGradient>
        </defs>
        <rect x="4" y="4" width="56" height="56" rx="12" fill="url(#ivoryGrad)" stroke="#2c241b" stroke-width="2.5"/>
        <rect x="8.5" y="8.5" width="47" height="47" rx="8" fill="none" stroke="rgba(184,134,43,0.45)" stroke-width="1.1"/>
        ${circles}
    </svg>`;
}

/**
 * 更新棋盤中央山水畫上的回圈印章與當前回合君主橫幅
 */
function updateCenterStage() {
    if (typeof GAME_STATE === 'undefined') return;
    const roundEl = document.getElementById('center-round-seal');
    if (roundEl) {
        roundEl.textContent = `第 ${GAME_STATE.currentRound || 1} 回圈`;
    }
    const p = GAME_STATE.players[GAME_STATE.currentPlayer];
    const vis = p ? FACTION_VISUALS[p.id] : null;
    const bannerEl = document.getElementById('center-turn-banner');
    if (bannerEl && p && vis) {
        bannerEl.innerHTML = `
            <img src="${vis.portrait}" alt="${p.name}" class="center-turn-avatar" style="border-color:${vis.color};">
            <div class="center-turn-meta">
                <span class="center-turn-label">執棋主公</span>
                <strong style="color:${vis.color};">${vis.clan}・${p.name}${p.isBot ? '（電腦）' : ''}</strong>
            </div>
        `;
    }
}

let centerToastTimer = null;
/**
 * 在棋盤中央山水畫上方顯示短暫水墨書法快訊（不阻擋操作）
 */
function showCenterToast(text, accentColor = '#b52a23') {
    const toast = document.getElementById('center-ink-toast');
    if (!toast) return;
    toast.textContent = text;
    toast.style.borderColor = accentColor;
    toast.classList.remove('show');
    void toast.offsetWidth;
    toast.classList.add('show');
    if (centerToastTimer) clearTimeout(centerToastTimer);
    centerToastTimer = setTimeout(() => {
        toast.classList.remove('show');
    }, 2200);
}

/**
 * 在棋盤指定座標產生水墨暈染漣漪
 */
function spawnInkRippleAtCell(cellId, color = '#2c241b') {
    const board = document.getElementById('board');
    const cell = document.getElementById(`cell-${cellId}`);
    if (!board || !cell) return;
    const rect = cell.getBoundingClientRect();
    const boardRect = board.getBoundingClientRect();
    const cx = rect.left - boardRect.left + rect.width / 2;
    const cy = rect.top - boardRect.top + rect.height / 2;

    const ripple = document.createElement('div');
    ripple.className = 'ink-ripple';
    ripple.style.left = `${cx}px`;
    ripple.style.top = `${cy}px`;
    ripple.style.borderColor = color;
    board.appendChild(ripple);
    setTimeout(() => ripple.remove(), 700);
}

/**
 * 棋子沿著 20 格古道逐格跳動（避免斜線穿越山水畫）
 */
function animatePieceHop(player, oldPos, steps, onComplete) {
    if (!steps || steps <= 0) {
        if (typeof updatePiecesPosition === 'function') updatePiecesPosition();
        spawnInkRippleAtCell(player.position, FACTION_VISUALS[player.id]?.color || '#2c241b');
        setTimeout(onComplete, 350);
        return;
    }

    let stepIdx = 0;
    const piece = UI && UI.pieces ? UI.pieces[player.id] : null;
    const color = FACTION_VISUALS[player.id]?.color || '#2c241b';

    const nextHop = () => {
        stepIdx++;
        player.position = (oldPos + stepIdx) % 20;
        if (window.SoundFX && typeof window.SoundFX.playPieceHop === 'function') {
            window.SoundFX.playPieceHop(stepIdx - 1);
        }
        if (piece) {
            piece.classList.remove('hopping');
            void piece.offsetWidth;
            piece.classList.add('hopping');
        }
        if (typeof updatePiecesPosition === 'function') updatePiecesPosition();
        if (stepIdx === steps) {
            spawnInkRippleAtCell(player.position, color);
            setTimeout(() => {
                if (piece) piece.classList.remove('hopping');
                onComplete();
            }, 380);
        } else {
            setTimeout(nextHop, 190);
        }
    };
    nextHop();
}

/**
 * 建構攻城戰報的水墨對決圖形抬頭（攻方君主畫像 vs 守方君主畫像 + 數值對比條 + 朱砂勝負印章）
 */
function buildSiegeVersusHeader(attacker, defender, landInfo, statName, attackerScore, defenderScore, isAttackerWin, reversalProc, reversalSacrificeId) {
    const atkVis = FACTION_VISUALS[attacker.id] || FACTION_VISUALS[1];
    const defVis = FACTION_VISUALS[defender.id] || FACTION_VISUALS[2];
    const maxScore = Math.max(attackerScore, defenderScore, 1);
    const atkPct = Math.round((attackerScore / maxScore) * 100);
    const defPct = Math.round((defenderScore / maxScore) * 100);

    let stampText = isAttackerWin ? '攻城大捷' : '堅守退敵';
    let stampColor = isAttackerWin ? '#b52a23' : '#244c7a';
    if (reversalProc && !reversalSacrificeId) {
        stampText = '兩敗俱傷';
        stampColor = '#6b3654';
    } else if (reversalProc && reversalSacrificeId) {
        stampText = '絕境逆轉';
        stampColor = '#8e24aa';
    }

    return `
    <div class="siege-visual-stage">
        <div class="siege-combatant">
            <img src="${atkVis.portrait}" alt="${attacker.name}" class="siege-portrait" style="border-color:${atkVis.color};">
            <div class="siege-lord-name" style="color:${atkVis.color};">${attacker.name}（攻）</div>
            <div class="siege-score-num">${attackerScore}</div>
        </div>
        <div class="siege-vs-center">
            <div class="siege-city-tag">${landInfo.name}之戰</div>
            <div class="siege-stat-badge">比拚・${statName}</div>
            <div class="siege-stamp" style="color:${stampColor}; border-color:${stampColor};">${stampText}</div>
        </div>
        <div class="siege-combatant">
            <img src="${defVis.portrait}" alt="${defender.name}" class="siege-portrait" style="border-color:${defVis.color};">
            <div class="siege-lord-name" style="color:${defVis.color};">${defender.name}（守）</div>
            <div class="siege-score-num">${defenderScore}</div>
        </div>
    </div>
    <div class="siege-bar-compare">
        <div class="siege-bar-row">
            <span class="siege-bar-label" style="color:${atkVis.color};">攻方</span>
            <div class="siege-bar-track"><div class="siege-bar-fill" style="width:${atkPct}%; background:${atkVis.color};"></div></div>
        </div>
        <div class="siege-bar-row">
            <span class="siege-bar-label" style="color:${defVis.color};">守方</span>
            <div class="siege-bar-track"><div class="siege-bar-fill" style="width:${defPct}%; background:${defVis.color};"></div></div>
        </div>
    </div>`;
}

/**
 * 宣紙背景水墨煙嵐與落梅粒子 Canvas（低耗能氛圍層）
 */
function initInkAtmosphere() {
    const canvas = document.getElementById('ink-atmosphere');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0, height = 0;
    const resize = () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // 淡墨煙嵐團（精簡數量降低 GPU 填充負擔）
    const mists = Array.from({ length: 4 }, (_, i) => ({
        x: Math.random() * (width || 1200),
        y: (height || 800) * (0.16 + i * 0.22),
        r: 170 + Math.random() * 140,
        vx: 0.3 + Math.random() * 0.35,
        alpha: 0.025 + Math.random() * 0.02
    }));

    // 飄落朱砂梅花瓣
    const petals = Array.from({ length: 12 }, () => ({
        x: Math.random() * (width || 1200),
        y: Math.random() * (height || 800),
        size: 3 + Math.random() * 4,
        vx: -0.5 - Math.random() * 0.6,
        vy: 0.5 + Math.random() * 0.8,
        angle: Math.random() * Math.PI * 2,
        vAngle: (Math.random() - 0.5) * 0.06,
        alpha: 0.22 + Math.random() * 0.26
    }));

    let lastFrameTime = 0;
    const FRAME_INTERVAL = 42; // ~24fps，柔和飄落且不搶佔音訊執行緒資源

    const draw = (now) => {
        if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(draw);
        }
        if (document.hidden) return;
        if (now && (now - lastFrameTime) < FRAME_INTERVAL) return;
        lastFrameTime = now || 0;

        ctx.clearRect(0, 0, width, height);

        // 繪製流動淡墨雲霧
        mists.forEach(m => {
            m.x += m.vx;
            if (m.x - m.r > width) m.x = -m.r;
            const grad = ctx.createRadialGradient(m.x, m.y, m.r * 0.1, m.x, m.y, m.r);
            grad.addColorStop(0, `rgba(45, 38, 30, ${m.alpha})`);
            grad.addColorStop(1, 'rgba(45, 38, 30, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
            ctx.fill();
        });

        // 繪製飄落梅花瓣
        petals.forEach(p => {
            p.x += p.vx + Math.sin(p.y * 0.01) * 0.35;
            p.y += p.vy;
            p.angle += p.vAngle;
            if (p.y > height + 10) { p.y = -10; p.x = Math.random() * width; }
            if (p.x < -10) p.x = width + 10;

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.angle);
            ctx.fillStyle = `rgba(181, 42, 35, ${p.alpha})`;
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
    };

    if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(draw);
    }
}

window.FACTION_VISUALS = FACTION_VISUALS;
window.renderInkBoardCells = renderInkBoardCells;
window.getItemIconSVG = getItemIconSVG;
window.renderInkDice = renderInkDice;
window.updateCenterStage = updateCenterStage;
window.showCenterToast = showCenterToast;
window.spawnInkRippleAtCell = spawnInkRippleAtCell;
window.animatePieceHop = animatePieceHop;
window.buildSiegeVersusHeader = buildSiegeVersusHeader;
window.initInkAtmosphere = initInkAtmosphere;
