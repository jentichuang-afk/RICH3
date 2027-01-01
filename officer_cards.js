/**
 * officer_cards.js - 全 105 名武將個人水墨頭像與收藏圖卡系統
 * - 49 位代表君主／名將使用高解析水墨原畫 (assets/lord_*.jpg, assets/officer_*.jpg)
 * - 其餘 56 位武將依史實身分、陣營、性別與六維專長，即時生成獨一無二的水墨肖像 SVG
 * - 提供「個人武將收藏圖卡 Modal」（含大頭像、六維能力雷達圖、故地徽章、特技、戰績與翻頁瀏覽）
 * - 提供「武將圖卡畫廊」檢視模式與陣營篩選
 */

(function () {
    const PAINTED_PORTRAITS = {
        // 蜀國 (11)
        100: 'assets/lord_1.jpg',      // 劉備
        101: 'assets/officer_101.jpg', // 關羽
        102: 'assets/officer_102.jpg', // 張飛
        103: 'assets/officer_103.jpg', // 趙雲
        104: 'assets/officer_104.jpg', // 馬超
        105: 'assets/officer_105.jpg', // 黃忠
        106: 'assets/officer_106.jpg', // 諸葛亮
        107: 'assets/officer_107.jpg', // 龐統
        109: 'assets/officer_109.jpg', // 魏延
        110: 'assets/officer_110.jpg', // 姜維
        115: 'assets/officer_115.jpg', // 黃月英
        // 魏國 (11)
        200: 'assets/lord_2.jpg',      // 曹操
        201: 'assets/officer_201.jpg', // 夏侯惇
        202: 'assets/officer_202.jpg', // 夏侯淵
        203: 'assets/officer_203.jpg', // 張遼
        206: 'assets/officer_206.jpg', // 司馬懿
        207: 'assets/officer_207.jpg', // 郭嘉
        208: 'assets/officer_208.jpg', // 荀彧
        211: 'assets/officer_211.jpg', // 許褚
        212: 'assets/officer_212.jpg', // 典韋
        215: 'assets/officer_215.jpg', // 甄姬
        219: 'assets/officer_219.jpg', // 王異
        // 吳國 (11)
        300: 'assets/lord_3.jpg',      // 孫權
        301: 'assets/officer_301.jpg', // 周瑜
        302: 'assets/officer_302.jpg', // 魯肅
        303: 'assets/officer_303.jpg', // 呂蒙
        304: 'assets/officer_304.jpg', // 陸遜
        305: 'assets/officer_305.jpg', // 甘寧
        306: 'assets/officer_306.jpg', // 太史慈
        311: 'assets/officer_311.jpg', // 大喬
        315: 'assets/officer_315.jpg', // 小喬
        316: 'assets/officer_316.jpg', // 孫尚香
        320: 'assets/officer_320.jpg', // 孫策
        // 群雄 (7)
        400: 'assets/lord_4.jpg',      // 董卓
        401: 'assets/officer_401.jpg', // 呂布
        402: 'assets/officer_402.jpg', // 貂蟬
        403: 'assets/officer_403.jpg', // 袁紹
        408: 'assets/officer_408.jpg', // 張角
        416: 'assets/officer_416.jpg', // 蔡文姬
        418: 'assets/officer_418.jpg', // 呂玲綺
        // 戰國 (9)
        500: 'assets/lord_5.jpg',      // 織田信長
        501: 'assets/officer_501.jpg', // 豐臣秀吉
        502: 'assets/officer_502.jpg', // 德川家康
        503: 'assets/officer_503.jpg', // 武田信玄
        504: 'assets/officer_504.jpg', // 上杉謙信
        505: 'assets/officer_505.jpg', // 伊達政宗
        506: 'assets/officer_506.jpg', // 真田幸村
        509: 'assets/officer_509.jpg', // 本多忠勝
        520: 'assets/officer_520.jpg'  // お市
    };

    const FACTION_PALETTE = {
        1: { name: '蜀國', clan: '蜀漢', seal: '蜀', color: '#2d6a4f', mid: '#458a6a', light: '#d8e8df' },
        2: { name: '魏國', clan: '曹魏', seal: '魏', color: '#244c7a', mid: '#3b6ca1', light: '#d8e3ef' },
        3: { name: '吳國', clan: '東吳', seal: '吳', color: '#a62c2b', mid: '#c84b49', light: '#f1dada' },
        4: { name: '群雄', clan: '群雄', seal: '群', color: '#6b3654', mid: '#8e4e72', light: '#e8dae2' },
        5: { name: '戰國', clan: '戰國', seal: '織', color: '#b86b1b', mid: '#d48938', light: '#f2e3cf' }
    };

    // 史實外觀特徵覆寫表（冠冕、兵器、鬍鬚、稱號）
    const HISTORICAL_TRAITS = {
        102: { title: '萬人敵・燕人', role: 'fierce', hat: 'band', beard: 'wild', weapon: 'spear', skin: '#d8b292' }, // 張飛
        104: { title: '錦馬超・神威', role: 'general', hat: 'plume', beard: 'none', weapon: 'spear', skin: '#f0d8be' }, // 馬超
        105: { title: '老當益壯・神射', role: 'elder_gen', hat: 'helm', beard: 'white', weapon: 'bow', skin: '#e6c8a8' }, // 黃忠
        107: { title: '鳳雛先生', role: 'strategist', hat: 'lunjin', beard: 'short', weapon: 'fan', skin: '#e3c4a4' }, // 龐統
        110: { title: '天水麒麟兒', role: 'general', hat: 'crown_gen', beard: 'none', weapon: 'spear', skin: '#eed6bc' }, // 姜維
        115: { title: '臥龍奇才', role: 'lady_wise', hat: 'hairpin', beard: 'none', weapon: 'fan', skin: '#f4dfd0' }, // 黃月英
        201: { title: '獨目蒼狼', role: 'fierce', hat: 'helm', beard: 'full', weapon: 'blade', eyepatch: true }, // 夏侯惇
        203: { title: '威震逍遙津', role: 'general', hat: 'helm', beard: 'neat', weapon: 'halberd' }, // 張遼
        206: { title: '塚虎・大都督', role: 'strategist', hat: 'official', beard: 'neat', weapon: 'scroll' }, // 司馬懿
        207: { title: '鬼才軍師', role: 'strategist', hat: 'lunjin', beard: 'none', weapon: 'scroll', skin: '#f2decb' }, // 郭嘉
        211: { title: '虎痴大將', role: 'fierce', hat: 'band', beard: 'wild', weapon: 'blade' }, // 許褚
        212: { title: '古之惡來', role: 'fierce', hat: 'band', beard: 'wild', weapon: 'halberd' }, // 典韋
        215: { title: '洛水神女', role: 'lady', hat: 'phoenix', beard: 'none', weapon: 'ribbon', skin: '#f7e5d8' }, // 甄姬
        219: { title: '貞烈女將', role: 'lady_war', hat: 'band', beard: 'none', weapon: 'blade', skin: '#f2dac8' }, // 王異
        301: { title: '美周郎・大都督', role: 'handsome', hat: 'crown_gen', beard: 'none', weapon: 'sword', skin: '#f3dec9' }, // 周瑜
        302: { title: '江東宏略', role: 'minister', hat: 'official', beard: 'full', weapon: 'scroll' }, // 魯肅
        303: { title: '白衣渡江', role: 'general', hat: 'helm', beard: 'neat', weapon: 'blade' }, // 呂蒙
        304: { title: '火燒連營・書生將', role: 'handsome', hat: 'lunjin', beard: 'none', weapon: 'sword', skin: '#f3dec9' }, // 陸遜
        305: { title: '錦帆遊俠', role: 'fierce', hat: 'band', beard: 'short', weapon: 'blade' }, // 甘寧
        311: { title: '江東國色', role: 'lady', hat: 'hairpin', beard: 'none', weapon: 'fan', skin: '#f7e5d8' }, // 大喬
        315: { title: '絕代雙嬌', role: 'lady', hat: 'hairpin', beard: 'none', weapon: 'ribbon', skin: '#f7e5d8' }, // 小喬
        316: { title: '弓腰梟姬', role: 'lady_war', hat: 'band', beard: 'none', weapon: 'bow', skin: '#f4dcc9' }, // 孫尚香
        320: { title: '江東小霸王', role: 'handsome', hat: 'plume', beard: 'none', weapon: 'spear', skin: '#f0d7be' }, // 孫策
        401: { title: '天下無雙・飛將', role: 'fierce', hat: 'lubu', beard: 'none', weapon: 'halberd', skin: '#efd5ba' }, // 呂布
        402: { title: '閉月羞花', role: 'lady', hat: 'phoenix', beard: 'none', weapon: 'ribbon', skin: '#f8e7db' }, // 貂蟬
        403: { title: '四世三公・名門', role: 'minister', hat: 'official', beard: 'full', weapon: 'sword' }, // 袁紹
        408: { title: '大賢良師・天公將軍', role: 'taoist', hat: 'yellow_turban', beard: 'long', weapon: 'staff' }, // 張角
        409: { title: '地公將軍', role: 'taoist', hat: 'yellow_turban', beard: 'short', weapon: 'staff' }, // 張寶
        410: { title: '人公將軍', role: 'taoist', hat: 'yellow_turban', beard: 'full', weapon: 'blade' }, // 張梁
        416: { title: '胡笳才女', role: 'lady_wise', hat: 'hairpin', beard: 'none', weapon: 'scroll', skin: '#f6e4d6' }, // 蔡文姬
        418: { title: '飛將戰姬', role: 'lady_war', hat: 'lubu', beard: 'none', weapon: 'halberd', skin: '#f3dbc9' }, // 呂玲綺
        501: { title: '天下人・太閣', role: 'samurai_lord', hat: 'kabuto_sun', beard: 'neat', weapon: 'fan' }, // 豐臣秀吉
        502: { title: '海道第一弓・大御所', role: 'samurai_lord', hat: 'kabuto_horn', beard: 'full', weapon: 'katana' }, // 德川家康
        503: { title: '甲斐之虎・風林火山', role: 'samurai_lord', hat: 'kabuto_shingen', beard: 'full', weapon: 'fan' }, // 武田信玄
        504: { title: '越後之龍・軍神', role: 'samurai', hat: 'monk_cowl', beard: 'none', weapon: 'katana' }, // 上杉謙信
        505: { title: '獨眼龍', role: 'samurai', hat: 'kabuto_moon', beard: 'short', weapon: 'katana', eyepatch: true }, // 伊達政宗
        506: { title: '日本第一兵', role: 'samurai', hat: 'kabuto_deer', beard: 'none', weapon: 'spear' }, // 真田幸村
        507: { title: '中國謀神', role: 'samurai_wise', hat: 'eboshi', beard: 'white', weapon: 'bow' }, // 毛利元就
        509: { title: '戰國最強・蜻蛉切', role: 'samurai', hat: 'kabuto_deer', beard: 'full', weapon: 'spear' }, // 本多忠勝
        520: { title: '戰國第一美女', role: 'lady_jp', hat: 'hairpin', beard: 'none', weapon: 'fan', skin: '#f8e8dc' } // お市
    };

    const portraitCache = new Map();

    function hashSeed(id) {
        let x = (id * 2654435761) >>> 0;
        x = ((x ^ (x >>> 16)) * 2246822519) >>> 0;
        return x;
    }

    function getOfficerProfile(o) {
        const isFemale = typeof FEMALE_OFFICER_IDS !== 'undefined' && FEMALE_OFFICER_IDS.includes(o.id);
        const isJapan = o.faction === 5;
        const seed = hashSeed(o.id);
        const s = o.stats;
        const ov = HISTORICAL_TRAITS[o.id] || {};

        // 依能力值決定職業氣質
        let role = ov.role;
        if (!role) {
            if (isFemale) {
                role = isJapan ? 'lady_jp' : (s[1] >= 60 ? 'lady_war' : (s[2] >= 80 ? 'lady_wise' : 'lady'));
            } else if (isJapan) {
                role = s[1] >= 75 ? 'samurai' : (s[2] >= 82 || s[4] >= 82 ? 'samurai_wise' : 'samurai_lord');
            } else {
                if (s[1] >= 90) role = 'fierce';
                else if (s[1] >= 75) role = 'general';
                else if (s[2] >= 85) role = 'strategist';
                else if (s[4] >= 82) role = 'minister';
                else role = 'general';
            }
        }

        // 稱號
        let title = ov.title;
        if (!title) {
            if (typeof OFFICER_SKILLS !== 'undefined' && OFFICER_SKILLS[o.id]) {
                title = `${OFFICER_SKILLS[o.id].name}・${FACTION_PALETTE[o.faction]?.clan || ''}`;
            } else if (role === 'fierce') title = '萬夫莫當・猛將';
            else if (role === 'general') title = '百戰沙場・良將';
            else if (role === 'strategist') title = '運籌帷幄・謀士';
            else if (role === 'minister') title = '經世濟民・名臣';
            else if (role === 'samurai') title = '戰國豪傑・武士';
            else if (role === 'samurai_wise') title = '戰國智囊・軍師';
            else if (role === 'samurai_lord') title = '亂世大名・英豪';
            else if (role.startsWith('lady')) title = '亂世紅顏・巾幗';
            else title = '群雄豪傑';
        }

        // 冠冕／髮型
        let hat = ov.hat;
        if (!hat) {
            if (isFemale) hat = (seed % 2 === 0) ? 'hairpin' : 'phoenix';
            else if (isJapan) {
                const jpHats = ['kabuto_horn', 'kabuto_moon', 'eboshi', 'topknot'];
                hat = role === 'samurai_wise' ? 'eboshi' : jpHats[seed % jpHats.length];
            } else if (role === 'strategist') hat = (seed % 2 === 0) ? 'lunjin' : 'official';
            else if (role === 'minister') hat = 'official';
            else if (role === 'fierce') hat = (seed % 2 === 0) ? 'helm' : 'band';
            else hat = ['helm', 'crown_gen', 'band'][seed % 3];
        }

        // 鬍鬚
        let beard = ov.beard;
        if (!beard) {
            if (isFemale) beard = 'none';
            else if (role === 'fierce') beard = ['full', 'wild', 'short'][seed % 3];
            else if (role === 'strategist' || role === 'minister') beard = ['neat', 'long', 'short'][seed % 3];
            else beard = ['none', 'short', 'neat', 'full'][seed % 4];
        }

        // 兵器／器物背景
        let weapon = ov.weapon;
        if (!weapon) {
            if (isFemale) weapon = s[1] >= 60 ? 'bow' : 'ribbon';
            else if (isJapan) weapon = s[1] >= 70 ? 'katana' : 'fan';
            else if (role === 'strategist') weapon = (seed % 2 === 0) ? 'fan' : 'scroll';
            else if (role === 'minister') weapon = 'scroll';
            else weapon = ['spear', 'blade', 'sword', 'halberd'][seed % 4];
        }

        const skinTones = ['#f2dcc4', '#ebd0b3', '#e5c4a3', '#f4dfd0'];
        const skin = ov.skin || (isFemale ? '#f6e4d6' : skinTones[seed % skinTones.length]);

        return { role, title, hat, beard, weapon, skin, isFemale, isJapan, eyepatch: !!ov.eyepatch, seed };
    }

    /**
     * 產生單一武將的專屬水墨人物肖像 SVG
     */
    function buildProceduralPortraitSVG(o) {
        if (portraitCache.has(o.id)) return portraitCache.get(o.id);

        const pal = FACTION_PALETTE[o.faction] || FACTION_PALETTE[1];
        const p = getOfficerProfile(o);
        const ink = '#1e1813';
        const inkSoft = '#3d342b';
        const hairCol = p.beard === 'white' ? '#c9c2b8' : '#221c17';
        const browTilt = p.role === 'fierce' ? 3 : (p.isFemale ? -1.5 : 1);

        // 背景兵器／器物水墨剪影
        let bgMotif = '';
        if (p.weapon === 'spear' || p.weapon === 'halberd') {
            bgMotif = `<line x1="88" y1="108" x2="104" y2="12" stroke="${inkSoft}" stroke-width="3" opacity="0.65"/>
                       <path d="M104 10 L98 28 L104 24 L110 28 Z" fill="${ink}" opacity="0.72"/>
                       ${p.weapon === 'halberd' ? `<path d="M102 22 Q115 24 108 38 Q103 31 101 27 Z" fill="${pal.color}" opacity="0.75"/>` : ''}`;
        } else if (p.weapon === 'blade' || p.weapon === 'katana' || p.weapon === 'sword') {
            bgMotif = `<path d="M90 105 L107 14 Q112 20 102 52 L94 105 Z" fill="${inkSoft}" opacity="0.62"/>
                       <line x1="85" y1="92" x2="99" y2="95" stroke="#b8862b" stroke-width="3"/>`;
        } else if (p.weapon === 'bow') {
            bgMotif = `<path d="M94 16 Q116 58 92 104" fill="none" stroke="${inkSoft}" stroke-width="3" opacity="0.68"/>
                       <line x1="94" y1="16" x2="92" y2="104" stroke="${inkSoft}" stroke-width="1" opacity="0.45"/>`;
        } else if (p.weapon === 'fan') {
            bgMotif = `<path d="M84 95 Q114 78 106 50 Q92 56 80 78 Z" fill="#f8f2e6" stroke="${inkSoft}" stroke-width="1.5" opacity="0.9"/>
                       <path d="M84 95 L102 60 M84 95 L96 56 M84 95 L105 68" stroke="${pal.color}" stroke-width="1" opacity="0.6"/>`;
        } else if (p.weapon === 'scroll') {
            bgMotif = `<rect x="86" y="58" width="22" height="44" rx="3" fill="#efe3ca" stroke="${inkSoft}" stroke-width="1.6" opacity="0.85"/>
                       <line x1="83" y1="60" x2="111" y2="60" stroke="#7d4409" stroke-width="3.5" stroke-linecap="round"/>
                       <line x1="83" y1="100" x2="111" y2="100" stroke="#7d4409" stroke-width="3.5" stroke-linecap="round"/>`;
        } else if (p.weapon === 'staff') {
            bgMotif = `<line x1="96" y1="18" x2="92" y2="110" stroke="#6d4c2f" stroke-width="3.5"/>
                       <circle cx="96" cy="20" r="8" fill="none" stroke="#c9973b" stroke-width="2.2"/>`;
        } else if (p.weapon === 'ribbon') {
            bgMotif = `<path d="M12 94 Q28 60 18 32 Q32 22 44 46" fill="none" stroke="${pal.color}" stroke-width="6" opacity="0.28" stroke-linecap="round"/>
                       <path d="M108 92 Q90 62 104 34" fill="none" stroke="${pal.color}" stroke-width="5" opacity="0.25" stroke-linecap="round"/>`;
        }

        // 頭冠／兜鍪／髮髻
        let headwear = '';
        if (p.hat === 'lubu') {
            headwear = `<path d="M40 34 Q60 16 80 34 L76 42 L44 42 Z" fill="#c9973b" stroke="${ink}" stroke-width="1.8"/>
                        <path d="M52 24 Q22 4 10 20" fill="none" stroke="${pal.color}" stroke-width="3.2" stroke-linecap="round"/>
                        <path d="M68 24 Q98 4 110 20" fill="none" stroke="${pal.color}" stroke-width="3.2" stroke-linecap="round"/>`;
        } else if (p.hat === 'helm') {
            headwear = `<path d="M36 46 Q36 16 60 14 Q84 16 84 46 L78 44 Q60 36 42 44 Z" fill="#46413b" stroke="${ink}" stroke-width="2"/>
                        <path d="M56 14 L60 5 L64 14 Z" fill="${pal.color}"/>
                        <path d="M38 42 Q60 34 82 42" fill="none" stroke="#c9973b" stroke-width="2.2"/>`;
        } else if (p.hat === 'plume') {
            headwear = `<path d="M38 44 Q40 18 60 16 Q80 18 82 44 Z" fill="#615a52" stroke="${ink}" stroke-width="1.8"/>
                        <path d="M60 16 Q74 4 86 14 Q74 14 62 22 Z" fill="${pal.color}"/>
                        <circle cx="60" cy="24" r="3.5" fill="#c9973b"/>`;
        } else if (p.hat === 'crown_gen') {
            headwear = `<path d="M46 28 L49 14 L71 14 L74 28 Z" fill="#2c251f" stroke="${ink}" stroke-width="1.6"/>
                        <rect x="44" y="27" width="32" height="5" rx="2" fill="#c9973b" stroke="${ink}" stroke-width="1.2"/>
                        <line x1="38" y1="22" x2="82" y2="22" stroke="#c9973b" stroke-width="2" stroke-linecap="round"/>`;
        } else if (p.hat === 'lunjin') {
            headwear = `<path d="M39 40 Q38 14 60 14 Q82 14 81 40 Q60 34 39 40 Z" fill="#2d2823" stroke="${ink}" stroke-width="1.8"/>
                        <path d="M42 35 Q60 28 78 35" fill="none" stroke="${pal.mid}" stroke-width="2.5"/>`;
        } else if (p.hat === 'official') {
            headwear = `<rect x="45" y="13" width="30" height="20" rx="4" fill="#26211c" stroke="${ink}" stroke-width="1.8"/>
                        <rect x="41" y="28" width="38" height="6" rx="2" fill="#c9973b" stroke="${ink}" stroke-width="1.3"/>
                        <line x1="30" y1="22" x2="90" y2="22" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`;
        } else if (p.hat === 'yellow_turban') {
            headwear = `<path d="M36 42 Q38 18 60 18 Q82 18 84 42 Q60 36 36 42 Z" fill="#d4a024" stroke="${ink}" stroke-width="1.8"/>
                        <path d="M40 34 Q60 28 80 34" fill="none" stroke="#8c5a10" stroke-width="2"/>`;
        } else if (p.hat === 'band') {
            headwear = `<path d="M44 26 Q60 14 76 26 Z" fill="${hairCol}"/>
                        <path d="M39 38 Q60 32 81 38 L81 44 Q60 38 39 44 Z" fill="${pal.color}" stroke="${ink}" stroke-width="1.3"/>
                        <circle cx="60" cy="39" r="3" fill="#e6c87a"/>`;
        } else if (p.hat === 'hairpin' || p.hat === 'phoenix') {
            headwear = `<ellipse cx="60" cy="24" rx="16" ry="12" fill="${hairCol}"/>
                        <path d="M36 56 Q34 26 60 24 Q86 26 84 56" fill="none" stroke="${hairCol}" stroke-width="9" stroke-linecap="round"/>
                        <line x1="36" y1="22" x2="84" y2="22" stroke="#c9973b" stroke-width="2.4" stroke-linecap="round"/>
                        <circle cx="60" cy="20" r="4.5" fill="${p.hat === 'phoenix' ? '#c9973b' : pal.color}" stroke="${ink}" stroke-width="1"/>
                        <circle cx="38" cy="26" r="2.5" fill="#b52a23"/><circle cx="82" cy="26" r="2.5" fill="#b52a23"/>`;
        } else if (p.hat === 'monk_cowl') {
            headwear = `<path d="M32 68 Q32 16 60 14 Q88 16 88 68 L78 68 Q78 36 60 34 Q42 36 42 68 Z" fill="#f3ede0" stroke="${ink}" stroke-width="1.8"/>`;
        } else if (p.hat && p.hat.startsWith('kabuto')) {
            let crest = `<path d="M42 26 Q60 34 78 26 Q60 14 42 26 Z" fill="#c9973b"/>`;
            if (p.hat === 'kabuto_moon') crest = `<path d="M42 18 Q62 34 86 12 Q64 26 42 18 Z" fill="#e0b548" stroke="${ink}" stroke-width="1"/>`;
            else if (p.hat === 'kabuto_deer') crest = `<path d="M48 26 L36 8 M42 16 L32 14 M72 26 L84 8 M78 16 L88 14" stroke="#c9973b" stroke-width="3" stroke-linecap="round"/>`;
            else if (p.hat === 'kabuto_shingen') crest = `<path d="M30 48 Q26 16 60 14 Q94 16 90 48" fill="none" stroke="#e5dfd3" stroke-width="7" stroke-linecap="round"/>
                                                           <path d="M46 22 Q60 10 74 22" fill="none" stroke="#c9973b" stroke-width="3"/>`;
            else if (p.hat === 'kabuto_sun') crest = `<circle cx="60" cy="18" r="8" fill="#d9a432" stroke="${ink}" stroke-width="1.2"/>`;
            headwear = `<path d="M34 46 Q36 18 60 16 Q84 18 86 46 L79 44 Q60 36 41 44 Z" fill="#292420" stroke="${ink}" stroke-width="1.8"/>
                        ${crest}`;
        } else if (p.hat === 'eboshi') {
            headwear = `<path d="M45 36 Q46 12 64 10 Q74 14 75 36 Z" fill="#24201c" stroke="${ink}" stroke-width="1.8"/>`;
        } else {
            headwear = `<path d="M40 42 Q42 20 60 20 Q78 20 80 42 Z" fill="${hairCol}"/>
                        <ellipse cx="60" cy="18" rx="7" ry="6" fill="${hairCol}"/>`;
        }

        // 鬍鬚
        let beardSvg = '';
        if (p.beard === 'wild') {
            beardSvg = `<path d="M42 62 Q40 82 60 88 Q80 82 78 62 Q70 72 60 72 Q50 72 42 62 Z" fill="${hairCol}"/>`;
        } else if (p.beard === 'full') {
            beardSvg = `<path d="M45 64 Q46 80 60 84 Q74 80 75 64 Q67 71 60 71 Q53 71 45 64 Z" fill="${hairCol}"/>`;
        } else if (p.beard === 'long' || p.beard === 'white') {
            beardSvg = `<path d="M48 66 Q52 90 60 96 Q68 90 72 66 Q65 72 60 72 Q55 72 48 66 Z" fill="${hairCol}"/>`;
        } else if (p.beard === 'neat') {
            beardSvg = `<path d="M51 67 Q60 70 69 67" fill="none" stroke="${hairCol}" stroke-width="2.2" stroke-linecap="round"/>
                        <path d="M54 73 Q60 84 66 73 Z" fill="${hairCol}"/>`;
        } else if (p.beard === 'short') {
            beardSvg = `<path d="M52 67 Q60 69 68 67 M56 75 Q60 79 64 75" fill="none" stroke="${hairCol}" stroke-width="2" stroke-linecap="round"/>`;
        }

        // 眼罩（夏侯惇／伊達政宗）
        const eyepatchSvg = p.eyepatch
            ? `<line x1="42" y1="44" x2="77" y2="54" stroke="${ink}" stroke-width="2"/>
               <ellipse cx="69" cy="52" rx="6" ry="4.5" fill="${ink}"/>`
            : '';

        // 紅顏唇色與花鈿
        const faceDetail = p.isFemale
            ? `<path d="M56 67 Q60 70 64 67 Q60 65.5 56 67 Z" fill="#b52a23"/>
               <circle cx="60" cy="44" r="1.6" fill="#b52a23" opacity="0.8"/>`
            : `<path d="M54 67 Q60 69 66 67" fill="none" stroke="#6e4b3a" stroke-width="1.8" stroke-linecap="round"/>`;

        // 胸甲／朝服／羽織
        const isArmored = ['fierce', 'general', 'elder_gen', 'lady_war', 'samurai', 'samurai_lord'].includes(p.role);
        const bodySvg = isArmored
            ? `<path d="M16 118 Q22 82 46 76 L74 76 Q98 82 104 118 Z" fill="#3a352f" stroke="${ink}" stroke-width="2"/>
               <path d="M24 118 Q30 90 48 82 L60 98 L72 82 Q90 90 96 118 Z" fill="${pal.color}" opacity="0.88"/>
               <path d="M44 77 L60 95 L76 77" fill="none" stroke="#c9973b" stroke-width="2.5"/>
               <path d="M22 92 L38 88 M82 88 L98 92" stroke="#c9973b" stroke-width="2" opacity="0.7"/>`
            : `<path d="M16 118 Q24 82 46 76 L74 76 Q96 82 104 118 Z" fill="${p.isFemale ? pal.light : '#efe6d5'}" stroke="${ink}" stroke-width="2"/>
               <path d="M44 76 L64 118 L76 118 L54 76 Z" fill="${pal.color}" opacity="0.9"/>
               <path d="M74 76 L56 106" stroke="${pal.mid}" stroke-width="5" stroke-linecap="round"/>`;

        const svg = `<svg viewBox="0 0 120 120" class="officer-portrait-svg" aria-label="${o.name}">
            <defs>
                <radialGradient id="bg-${o.id}" cx="50%" cy="42%" r="60%">
                    <stop offset="0%" stop-color="#faf3e4"/>
                    <stop offset="100%" stop-color="#e5d7be"/>
                </radialGradient>
            </defs>
            <rect width="120" height="120" fill="url(#bg-${o.id})"/>
            <!-- 勢力水墨暈染背景 -->
            <circle cx="${35 + (p.seed % 45)}" cy="${36 + (p.seed % 26)}" r="34" fill="${pal.color}" opacity="0.14"/>
            <path d="M0 104 Q32 76 62 92 Q92 72 120 102 L120 120 L0 120 Z" fill="${ink}" opacity="0.06"/>
            ${bgMotif}
            ${bodySvg}
            <!-- 頸部與面龐 -->
            <rect x="52" y="68" width="16" height="14" rx="4" fill="${p.skin}"/>
            <path d="M41 44 Q41 73 60 76 Q79 73 79 44 Q79 28 60 28 Q41 28 41 44 Z" fill="${p.skin}" stroke="${ink}" stroke-width="1.8"/>
            <!-- 眉眼鼻唇 -->
            <path d="M46 ${47 - browTilt} Q51 ${44 - browTilt} 56 ${47 + browTilt * 0.5}" fill="none" stroke="${ink}" stroke-width="${p.isFemale ? 1.5 : 2.2}" stroke-linecap="round"/>
            <path d="M64 ${47 + browTilt * 0.5} Q69 ${44 - browTilt} 74 ${47 - browTilt}" fill="none" stroke="${ink}" stroke-width="${p.isFemale ? 1.5 : 2.2}" stroke-linecap="round"/>
            <ellipse cx="51" cy="52" rx="2.3" ry="${p.isFemale ? 2 : 1.7}" fill="${ink}"/>
            <ellipse cx="69" cy="52" rx="2.3" ry="${p.isFemale ? 2 : 1.7}" fill="${ink}"/>
            <path d="M60 52 L58.5 60 L61.5 60.5" fill="none" stroke="#8a6c55" stroke-width="1.3" stroke-linecap="round"/>
            ${eyepatchSvg}
            ${faceDetail}
            ${beardSvg}
            ${headwear}
        </svg>`;

        portraitCache.set(o.id, svg);
        return svg;
    }

    /**
     * 取得任何武將的個人頭像 HTML（自動選擇水墨原畫或專屬水墨肖像 SVG）
     * @param {number|Object} officerOrId
     * @param {string} sizeClass - 'sm' (32px) | 'md' (46px) | 'lg' (124px)
     * @param {boolean} clickable - 點擊是否直接開啟該武將個人圖卡
     */
    function getOfficerAvatarHTML(officerOrId, sizeClass = 'sm', clickable = true) {
        const o = (typeof officerOrId === 'object') ? officerOrId : (typeof getOfficer === 'function' ? getOfficer(officerOrId) : null);
        if (!o) return '';
        const pal = FACTION_PALETTE[o.faction] || FACTION_PALETTE[1];
        const statusClass = o.isDead ? ' is-dead' : ((o.injuryRate || 0) > 0 ? ' is-wounded' : '');
        const imgSrc = PAINTED_PORTRAITS[o.id];
        const mediaHtml = imgSrc
            ? `<img src="${imgSrc}" alt="${o.name}" class="officer-portrait-img" loading="lazy" decoding="async">`
            : buildProceduralPortraitSVG(o);
        const clickAttr = clickable ? ` onclick="event.stopPropagation(); openOfficerCardModal(${o.id});" title="點擊查看 ${o.name} 個人武將圖卡"` : '';

        return `<span class="officer-avatar-frame officer-avatar-${sizeClass}${statusClass}${clickable ? ' clickable-avatar' : ''}" style="border-color:${pal.color};"${clickAttr}>${mediaHtml}</span>`;
    }

    /**
     * 繪製六維能力水墨雷達圖 SVG（底層為基礎值、上層為目前有效值）
     */
    function buildRadarChartSVG(o, palColor) {
        const labels = ['武力', '智力', '統率', '政治', '魅力', '運氣'];
        const cx = 110, cy = 96, maxR = 64;
        const angles = [0, 1, 2, 3, 4, 5].map(i => (-Math.PI / 2) + i * (Math.PI / 3));

        const pt = (val, idx) => {
            const r = (Math.min(Math.max(val, 0), 110) / 110) * maxR;
            return [cx + r * Math.cos(angles[idx]), cy + r * Math.sin(angles[idx])];
        };

        const gridLevels = [0.33, 0.66, 1.0].map(ratio => {
            const pts = angles.map(a => `${(cx + maxR * ratio * Math.cos(a)).toFixed(1)},${(cy + maxR * ratio * Math.sin(a)).toFixed(1)}`).join(' ');
            return `<polygon points="${pts}" fill="none" stroke="rgba(45,36,26,0.18)" stroke-width="1"/>`;
        }).join('');

        const axes = angles.map(a =>
            `<line x1="${cx}" y1="${cy}" x2="${(cx + maxR * Math.cos(a)).toFixed(1)}" y2="${(cy + maxR * Math.sin(a)).toFixed(1)}" stroke="rgba(45,36,26,0.18)" stroke-width="1"/>`
        ).join('');

        const basePts = [1, 2, 3, 4, 5, 6].map((statIdx, i) => pt(o.baseStats ? o.baseStats[statIdx] : o.stats[statIdx], i).map(v => v.toFixed(1)).join(',')).join(' ');
        const effPts = [1, 2, 3, 4, 5, 6].map((statIdx, i) => {
            const val = typeof getEffectiveStat === 'function' ? getEffectiveStat(o, statIdx) : o.stats[statIdx];
            return pt(val, i).map(v => v.toFixed(1)).join(',');
        }).join(' ');

        const labelEls = labels.map((lb, i) => {
            const lx = cx + (maxR + 20) * Math.cos(angles[i]);
            const ly = cy + (maxR + 17) * Math.sin(angles[i]) + 4;
            const val = typeof getEffectiveStat === 'function' ? getEffectiveStat(o, i + 1) : o.stats[i + 1];
            return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#2c241b">${lb} ${val}</text>`;
        }).join('');

        return `
        <svg viewBox="0 0 220 192" class="officer-radar-svg" aria-label="六維能力雷達圖">
            ${gridLevels}
            ${axes}
            <polygon points="${basePts}" fill="rgba(168,123,40,0.16)" stroke="#a87b28" stroke-width="1.3" stroke-dasharray="3 2"/>
            <polygon points="${effPts}" fill="${palColor}" fill-opacity="0.28" stroke="${palColor}" stroke-width="2.2"/>
            ${labelEls}
        </svg>`;
    }

    /**
     * 取得武將目前所屬陣營與駐地
     */
    function getOfficerStatusInfo(o) {
        let ownerId = null;
        let locText = '在野流亡';
        if (typeof GAME_STATE !== 'undefined' && GAME_STATE.players) {
            for (let pid in GAME_STATE.players) {
                const p = GAME_STATE.players[pid];
                if (p && !p.isBankrupt && p.officers.includes(o.id)) {
                    ownerId = parseInt(pid, 10);
                    locText = `${p.name} 本隊（閒置）`;
                    break;
                }
            }
        }
        if (!ownerId && typeof MAP_DATA !== 'undefined') {
            for (let land of MAP_DATA) {
                if (land.owner && land.defenders && land.defenders.includes(o.id)) {
                    const p = GAME_STATE.players[land.owner];
                    if (p && !p.isBankrupt) {
                        ownerId = land.owner;
                        locText = `駐防・${land.name}`;
                        break;
                    }
                }
            }
        }
        const homeCityIds = (typeof getOfficerHomeCities === 'function')
            ? getOfficerHomeCities(o)
            : ((typeof OFFICER_HOME_CITY !== 'undefined' && OFFICER_HOME_CITY[o.id] !== undefined) ? [OFFICER_HOME_CITY[o.id]] : []);
        const innateCityId = (typeof OFFICER_HOME_CITY !== 'undefined') ? OFFICER_HOME_CITY[o.id] : undefined;
        let homeCityName = '無';
        if (homeCityIds.length > 0 && typeof MAP_DATA !== 'undefined') {
            const labels = homeCityIds.map(cid => {
                const hl = MAP_DATA.find(l => l.id === cid);
                if (!hl) return null;
                return cid === innateCityId ? hl.name : `${hl.name}★`;
            }).filter(Boolean);
            if (labels.length > 0) homeCityName = labels.join('、');
        }

        let garrisonProgressText = '';
        if (!o.isDead && o.garrisonCityId != null && typeof MAP_DATA !== 'undefined') {
            const alreadyHome = typeof hasHomeCity === 'function'
                ? hasHomeCity(o, o.garrisonCityId)
                : homeCityIds.includes(o.garrisonCityId);
            if (!alreadyHome) {
                const gl = MAP_DATA.find(l => l.id === o.garrisonCityId);
                if (gl) {
                    const reqTurns = typeof HOME_CITY_UNLOCK_TURNS !== 'undefined' ? HOME_CITY_UNLOCK_TURNS : 10;
                    const reqActions = typeof HOME_CITY_UNLOCK_ACTIONS !== 'undefined' ? HOME_CITY_UNLOCK_ACTIONS : 5;
                    const wins = o.garrisonDefenseWins || 0;
                    const tolls = o.garrisonTollCollections || 0;
                    const totalActions = wins + tolls;
                    garrisonProgressText = `連守${gl.name} ${o.garrisonStreakTurns || 0}/${reqTurns}回・守成 ${totalActions}/${reqActions} (勝${wins}/費${tolls})`;
                }
            }
        }
        return { ownerId, locText, homeCityName, garrisonProgressText };
    }

    function getOfficerRarity(o) {
        let total = 0;
        for (let i = 1; i <= 6; i++) total += (o.stats[i] || 0);
        const hasSkill = typeof OFFICER_SKILLS !== 'undefined' && !!OFFICER_SKILLS[o.id];
        const hasSuper = [1, 2, 3, 4, 5, 6].some(i => (o.stats[i] || 0) >= 95);
        if (total >= 480 || (hasSkill && hasSuper)) return { label: '無雙神將', cls: 'rarity-legend' };
        if (total >= 435 || hasSkill) return { label: '一代名將', cls: 'rarity-epic' };
        if (total >= 390) return { label: '中堅良將', cls: 'rarity-rare' };
        return { label: '帳下英傑', cls: 'rarity-common' };
    }

    // ------------------------------------------------------------
    // 個人武將收藏圖卡 Modal
    // ------------------------------------------------------------
    let cardContextIds = [];
    let currentCardIndex = 0;

    function openOfficerCardModal(officerId, contextIds = null) {
        if (typeof OFFICERS_DATA === 'undefined') return;
        const o = typeof getOfficer === 'function' ? getOfficer(officerId) : OFFICERS_DATA.find(x => x.id === officerId);
        if (!o) return;

        cardContextIds = (Array.isArray(contextIds) && contextIds.length > 0)
            ? contextIds
            : OFFICERS_DATA.map(x => x.id);
        currentCardIndex = Math.max(0, cardContextIds.indexOf(o.id));

        const modal = document.getElementById('officer-card-modal');
        const body = document.getElementById('officer-card-body');
        if (!modal || !body) return;

        renderOfficerCardContent(o, body);
        modal.classList.remove('hidden');
        if (window.SoundFX) window.SoundFX.playClick();
    }

    function renderOfficerCardContent(o, container) {
        const pal = FACTION_PALETTE[o.faction] || FACTION_PALETTE[1];
        const profile = getOfficerProfile(o);
        const status = getOfficerStatusInfo(o);
        const rarity = getOfficerRarity(o);

        let totalBase = 0, totalEff = 0;
        for (let i = 1; i <= 6; i++) {
            totalBase += o.stats[i];
            totalEff += (typeof getEffectiveStat === 'function' ? getEffectiveStat(o, i) : o.stats[i]);
        }

        const winRate = o.battleCount > 0 ? `${Math.round((o.winCount / o.battleCount) * 100)}%` : '—';
        const healthPct = o.isDead ? 0 : Math.max(0, 100 - (o.injuryRate || 0));

        let skillBlock = '';
        if (typeof OFFICER_SKILLS !== 'undefined' && OFFICER_SKILLS[o.id]) {
            const sk = OFFICER_SKILLS[o.id];
            skillBlock += `<div class="oc-skill-item"><span class="oc-skill-tag">專屬特技</span><strong>【${sk.name}】</strong>${sk.desc}</div>`;
        }
        if (typeof getSuperSkillDescription === 'function') {
            const ss = getSuperSkillDescription(o);
            if (ss) {
                skillBlock += `<div class="oc-skill-item"><span class="oc-skill-tag oc-super-tag">天賦覺醒</span><div>${ss}</div></div>`;
            }
        }
        if (Array.isArray(o.earnedHomeCities) && o.earnedHomeCities.length > 0 && typeof MAP_DATA !== 'undefined') {
            const earnedNames = o.earnedHomeCities
                .map(cid => {
                    const hl = MAP_DATA.find(l => l.id === cid);
                    return hl ? hl.name : null;
                })
                .filter(Boolean);
            if (earnedNames.length > 0) {
                skillBlock += `<div class="oc-skill-item"><span class="oc-skill-tag" style="background:#0e6b78;">鎮守故地</span><div>於 <strong>${earnedNames.join('、')}</strong> 戰鬥時個人全能力 +5%</div></div>`;
            }
        }
        if (!skillBlock) {
            skillBlock = `<div class="oc-skill-empty">尚無專屬特技（單項能力達 95 可覺醒隱藏天賦，或連續鎮守城池 10 回合且守勝或收費合計 5 次習得故地特技）</div>`;
        }

        const statNames = ['武力', '智力', '統率', '政治', '魅力', '運氣'];
        const statBarsHtml = statNames.map((nm, idx) => {
            const i = idx + 1;
            const cur = o.stats[i];
            const eff = typeof getEffectiveStat === 'function' ? getEffectiveStat(o, i) : cur;
            const pct = Math.min(100, Math.round((eff / 105) * 100));
            const bonus = cur > (o.baseStats ? o.baseStats[i] : cur) ? ` (+${cur - o.baseStats[i]})` : '';
            return `
            <div class="oc-stat-bar-row">
                <span class="oc-stat-name">${nm}</span>
                <div class="oc-stat-track"><div class="oc-stat-fill" style="width:${pct}%; background:${eff >= 95 ? '#b52a23' : pal.color};"></div></div>
                <span class="oc-stat-val">${eff}<small>${bonus}</small></span>
            </div>`;
        }).join('');

        container.innerHTML = `
        <div class="officer-collector-card ${rarity.cls}" style="--card-accent:${pal.color}; --card-soft:${pal.light};">
            <div class="oc-header">
                <div class="oc-header-left">
                    <span class="oc-seal" style="background:${pal.color};">${pal.seal}</span>
                    <div>
                        <div class="oc-name-row">
                            <h3 class="oc-name">${o.name}</h3>
                            <span class="oc-rarity-badge">${rarity.label}</span>
                        </div>
                        <div class="oc-title">${profile.title}</div>
                    </div>
                </div>
                <div class="oc-id-num">No.${o.id}</div>
            </div>

            <div class="oc-main-grid">
                <div class="oc-left-col">
                    <div class="oc-portrait-stage">
                        ${getOfficerAvatarHTML(o, 'lg', false)}
                        ${o.isDead ? `<div class="oc-dead-stamp">陣亡</div>` : ''}
                    </div>
                    <div class="oc-meta-pills">
                        <div class="oc-meta-pill">📍 ${status.locText}</div>
                        <div class="oc-meta-pill oc-home-pill">🏠 故地：${status.homeCityName} (+5%)</div>
                        ${status.garrisonProgressText ? `<div class="oc-meta-pill" style="color:#7c4d0e; background:rgba(168,123,40,0.12); border-color:rgba(168,123,40,0.35);">🛡️ ${status.garrisonProgressText}</div>` : ''}
                    </div>
                    <div class="oc-health-row">
                        <span>健康度 ${healthPct}%</span>
                        <span>累積傷 ${o.cumulativeInjury || 0}/500</span>
                    </div>
                    <div class="oc-health-bar"><div style="width:${healthPct}%; background:${healthPct > 50 ? '#2d6a4f' : '#b52a23'};"></div></div>
                    <div class="oc-record-row">
                        <span>總能力 <strong>${totalEff}</strong>${totalEff < totalBase ? `<small>/${totalBase}</small>` : ''}</span>
                        <span>戰績 <strong>${o.winCount || 0}勝/${o.battleCount || 0}戰</strong> (${winRate})</span>
                    </div>
                </div>

                <div class="oc-right-col">
                    ${buildRadarChartSVG(o, pal.color)}
                    <div class="oc-stat-bars">${statBarsHtml}</div>
                </div>
            </div>

            <div class="oc-skills-box">${skillBlock}</div>

            <div class="oc-footer-nav">
                <button type="button" class="btn secondary-btn oc-nav-btn" id="btn-oc-prev">◀ 上一位</button>
                <span class="oc-page-count">${currentCardIndex + 1} / ${cardContextIds.length}</span>
                <button type="button" class="btn secondary-btn oc-nav-btn" id="btn-oc-next">下一位 ▶</button>
                <button type="button" class="btn primary-btn oc-close-btn" id="btn-oc-close">收起圖卡</button>
            </div>
        </div>`;

        const prevBtn = document.getElementById('btn-oc-prev');
        const nextBtn = document.getElementById('btn-oc-next');
        const closeBtn = document.getElementById('btn-oc-close');
        if (prevBtn) prevBtn.onclick = () => navigateOfficerCard(-1);
        if (nextBtn) nextBtn.onclick = () => navigateOfficerCard(1);
        if (closeBtn) closeBtn.onclick = closeOfficerCardModal;
    }

    function navigateOfficerCard(delta) {
        if (!cardContextIds.length) return;
        currentCardIndex = (currentCardIndex + delta + cardContextIds.length) % cardContextIds.length;
        const nextId = cardContextIds[currentCardIndex];
        const o = typeof getOfficer === 'function' ? getOfficer(nextId) : null;
        const body = document.getElementById('officer-card-body');
        if (o && body) {
            renderOfficerCardContent(o, body);
            if (window.SoundFX) window.SoundFX.playClick();
        }
    }

    function closeOfficerCardModal() {
        const modal = document.getElementById('officer-card-modal');
        if (modal) modal.classList.add('hidden');
    }

    // ------------------------------------------------------------
    // 武將圖鑑「圖卡畫廊」模式 (105 張個人迷你圖卡牆)
    // ------------------------------------------------------------
    let currentGalleryFaction = 0; // 0 = 全部, 1..5 = 勢力

    function renderOfficerCardGallery(officersList) {
        const grid = document.getElementById('encyclopedia-gallery-grid');
        if (!grid) return;
        grid.innerHTML = '';

        const filtered = currentGalleryFaction === 0
            ? officersList
            : officersList.filter(o => o.faction === currentGalleryFaction);
        const contextIds = filtered.map(o => o.id);

        filtered.forEach(o => {
            const pal = FACTION_PALETTE[o.faction] || FACTION_PALETTE[1];
            const rarity = getOfficerRarity(o);
            const hasSkill = typeof OFFICER_SKILLS !== 'undefined' && OFFICER_SKILLS[o.id];
            let total = 0;
            for (let i = 1; i <= 6; i++) total += o.stats[i];

            const card = document.createElement('div');
            card.className = `mini-officer-card ${rarity.cls}${o.isDead ? ' is-dead' : ''}`;
            card.style.setProperty('--card-accent', pal.color);
            card.innerHTML = `
                <div class="moc-top">
                    <span class="moc-seal" style="background:${pal.color};">${pal.seal}</span>
                    <span class="moc-total">${total}</span>
                </div>
                <div class="moc-avatar-wrap">${getOfficerAvatarHTML(o, 'md', false)}</div>
                <div class="moc-name">${o.name}</div>
                <div class="moc-mini-stats">武${o.stats[1]} 智${o.stats[2]} 統${o.stats[3]}</div>
                <div class="moc-skill">${hasSkill ? `★${hasSkill.name}` : rarity.label}</div>
            `;
            card.onclick = () => openOfficerCardModal(o.id, contextIds);
            grid.appendChild(card);
        });
    }

    function setupEncyclopediaGalleryControls() {
        const btnGallery = document.getElementById('btn-encyc-view-gallery');
        const btnTable = document.getElementById('btn-encyc-view-table');
        const galleryWrap = document.getElementById('encyclopedia-gallery-wrap');
        const tableWrap = document.getElementById('encyclopedia-table-wrap');
        const filterBtns = document.querySelectorAll('.gallery-faction-btn');

        if (btnGallery && btnTable && !btnGallery.dataset.bound) {
            btnGallery.dataset.bound = '1';
            btnGallery.addEventListener('click', () => {
                btnGallery.classList.add('active-tab');
                btnTable.classList.remove('active-tab');
                if (galleryWrap) galleryWrap.classList.remove('hidden');
                if (tableWrap) tableWrap.classList.add('hidden');
                if (typeof OFFICERS_DATA !== 'undefined') renderOfficerCardGallery(OFFICERS_DATA);
            });
            btnTable.addEventListener('click', () => {
                btnTable.classList.add('active-tab');
                btnGallery.classList.remove('active-tab');
                if (galleryWrap) galleryWrap.classList.add('hidden');
                if (tableWrap) tableWrap.classList.remove('hidden');
            });
        }

        filterBtns.forEach(btn => {
            if (btn.dataset.bound) return;
            btn.dataset.bound = '1';
            btn.addEventListener('click', () => {
                filterBtns.forEach(b => b.classList.remove('active-filter'));
                btn.classList.add('active-filter');
                currentGalleryFaction = parseInt(btn.getAttribute('data-faction') || '0', 10);
                if (typeof OFFICERS_DATA !== 'undefined') renderOfficerCardGallery(OFFICERS_DATA);
            });
        });

        // 鍵盤左右鍵翻卡、ESC 關閉圖卡
        if (!window.__officerCardKeyBound) {
            window.__officerCardKeyBound = true;
            window.addEventListener('keydown', (e) => {
                const modal = document.getElementById('officer-card-modal');
                if (!modal || modal.classList.contains('hidden')) return;
                if (e.key === 'ArrowLeft') navigateOfficerCard(-1);
                else if (e.key === 'ArrowRight') navigateOfficerCard(1);
                else if (e.key === 'Escape') closeOfficerCardModal();
            });
        }
    }

    window.getOfficerAvatarHTML = getOfficerAvatarHTML;
    window.openOfficerCardModal = openOfficerCardModal;
    window.closeOfficerCardModal = closeOfficerCardModal;
    window.renderOfficerCardGallery = renderOfficerCardGallery;
    window.setupEncyclopediaGalleryControls = setupEncyclopediaGalleryControls;
})();
