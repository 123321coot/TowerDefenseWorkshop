import UIBase from "../manage/UIBase";
import UIManager from "../manage/UIManager";
import { UIPath } from "../common/UIPath";
import { bindPress, label, plate } from "./CampaignPresentation";
import { captains, currents, logbook, todayIndex } from "./Voyage";
import { captainRoom, discard, picture } from "./VoyageView";
import { art, lettering, sparkle, middle, cream, keycap, useFont } from "./Wharf";
import { safeSpace } from "./Port";

const { ccclass, property } = cc._decorator;

@ccclass
export default class UIEndless extends UIBase {
    @property(cc.Node)
    private bgAction1: cc.Node = null;
    @property(cc.Node)
    private bgAction2: cc.Node = null;
    private panel: cc.Node = null;

    OnInit() {
        useFont(this.node);
        this.bgAction1.active = this.bgAction2.active = false;
        this.node.getChildByName("ct").getChildByName("scrollCopy").active = false;
        this.node.getChildByName("bg").getChildByName("bgmain").active = false;
        plate(this.node.getChildByName("bg"), "Midnight",0,0,1500,2600,"#100d25",undefined,0);
    }

    OnShow() { this.draw(); }

    private draw() {
        this.OnClose();
        const day = todayIndex(), book = logbook(), weather = currents[day % currents.length];
        const captain = captains[book.captain], canvas = cc.Canvas.instance.node;
        const safe = safeSpace(), h = Math.min(canvas.height, this.node.height || canvas.height);
        const body = this.panel = new cc.Node("Survival");
        this.node.addChild(body);
        const scale = body.scale = Math.min(1,(h - 282 - safe.top - safe.bottom)/994);
        body.y = (safe.bottom - safe.top) / 2;
        const sky = art(body,"eclipse",0,0,Math.max(canvas.width/scale,790),1180);
        const shadow = "#271835";
        const extended = (h/2 + 50) / scale;
        plate(sky,"Zenith",0,590+extended/2,1600,extended,"#10122d",undefined,0);
        for (let i = 0; i < 6; i++) sparkle(body,[-265,-120,228,296,181,-239][i],[327,100,225,390,-35,-82][i],i%2?23:33,i*.32+.25);
        lettering(body,"无 尽 远 征",0,410,597,67,"#ffda89",shadow);
        lettering(body,"每五波迎战一位海域首领",0,338,510,25,cream,shadow);
        const best = (x: number,title: string,score: number) => {
            lettering(body,title,x,23,160,22,"#f9d0ef",shadow);
            lettering(body,String(score) + " 波",x,-27,164,39,"#fff4bd",shadow);
        };
        best(-242,"今日纪录",book.day===day ? book.daily : 0);
        best(242,"历史最高",book.best);
        lettering(body,"今夜  ·  " + weather.name,0,-141,503,36,"#ffce8a",shadow);
        label(body,weather.detail,0,-194,660,26,"#eedcf9",middle);
        const pick = art(body,"night",0,-292,588,111,"PickCaptain");
        picture(pick,"Portrait",-227,10,108,"voyage/chief"+book.captain);
        lettering(pick,captain.name+"   "+captain.order,-9,24,307,28,cream,shadow,cc.Label.HorizontalAlign.LEFT);
        label(pick,captain.trait,-9,-15,307,22,"#fbe0fb");
        lettering(pick,"换舰长",209,5,129,24,"#ffda89",shadow);
        bindPress(pick,()=>captainRoom(()=>this.draw()));
        let started = false;
        keycap(body,"StartEndless","开始远征",0,-414,450,101,()=>{
            if (started) return;
            started = true;
            UIManager.ShowForm(UIPath.UIBattle,10004,false,false,undefined,"standard",true);
        },"gold",37);
        label(body,"不限次数   /   自动记录最高波数",0,-481,565,21,"#d3bedf",middle);
    }

    OnClose() {
        if (this.panel) discard(this.panel);
        this.panel = null;
    }
}
