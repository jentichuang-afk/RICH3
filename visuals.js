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

// ============================================================
// 十一大錦囊計謀專屬水墨丹青動畫引擎
// ============================================================

const STRATAGEM_THEMES = {
    1: {
        id: 1, name: '瞞天過海', seal: '迷蹤', motto: '雲海迷蹤・連行雙步',
        accent: '#1d5c63', accentSoft: '#2d6a4f', ink: '#142d31',
        bannerGrad: 'linear-gradient(135deg, rgba(29,92,99,0.16), rgba(45,106,79,0.08))'
    },
    2: {
        id: 2, name: '以逸待勞', seal: '養晦', motto: '松亭品茗・靜觀其變',
        accent: '#2d6a4f', accentSoft: '#9c6b30', ink: '#1f3629',
        bannerGrad: 'linear-gradient(135deg, rgba(45,106,79,0.16), rgba(156,107,48,0.1))'
    },
    3: {
        id: 3, name: '暗度陳倉', seal: '神行', motto: '明修棧道・奇兵天降',
        accent: '#244c7a', accentSoft: '#c89b3c', ink: '#152b44',
        bannerGrad: 'linear-gradient(135deg, rgba(36,76,122,0.18), rgba(200,155,60,0.12))'
    },
    4: {
        id: 4, name: '暗箭傷人', seal: '伏弩', motto: '冷箭齊發・伏擊重創',
        accent: '#8f1d18', accentSoft: '#d93829', ink: '#2c1110',
        bannerGrad: 'linear-gradient(135deg, rgba(143,29,24,0.2), rgba(217,56,41,0.1))'
    },
    5: {
        id: 5, name: '臨陣磨槍', seal: '礪鋒', motto: '礪刃生輝・全軍奮威',
        accent: '#b86b1b', accentSoft: '#e6a832', ink: '#3c240c',
        bannerGrad: 'linear-gradient(135deg, rgba(184,107,27,0.2), rgba(230,168,50,0.12))'
    },
    6: {
        id: 6, name: '無懈可擊', seal: '護體', motto: '八卦護體・滴水不漏',
        accent: '#b8862b', accentSoft: '#f0c45a', ink: '#3d2d0c',
        bannerGrad: 'linear-gradient(135deg, rgba(184,134,43,0.2), rgba(240,196,90,0.14))'
    },
    7: {
        id: 7, name: '迴光返照', seal: '回春', motto: '懸壺濟世・妙手回春',
        accent: '#2d6a4f', accentSoft: '#52b788', ink: '#163829',
        bannerGrad: 'linear-gradient(135deg, rgba(45,106,79,0.18), rgba(82,183,136,0.12))'
    },
    8: {
        id: 8, name: '殺人放火', seal: '焚城', motto: '烈火燎原・焚城毀垣',
        accent: '#b52a23', accentSoft: '#e86f1c', ink: '#3a140e',
        bannerGrad: 'linear-gradient(135deg, rgba(181,42,35,0.22), rgba(232,111,28,0.14))'
    },
    9: {
        id: 9, name: '天下為公', seal: '大同', motto: '大道之行・均富天下',
        accent: '#9a6c08', accentSoft: '#d9a438', ink: '#382807',
        bannerGrad: 'linear-gradient(135deg, rgba(154,108,8,0.18), rgba(217,164,56,0.14))'
    },
    10: {
        id: 10, name: '起死回生', seal: '神蹟', motto: '天降甘霖・將星重燃',
        accent: '#c48a1b', accentSoft: '#b52a23', ink: '#3a2409',
        bannerGrad: 'linear-gradient(135deg, rgba(196,138,27,0.2), rgba(181,42,35,0.12))'
    },
    11: {
        id: 11, name: '離間之計', seal: '詭道', motto: '流言惑眾・盟約寸斷',
        accent: '#6b3654', accentSoft: '#b52a23', ink: '#2d1423',
        bannerGrad: 'linear-gradient(135deg, rgba(107,54,84,0.22), rgba(181,42,35,0.12))'
    }
};

