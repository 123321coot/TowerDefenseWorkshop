// Shared by the harbor, tactical briefing and battle. Existing progression keys stay untouched.
export const captains = [
    { name: "白澜", role: "巡洋舰长", color: "#8edfff", order: "破晓齐射", seconds: 16,
      trait: "全队伤害提高 5%", effect: "齐射前方四敌，削去各自 32% 最大生命。对首领为 7%。" },
    { name: "琥珀", role: "轮机长", color: "#ffc474", order: "紧急抢修", seconds: 22,
      trait: "每波结束修复 2% 舰体", effect: "修复 10% 舰体，获得 8% 护盾，持续 6 秒。" },
    { name: "汐衡", role: "驭潮师", color: "#7de7cb", order: "逆潮结界", seconds: 18,
      trait: "敌军移速降低 6%", effect: "全场减速 65%，持续 5 秒，削去 14% 最大生命。首领效果减半。" },
    { name: "星璃", role: "占星领航员", color: "#ffacca", order: "星轨回溯", seconds: 21,
      trait: "每波开始获得 4 银币", effect: "获得 9 银币，全队大招冷却缩短 6 秒，追击最虚弱的两名敌人。" }
];

export const beasts = [
    { name: "金钳王蟹", color: "#ffab7d", tip: "前两次受击减伤 55%", counter: "用快速连击破甲，再施放大招。" },
    { name: "疾风鳐", color: "#70dffa", tip: "每隔 4 秒急速滑翔", counter: "冲刺时用减速拦截。" },
    { name: "桃心水母", color: "#ffacdc", tip: "每 4 秒治疗两名同伴", counter: "点选集火，阻止它治疗前排。" },
    { name: "鸣雷刺豚", color: "#ffdb70", tip: "半血后攻击与移速激增", counter: "留好爆发，尽快收掉残血。" },
    { name: "藏金海龟", color: "#9cea92", tip: "击败后额外掉落 10 银币", counter: "移动缓慢，优先清理其他威胁。" },
    { name: "深渊灯鲛", color: "#c1a2ff", tip: "每次攻击叠加 20% 伤害", counter: "越打越强，接近战舰前集火。" }
];

export const currents = [
    { name: "顺风航线", detail: "敌军移速 +15%   /   击杀额外获得 2 银币", hp: 1, speed: 1.15, bonus: 2, start: 0 },
    { name: "珊瑚暗流", detail: "敌军生命 +18%   /   开局多 30 银币", hp: 1.18, speed: 1, bonus: 0, start: 30 },
    { name: "极夜冻潮", detail: "敌军移速 −12%   /   敌军生命 +12%", hp: 1.12, speed: .88, bonus: 0, start: 0 }
];

export const relics = [
    { name: "赤焰旗", hint: "本局全队伤害提高 12%", tag: "强攻", color: "#ffac84", max: 5 },
    { name: "蓝冰罗盘", hint: "后续敌人的移动速度降低 9%", tag: "控场", color: "#7ecbff", max: 3 },
    { name: "星砂漏斗", hint: "舰长指令冷却缩短 15%，立即充能", tag: "指挥", color: "#ffb6dc", max: 3 },
    { name: "浮木船坞", hint: "修复 18% 舰体，之后每波修复 3%", tag: "修复", color: "#8ce6c2", max: 3 },
    { name: "航运契约", hint: "获得 12 银币，之后每次击杀多得 2 枚", tag: "补给", color: "#ffd286", max: 3 },
    { name: "沉银龙骨", hint: "舰体上限增加初始值的 18%，补足增量", tag: "坚守", color: "#81dada", max: 6 },
    { name: "猎首令", hint: "对首领造成的伤害提高 35%", tag: "破阵", color: "#eea7fb", max: 4 },
    { name: "急援物资", hint: "立刻获得 36 银币，修复 8% 舰体", tag: "应急", color: "#ffce70", max: Infinity },
    { name: "潮晶壁垒", hint: "每波开始获得 7% 舰体护盾，持续 14 秒", tag: "防御", color: "#8dcfff", max: 3 },
    { name: "共鸣号角", hint: "全队大招立即就绪，获得 20 银币", tag: "轮转", color: "#d1acff", max: Infinity },
    { name: "深海泉水", hint: "修复 35% 舰体，满血改得 30 银币", tag: "急救", color: "#a1e6b0", max: Infinity }
];

