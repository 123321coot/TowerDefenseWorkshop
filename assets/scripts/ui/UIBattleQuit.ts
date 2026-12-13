import GameEvent from "../common/GameEvent";
import Msg from "../common/Msg";
import { UIPath } from "../common/UIPath";
import UIBase from "../manage/UIBase";
import { label } from "./CampaignPresentation";
import { art, lettering, cream, ink, keycap, skin } from "./Wharf";
import { logbook, saveLog } from "./Voyage";
import UIManager from "../manage/UIManager";

const { ccclass } = cc._decorator;


@ccclass
export default class UIBattleQuit extends UIBase {
    private pausedByMenu = false;
    private state: cc.Label;
    private perks: cc.Label;
    private light: cc.Label;

    protected get cleanupOnClose() { return false; }

    OnInit() {
        const ct = this.node.getChildByName("ct");
        for (const n of ct.children) n.active = false;
        const panel = art(ct,"cabin",0,0,644,758,"PauseMenu");
        panel.setSiblingIndex(0);
        const center = cc.Label.HorizontalAlign.CENTER;
        art(panel,"guild",-36,310,421,123);
        lettering(panel,"战斗暂停",-36,320,289,44,cream,ink);
        art(panel,"relic1",-236,314,101,101);
        this.state = lettering(panel,"",0,204,527,26,"#ffdc86",ink);
        const cargo = art(panel,"ticket",0,86,554,173,"Hold");
        lettering(cargo,"本局打捞",0,39,428,27,ink);
        this.perks = label(cargo,"",0,-18,478,23,ink,center);
        this.perks.enableWrapText = true;
        this.perks.node.height = 71;
        this.light = keycap(panel, "ToggleEffects", "", 0, -55, 532, 76, () => {
            saveLog({ light: !logbook().light });
            const battle = UIManager.getViewClass(UIPath.UIBattle);
            if (battle) battle.lightEffects = logbook().light;
            this.refreshEffects();
        }).getComponentInChildren(cc.Label);
        const original = (key: string, text: string, x: number, y: number, width: number, primary = false) => {
            const n = ct.getChildByName(key);
            n.active = true;
            n.setPosition(x, y);
            n.setContentSize(width, primary ? 86 : 71);
            n.getChildByName("Background").active = false;
            skin(n,primary?"gold":key==="btnClose"?"ruby":"slate");
            lettering(n,text,0,2,width-22,primary?34:25,primary?ink:cream,primary?"":ink);
        };
        original("btnClose","关闭",225,307,111);
        original("btnContinue","继续战斗",0,-156,532,true);
        original("btnQuit","退出返港",138,-257,255);
        keycap(panel,"btnRestart","重新开始",-138,-257,255,71,()=>{
            const battle = UIManager.getViewClass(UIPath.UIBattle);
            this.CloseForm();
            if (battle) battle.restartFromPause();
        },"slate");
        label(panel,"重新开始或退出会结束本局",0,-321,508,20,"#f3c495",center);
    }

    private refreshEffects() {
        this.light.string = "精简特效   " + (logbook().light ? "开" : "关");
    }

    OnShow() {
        const battle = UIManager.getViewClass(UIPath.UIBattle);
        const summary = battle?.pauseSummary();
        this.state.string = summary?.title || "航行中";
        this.perks.string = summary?.relics || "暂未打捞";
        this.refreshEffects();
    }

    public ShowForm(uiName: string, data: any, layerPath: string) {
        super.ShowForm(uiName, data, layerPath);
        if (!this.node.activeInHierarchy) return;

        // Widget alignment normally runs in the director update, which the menu pauses.
        this.alignMenu();
        cc.view.on("canvas-resize", this.alignMenu, this);
        if (!cc.director.isPaused()) {
            this.pausedByMenu = true;
            cc.director.pause();
        }
    }

    private alignMenu() {
        for (const widget of this.node.getComponentsInChildren(cc.Widget)) {
            if (widget.enabledInHierarchy) widget.updateAlignment();
        }
    }

    // 按钮回调
    OnClick(btnName, btnNode, eventData) {
        if (btnName == "btnClose" || btnName == "btnContinue") {
            this.CloseForm();
        } else if (btnName == "btnQuit") {
            this.CloseForm();
            GameEvent.dispatchEvent(Msg.OPEN_MAIN_VIEW);
            UIManager.closeOther();
        }
    }

    OnClose() {
        this.resumeBattle();
    }

    onDisable() {
        cc.view.off("canvas-resize", this.alignMenu, this);
        this.resumeBattle();
    }

    private resumeBattle() {
        if (!this.pausedByMenu) return;
        this.pausedByMenu = false;
        cc.director.resume();
    }
}