function escapeStratHtml(str) {
    return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/**
 * 依據計謀 ID (1..11) 繪製專屬多層次水墨動態 SVG 畫卷
 */
function getStratagemSceneSVG(itemId) {
    const id = Number(itemId);
    switch (id) {
        case 1: // 瞞天過海：雲海迷蹤、雙艦逐浪、壹貳連印
            return `
            <svg class="strat-scene-svg s1-scene" viewBox="0 0 380 185" aria-hidden="true">
                <defs>
                    <linearGradient id="s1Sky" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#193b42" stop-opacity="0.28"/>
                        <stop offset="62%" stop-color="#2d6a4f" stop-opacity="0.08"/>
                        <stop offset="100%" stop-color="#1d5c63" stop-opacity="0.2"/>
                    </linearGradient>
                </defs>
                <rect width="380" height="185" fill="url(#s1Sky)"/>
                <!-- 殘月與淡墨遠峰 -->
                <circle cx="312" cy="40" r="21" fill="#f7eed7" opacity="0.9"/>
                <circle cx="321" cy="35" r="19" fill="#cfd6cf" opacity="0.48"/>
                <path d="M0 112 Q55 58 118 95 Q178 44 252 96 Q315 62 380 105 L380 132 L0 132 Z" fill="#1d4448" opacity="0.22"/>
                <path d="M0 120 Q80 82 155 110 Q235 76 320 112 Q355 96 380 108 L380 140 L0 140 Z" fill="#1d5c63" opacity="0.2"/>
                <!-- 雲霧撥開 -->
                <g class="s1-mist-l">
                    <ellipse cx="90" cy="64" rx="74" ry="18" fill="#f7efde" opacity="0.72"/>
                    <ellipse cx="52" cy="54" rx="44" ry="13" fill="#efe6d3" opacity="0.65"/>
                </g>
                <g class="s1-mist-r">
                    <ellipse cx="290" cy="70" rx="72" ry="17" fill="#f7efde" opacity="0.68"/>
                    <ellipse cx="326" cy="58" rx="46" ry="12" fill="#efe6d3" opacity="0.6"/>
                </g>
                <!-- 後浪 -->
                <path class="s1-wave-back" d="M-24 128 Q16 114 56 128 T136 128 T216 128 T296 128 T376 128 T456 128 L456 185 L-24 185 Z" fill="#1d5c63" opacity="0.34"/>
                <!-- 殘影偽裝艦 -->
                <g class="s1-ship-shadow" opacity="0.45">
                    <path d="M52 126 Q98 140 146 124 L138 136 Q98 146 60 136 Z" fill="#1d5c63"/>
                    <line x1="98" y1="78" x2="98" y2="128" stroke="#1d5c63" stroke-width="2.5"/>
                    <path d="M98 81 Q128 96 124 120 L98 118 Z" fill="#2d6a4f" opacity="0.75"/>
                    <path d="M98 88 Q74 100 78 118 L98 116 Z" fill="#2d6a4f" opacity="0.55"/>
                </g>
                <!-- 主力隱渡艨艟 -->
                <g class="s1-ship-lead">
                    <path d="M138 124 Q192 142 252 120 L240 136 Q192 149 150 136 Z" fill="#221d17"/>
                    <path d="M150 128 Q192 138 238 125" fill="none" stroke="#c89b3c" stroke-width="1.6"/>
                    <line x1="192" y1="64" x2="192" y2="127" stroke="#221d17" stroke-width="3"/>
                    <path d="M192 67 Q232 86 226 117 L192 114 Z" fill="#f7efde" stroke="#221d17" stroke-width="1.4"/>
                    <path d="M194 79 L224 85 M194 93 L227 98 M194 106 L224 109" stroke="#2d6a4f" stroke-width="1.2" opacity="0.7"/>
                    <path d="M190 74 Q160 88 164 114 L190 112 Z" fill="#e7dcc4" stroke="#221d17" stroke-width="1.2"/>
                    <path d="M192 64 L212 58 L192 52" fill="#b52a23"/>
                </g>
                <!-- 中浪與前浪 -->
                <path class="s1-wave-mid" d="M-30 142 Q12 126 54 142 T138 142 T222 142 T306 142 T390 142 L390 185 L-30 185 Z" fill="#17494f" opacity="0.48"/>
                <path class="s1-wave-front" d="M-18 158 Q26 146 70 158 T158 158 T246 158 T334 158 T422 158 L422 185 L-18 185 Z" fill="#103338" opacity="0.58"/>
                <!-- 雙步朱砂印記 -->
                <g class="s1-step-1">
                    <rect x="64" y="34" width="32" height="32" rx="4" fill="#b52a23" stroke="#f7efde" stroke-width="2"/>
                    <text x="80" y="57" text-anchor="middle" font-size="19" fill="#f7efde" font-family="'Ma Shan Zheng', 'Noto Serif TC', serif">壹</text>
                </g>
                <g class="s1-step-2">
                    <rect x="132" y="24" width="36" height="36" rx="4" fill="#b52a23" stroke="#f7efde" stroke-width="2"/>
                    <text x="150" y="49" text-anchor="middle" font-size="22" fill="#f7efde" font-family="'Ma Shan Zheng', 'Noto Serif TC', serif">貳</text>
                </g>
            </svg>`;

        case 2: // 以逸待勞：松亭品茗、翠竹搖曳、禪意漣漪
            return `
            <svg class="strat-scene-svg s2-scene" viewBox="0 0 380 185" aria-hidden="true">
                <defs>
                    <radialGradient id="s2Glow" cx="50%" cy="54%" r="46%">
                        <stop offset="0%" stop-color="#e5c882" stop-opacity="0.34"/>
                        <stop offset="100%" stop-color="#2d6a4f" stop-opacity="0"/>
                    </radialGradient>
                </defs>
                <rect width="380" height="185" fill="url(#s2Glow)"/>
                <circle cx="88" cy="48" r="24" fill="#b52a23" opacity="0.16"/>
                <!-- 遠山 -->
                <path d="M0 128 Q68 62 142 108 Q218 52 292 106 Q340 74 380 96 L380 185 L0 185 Z" fill="#2d6a4f" opacity="0.12"/>
                <!-- 靜心水墨漣漪 -->
                <ellipse class="s2-zen-ring-1" cx="190" cy="146" rx="58" ry="13" fill="none" stroke="#2d6a4f" stroke-width="2"/>
                <ellipse class="s2-zen-ring-2" cx="190" cy="146" rx="58" ry="13" fill="none" stroke="#9c6b30" stroke-width="1.6"/>
                <!-- 左側搖曳翠竹 -->
                <g class="s2-bamboo">
                    <path d="M52 178 Q46 112 60 36" fill="none" stroke="#2d6a4f" stroke-width="4" stroke-linecap="round"/>
                    <path d="M72 180 Q66 125 78 58" fill="none" stroke="#40916c" stroke-width="3" stroke-linecap="round"/>
                    <path d="M54 90 Q34 80 26 92 Q42 94 54 90 Z" fill="#2d6a4f"/>
                    <path d="M57 62 Q78 50 88 60 Q71 66 57 62 Z" fill="#40916c"/>
                    <path d="M73 106 Q94 94 104 102 Q86 109 73 106 Z" fill="#2d6a4f"/>
                    <path d="M52 126 Q32 118 22 128 Q38 131 52 126 Z" fill="#40916c"/>
                </g>
                <!-- 右側老松枝 -->
                <path d="M380 34 Q336 46 306 72 Q290 88 268 84" fill="none" stroke="#3c2f23" stroke-width="5" stroke-linecap="round"/>
                <ellipse cx="298" cy="70" rx="26" ry="9" fill="#2d6a4f" opacity="0.82"/>
                <ellipse cx="272" cy="80" rx="20" ry="7" fill="#1b4332" opacity="0.85"/>
                <ellipse cx="332" cy="52" rx="24" ry="8" fill="#2d6a4f" opacity="0.72"/>
                <!-- 山水草亭 -->
                <g class="s2-pavilion">
                    <path d="M118 148 L262 148 L272 158 L108 158 Z" fill="#5e5243"/>
                    <line x1="138" y1="78" x2="138" y2="148" stroke="#3c2d20" stroke-width="5"/>
                    <line x1="242" y1="78" x2="242" y2="148" stroke="#3c2d20" stroke-width="5"/>
                    <line x1="164" y1="80" x2="164" y2="148" stroke="#574434" stroke-width="2.5"/>
                    <line x1="216" y1="80" x2="216" y2="148" stroke="#574434" stroke-width="2.5"/>
                    <!-- 飛簷亭頂 -->
                    <path d="M98 84 Q146 66 190 36 Q234 66 282 84 Q238 76 190 78 Q142 76 98 84 Z" fill="#241e18"/>
                    <path d="M126 77 Q190 66 254 77" fill="none" stroke="#c4912d" stroke-width="1.6"/>
                    <circle cx="190" cy="34" r="4.5" fill="#9c6b30"/>
                    <!-- 石桌與青瓷茶盞 -->
                    <rect x="166" y="122" width="48" height="7" rx="2" fill="#8b7e6d" stroke="#2d241b" stroke-width="1.2"/>
                    <rect x="184" y="129" width="12" height="19" fill="#6d6253"/>
                    <path d="M179 114 H192 L190 122 H181 Z" fill="#e9e0cb" stroke="#2d6a4f" stroke-width="1.4"/>
                    <path d="M196 112 Q204 112 204 118 Q204 122 197 122" fill="none" stroke="#9c6b30" stroke-width="1.4"/>
                    <ellipse cx="196" cy="118" rx="4.5" ry="4.5" fill="#5c4022"/>
                    <!-- 嫋嫋茶煙 -->
                    <path class="s2-steam-1" d="M183 111 Q178 102 185 93 Q190 86 184 78" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
                    <path class="s2-steam-2" d="M188 110 Q194 100 187 90 Q183 82 190 74" fill="none" stroke="#f5ebd6" stroke-width="1.8" stroke-linecap="round"/>
                    <path class="s2-steam-3" d="M194 111 Q199 102 193 93 Q189 85 196 77" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>
                </g>
            </svg>`;

        case 3: // 暗度陳倉：明修棧道、暗渡金弧、奇兵天降
            return `
            <svg class="strat-scene-svg s3-scene" viewBox="0 0 380 185" aria-hidden="true">
                <defs>
                    <linearGradient id="s3Night" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#142840" stop-opacity="0.45"/>
                        <stop offset="100%" stop-color="#244c7a" stop-opacity="0.18"/>
                    </linearGradient>
                </defs>
                <rect width="380" height="185" fill="url(#s3Night)"/>
                <!-- 險峰峭壁 -->
                <path d="M0 165 L48 86 L96 130 L164 42 L228 118 L286 58 L338 110 L380 78 L380 185 L0 185 Z" fill="#182e47" opacity="0.38"/>
                <path d="M0 185 L68 122 L124 148 L190 72 L258 140 L318 96 L380 142 L380 185 Z" fill="#122133" opacity="0.52"/>
                <!-- 左側棧道烽火（明修棧道） -->
                <path d="M18 142 L98 116" stroke="#4f3723" stroke-width="4"/>
                <path d="M34 137 L34 166 M58 129 L58 164 M84 121 L84 162" stroke="#332215" stroke-width="2.6"/>
                <g class="s3-decoy-fire">
                    <path d="M48 131 C53 118 62 114 58 101 C65 110 68 119 64 131 Z" fill="#e86f1c"/>
                    <path d="M52 131 C55 122 59 119 58 110 C61 116 63 123 60 131 Z" fill="#ffd966"/>
                </g>
                <g class="s3-decoy-fire" style="animation-delay:0.25s">
                    <path d="M76 122 C80 112 87 109 84 99 C90 107 91 114 88 122 Z" fill="#d93829"/>
                    <path d="M79 122 C81 115 84 113 84 106 C86 111 87 116 85 122 Z" fill="#ffdf78"/>
                </g>
                <!-- 右側目標城樓（陳倉） -->
                <g transform="translate(278,108)">
                    <path d="M4 58 L10 34 L62 34 L68 58 Z" fill="#5e5449" stroke="#1f1a15" stroke-width="1.4"/>
                    <rect x="18" y="18" width="36" height="16" fill="#efe6d5" stroke="#1f1a15" stroke-width="1.3"/>
                    <path d="M8 20 Q36 6 64 20 Z" fill="#241e18"/>
                    <path d="M29 58 L29 45 Q36 39 43 45 L43 58 Z" fill="#18130e"/>
                </g>
                <!-- 傳送太極漩渦（起點與終點） -->
                <g transform="translate(66,102)"><g class="s3-vortex">
                    <circle r="18" fill="none" stroke="#c89b3c" stroke-width="2" stroke-dasharray="10 6"/>
                    <circle r="11" fill="none" stroke="#6aa5e3" stroke-width="2" stroke-dasharray="6 5"/>
                    <circle r="5" fill="#f7efde" opacity="0.85"/>
                </g></g>
                <g transform="translate(314,96)"><g class="s3-vortex s3-vortex-end">
                    <circle r="24" fill="none" stroke="#e8c15e" stroke-width="2.4" stroke-dasharray="12 6"/>
                    <circle r="15" fill="none" stroke="#b52a23" stroke-width="2" stroke-dasharray="7 5"/>
                    <circle r="6" fill="#fff6de"/>
                </g></g>
                <!-- S 形金色秘道軌跡 -->
                <path class="s3-secret-trail" d="M66 102 C118 22, 198 18, 224 94 C244 150, 290 144, 314 96"
                      fill="none" stroke="#f0c45a" stroke-width="3.6" stroke-linecap="round" stroke-dasharray="420" stroke-dashoffset="420"/>
                <path class="s3-secret-trail-glow" d="M66 102 C118 22, 198 18, 224 94 C244 150, 290 144, 314 96"
                      fill="none" stroke="#b52a23" stroke-width="1.6" stroke-dasharray="8 8" stroke-linecap="round"/>
                <!-- 奇兵旌旗降臨 -->
                <g class="s3-vanguard">
                    <line x1="314" y1="34" x2="314" y2="96" stroke="#221d17" stroke-width="3"/>
                    <path d="M314 36 L354 46 L314 66 Z" fill="#b52a23" stroke="#f0c45a" stroke-width="1.5"/>
                    <text x="326" y="55" font-size="14" fill="#fff5de" font-family="'Ma Shan Zheng', serif">奇</text>
                </g>
            </svg>`;

        case 4: // 暗箭傷人：竹林伏弩、三矢破空、血墨迸裂
            return `
            <svg class="strat-scene-svg s4-scene" viewBox="0 0 380 185" aria-hidden="true">
                <defs>
                    <linearGradient id="s4Bg" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stop-color="#1b1212" stop-opacity="0.5"/>
                        <stop offset="55%" stop-color="#8f1d18" stop-opacity="0.14"/>
                        <stop offset="100%" stop-color="#2b0c0b" stop-opacity="0.28"/>
                    </linearGradient>
                </defs>
                <rect width="380" height="185" fill="url(#s4Bg)"/>
                <!-- 陰影竹林埋伏 -->
                <path d="M22 185 L28 0 M48 185 L40 0 M72 185 L80 0" stroke="#1e1714" stroke-width="6" opacity="0.32"/>
                <path d="M0 154 Q80 120 140 165 L0 185 Z" fill="#1b1110" opacity="0.35"/>
                <!-- 強弓拉滿瞬發 -->
                <g class="s4-bow">
                    <path d="M56 38 Q106 94 52 152" fill="none" stroke="#2c1d13" stroke-width="5" stroke-linecap="round"/>
                    <path d="M56 38 Q106 94 52 152" fill="none" stroke="#a67c37" stroke-width="1.4"/>
                    <line x1="56" y1="38" x2="52" y2="152" stroke="#efe2c4" stroke-width="1.6"/>
                </g>
                <!-- 破空疾風線 -->
                <g stroke="#2a1110" stroke-width="1.4" opacity="0.35">
                    <line x1="95" y1="54" x2="235" y2="54"/>
                    <line x1="115" y1="95" x2="275" y2="95"/>
                    <line x1="88" y1="132" x2="245" y2="132"/>
                </g>
                <!-- 三支羽箭錯落連射 -->
                <g class="s4-arrow-1">
                    <line x1="12" y1="68" x2="128" y2="56" stroke="#1f1512" stroke-width="3.6" stroke-linecap="round"/>
                    <polygon points="124,49 144,54 126,64" fill="#b52a23"/>
                    <path d="M12 68 L2 61 L22 63 M12 68 L4 76 L24 72" fill="#e6dcc8" stroke="#1f1512" stroke-width="1"/>
                </g>
                <g class="s4-arrow-2">
                    <line x1="8" y1="102" x2="134" y2="96" stroke="#1f1512" stroke-width="4" stroke-linecap="round"/>
                    <polygon points="130,89 152,95 132,104" fill="#d93829"/>
                    <path d="M8 102 L-2 95 L18 98 M8 102 L-1 110 L20 107" fill="#f2e6cf" stroke="#1f1512" stroke-width="1"/>
                </g>
                <g class="s4-arrow-3">
                    <line x1="16" y1="134" x2="126" y2="126" stroke="#1f1512" stroke-width="3.4" stroke-linecap="round"/>
                    <polygon points="122,120 142,125 124,134" fill="#b52a23"/>
                    <path d="M16 134 L6 128 L24 130 M16 134 L7 141 L26 138" fill="#e6dcc8" stroke="#1f1512" stroke-width="1"/>
                </g>
                <!-- 三處命中紅墨飛濺 -->
                <g transform="translate(298,50)"><g class="s4-splat-1">
                    <circle r="14" fill="#b52a23" opacity="0.88"/>
                    <path d="M-20 -10 L-8 -3 M14 -18 L6 -6 M18 10 L8 4 M-16 16 L-5 7 M0 -22 L0 -10" stroke="#8f1d18" stroke-width="3.2" stroke-linecap="round"/>
                    <circle cx="24" cy="-8" r="3.6" fill="#d93829"/>
                    <circle cx="-22" cy="12" r="2.8" fill="#8f1d18"/>
                </g></g>
                <g transform="translate(318,95)"><g class="s4-splat-2">
                    <circle r="19" fill="#9c1914" opacity="0.92"/>
                    <path d="M-26 -8 L-10 -2 M18 -24 L8 -9 M28 6 L12 3 M-22 22 L-9 9 M12 24 L5 11" stroke="#d93829" stroke-width="3.6" stroke-linecap="round"/>
                    <circle cx="30" cy="-14" r="4.2" fill="#b52a23"/>
                    <circle cx="-28" cy="-16" r="3.2" fill="#8f1d18"/>
                </g></g>
                <g transform="translate(286,136)"><g class="s4-splat-3">
                    <circle r="15" fill="#b52a23" opacity="0.88"/>
                    <path d="M-20 -12 L-8 -4 M16 -14 L6 -4 M20 12 L8 5 M-14 18 L-5 7" stroke="#8f1d18" stroke-width="3" stroke-linecap="round"/>
                    <circle cx="24" cy="16" r="3.4" fill="#d93829"/>
                </g></g>
            </svg>`;

        case 5: // 臨陣磨槍：旋轉磨石、紅纓長槍、寒芒四濺
            return `
            <svg class="strat-scene-svg s5-scene" viewBox="0 0 380 185" aria-hidden="true">
                <defs>
                    <linearGradient id="s5Bg" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#3c240c" stop-opacity="0.32"/>
                        <stop offset="100%" stop-color="#b86b1b" stop-opacity="0.16"/>
                    </linearGradient>
                    <linearGradient id="s5Blade" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stop-color="#8b949e"/>
                        <stop offset="55%" stop-color="#f8f9fa"/>
                        <stop offset="100%" stop-color="#ffd56b"/>
                    </linearGradient>
                </defs>
                <rect width="380" height="185" fill="url(#s5Bg)"/>
                <!-- 戰鼓光環 -->
                <circle class="s5-war-ring" cx="192" cy="96" r="66" fill="none" stroke="#e6a832" stroke-width="3"/>
                <!-- 旋轉青石磨刀輪 -->
                <g transform="translate(212,118)"><g class="s5-wheel">
                    <circle r="48" fill="#6f675b" stroke="#2c241b" stroke-width="3"/>
                    <circle r="38" fill="#8c8376" stroke="#4d453b" stroke-width="2" stroke-dasharray="10 8"/>
                    <circle r="11" fill="#3a2f24" stroke="#c4912d" stroke-width="2"/>
                    <line x1="-42" y1="0" x2="42" y2="0" stroke="rgba(255,244,218,0.22)" stroke-width="2"/>
                    <line x1="0" y1="-42" x2="0" y2="42" stroke="rgba(255,244,218,0.22)" stroke-width="2"/>
                </g></g>
                <!-- 紅纓龍膽長槍 -->
                <g class="s5-spear">
                    <line x1="36" y1="158" x2="210" y2="74" stroke="#3c2614" stroke-width="8" stroke-linecap="round"/>
                    <line x1="36" y1="158" x2="210" y2="74" stroke="#8a5a2b" stroke-width="2.5" stroke-linecap="round"/>
                    <!-- 紅纓 -->
                    <path class="s5-tassel" d="M204 77 Q192 98 180 112 Q196 105 212 88 Q206 110 198 124 Q216 108 216 80 Z" fill="#b52a23"/>
                    <!-- 金箍 -->
                    <rect x="200" y="68" width="14" height="14" rx="2" transform="rotate(-26 207 75)" fill="#d9a438" stroke="#2c241b" stroke-width="1.3"/>
                    <!-- 鋒利槍尖 -->
                    <path d="M209 73 L282 28 L294 34 L217 85 Q214 78 209 73 Z" fill="url(#s5Blade)" stroke="#2b241d" stroke-width="1.6"/>
                    <line x1="215" y1="78" x2="286" y2="32" stroke="#ffffff" stroke-width="1.8" opacity="0.85"/>
                </g>
                <!-- 槍刃寒芒閃光 -->
                <g transform="translate(274,36)"><g class="s5-gleam">
                    <path d="M0 -34 L6 -6 L34 0 L6 6 L0 34 L-6 6 L-34 0 L-6 -6 Z" fill="#fffdf2"/>
                </g></g>
                <!-- 四射火花 -->
                <g class="s5-sparks" transform="translate(216,76)">
                    <line class="s5-spark-1" x1="0" y1="0" x2="26" y2="-22" stroke="#ffdf6e" stroke-width="3" stroke-linecap="round"/>
                    <line class="s5-spark-2" x1="0" y1="0" x2="-28" y2="-18" stroke="#ff9a2e" stroke-width="2.6" stroke-linecap="round"/>
                    <line class="s5-spark-3" x1="0" y1="0" x2="34" y2="-4" stroke="#fff3b0" stroke-width="2.8" stroke-linecap="round"/>
                    <line class="s5-spark-4" x1="0" y1="0" x2="-30" y2="-32" stroke="#ffd166" stroke-width="2.4" stroke-linecap="round"/>
                    <line class="s5-spark-5" x1="0" y1="0" x2="18" y2="-36" stroke="#ff7f1f" stroke-width="2.6" stroke-linecap="round"/>
                    <line class="s5-spark-6" x1="0" y1="0" x2="36" y2="14" stroke="#ffd166" stroke-width="2.2" stroke-linecap="round"/>
                    <line class="s5-spark-7" x1="0" y1="0" x2="-34" y2="8" stroke="#ff9a2e" stroke-width="2.4" stroke-linecap="round"/>
                    <line class="s5-spark-8" x1="0" y1="0" x2="8" y2="-42" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>
                </g>
                <!-- 戰力印記 -->
                <g transform="translate(314,132)"><g class="s5-buff-tag">
                    <rect x="-36" y="-17" width="72" height="34" rx="17" fill="#b52a23" stroke="#f0c45a" stroke-width="2"/>
                    <text x="0" y="7" text-anchor="middle" font-size="18" font-weight="900" fill="#fff7e2" font-family="'Noto Serif TC', serif">+10%</text>
                </g></g>
            </svg>`;

        case 6: // 無懈可擊：八卦金盾、雙敵襲擊、格擋震波
            return `
            <svg class="strat-scene-svg s6-scene" viewBox="0 0 380 185" aria-hidden="true">
                <defs>
                    <radialGradient id="s6Aura" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stop-color="#f5d273" stop-opacity="0.45"/>
                        <stop offset="65%" stop-color="#b8862b" stop-opacity="0.16"/>
                        <stop offset="100%" stop-color="#b8862b" stop-opacity="0"/>
                    </radialGradient>
                </defs>
                <rect width="380" height="185" fill="url(#s6Aura)"/>
                <!-- 格擋震波圈 -->
                <circle class="s6-shockwave" cx="190" cy="92" r="46" fill="none" stroke="#f0c45a" stroke-width="4"/>
                <circle class="s6-shockwave" cx="190" cy="92" r="46" fill="none" stroke="#fff6d6" stroke-width="2" style="animation-delay:0.22s"/>
                <!-- 左右來襲邪計黑紅光矢 -->
                <g class="s6-atk-l">
                    <path d="M12 66 L122 90" stroke="#7a1b24" stroke-width="5" stroke-linecap="round"/>
                    <polygon points="118,82 138,92 115,97" fill="#b52a23"/>
                </g>
                <g class="s6-atk-r">
                    <path d="M368 118 L258 94" stroke="#7a1b24" stroke-width="5" stroke-linecap="round"/>
                    <polygon points="262,87 242,92 260,102" fill="#b52a23"/>
                </g>
                <!-- 旋轉八卦陣盤 -->
                <g transform="translate(190,92)"><g class="s6-bagua">
                    <circle r="66" fill="none" stroke="#b8862b" stroke-width="2.5" stroke-dasharray="14 6"/>
                    <circle r="54" fill="rgba(240,196,90,0.12)" stroke="#d9a438" stroke-width="1.6"/>
                    <!-- 八卦爻符 -->
                    <g stroke="#7d5610" stroke-width="3" stroke-linecap="round">
                        <line x1="-10" y1="-60" x2="10" y2="-60"/>
                        <line x1="-10" y1="60" x2="-2" y2="60"/><line x1="2" y1="60" x2="10" y2="60"/>
                        <line x1="60" y1="-10" x2="60" y2="10"/>
                        <line x1="-60" y1="-10" x2="-60" y2="-2"/><line x1="-60" y1="2" x2="-60" y2="10"/>
                        <line x1="36" y1="-48" x2="48" y2="-36"/>
                        <line x1="-48" y1="-36" x2="-36" y2="-48"/>
                        <line x1="36" y1="48" x2="48" y2="36"/>
                        <line x1="-48" y1="36" x2="-36" y2="48"/>
                    </g>
                </g></g>
                <!-- 中央青銅金盾與太極印 -->
                <g transform="translate(190,92)"><g class="s6-shield">
                    <path d="M0 -52 L44 -34 V6 C44 33 24 50 0 60 C-24 50 -44 33 -44 6 V-34 Z"
                          fill="#f6e7bd" stroke="#8a5f14" stroke-width="4" stroke-linejoin="round"/>
                    <path d="M0 -42 L34 -28 V5 C34 26 19 40 0 48 C-19 40 -34 26 -34 5 V-28 Z"
                          fill="#382914" stroke="#f0c45a" stroke-width="2"/>
                    <!-- 太極 -->
                    <circle r="20" fill="#f7efde"/>
                    <path d="M0 -20 A20 20 0 0 1 0 20 A10 10 0 0 1 0 0 A10 10 0 0 0 0 -20 Z" fill="#b8862b"/>
                    <circle cy="-10" r="3.6" fill="#b8862b"/>
                    <circle cy="10" r="3.6" fill="#f7efde"/>
                </g></g>
            </svg>`;

        case 7: // 迴光返照：神醫青蓮綻放、寶葫蘆傾瀉靈丹甘露
            return `
            <svg class="strat-scene-svg s7-scene" viewBox="0 0 380 185" aria-hidden="true">
                <defs>
                    <radialGradient id="s7Glow" cx="50%" cy="62%" r="48%">
                        <stop offset="0%" stop-color="#8ce0b3" stop-opacity="0.38"/>
                        <stop offset="100%" stop-color="#2d6a4f" stop-opacity="0"/>
                    </radialGradient>
                </defs>
                <rect width="380" height="185" fill="url(#s7Glow)"/>
                <!-- 螺旋靈氣絲帶 -->
                <path class="s7-qi" d="M126 158 C108 118, 266 112, 248 64 C236 32, 162 24, 154 54" fill="none" stroke="#52b788" stroke-width="2.6" stroke-dasharray="280" stroke-dashoffset="280" opacity="0.72"/>
                <path class="s7-qi" d="M254 156 C272 114, 114 110, 134 62" fill="none" stroke="#d9a438" stroke-width="2.2" stroke-dasharray="220" stroke-dashoffset="220" opacity="0.7" style="animation-delay:0.15s"/>
                <!-- 傾倒的仙醫寶葫蘆 -->
                <g class="s7-gourd">
                    <path d="M148 34 Q158 20 172 30 Q176 42 162 48 Q184 52 182 72 Q178 88 158 84 Q138 78 140 60 Q142 46 152 44 Q142 42 148 34 Z"
                          fill="#d9a438" stroke="#52370b" stroke-width="2.2"/>
                    <rect x="169" y="25" width="9" height="6" rx="2" transform="rotate(38 173 28)" fill="#b52a23"/>
                    <path d="M146 46 Q156 50 166 46" fill="none" stroke="#b52a23" stroke-width="2.4"/>
                </g>
                <!-- 滴落的翡翠靈露 -->
                <circle class="s7-drop-1" cx="186" cy="64" r="5" fill="#52b788"/>
                <circle class="s7-drop-2" cx="192" cy="72" r="4" fill="#f0c45a"/>
                <circle class="s7-drop-3" cx="188" cy="80" r="3.6" fill="#95e6bc"/>
                <!-- 青碧水波與綻放青蓮 -->
                <ellipse cx="190" cy="152" rx="84" ry="14" fill="#2d6a4f" opacity="0.22"/>
                <ellipse class="s7-ripple" cx="190" cy="152" rx="64" ry="11" fill="none" stroke="#52b788" stroke-width="2"/>
                <g transform="translate(190,148)"><g class="s7-lotus">
                    <path class="s7-petal-l" d="M0 0 C-42 -4 -66 -32 -60 -52 C-34 -46 -12 -26 0 0 Z" fill="#40916c" stroke="#1b4332" stroke-width="1.4"/>
                    <path class="s7-petal-r" d="M0 0 C42 -4 66 -32 60 -52 C34 -46 12 -26 0 0 Z" fill="#40916c" stroke="#1b4332" stroke-width="1.4"/>
                    <path class="s7-petal-l" d="M0 0 C-28 -12 -44 -48 -32 -70 C-10 -54 -2 -28 0 0 Z" fill="#74c69d" stroke="#1b4332" stroke-width="1.3"/>
                    <path class="s7-petal-r" d="M0 0 C28 -12 44 -48 32 -70 C10 -54 2 -28 0 0 Z" fill="#74c69d" stroke="#1b4332" stroke-width="1.3"/>
                    <path class="s7-petal-c" d="M0 0 C-18 -20 -18 -56 0 -80 C18 -56 18 -20 0 0 Z" fill="#f7efde" stroke="#2d6a4f" stroke-width="1.6"/>
                    <circle cx="0" cy="-26" r="7" fill="#f0c45a" opacity="0.88"/>
                </g></g>
                <!-- 飄升光點 -->
                <circle class="s7-mote" cx="136" cy="130" r="3.2" fill="#f0c45a"/>
                <circle class="s7-mote" cx="242" cy="126" r="3.6" fill="#74c69d" style="animation-delay:0.25s"/>
                <circle class="s7-mote" cx="164" cy="118" r="2.6" fill="#ffffff" style="animation-delay:0.4s"/>
                <circle class="s7-mote" cx="218" cy="114" r="3" fill="#f0c45a" style="animation-delay:0.15s"/>
            </svg>`;

        case 8: // 殺人放火：城樓震顫、三層烈焰焚城、濃煙火星
            return `
            <svg class="strat-scene-svg s8-scene" viewBox="0 0 380 185" aria-hidden="true">
                <defs>
                    <linearGradient id="s8Sky" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#21100e" stop-opacity="0.65"/>
                        <stop offset="60%" stop-color="#9e241b" stop-opacity="0.32"/>
                        <stop offset="100%" stop-color="#e86f1c" stop-opacity="0.35"/>
                    </linearGradient>
                </defs>
                <rect width="380" height="185" fill="url(#s8Sky)"/>
                <!-- 翻滾濃煙 -->
                <g class="s8-smoke">
                    <circle cx="136" cy="56" r="34" fill="#2b211e" opacity="0.45"/>
                    <circle cx="192" cy="40" r="44" fill="#1f1715" opacity="0.52"/>
                    <circle cx="250" cy="54" r="36" fill="#2b211e" opacity="0.42"/>
                    <circle cx="290" cy="70" r="28" fill="#3a2c27" opacity="0.3"/>
                </g>
                <!-- 震動焚燒中的城樓剪影 -->
                <g class="s8-fortress">
                    <path d="M84 176 L98 118 L116 118 L116 126 L132 126 L132 118 L248 118 L248 126 L264 126 L264 118 L282 118 L296 176 Z" fill="#2a1d19" stroke="#140c0a" stroke-width="2"/>
                    <path d="M168 176 L168 144 Q190 128 212 144 L212 176 Z" fill="#e86f1c" opacity="0.65"/>
                    <rect x="132" y="84" width="116" height="34" fill="#38251f"/>
                    <path d="M108 86 Q190 54 272 86 Z" fill="#1a120f"/>
                    <rect x="158" y="56" width="64" height="24" fill="#38251f"/>
                    <path d="M140 58 Q190 32 240 58 Z" fill="#1a120f"/>
                </g>
                <!-- 三層咆哮烈焰 -->
                <g class="s8-flame-outer">
                    <path d="M74 178 C64 134 92 108 104 72 C118 102 126 116 138 56 C160 98 164 82 186 24 C208 78 218 88 238 48 C252 94 268 104 282 70 C300 108 318 134 306 178 Z" fill="#b52a23" opacity="0.9"/>
                </g>
                <g class="s8-flame-mid">
                    <path d="M100 178 C96 142 120 116 134 84 C150 116 164 106 188 52 C208 98 220 110 242 80 C258 116 282 136 278 178 Z" fill="#e86f1c" opacity="0.92"/>
                </g>
                <g class="s8-flame-core">
                    <path d="M136 178 C136 148 156 128 168 106 C180 128 184 114 192 86 C206 116 218 128 228 112 C238 136 246 154 242 178 Z" fill="#ffd166" opacity="0.95"/>
                </g>
                <!-- 飛散火星餘燼 -->
                <g class="s8-embers">
                    <circle class="s8-ember-1" cx="116" cy="112" r="3.4" fill="#ffcf5c"/>
                    <circle class="s8-ember-2" cx="152" cy="96" r="4" fill="#ff8f2b"/>
                    <circle class="s8-ember-3" cx="192" cy="84" r="3.2" fill="#fff099"/>
                    <circle class="s8-ember-4" cx="228" cy="100" r="3.8" fill="#ff9f2e"/>
                    <circle class="s8-ember-5" cx="268" cy="110" r="3" fill="#ffcf5c"/>
                    <circle class="s8-ember-6" cx="174" cy="118" r="2.8" fill="#ffffff"/>
                    <circle class="s8-ember-7" cx="212" cy="122" r="3.4" fill="#ff741f"/>
                    <circle class="s8-ember-8" cx="136" cy="126" r="2.6" fill="#ffd970"/>
                </g>
            </svg>`;

        case 9: // 天下為公：青銅天平歸平、古幣均分飛落
            return `
            <svg class="strat-scene-svg s9-scene" viewBox="0 0 380 185" aria-hidden="true">
                <defs>
                    <radialGradient id="s9Glow" cx="50%" cy="46%" r="52%">
                        <stop offset="0%" stop-color="#f2cd72" stop-opacity="0.38"/>
                        <stop offset="100%" stop-color="#9a6c08" stop-opacity="0"/>
                    </radialGradient>
                </defs>
                <rect width="380" height="185" fill="url(#s9Glow)"/>
                <!-- 中央青銅立柱與大同日輪 -->
                <circle cx="190" cy="60" r="36" fill="none" stroke="#d9a438" stroke-width="1.6" stroke-dasharray="5 5" opacity="0.7"/>
                <rect x="183" y="48" width="14" height="108" fill="#5e4312" stroke="#2c2009" stroke-width="1.5"/>
                <path d="M136 164 L152 150 H228 L244 164 Z" fill="#5e4312" stroke="#2c2009" stroke-width="1.5"/>
                <circle cx="190" cy="54" r="14" fill="#f0c45a" stroke="#5e4312" stroke-width="2.2"/>
                <rect x="185" y="49" width="10" height="10" fill="#faf0d7" stroke="#5e4312" stroke-width="1.4"/>
                <!-- 搖擺後歸零的天平橫梁與托盤 -->
                <g class="s9-beam">
                    <line x1="88" y1="60" x2="292" y2="60" stroke="#9a6c08" stroke-width="6" stroke-linecap="round"/>
                    <circle cx="88" cy="60" r="5.5" fill="#f0c45a" stroke="#4d360c" stroke-width="1.5"/>
                    <circle cx="292" cy="60" r="5.5" fill="#f0c45a" stroke="#4d360c" stroke-width="1.5"/>
                    <!-- 左盤 -->
                    <g class="s9-pan-l">
                        <line x1="88" y1="62" x2="64" y2="112" stroke="#7d5610" stroke-width="1.8"/>
                        <line x1="88" y1="62" x2="112" y2="112" stroke="#7d5610" stroke-width="1.8"/>
                        <path d="M56 112 Q88 128 120 112 Z" fill="#d9a438" stroke="#4d360c" stroke-width="1.8"/>
                        <!-- 均分古幣堆 -->
                        <ellipse cx="78" cy="108" rx="9" ry="4" fill="#f5d273" stroke="#7d5610" stroke-width="1.2"/>
                        <ellipse cx="96" cy="108" rx="9" ry="4" fill="#f5d273" stroke="#7d5610" stroke-width="1.2"/>
                        <ellipse cx="87" cy="102" rx="9" ry="4" fill="#f8df93" stroke="#7d5610" stroke-width="1.2"/>
                    </g>
                    <!-- 右盤 -->
                    <g class="s9-pan-r">
                        <line x1="292" y1="62" x2="268" y2="112" stroke="#7d5610" stroke-width="1.8"/>
                        <line x1="292" y1="62" x2="316" y2="112" stroke="#7d5610" stroke-width="1.8"/>
                        <path d="M260 112 Q292 128 324 112 Z" fill="#d9a438" stroke="#4d360c" stroke-width="1.8"/>
                        <ellipse cx="282" cy="108" rx="9" ry="4" fill="#f5d273" stroke="#7d5610" stroke-width="1.2"/>
                        <ellipse cx="300" cy="108" rx="9" ry="4" fill="#f5d273" stroke="#7d5610" stroke-width="1.2"/>
                        <ellipse cx="291" cy="102" rx="9" ry="4" fill="#f8df93" stroke="#7d5610" stroke-width="1.2"/>
                    </g>
                </g>
                <!-- 飛越均分的方孔銅錢 -->
                <g class="s9-coins">
                    <g class="s9-coin-1"><circle cx="190" cy="54" r="8" fill="#f0c45a" stroke="#6e4d12" stroke-width="1.4"/><rect x="187" y="51" width="6" height="6" fill="#f7efde"/></g>
                    <g class="s9-coin-2"><circle cx="190" cy="54" r="8" fill="#f0c45a" stroke="#6e4d12" stroke-width="1.4"/><rect x="187" y="51" width="6" height="6" fill="#f7efde"/></g>
                    <g class="s9-coin-3"><circle cx="190" cy="54" r="7.5" fill="#e6b84c" stroke="#6e4d12" stroke-width="1.3"/><rect x="187.2" y="51.2" width="5.6" height="5.6" fill="#f7efde"/></g>
                    <g class="s9-coin-4"><circle cx="190" cy="54" r="7.5" fill="#e6b84c" stroke="#6e4d12" stroke-width="1.3"/><rect x="187.2" y="51.2" width="5.6" height="5.6" fill="#f7efde"/></g>
                    <g class="s9-coin-5"><circle cx="190" cy="54" r="7" fill="#ffd970" stroke="#6e4d12" stroke-width="1.2"/><rect x="187.5" y="51.5" width="5" height="5" fill="#f7efde"/></g>
                    <g class="s9-coin-6"><circle cx="190" cy="54" r="7" fill="#ffd970" stroke="#6e4d12" stroke-width="1.2"/><rect x="187.5" y="51.5" width="5" height="5" fill="#f7efde"/></g>
                    <g class="s9-coin-7"><circle cx="190" cy="54" r="6.5" fill="#f5d273" stroke="#6e4d12" stroke-width="1.2"/><rect x="187.7" y="51.7" width="4.6" height="4.6" fill="#f7efde"/></g>
                    <g class="s9-coin-8"><circle cx="190" cy="54" r="6.5" fill="#f5d273" stroke="#6e4d12" stroke-width="1.2"/><rect x="187.7" y="51.7" width="4.6" height="4.6" fill="#f7efde"/></g>
                </g>
            </svg>`;

        case 10: // 起死回生：撥雲天光、朱雀翱翔、將星復燃
            return `
            <svg class="strat-scene-svg s10-scene" viewBox="0 0 380 185" aria-hidden="true">
                <defs>
                    <linearGradient id="s10Pillar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#fff8dc" stop-opacity="0.92"/>
                        <stop offset="55%" stop-color="#f0c45a" stop-opacity="0.58"/>
                        <stop offset="100%" stop-color="#f0c45a" stop-opacity="0.06"/>
                    </linearGradient>
                </defs>
                <rect width="380" height="185" fill="rgba(42,30,18,0.28)"/>
                <!-- 撥開烏雲 -->
                <path d="M0 0 H152 Q128 38 78 36 Q32 52 0 32 Z" fill="#2d2622" opacity="0.6"/>
                <path d="M380 0 H228 Q252 38 302 36 Q348 52 380 32 Z" fill="#2d2622" opacity="0.6"/>
                <!-- 通天聖光柱 -->
                <polygon class="s10-pillar" points="146,0 234,0 264,185 116,185" fill="url(#s10Pillar)"/>
                <!-- 地上復甦法陣環 -->
                <ellipse class="s10-ring" cx="190" cy="154" rx="70" ry="15" fill="none" stroke="#f0c45a" stroke-width="2.6"/>
                <ellipse class="s10-ring" cx="190" cy="154" rx="46" ry="9" fill="none" stroke="#b52a23" stroke-width="2" style="animation-delay:0.2s"/>
                <!-- 朱雀展翅涅槃 -->
                <g transform="translate(190,104)"><g class="s10-phoenix">
                    <!-- 左翼 -->
                    <path d="M-4 -4 C-38 -36 -74 -34 -90 -10 C-66 -12 -46 2 -14 14 Z" fill="#b52a23" stroke="#f0c45a" stroke-width="1.5"/>
                    <path d="M-12 2 C-42 -14 -68 -8 -78 12 C-54 8 -34 14 -12 18 Z" fill="#e86f1c" opacity="0.88"/>
                    <!-- 右翼 -->
                    <path d="M4 -4 C38 -36 74 -34 90 -10 C66 -12 46 2 14 14 Z" fill="#b52a23" stroke="#f0c45a" stroke-width="1.5"/>
                    <path d="M12 2 C42 -14 68 -8 78 12 C54 8 34 14 12 18 Z" fill="#e86f1c" opacity="0.88"/>
                    <!-- 尾羽與鳥身 -->
                    <path d="M0 10 C-10 34 -22 48 -14 62 C-2 48 2 34 0 10 Z" fill="#f0c45a"/>
                    <path d="M0 10 C10 34 22 48 14 62 C2 48 -2 34 0 10 Z" fill="#b52a23"/>
                    <path d="M0 -30 C8 -16 10 0 0 18 C-10 0 -8 -16 0 -30 Z" fill="#fff3c4" stroke="#b52a23" stroke-width="1.4"/>
                    <circle cx="0" cy="-24" r="5" fill="#fff8de"/>
                </g></g>
                <!-- 八芒將星重燃 -->
                <g transform="translate(190,60)"><g class="s10-star">
                    <path d="M0 -28 L6 -9 L24 -14 L10 0 L24 14 L6 9 L0 28 L-6 9 L-24 14 L-10 0 L-24 -14 L-6 -9 Z"
                          fill="#fff6cf" stroke="#d9a438" stroke-width="1.6"/>
                    <circle r="7" fill="#b52a23"/>
                </g></g>
            </svg>`;

        case 11: // 離間之計：流言暗霧、裂紋雷殛、同盟玉符寸斷
            return `
            <svg class="strat-scene-svg s11-scene" viewBox="0 0 380 185" aria-hidden="true">
                <defs>
                    <radialGradient id="s11Bg" cx="50%" cy="50%" r="55%">
                        <stop offset="0%" stop-color="#6b3654" stop-opacity="0.45"/>
                        <stop offset="100%" stop-color="#1b0e16" stop-opacity="0.5"/>
                    </radialGradient>
                </defs>
                <rect width="380" height="185" fill="url(#s11Bg)"/>
                <!-- 兩側蜚語暗紫毒煙 -->
                <path class="s11-whisper-l" d="M-10 46 Q46 28 74 68 Q106 106 150 92 Q122 126 70 112 Q24 98 -10 120 Z" fill="#6b3654" opacity="0.58"/>
                <path class="s11-whisper-r" d="M390 132 Q334 148 306 108 Q274 72 230 92 Q258 58 310 74 Q356 88 390 66 Z" fill="#8f2448" opacity="0.55"/>
                <!-- 碎裂同盟虎符左半 -->
                <g class="s11-half-l">
                    <path d="M126 38 H192 L182 70 L198 94 L180 124 L192 148 H126 Q114 148 114 136 V50 Q114 38 126 38 Z"
                          fill="#f2e6cf" stroke="#4a2039" stroke-width="3"/>
                    <rect x="124" y="48" width="54" height="90" fill="none" stroke="#b52a23" stroke-width="1.4" opacity="0.65"/>
                    <text x="150" y="106" text-anchor="middle" font-size="38" fill="#4a2039" font-family="'Ma Shan Zheng', 'Noto Serif TC', serif">同</text>
                </g>
                <!-- 碎裂同盟虎符右半 -->
                <g class="s11-half-r">
                    <path d="M192 38 H254 Q266 38 266 50 V136 Q266 148 254 148 H192 L180 124 L198 94 L182 70 Z"
                          fill="#e7d6be" stroke="#8f1d18" stroke-width="3"/>
                    <rect x="202" y="48" width="54" height="90" fill="none" stroke="#b52a23" stroke-width="1.4" opacity="0.65"/>
                    <text x="230" y="106" text-anchor="middle" font-size="38" fill="#8f1d18" font-family="'Ma Shan Zheng', 'Noto Serif TC', serif">盟</text>
                </g>
                <!-- 猩紅撕裂閃電 -->
                <path class="s11-crack" d="M194 12 L184 44 L196 68 L178 96 L198 122 L184 152 L192 174"
                      fill="none" stroke="#ff6b6b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
                <path class="s11-crack" d="M194 12 L184 44 L196 68 L178 96 L198 122 L184 152 L192 174"
                      fill="none" stroke="#fff7eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <!-- 飛散碎玉 -->
                <polygon class="s11-shard-l" points="184,78 170,68 176,86" fill="#f2e6cf" stroke="#4a2039" stroke-width="1"/>
                <polygon class="s11-shard-r" points="198,108 214,98 206,118" fill="#e7d6be" stroke="#8f1d18" stroke-width="1"/>
                <polygon class="s11-shard-l" points="182,126 164,136 178,140" fill="#b52a23"/>
            </svg>`;

        default:
            return `
            <svg class="strat-scene-svg" viewBox="0 0 380 185" aria-hidden="true">
                <circle cx="190" cy="92" r="56" fill="rgba(184,134,43,0.18)" stroke="#b8862b" stroke-width="2.5" stroke-dasharray="10 6"/>
                <circle cx="190" cy="92" r="24" fill="#b52a23" opacity="0.82"/>
            </svg>`;
    }
}

/**
 * 搭配全螢幕卷軸演出，在棋盤格子與主公卡片觸發局部連動特效
 */
function spawnBoardStratagemFX(itemId, playerObj, opts = {}) {
    if (opts.isPreview) return;
    const id = Number(itemId);

    const pulseClass = (el, cls, ms) => {
        if (!el) return;
        el.classList.remove(cls);
        void el.offsetWidth;
        el.classList.add(cls);
        setTimeout(() => el.classList.remove(cls), ms);
    };

    const spawnCellOverlay = (cellId, className, html, ms) => {
        if (cellId == null || cellId < 0) return;
        const cell = document.getElementById(`cell-${cellId}`);
        if (!cell) return;
        const fx = document.createElement('div');
        fx.className = className;
        fx.innerHTML = html;
        cell.appendChild(fx);
        setTimeout(() => fx.remove(), ms);
    };

    const casterCellId = (opts.cellId != null && opts.cellId >= 0)
        ? opts.cellId
        : (playerObj && typeof playerObj.position === 'number' ? playerObj.position : -1);

    if (id === 1 && casterCellId >= 0) {
        spawnInkRippleAtCell(casterCellId, '#1d5c63');
        setTimeout(() => spawnInkRippleAtCell(casterCellId, '#2d6a4f'), 260);
    } else if (id === 2 && casterCellId >= 0) {
        pulseClass(document.getElementById(`cell-${casterCellId}`), 'cell-strat-zen', 1500);
    } else if (id === 3) {
        if (opts.fromCellId != null && opts.fromCellId >= 0) {
            spawnCellOverlay(
                opts.fromCellId,
                'board-vortex-fx is-vanish',
                `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="22" fill="none" stroke="#244c7a" stroke-width="3.5" stroke-dasharray="10 6"/><circle cx="32" cy="32" r="10" fill="rgba(36,76,122,0.5)"/></svg>`,
                900
            );
        }
        if (opts.cellId != null && opts.cellId >= 0) {
            setTimeout(() => {
                spawnCellOverlay(
                    opts.cellId,
                    'board-vortex-fx is-arrive',
                    `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="none" stroke="#c89b3c" stroke-width="4" stroke-dasharray="12 6"/><circle cx="32" cy="32" r="12" fill="rgba(240,196,90,0.45)"/></svg>`,
                    1100
                );
            }, 220);
        }
    } else if (id === 4 && !opts.blocked && opts.targetPlayerId) {
        pulseClass(document.getElementById(`p${opts.targetPlayerId}-card`), 'card-hit-arrows', 1300);
    } else if (id === 5 && casterCellId >= 0) {
        pulseClass(document.getElementById(`cell-${casterCellId}`), 'cell-strat-spear', 1500);
    } else if (id === 6) {
        const pid = opts.targetPlayerId || (playerObj && playerObj.id);
        if (pid) pulseClass(document.getElementById(`p${pid}-card`), 'card-shield-guard', 1500);
        if (opts.cellId != null && opts.cellId >= 0) {
            pulseClass(document.getElementById(`cell-${opts.cellId}`), 'cell-strat-shield', 1400);
        }
    } else if (id === 8 && !opts.blocked && opts.cellId != null && opts.cellId >= 0) {
        spawnCellOverlay(
            opts.cellId,
            'board-arson-flames',
            `<svg viewBox="0 0 80 80" preserveAspectRatio="xMidYMax slice">
                <path class="s8-flame-outer" d="M8 80 C6 50 22 36 28 16 C36 36 42 28 46 8 C54 32 62 38 66 20 C76 42 78 62 72 80 Z" fill="rgba(181,42,35,0.88)"/>
                <path class="s8-flame-mid" d="M18 80 C18 58 28 44 36 28 C44 48 52 44 58 30 C64 50 66 64 62 80 Z" fill="rgba(232,111,28,0.92)"/>
                <path class="s8-flame-core" d="M28 80 C30 64 38 54 44 44 C50 56 54 66 52 80 Z" fill="rgba(255,214,102,0.95)"/>
            </svg>`,
            1850
        );
    } else if (id === 9 && typeof GAME_STATE !== 'undefined' && GAME_STATE.activePlayers) {
        GAME_STATE.activePlayers.forEach(pid => {
            if (GAME_STATE.players[pid] && !GAME_STATE.players[pid].isBankrupt) {
                pulseClass(document.getElementById(`p${pid}-card`), 'card-wealth-equalize', 1400);
            }
        });
    } else if (id === 11 && typeof GAME_STATE !== 'undefined' && GAME_STATE.activePlayers) {
        GAME_STATE.activePlayers.forEach(pid => {
            if (GAME_STATE.players[pid] && !GAME_STATE.players[pid].isBankrupt) {
                pulseClass(document.getElementById(`p${pid}-card`), 'card-discord-pulse', 1400);
            }
        });
    }
}

/**
 * 渲染橫幅水墨卷軸展開演出（11 種計謀皆具專屬畫卷、題詞與印章）
 */
function renderStratagemCutIn(itemObj, playerObj, opts = {}) {
    if (!document || !document.body) return;

    const id = Number(itemObj && itemObj.id ? itemObj.id : 0);
    const theme = STRATAGEM_THEMES[id] || {
        id,
        name: (itemObj && itemObj.name) || '錦囊妙計',
        seal: '奇謀',
        motto: '運籌帷幄・決勝千里',
        accent: '#b52a23',
        accentSoft: '#c89b3c',
        ink: '#241c14',
        bannerGrad: 'linear-gradient(135deg, rgba(181,42,35,0.16), rgba(200,155,60,0.1))'
    };

    const itemName = (itemObj && itemObj.name) || theme.name;
    const vis = (playerObj && playerObj.id && FACTION_VISUALS[playerObj.id]) ? FACTION_VISUALS[playerObj.id] : null;
    const casterName = (playerObj && playerObj.name) || (vis ? vis.name : '主公');
    const casterColor = vis ? vis.color : theme.accent;

    // 同步音效：在卷軸真正展開時發聲（與動畫佇列完全對齊）
    if (window.SoundFX && !opts.skipSound) {
        if (id === 6 && typeof window.SoundFX.playShieldBlock === 'function') {
            window.SoundFX.playShieldBlock();
        } else if (typeof window.SoundFX.playItemUse === 'function') {
            window.SoundFX.playItemUse(id);
        }
    }

    // 演武預覽模式下替換前一張預覽卷軸，避免疊圖
    if (opts.replaceExisting) {
        document.querySelectorAll('.stratagem-cutin-overlay').forEach(el => el.remove());
    }

    // 若有指定武將（迴光返照、起死回生），加上圓形畫像徽章
    let officerCameoHtml = '';
    if (opts.officerId != null && typeof getOfficer === 'function' && typeof getOfficerAvatarHTML === 'function') {
        const o = getOfficer(opts.officerId);
        if (o) {
            officerCameoHtml = `
            <div class="strat-officer-cameo">
                ${getOfficerAvatarHTML(o, 'md', false)}
                <span class="strat-officer-cameo-name">${escapeStratHtml(o.name)}</span>
            </div>`;
        }
    }

    const casterPortraitHtml = vis
        ? `<img src="${vis.portrait}" alt="${escapeStratHtml(casterName)}" class="strat-caster-avatar" style="border-color:${casterColor};">`
        : '';
    const casterSealHtml = vis
        ? `<span class="strat-caster-seal" style="background:${casterColor};">${vis.seal}</span>`
        : '';

    const modeBadge = opts.isPreview
        ? '<span class="strat-mode-badge is-preview">演武預覽</span>'
        : (opts.isPassive ? '<span class="strat-mode-badge is-passive">被動發動</span>' : '<span class="strat-mode-badge">錦囊施放</span>');

    const subtitleHtml = opts.subtitle
        ? `<div class="strat-subtitle">${escapeStratHtml(opts.subtitle)}</div>`
        : '';

    const overlay = document.createElement('div');
    overlay.className = `stratagem-cutin-overlay strat-theme-${id || 0}`;
    overlay.style.setProperty('--strat-accent', theme.accent);
    overlay.style.setProperty('--strat-accent-soft', theme.accentSoft);
    overlay.style.setProperty('--strat-ink', theme.ink);
    overlay.style.setProperty('--strat-bg', theme.bannerGrad);

    overlay.innerHTML = `
        <div class="stratagem-scroll-stage">
            <div class="strat-roller strat-roller-left" aria-hidden="true"></div>
            <div class="strat-scroll-body">
                <div class="strat-caster-bar">
                    <div class="strat-caster-left">
                        ${casterPortraitHtml}
                        ${casterSealHtml}
                        <span class="strat-caster-name" style="color:${casterColor};">${escapeStratHtml(casterName)}</span>
                    </div>
                    ${modeBadge}
                </div>
                <div class="strat-art-wrap">
                    ${getStratagemSceneSVG(id)}
                    ${officerCameoHtml}
                </div>
                <div class="strat-footer">
                    <div class="strat-title-row">
                        <span class="strat-title">【${escapeStratHtml(itemName)}】</span>
                        <span class="strat-chop">${escapeStratHtml(theme.seal)}</span>
                    </div>
                    <div class="strat-motto">${escapeStratHtml(theme.motto)}</div>
                    ${subtitleHtml}
                </div>
            </div>
            <div class="strat-roller strat-roller-right" aria-hidden="true"></div>
        </div>
    `;

    document.body.appendChild(overlay);
    spawnBoardStratagemFX(id, playerObj, opts);

    setTimeout(() => {
        overlay.classList.add('is-leaving');
    }, 1320);
    setTimeout(() => {
        if (overlay.parentNode) overlay.remove();
    }, 1650);
}

/**
 * 供奇珍閣與錦囊背包使用的「演武預覽」入口
 */
function previewStratagemAnimation(itemId, playerId = null) {
    const id = Number(itemId);
    const itemObj = (typeof ITEMS_DATA !== 'undefined' && ITEMS_DATA[id])
        ? ITEMS_DATA[id]
        : { id, name: (STRATAGEM_THEMES[id] && STRATAGEM_THEMES[id].name) || '錦囊妙計' };
    const resolvedPid = playerId || (typeof GAME_STATE !== 'undefined' ? GAME_STATE.currentPlayer : 1) || 1;
    const playerObj = (typeof GAME_STATE !== 'undefined' && GAME_STATE.players && GAME_STATE.players[resolvedPid])
        ? GAME_STATE.players[resolvedPid]
        : { id: resolvedPid, name: (FACTION_VISUALS[resolvedPid] && FACTION_VISUALS[resolvedPid].name) || '劉備' };
    const theme = STRATAGEM_THEMES[id];

    renderStratagemCutIn(itemObj, playerObj, {
        isPreview: true,
        replaceExisting: true,
        subtitle: itemObj.desc || (theme ? theme.motto : '')
    });
}

window.FACTION_VISUALS = FACTION_VISUALS;
window.STRATAGEM_THEMES = STRATAGEM_THEMES;
window.renderInkBoardCells = renderInkBoardCells;
window.getItemIconSVG = getItemIconSVG;
window.getStratagemSceneSVG = getStratagemSceneSVG;
window.spawnBoardStratagemFX = spawnBoardStratagemFX;
window.renderStratagemCutIn = renderStratagemCutIn;
window.previewStratagemAnimation = previewStratagemAnimation;
window.renderInkDice = renderInkDice;
window.updateCenterStage = updateCenterStage;
window.showCenterToast = showCenterToast;
window.spawnInkRippleAtCell = spawnInkRippleAtCell;
window.animatePieceHop = animatePieceHop;
window.buildSiegeVersusHeader = buildSiegeVersusHeader;
window.initInkAtmosphere = initInkAtmosphere;