export function relicDraft(stacks: number[], roll = Math.random) {
    const pool = relics.map((_,i) => i).filter(i => stacks[i] < relics[i].max);
    const result: number[] = [];
    while (result.length < 3) result.push(pool.splice(Math.floor(roll() * pool.length), 1)[0]);
    return result;
}

export function todayIndex(date = new Date()) {
    return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

const recordKey = "voyage.v1";
const empty = () => ({ captain: 0, best: 0, daily: 0, day: 0, medals: 0, catalog: 0, light: false });
let cache: ReturnType<typeof empty>;
export function logbook() {
    if (!cache) {
        cache = empty();
        try {
            const raw = JSON.parse(cc.sys.localStorage.getItem(recordKey) || "{}");
            for (const field of ["captain", "best", "daily", "day", "medals", "catalog"]) {
                if (Number.isSafeInteger(raw[field]) && raw[field] >= 0) cache[field] = raw[field];
            }
            if (!captains[cache.captain]) cache.captain = 0;
            cache.light = raw.light === true;
        } catch { /* Corrupt voyage data never blocks opening the main game. */ }
    }
    return cache;
}
export function saveLog(update: Partial<ReturnType<typeof empty>>) {
    Object.assign(logbook(), update);
    try { cc.sys.localStorage.setItem(recordKey, JSON.stringify(cache)); }
    catch { cc.warn("航海日志暂时无法写入本地存储"); }
}
export function saveSurvival(day: number, cleared: number) {
    const book = logbook();
    const daily = book.day === day ? book.daily : 0;
    if (cleared > daily && day >= book.day) saveLog({ day, daily: cleared, best: Math.max(book.best, cleared) });
    else if (cleared > book.best) saveLog({ best: cleared });
}

export function beastOf(level: number, wave: number) {
    return (level % 1000 + wave - 1 + Math.floor(level / 1000) % 10) % beasts.length;
}

// Five waves per region. Campaign data, sweep rewards and difficulty unlocks stay independent.
export function survivalRow(wave: number, day: number) {
    const weather = currents[day % currents.length];
    const sector = Math.floor((wave - 1) / 5);
    const foe = Math.round((175 + 47 * wave) * Math.pow(1.145, Math.min(wave - 1, 80)) * weather.hp);
    const damage = Math.round((13 + wave * 2) * Math.pow(1.11, Math.min(wave - 1, 80)));
    const count = Math.min(8, 3 + Math.floor(wave / 3));
    const speed = Math.min(165, 88 + wave * 2) * weather.speed;
    return {
        guanqia: 4, cg_jiange: 0,
        guai01_id: 10011, guai01_min: count, guai01_max: count, guai01_atk_fw: 0,
        guai01_gjjg: 2.4, guai01_hp: foe, guai01_atk: damage, guai01_ys: speed, add01_num: 4 + weather.bonus,
        guai02_id: 10111, guai02_min: 2, guai02_max: Math.min(count, 5), guai02_atk_fw: 1,
        guai02_gjjg: 3, guai02_hp: Math.round(foe * .72), guai02_atk: damage, guai02_ys: speed * .85, add02_num: 4 + weather.bonus,
        boss_id: wave % 5 ? 0 : [60001, 60002, 61001, 61002, 61003][sector % 5],
        boss_hp: foe * 11, boss_atk: damage * 4, boss_ys: speed * .64, boss_atk_fw: 0, boss_gjjg: 2.3, add03_num: 20
    };
}
