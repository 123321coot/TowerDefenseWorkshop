import { bindPress, label, modal, plate, tintLabel } from "./CampaignPresentation";
import { art, bare, changeArt, cream, ink, keycap, lettering, sparkle } from "./Wharf";
import { discard, picture } from "./VoyageView";
import { NightOptions, WakeScore, nightRecord, pilots, titans, wakeBook, writeWake } from "./StarWake";

const sea="#102b3b",gold="#ffda98",cyan="#a8e7db",fog="#d3e6e9";
const left=cc.Label.HorizontalAlign.LEFT;
const say=(p:cc.Node,s:string,y:number,size=24,color=fog)=>lettering(p,s,0,y,590,size,color,sea);
function seam(parent:cc.Node,y:number,width=568){
    plate(parent,"Silk",0,y,width,2,"#47769a",undefined,0);
    art(parent,"star",0,y,21,21);
}

export function nightChart(begin:(opt:NightOptions)=>void){
    const canvas=cc.Canvas.instance.node;
    if(canvas.getChildByName("NightChart"))return;
    const {shade,body}=modal("NightChart",692,1156,canvas);
    for(let i=0;i<6;i++){
        const url="voyage/minion"+i;
        if(!cc.resources.get(url,cc.SpriteFrame))cc.resources.load(url,cc.SpriteFrame,()=>{});
    }
    bare(body);
    art(body,"astrolabe",0,0,692,1156);
    const data=wakeBook();
    let selected=data.pilot, high=false,started=false;
    lettering(body,"逐鲸夜航",-110,493,373,54,gold,sea,left);
    keycap(body,"ExitChart","返回",231,499,134,72,()=>discard(shade),"sea",25);
    const route=art(body,"pearl",0,292,616,287);
    const window=new cc.Node("Seaway");route.addChild(window);
    window.setContentSize(592,259);
    window.addComponent(cc.Mask).type=cc.Mask.Type.RECT;
    const map=picture(window,"Sea",0,25,100,"map/theatre/abyss");
    map.node.setContentSize(592,1184);
    map.node.opacity=170;
    plate(window,"Depth",0,-97,604,66,"#102537",undefined,0).opacity=218;
    const links=new cc.Node("Course");
    route.addChild(links);
    const pen=links.addComponent(cc.Graphics);
    pen.fillColor=cc.color(255,213,118);
    for(let i=-17;i<=17;i++)pen.rect(11*i-3,13+Math.round(Math.sin(i*.23)*22),6,5);
    pen.fill();
    let inspect=0;
    const cursors:cc.Node[]=[];
    const subtitle=say(route,"",-93,24,gold);
    const updateMap=(i:number)=>{
        inspect=i;
        subtitle.string=titans[i].attack+"  ·  "+titans[i].effect;
        cursors.forEach((n,j)=>{n.active=i===j;});
    };
    titans.forEach((t,i)=>{
        const x=(i-1)*188,y=[39,58,39][i];
        const loc=new cc.Node("Island"+i);
        route.addChild(loc);loc.setPosition(x,y);loc.setContentSize(162,161);
        cursors.push(art(loc,"scope",0,6,132,132));
        picture(loc,"Titan",0,8,125,"voyage/titan"+i);
        lettering(loc,(i*3+3)+"波 "+t.name,0,-72,182,24,t.color,sea);
        if(data.seen&(1<<i))art(loc,"star",49,56,36,36);
        bindPress(loc,()=>updateMap(i));
    });
    updateMap(inspect);
    say(body,"红圈出现时，点左侧炮手打断首领蓄力",114,25,cyan);
    seam(body,74);
    lettering(body,"随舰炮手",-186,28,220,30,cream,sea,left);
    const badges=lettering(body,"",122,28,342,22,gold,sea,cc.Label.HorizontalAlign.RIGHT);
    const cards=pilots.map((p,i)=>{
        const tile=art(body,"pearl",(i-1)*203,-106,187,191,"Pilot"+i);
        picture(tile,"Portrait",0,13,166,"voyage/pilot"+i);
        plate(tile,"Nameplate",0,-64,155,39,sea,undefined,0).opacity=215;
        lettering(tile,p.name,0,-63,133,27,cream,sea);
        art(tile,"star",68,71,38,38,"Won");
        bindPress(tile,()=>{selected=i;writeWake({pilot:i});refresh()});
        return tile;
    });
    const gun=say(body,"",-244,29,cyan);
    say(body,"轻点自动索敌，拖到敌群松手开火",-287,24,cream);
    const mode=keycap(body,"TideMode","",0,-364,582,81,()=>{
        if(!data.clears){modeText.string="守住第 9 波后，解锁涨潮难度";return}
        high=!high;refresh();
    },"sea",27);
    const modeText=mode.getComponentInChildren(cc.Label);
    const note=say(body,"",-530,23);
    keycap(body,"SailNight","启 程",0,-464,437,94,()=>{
        if(started)return;
        started=true;discard(shade);begin({pilot:selected,high});
    },"gold",38);
    function refresh(){
        const who=pilots[selected];
        gun.string=who.weapon+"  ·  "+who.description;
        tintLabel(gun,who.color);
        cards.forEach((card,i)=>{
            const on=i===selected;
            changeArt(card,on?"leaf":"pearl");card.y=on?-96:-106;
            card.getChildByName("Won").active=!!(data.badges&(1<<(i+(high?3:0))));
            card.opacity=on?255:235;
        });
        badges.string="最高 "+(high?data.high:data.best)+"    /    通关 "+data.clears+" 次";
        modeText.string=high?"涨潮    敌军生命 +55%  攻击 +46%   ›":data.clears?"平潮    点击切换涨潮难度   ›":"平潮    首次通关解锁涨潮";
        note.string="十二位英雄限时助战   ·   不消耗主线资源";
    }
    refresh();
}

