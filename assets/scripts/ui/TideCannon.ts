import { MusicPath } from "../common/GameEnum";
import AudioMgr from "../manage/AudioMgr";
import BattleClock from "./BattleClock";
import Monster from "./Monster";
import { art, lettering, cream, changeArt } from "./Wharf";
import { picture, discard } from "./VoyageView";
import { pilots, titans, WakeScore } from "./StarWake";

interface CannonHost {
    root:cc.Node; enemies:cc.Node; clock:BattleClock; pilot:number; night:boolean;
    blocked:()=>boolean; light:()=>boolean; focus:()=>Monster; hint:(msg:string)=>void;
    repair:(fraction:number)=>void; disaster:(id:number)=>void; silver:(n:number)=>void;
}
type Mark={ unit:Monster; x:number; y:number; distance:number };
const dark="#0a1630";
const color=(hex:string)=>cc.Color.fromHEX(new cc.Color(),hex);
const sign=(a:number)=>Math.max(0,Math.min(1,a));
export default class TideCannon{
    readonly score=new WakeScore();
    private layer=new cc.Node("TideFX");
    private trigger:cc.Node;
    private card:cc.Label;
    private aim:cc.Node;
    private reticle:cc.Node;
    private ray:cc.Graphics;
    private warning:cc.Node;
    private text:cc.Label;
    private bar:cc.Node;
    private ring:cc.Node;
    private banner:cc.Node;
    private streak:cc.Label;
    private pips:cc.Node[]=[];
    private fill:cc.Node;
    private ammo=2;
    private next=0;
    private drag=-1;
    private moved=false;
    private last=-1;
    private boss:Monster;
    private bossId=-1;
    private revision=0;
    private castStart=0;
    private castEnd=0;
    private prompting=false;
    private lastHit=-10000;
    private lastCheck=0;
    private casts=0;
    private lastShake=0;
    private disposed=false;
    private salvage:cc.Node;
    private parcel:cc.Node;
    private dropAt=0;
    private cargo=0;
    private goldZone=false;
    private message:cc.Label;
    private plumes:{node:cc.Node, at:number, big:boolean}[]=[];
    // The battle clock keeps spray in sync at 1x/2x and on app suspension.
    splash(foe:cc.Node,big:boolean){
        if(this.disposed||this.h.light())return;
        let wave=this.plumes.find(p=>!p.node.active);
        if(!wave){
            if(this.plumes.length>=3)return;
            const n=new cc.Node("Spray");
            this.layer.addChild(n,-2);
            const g=n.addComponent(cc.Graphics);
            for(const side of [-1,1]){
                for(let i=0;i<10;i++){
                    g.fillColor=i%3===0?cc.color(114,210,215):cc.color(205,240,238);
                    g.rect(side*(19+i*5)-4,Math.floor((i-3)*(i-3)*.25),7,i%3===1?2:4);g.fill();
                }
                for(let i=0;i<6;i++){
                    const x=side*(51+i*3),y=[11,17,24,18,29,14][i];
                    g.rect(x-3,y,6,6);
                }
                g.fill();
            }
            wave={node:n,at:0,big};this.plumes.push(wave);
        }
        const p=this.layer.convertToNodeSpaceAR(foe.convertToWorldSpaceAR(cc.v2(0,-14)));
        wave.node.setPosition(p);
        wave.node.active=true;
        wave.node.scale=.35;
        wave.node.opacity=157;
        wave.at=this.now;
        wave.big=big;
    }
    get guarding(){return this.prompting}
    constructor(private h:CannonHost){
        h.root.addChild(this.layer,399);
        const gun=pilots[h.pilot];
        this.aim=new cc.Node("Sighting");
        this.layer.addChild(this.aim);
        this.ray=this.aim.addComponent(cc.Graphics);
        this.reticle=art(this.aim,"scope",0,0,gun.radius*2,gun.radius*2);
        this.reticle.color=color(gun.color);
        this.aim.active=false;
        const n=this.trigger=art(this.layer,"wake",0,0,128,152,"TideShot");
        picture(n,"Gunner",0,35,100,"voyage/pilot"+h.pilot);
        this.card=lettering(n,"",0,-28,113,25,cream,dark);
        for(let i=0;i<2;i++)this.pips.push(art(n,"star",(2*i-1)*22,-53,27,27));
        this.fill=art(n,"gold",0,-53,86,13);
        this.fill.anchorX=0;this.fill.x=-43;
        n.on(cc.Node.EventType.TOUCH_START,this.start,this);
        n.on(cc.Node.EventType.TOUCH_MOVE,this.move,this);
        n.on(cc.Node.EventType.TOUCH_CANCEL,this.end,this);
        n.on(cc.Node.EventType.TOUCH_END,this.end,this);
        this.banner=art(this.layer,"astrolabe",0,0,274,57,"Streak");
        this.streak=lettering(this.banner,"",0,2,251,25,"#ffda80",dark);
        this.banner.active=false;
        this.warning=art(this.layer,"beacon",0,0,426,81,"DangerSignal");
        this.text=lettering(this.warning,"",0,12,392,25,cream,dark);
        this.bar=art(this.warning,"gold",-179,-16,358,13);
        this.bar.anchorX=0;
        this.warning.active=false;
        this.ring=art(this.layer,"scope",0,0,232,232,"BreakRing");
        this.ring.color=color("#ff624f");
        this.ring.active=false;
        if(h.night)this.buildDrift();
        this.layout();
        this.display();
        h.root.on(cc.Node.EventType.SIZE_CHANGED,this.layout,this);
    }
    private layout(){
        const w=this.h.root.width||750,height=this.h.root.height||1334;
        this.trigger.setPosition(-w/2+76,Math.max(-54,612-height/2));
        this.warning.y=this.trigger.y+56;
        this.banner.y=this.trigger.y+38;
        if(this.salvage)this.salvage.y=this.trigger.y-111;
        this.cancel();
    }
    private buildDrift(){
        const s=this.salvage=new cc.Node("TideSupply");
        this.layer.addChild(s);s.setContentSize(460,127);
        const line=s.addComponent(cc.Graphics);
        line.fillColor=cc.color(4,16,34,197);
        line.roundRect(-219,-49,438,93,24);line.fill();
        line.fillColor=cc.color(160,222,248);
        for(let i=-10;i<=10;i++)line.rect(i*19-3,-22,7,5);
        line.fill();
        line.fillColor=cc.color(251,173,52,184);
        line.roundRect(-48,-45,96,48,11);line.fill();
        art(s,"star",0,-21,40,40);
        this.message=lettering(s,"",0,22,414,23,cream,dark);
        this.parcel=art(s,"relic7",-182,-18,71,71,"Loot");
        s.on(cc.Node.EventType.TOUCH_START,()=>{
            if(this.h.blocked()||!s.active||this.drag>=0)return;
            const perfect=this.goldZone,count=perfect?2:1;
            this.score.salvage(perfect);
            this.dropAt=0;
            s.active=false;
            let reward="";
            if(this.cargo===0){
                this.h.silver(10*count);reward="银币 +"+10*count;
            }else if(this.cargo===1){
                this.h.repair(.08*count);reward="修复舰体 "+8*count+"%";
            }else{
                this.h.silver(6*count);
                this.ammo=Math.min(2,this.ammo+count);this.display();
                reward="装填炮弹  ·  银币 +"+6*count;
            }
            this.h.hint((perfect?"完美打捞  ·  ":"打捞成功  ·  ")+reward);
            AudioMgr.playEffect(MusicPath.BUYGOODS);
            if(perfect)this.vibrate();
        },this);
        s.active=false;
    }
    wave(n:number){
        if(!this.salvage)return;
        this.salvage.active=false;
        this.dropAt=0;
        if(n%3!==2)return;
        this.cargo=Math.floor(n/3);
        this.dropAt=this.now+400;
        changeArt(this.parcel,["relic4","relic7","relic6"][this.cargo]);
        this.message.string=["银币","修理箱","弹药"][this.cargo]+"  ·  点此打捞，金区双倍";
    }
    private drift(){
        if(!this.dropAt||this.now<this.dropAt)return;
        const t=(this.now-this.dropAt)/6200;
        this.salvage.active=t<1;
        if(t>=1){this.dropAt=0;return}
        const x=(t*2-1)*187;
        this.parcel.setPosition(x,-20+(this.h.light()?0:Math.sin(t*18)*5));
        this.goldZone=Math.abs(x)<=48;
        this.parcel.scale=this.goldZone?1.21:1;
    }
    private get now(){return this.h.clock.nowMs}
    private get delay(){return this.h.night?6350:8900}
    private display(){
        const cd=Math.max(0,this.next-this.now);
        const state=this.ammo?this.ammo:-Math.ceil(cd/1000);
        if(state!==this.last||!this.card.string){
            this.last=state;
            this.card.string=state>0?pilots[this.h.pilot].weapon:-state+" 秒";
            this.trigger.opacity=state>0?255:225;
            changeArt(this.trigger,state>0?"wake":"pearl");
            this.pips.forEach((p,i)=>{p.active=state>0;p.opacity=i<state?255:58});
            this.fill.active=state<=0;
        }
        if(!this.ammo)this.fill.scaleX=sign(1-cd/this.delay);
    }
    private start(e:cc.Event.EventTouch){
        if(this.h.blocked()||this.drag>=0)return;
        if(!this.ammo){this.h.hint("正在装填 · "+Math.ceil((this.next-this.now)/1000)+" 秒");return}
        this.drag=e.getID();this.moved=false;this.trigger.scale=.95;
    }
    private pos(e:cc.Event.EventTouch){
        return this.layer.convertToNodeSpaceAR(e.getLocation());
    }
    private move(e:cc.Event.EventTouch){
        if(this.drag!==e.getID()||this.h.blocked())return;
        const p=this.pos(e),s=this.trigger;
        if(!this.moved&&Math.abs(p.x-s.x)+Math.abs(p.y-s.y)<36)return;
        this.moved=true;this.aim.active=true;
        this.reticle.setPosition(p);
        const pen=this.ray;pen.clear();pen.lineWidth=4;
        pen.strokeColor=color(pilots[this.h.pilot].color);
        for(let i=0;i<1;i+=.08){
            pen.moveTo(s.x+(p.x-s.x)*i,s.y+(p.y-s.y)*i);
            pen.lineTo(s.x+(p.x-s.x)*(i+.038),s.y+(p.y-s.y)*(i+.038));
        }
        pen.stroke();
    }
    cancel(){
        this.drag=-1;this.aim.active=false;this.trigger.scale=1;
    }
    private end(e:cc.Event.EventTouch){
        if(this.drag!==e.getID())return;
        const aim=this.moved?this.pos(e):null;
        this.cancel();
        if(this.h.blocked()||!this.ammo||(!aim&&e.type===cc.Node.EventType.TOUCH_CANCEL))return;
        if(aim&&aim.y<this.trigger.y-118){this.h.hint("已收炮，弹药保留");return}
        this.fire(aim);
    }
    private center(unit:Monster){
        return this.layer.convertToNodeSpaceAR(unit.node.convertToWorldSpaceAR(cc.v2(0,unit.isBossEncounter?72:41)));
    }
    private fire(aim:cc.Vec2){
        const all:Mark[]=[];
        for(const n of this.h.enemies.children){
            const m=n.getComponent("Monster") as Monster;
            if(!m?.canTakeCommandDamage)continue;
            const p=this.center(m);all.push({unit:m,x:p.x,y:p.y,distance:0});
        }
        if(!all.length){this.h.hint("敌人进入射程后再开火");return}
        const id=this.h.pilot,g=pilots[id];
        const manual=!!aim;
        if(!aim){
            const preferred=this.prompting?this.boss:this.h.focus();
            all.sort((a,b)=>a.y-b.y);
            const target=all.find(x=>x.unit===preferred)||all.find(x=>x.unit.isBossEncounter)||all[0];
            aim=cc.v2(target.x,target.y);
        }
        for(const a of all)a.distance=Math.hypot(a.x-aim.x,a.y-aim.y);
        all.sort((a,b)=>a.distance-b.distance);
        const hits=all.filter(o=>o.distance<=g.radius+(o.unit.isBossEncounter?42:0)).slice(0,id===1?1:8);
        if(!hits.length){this.h.hint("瞄准圈内没有敌人，保留炮弹");return}
        if(id===1){
            const lead=hits[0];
            for(const other of all){
                if(other!==lead&&Math.hypot(other.x-lead.x,other.y-lead.y)<=342)hits.push(other);
                if(hits.length>=4)break;
            }
        }
        if(this.ammo===2)this.next=this.now+this.delay;
        this.ammo--;this.score.shots++;
        const cancel=this.prompting&&hits.some(a=>a.unit===this.boss);
        if(cancel){
            this.score.breaks++;this.prompting=false;
            this.warning.active=this.ring.active=false;
            this.castStart=this.now+6600;
            this.h.hint("成功打断！  额外伤害  ·  +180 分");
            this.vibrate();
        }
        this.display();
        const bonus=manual&&hits[0].distance<65?1.25:1;
        this.blast(aim,hits,cancel?"#ffe079":g.color);
        hits.forEach(({unit:m,distance:d},i)=>{
            let fraction=id===0?(d<=95 ? .49 : .31):id===1?(i ? .25 : .62):.29;
            if(m.isBossEncounter)fraction=id===1 ? .079 : .055;
            if(id===2)m.applyCommandSlow(.4,3600);
            const portion=fraction*bonus+(cancel&&m===this.boss ? .075 : 0);
            m.playHurt(Math.ceil(m.maximumLife*portion),true);
        });
        if(id===2)this.h.repair(.025);
        if(!cancel&&bonus>1)this.h.hint("精准命中  ·  炮击伤害 +25%");
        AudioMgr.playEffect([MusicPath.FIREBALL,MusicPath.THUNDER,MusicPath.FROZEN][id]);
    }
    private vibrate(){
        if(this.h.light()||this.now-this.lastShake<1200)return;
        this.lastShake=this.now;
        try{if(typeof wx!=="undefined"&&wx.vibrateShort)wx.vibrateShort({type:"light",fail:()=>{}})}catch{}
    }
    private blast(aim:cc.Vec2,hits:Mark[],hex:string){
        const fx=new cc.Node("Impact");this.layer.addChild(fx);
        const g=fx.addComponent(cc.Graphics),shade=color(hex);
        let x=this.trigger.x,y=this.trigger.y;
        const lightning=this.h.pilot===1;
        const draw=(tint:cc.Color,width:number)=>{
            g.lineWidth=width;g.strokeColor=tint;g.moveTo(x,y);
            if(lightning) for(const p of hits){
                g.lineTo((x+p.x)/2+16,(y+p.y)/2-14);g.lineTo(p.x,p.y);x=p.x;y=p.y;
            }else g.lineTo(aim.x,aim.y);
            g.stroke();x=this.trigger.x;y=this.trigger.y;
        };
        if(!this.h.light()){draw(shade,12);draw(cc.Color.WHITE,4)}
        const n=new cc.Node("Ring");fx.addChild(n);n.setPosition(aim);
        const r=n.addComponent(cc.Graphics),radius=pilots[this.h.pilot].radius;
        r.fillColor=cc.color(shade.r,shade.g,shade.b,62);
        r.circle(0,0,radius);r.fill();r.strokeColor=shade;r.lineWidth=5;r.circle(0,0,radius);r.stroke();
        if(!this.h.light()){
            r.fillColor=cc.Color.WHITE;
            for(let i=0;i<24;i++){
                let a=i*Math.PI/12,rr=radius*(i%2?1.09:.87);
                r.rect(Math.round(rr*Math.cos(a))-5,Math.round(rr*Math.sin(a))-5,9,9);
            }
            r.fill();
            for(const p of hits)art(fx,"star",p.x,p.y,54,54);
        }
        n.scale=.26;
        const t=.32/this.h.clock.rate;
        cc.tween(n).to(t,{scale:1},{easing:"quadOut"}).start();
        cc.tween(fx).delay(.06).to(t,{opacity:0}).call(()=>discard(fx)).start();
    }
    register(unit:Monster,id:number){
        this.boss=unit;this.bossId=id;this.revision=unit.encounter;this.casts=0;
        this.castStart=this.now+900;
        this.prompting=false;this.warning.active=this.ring.active=false;
    }
    killed(m:Monster){
        this.score.kill(this.now,m.isBossEncounter);
        if(m===this.boss){this.prompting=false;this.boss=null;this.warning.active=this.ring.active=false}
        if(this.score.streak>=2){
            this.lastHit=this.now;
            const charge=this.score.streak%4===0;
            if(charge&&this.ammo<2){this.next=Math.max(this.now,this.next-2700)}
            this.streak.string=this.score.streak+" 连破"+(charge?"  ·  加速装填":"");
            this.banner.active=!this.prompting;
        }
    }
    tick(){
        if(this.disposed||this.now<this.lastCheck)return;
        this.lastCheck=this.now+65;
        for(const wave of this.plumes){
            if(!wave.node.active)continue;
            const t=sign((this.now-wave.at)/530);
            wave.node.active=t<1;
            wave.node.scale=(wave.big?1.7:1)*(.35+Math.sqrt(t));
            wave.node.opacity=157*(1-t*t);
        }
        if(this.dropAt)this.drift();
        if(this.ammo<2&&this.now>=this.next){this.ammo++;this.next=this.now+this.delay}
        this.display();
        if(this.now-this.lastHit>1430)this.banner.active=false;
        if(!this.boss?.isActiveEncounter(this.revision))return;
        if(!this.prompting&&this.now>=this.castStart){
            this.casts++;
            this.prompting=true;this.banner.active=false;
            this.castEnd=this.now+Math.max(2600,4400-this.bossId*420);
            this.ring.active=this.warning.active=true;
            this.text.string=titans[this.bossId].attack+"  ·  点炮手打断";
            if(this.casts===1&&this.ammo===0)this.ammo=1;
            this.display();
        }
        if(!this.prompting)return;
        this.ring.setPosition(this.center(this.boss));
        this.ring.angle=this.h.light()?0:(this.now%3500)*.103;
        this.bar.scaleX=sign((this.castEnd-this.now)/(4400-this.bossId*420));
        if(this.now>=this.castEnd){
            this.prompting=false;this.ring.active=this.warning.active=false;
            this.castStart=this.now+6100;
            if(this.bossId===2)this.boss.setBlood(Math.ceil(this.boss.maximumLife*.055));
            this.h.disaster(this.bossId);
        }
    }
    dispose(){
        if(this.disposed)return;
        this.disposed=true;
        this.h.root.off(cc.Node.EventType.SIZE_CHANGED,this.layout,this);
        this.cancel();discard(this.layer);
    }
}
