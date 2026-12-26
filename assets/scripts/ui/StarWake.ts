// Night voyages keep their own records. A run borrows a roster without touching inventory.
export const pilots = [
    {name:"榴火", weapon:"焰爆弹", color:"#ffab68", description:"大范围轰击，越靠近中心伤害越高。", radius:176},
    {name:"苍霆", weapon:"引雷针", color:"#95dfff", description:"重创单体，再向附近三名敌人跳电。", radius:103},
    {name:"潮音", weapon:"回春潮", color:"#77f2bc", description:"减速范围内敌军，命中时修复舰体。", radius:155}
];
export const titans = [
    {name:"赤礁钳将", attack:"裂甲冲撞", effect:"损失 16% 舰体", color:"#ffab5c"},
    {name:"伏雷章王", attack:"缄默雷暴", effect:"损失 12% 舰体，舰长延迟 5 秒", color:"#f0a2ff"},
    {name:"沧溟龙君", attack:"龙息海啸", effect:"损失 22% 舰体，龙君回复生命", color:"#80ffff"}
];
export const raiders=[
    {name:"独眼虾",tip:"入场时向前突进"},
    {name:"灯巫水母",tip:"每四秒治疗两名同伴"},
    {name:"幼潮龙",tip:"生命低于四成时重击"},
    {name:"珍珠蚌",tip:"前两次受击减伤"},
    {name:"闪电鳗",tip:"周期性加快游速"},
    {name:"骨鳍王",tip:"连续攻击越来越痛"}
];
export type NightOptions = { pilot:number; high:boolean };
const key = "whalewake.v1";
function blank(){return {pilot:0,daylight:false,best:0,high:0,clears:0,badges:0,seen:0,furthest:0};}
let current: ReturnType<typeof blank>;
export function wakeBook(){
    if (current) return current;
    const data = current = blank();
    try {
        const saved=JSON.parse(cc.sys.localStorage.getItem(key)||'{}');
        for(const name of Object.keys(data)) {
            if (typeof data[name]==="number" && Number.isSafeInteger(saved?.[name]) && saved[name]>=0) data[name]=saved[name];
        }
        if(!pilots[data.pilot]) data.pilot=0;
        data.daylight=saved?.daylight===true;
    } catch {}
    return data;
}
export function writeWake(change: Partial<ReturnType<typeof blank>>){
    Object.assign(wakeBook(),change);
    try { cc.sys.localStorage.setItem(key,JSON.stringify(current));return true; }
    catch {return false;}
}
export function nightWave(i:number, high:boolean, danger:boolean) {
    const boss=i%3===0, sector=Math.floor((i-1)/3), rush=i%3===2;
    const hp=Math.floor([560,1060,1540,2410,2980,3470,4510,5380,6340][i-1]*(high?1.55:1));
    const attack=Math.floor((59+25*i)*(danger?1.5:1)*(high?1.46:1));
    const speed=(106+i*7)*(danger?1.22:1);
    const n=boss?3:rush?6+sector:4+sector;
    const volley=boss?2:rush?2:3+sector;
    return {
        guanqia:4, cg_jiange:0,
        guai01_id:10011,guai01_min:n,guai01_max:n,guai01_atk_fw:0,
        guai01_gjjg:2.4,guai01_hp:Math.round(hp*(rush ? .8 : 1)),guai01_atk:attack,guai01_ys:speed*(rush?1.23:1),add01_num:6,
        guai02_id:10111,guai02_min:volley,guai02_max:volley,guai02_atk_fw:1,
        guai02_gjjg:2.8,guai02_hp:Math.floor(hp*.73),guai02_atk:attack,guai02_ys:speed*.86,add02_num:6,
        boss_id:boss?[60001,60002,61001][sector]:0,boss_hp:Math.floor(hp*(10+sector*2)),boss_atk:Math.round(attack*2.2),
        boss_ys:speed*.5,boss_atk_fw:0,boss_gjjg:2.7,add03_num:32
    };
}
export class WakeScore {
    kills=0;breaks=0;shots=0;peak=0;streak=0;risk=0;bank=0;loot=0;perfect=0;
    salvage(double:boolean){
        this.loot++;
        if(double)this.perfect++;
        this.bank+=double?240:120;
    }
    private last=-Infinity;
    kill(now:number,boss:boolean){
        this.streak=now-this.last<=1950?this.streak+1:1;
        this.last=now;
        this.peak=Math.max(this.streak,this.peak);
        this.bank+=(boss?500:40)+Math.min(this.streak-1,9)*8;
        this.kills++;
    }
    score(wave:number,hull:number){
        return this.bank+this.breaks*180+this.risk*650+wave*200+(wave===9?Math.floor(1500*hull):0);
    }
}
export function nightRecord(run:WakeScore, opt:NightOptions, wave:number, hull:number) {
    const data=wakeBook(), score=run.score(wave,hull),win=wave===9;
    const record=opt.high?data.high:data.best, first=win&&!data.clears;
    const saved=writeWake({
        best:opt.high?data.best:Math.max(score,data.best),
        high:opt.high?Math.max(score,data.high):data.high,
        furthest:Math.max(wave,data.furthest),clears:data.clears+Number(win),
        badges:win?data.badges|(1<<(opt.pilot+(opt.high?3:0))):data.badges
    });
    return {score,first,record:score>record,saved};
}
