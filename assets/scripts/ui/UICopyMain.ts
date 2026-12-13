import GameEvent from "../common/GameEvent";
import Msg from "../common/Msg";
import { UIPath } from "../common/UIPath";
import DLocal from "../data/DLocal";
import { NoticeBoard } from "./Commissions";
import { label } from "./CampaignPresentation";
import { picture } from "./VoyageView";
import { skin, art, lettering, ink, cream } from "./Wharf";
import { interior } from "./Port";
import UIBase from "../manage/UIBase";
import UIManager from "../manage/UIManager";

const { ccclass, property } = cc._decorator;


@ccclass
export default class UICopyMain extends UIBase {

    @property(cc.Label)
    private labExperienceFreeNum: cc.Label = null;
    @property(cc.Node)
    private bgAction1: cc.Node = null;
    @property(cc.Node)
    private bgAction2: cc.Node = null;

    private missions: NoticeBoard;
    // 初始相当于onLoad
    OnInit() {
        interior(this.node, "scrollCopy");
        const second = cc.find("ct/scrollCopy/view/content/nodeCopy2", this.node);
        second.getChildByName("nodeLab").active = false;
        second.getChildByName("nodeImg").active = false;
        const first = second.parent.getChildByName("nodeCopy1");
        skin(cc.find("nodeImg/imgTitle",first),"flag",568,100);
        const card = art(second,"ticket",0,-243,626,344,"Bounty");
        art(card,"guild",0,164,490,99);
        lettering(card,"港口委托",0,171,380,37,cream,ink);
        label(card,"每天三份悬赏，主线和无尽共享。",90,78,371,23,ink,cc.Label.HorizontalAlign.CENTER);
        picture(card,"Navigator",-193,-33,196,"voyage/chief3");
        this.missions = new NoticeBoard(card,96,-46);

    }

    //每次显示界面被调用
    public OnShow(...argList) {
        this.bgAction1.y = 0;
        this.bgAction2.y = 1336;

        GameEvent.addEventHandler(Msg.UPDATE_COPY_COUNT, this.updateCopyNum.bind(this), this);

        this.updateCopyNum();
        this.missions.refresh();
    }

    // 初始化label
    initLab() {

    }

    // 更新副本次数
    updateCopyNum() {
        let copyNum = DLocal.getCopySLNum();
        this.labExperienceFreeNum.string = "免费次数：" + copyNum + "/2";
    }

    // 章鱼动画
    mapAction() {

        this.bgAction1.y -= 0.7;
        this.bgAction2.y -= 0.7;
        if (this.bgAction1.y <= -1336) {
            this.bgAction1.y = 1336;
        }
        if (this.bgAction2.y <= -1336) {
            this.bgAction2.y = 1336;
        }
    }

    // 每秒
    OnUpdateSEC() {
        this.missions.refresh();
    }

    // 每帧
    OnUpdate(dt) {

    }

    // 按钮回调
    OnClick(btnName, btnNode, eventData) {
        if (btnName == "btnExperienceCopy") {
            UIManager.ShowForm(UIPath.UICopyInfo);
        }
    }

    // 关闭回调
    OnClose() {

    }
}