export function choosePass(parent:cc.Node,wave:number,hull:number,decide:(high:boolean)=>void){
    const {shade,body}=modal("NightPass",673,823,parent);
    bare(body);
    art(body,"astrolabe",0,0,673,823);
    const next=wave/3;
    say(body,"鲸 群 转 向",317,48,gold);
    say(body,"第 "+wave+" 波守住了   ·   舰体 "+Math.ceil(hull*100)+"%",246);
    say(body,"下一片海域有两条路，你要走哪条？",195,26,cream);
    let locked=false;
    [false,true].forEach((r,i)=>{
        const c=art(body,r?"beacon":"wake",0,52-i*193,580,172,r?"StormPass":"QuietPass");
        art(c,r?"relic6":"relic3",-204,0,109,109);
        lettering(c,r?"闯入风眼  +650 分":"靠岸补给",47,42,372,31,cream,sea,left);
        lettering(c,r?"本局全队伤害 +15%":"修复 25% 舰体，获得 25 银币",54,-3,386,24,gold,sea,left);
        lettering(c,r?"下三波敌军攻击 +50%，移速 +22%":"下三波开场获得 10% 护盾",54,-42,386,22,cream,sea,left);
        bindPress(c,()=>{if(locked)return;locked=true;discard(shade);decide(r)});
    });
    seam(body,-259);
    picture(body,"Forecast",-191,-321,100,"voyage/titan"+next);
    lettering(body,"前方  ·  "+titans[next].name,63,-300,358,27,titans[next].color,sea);
    lettering(body,titans[next].effect,63,-340,401,22,cream,sea);
    return shade;
}

export function nightEnd(parent:cc.Node, opt:NightOptions, run:WakeScore, cleared:number, hull:number, reason:string,
    again:()=>void,home:()=>void){
    const result=nightRecord(run,opt,cleared,hull),win=cleared===9;
    const {shade,body}=modal("NightResult",668,910,parent);
    bare(body);
    art(body,"astrolabe",0,0,668,910);
    say(body,win?"与 鲸 同 行":"夜 航 记 录",345,54,gold);
    const portrait=picture(body,"Lead",-172,156,206,"voyage/pilot"+opt.pilot);
    art(body,"wake",-170,50,199,58);
    lettering(body,pilots[opt.pilot].name+"  ·  "+(opt.high?"涨潮":"平潮"),-170,52,170,24,cream,sea);
    lettering(body,result.record?"刷新纪录":"本次得分",112,223,260,29,cyan,sea);
    lettering(body,String(result.score),112,143,276,65,cream,sea);
    lettering(body,"守住  "+cleared+" / 9  波",112,69,280,28,gold,sea);
    seam(body,-2);
    [run.kills,run.peak,run.breaks].forEach((value,i)=>{
        lettering(body,String(value),(i-1)*190,-75,163,43,cream,sea);
        lettering(body,["击败敌军","最高连破","打断蓄力"][i],(i-1)*190,-124,175,23,cyan,sea);
    });
    say(body,!result.saved?"本机存储不足，纪录暂未保存":reason|| (result.first?"涨潮难度已开启，炮手获得领航星章":win?"领航星章已点亮，试试另一名炮手吧":"留一发炮弹，打断首领的红圈蓄力。"),-206,25,gold);
    say(body,"打捞 "+run.loot+"/3  ·  开炮 "+run.shots+" 次  ·  风眼 "+run.risk+" 次  ·  舰体 "+Math.ceil(hull*100)+"%",-256,23);
    let done=false;
    function leave(fn:()=>void){ if(done)return;done=true;discard(shade);fn() }
    keycap(body,"NightHome","返回港口",-152,-347,250,94,()=>leave(home),"sea",29);
    keycap(body,"NightRetry","再次出航",134,-347,283,94,()=>leave(again),"gold",31);
    if(win)for(let i=0;i<6;i++)sparkle(body,(i%2?1:-1)*(225+i*7),366-(i>>1)*128,31,.14*i);
    return shade;
}
