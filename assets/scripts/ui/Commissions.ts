import GameEvent from "../common/GameEvent";
import Msg from "../common/Msg";
import DLocal from "../data/DLocal";
import { bindPress, label, modal, plate, tintLabel } from "./CampaignPresentation";
import { art, keycap, lettering, ink, brown, cream, skin, changeArt } from "./Wharf";
import { discard, picture, putArt } from "./VoyageView";
import { todayIndex } from "./Voyage";

type Goal = "waves" | "orders" | "boss" | "recruit" | "beast" | "relic";
const key = "harborMissions.v1";
const pool: { kind: Goal; text: string; goal: number; gold: number }[] = [
    { kind:"waves", text:"守住 5 波敌军", goal:5, gold:150 },
    { kind:"orders", text:"下达 3 次舰长指令", goal:3, gold:100 },
    { kind:"boss", text:"击败 1 名首领", goal:1, gold:200 },
    { kind:"recruit", text:"选将或升星 8 次", goal:8, gold:150 },
    { kind:"beast", text:"击败 3 只特殊海怪", goal:3, gold:100 },
    { kind:"relic", text:"打捞 2 次强化", goal:2, gold:200 }
];
let current: { day: number; tasks: typeof pool; values: number[]; claimed: number };
function ledger() {
    const day = todayIndex();
    if (current?.day === day) return current;
    let raw;
    try { raw = JSON.parse(cc.sys.localStorage.getItem(key) || "null"); } catch { raw = null; }
    const tasks = [0,1,2].map(i => pool[i + (Math.floor(day / (1 << i)) % 2) * 3]);
    const valid = raw?.day === day && Array.isArray(raw.values);
    const values = tasks.map((task,i) => valid && Number.isSafeInteger(raw.values[i]) ?
        Math.max(0,Math.min(raw.values[i], task.goal)) : 0);
    return current = { day, tasks, values, claimed: valid ? raw.claimed & 7 : 0 };
}

function commit() {
    const { day, values, claimed } = current;
    try { cc.sys.localStorage.setItem(key, JSON.stringify({ day, values, claimed })); return true; }
    catch { return false; }
}

export function trackMission(kind: Goal) {
    const book = ledger();
    const i = book.tasks.findIndex(t => t.kind === kind);
    if (i < 0 || book.values[i] >= book.tasks[i].goal) return;
    book.values[i]++;
    commit();
}

function showMissions(refresh: () => void) {
    const canvas = cc.Canvas.instance.node;
    if (canvas.getChildByName("DailyMissions")) return;
    const { shade, body } = modal("DailyMissions", 664, 860, canvas);
    const book = ledger();
    skin(body,"contracts");
    art(body,"flag",-37,376,461,116);
    lettering(body,"今日悬赏",-37,385,290,42,cream,ink);
    keycap(body,"DismissMissions","返回",243,370,123,72,()=>discard(shade),"sea",25);
    const note = lettering(body,"主线和无尽都能领赏，每天零点换新委托",0,283,570,23,cream,ink);
    book.tasks.forEach((task,i) => {
        const row = art(body,"ticket",0,152 - 194*i,600,174,"Contract"+i);
        row.angle=[1,-1.2,.65][i];
        const icon={boss:6,recruit:9,beast:1,waves:0,orders:4,relic:8}[task.kind];
        art(row,"relic"+icon,-220,0,87,87);
        lettering(row,task.text,-34,36,272,28,ink,"",cc.Label.HorizontalAlign.LEFT);
        label(row,"赏金  " + task.gold + " 金币",-40,-5,256,24,brown);
        const total = book.values[i];
        const ready = total === task.goal;
        const bar = plate(row,"Bar",-48,-43,236,11,"#bb8549",undefined,0);
        if (total) {
            const w = 236 * total / task.goal;
            plate(bar, "Progress", (w - 236) / 2, 0, w, 11, "#208178", undefined, 0);
        }
        const flag = 1 << i;
        const paid = () => (book.claimed & flag) !== 0;
        const btn = keycap(row, "Redeem" + i, paid() ? "已领取" : ready ? "领取" : total + " / " + task.goal, 187, 0, 160, 79, () => {
            if (book.day !== todayIndex()) { discard(shade); refresh(); return; }
            if (!ready || paid()) return;
            book.claimed |= flag;
            if (!commit()) {
                book.claimed &= ~flag;
                note.string = "本机存储空间不足，暂时无法领取";
                return;
            }
            DLocal.setGold(DLocal.getGold() + task.gold);
            GameEvent.dispatchEvent(Msg.UPDATE_GOLD);
            changeArt(btn,"jade");
            const text = btn.getComponentInChildren(cc.Label);
            text.string = "已领取";
            tintLabel(text,cream);
            note.string = "已领取 " + task.gold + " 金币";
            refresh();
        }, paid()?"jade":ready?"ruby":"brass",26);
    });
    lettering(body,"零点换榜，未领的赏金会过期。",0,-370,560,22,cream,ink);
}

export class NoticeBoard {
    private name: cc.Label;
    private tip: cc.Label;
    private icon: cc.Sprite;
    private day = -1;
    constructor(parent: cc.Node, x: number, y: number) {
        const fleet = art(parent,"ticket",x,y,355,117,"DailyBoard");
        this.icon = picture(fleet, "SeaBounty", -121, 0, 98, "voyage/beast" + todayIndex() % 6);
        this.name = lettering(fleet,"",44,16,206,26,ink,"",cc.Label.HorizontalAlign.LEFT);
        this.tip = label(fleet,"",44,-19,206,21,brown);
        bindPress(fleet, () => showMissions(() => this.refresh()));
        this.refresh();
    }
    refresh() {
        const book = ledger();
        if (this.day !== book.day) {
            this.day = book.day;
            putArt(this.icon, "voyage/beast" + this.day % 6);
        }
        let done = 0, ready = 0;
        book.tasks.forEach((task,i) => {
            if (book.values[i] >= task.goal) {
                done++;
                if (!(book.claimed & (1 << i))) ready++;
            }
        });
        this.name.string = "今日悬赏   " + done + "/3";
        this.tip.string = ready ? "可领 " + ready + " 份赏金" : done===3 ? "赏金已领完" : "查看今日委托";
        tintLabel(this.tip,ready?"#b12e21":brown);
    }
}
