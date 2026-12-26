import { modal, plate } from "./CampaignPresentation";
import { discard, picture } from "./VoyageView";
import { art, bare, cream, keycap, lettering } from "./Wharf";
import DLocal from "../data/DLocal";
import { RewardType } from "../common/GameEnum";
import UIManager from "../manage/UIManager";
import { UIPath } from "../common/UIPath";
import GameEvent from "../common/GameEvent";
import Msg from "../common/Msg";

export function finishTraining(){
    if (Number(cc.sys.localStorage.getItem("saveGuildChapter"))>=28) return;
    const gift=DLocal.GetCfgData("xsyd-jiangli");
    const rewards=Object.keys(gift).filter(k=>gift[k]).map(k=>({
        id:gift[k].yx_id, count:gift[k].yx_num, rewardType:RewardType.Hero
    }));
    DLocal.setGuildChapterIdx(28);
    DLocal.saveGuildChapterIdx(28);
    UIManager.ShowForm(UIPath.UIReward, rewards, () => GameEvent.dispatchEvent(Msg.UPDATE_HERO));
}

export function arrival(tutorial:()=>void, skip:()=>void){
    const canvas=cc.Canvas.instance.node;
    if(canvas.getChildByName("FirstSail"))return;
    const {shade,body}=modal("FirstSail",700,1160,canvas);
    bare(body);
    const sky=picture(shade,"Aurora",0,0,750,"voyage/whales").node;
    sky.setSiblingIndex(0);
    // Show more of the breaching whale on tall screens and let the edges crop evenly.
    const h=Math.max(canvas.height,canvas.width*1.5);
    sky.setContentSize(Math.ceil(h/1.5),h);
    sky.y=Math.round((h-canvas.height)/2);
    const navy="#09172f",gold="#ffe191";
    const title=lettering(body,"战 舰 远 征",0,452,637,84,gold,navy);
    title.node.getComponent(cc.LabelOutline).width=4;
    lettering(body,"塔 防 英 雄",0,534,418,28,cream,navy);

    const deck=art(body,"astrolabe",0,-356,650,410);
    picture(deck,"FirstOfficer",-209,97,156,"voyage/pilot0");
    lettering(deck,"欢迎上舰！",-9,127,245,35,gold,navy);
    lettering(deck,"我叫榴火。今晚，跟上那头鲸。",66,66,407,25,cream,navy);
    const route=plate(deck,"Route",0,7,548,2,"#48739a",undefined,0);
    art(route,"star",0,0,26,26);
    let chosen=false;
    const select=(fn:()=>void)=>{if(chosen)return;chosen=true;discard(shade);fn()};
    keycap(deck,"LearnSail","跟随教学",-134,-68,254,93,()=>select(tutorial),"gold",32);
    keycap(deck,"FreeSail","跳过教学",134,-68,254,93,()=>select(skip),"wake",31);
    lettering(deck,"跳过也能领取新手英雄，自由选择航线",0,-151,551,24,"#acd7ea",navy);
}
