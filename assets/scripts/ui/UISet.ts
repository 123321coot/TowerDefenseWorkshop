import { skin, keycap, ink, lettering, type, cream } from "./Wharf";
import { modal, label } from "./CampaignPresentation";
import { discard } from "./VoyageView";
import DLocal from "../data/DLocal";
import AudioMgr from "../manage/AudioMgr";
import UIBase from "../manage/UIBase";
import { closePlayerInformation, showPlayerInformation } from "./PlayerInformation";

const { ccclass, property } = cc._decorator;


@ccclass
export default class UISet extends UIBase {

    @property(cc.Label)
    private labVolume: cc.Label = null; // 音量开关
    @property(cc.Label)
    private labShock: cc.Label = null; // 音乐开关
    @property(cc.Toggle)
    private tgVolume: cc.Toggle = null; // 音量开关
    @property(cc.Toggle)
    private tgShock: cc.Toggle = null; // 音乐开关

    private _musicConfig = null; // 音乐配置

    OnInit() {
        const root=this.node.getChildByName("ct");
        skin(root.getChildByName("bgMain"),"cabin",617,514);
        skin(root.getChildByName("bgTitleMain"),"guild",461,117);
        for(const id of ["tgVolume","tgShock"]) {
            const n=root.getChildByName(id);
            skin(n.getChildByName("Background"),"stone");
            skin(n.getChildByName("checkmark"),"mint");
        }
        root.getChildByName("labVolumeTitle").getComponent(cc.Label).string="音乐";
        root.getChildByName("labShockTitle").getComponent(cc.Label).string="音效";
        skin(cc.find("btnPlayerInformation/Background",root),"sea",355,79);
        skin(cc.find("btnClear/Background",root),"slate",214,64);
        type(cc.find("btnPlayerInformation/Background/Label",root).getComponent(cc.Label),cream,ink,2);
        type(root.getChildByName("Label").getComponent(cc.Label),"#ffd2b5",ink,2);
    }

    //每次显示界面被调用
    public OnShow(...argList) {
        this.initUI();
    }
    // 初始化label
    initLab() {

    }


    // 初始化UI
    initUI() {

        if (!this._musicConfig) {
            this._musicConfig = DLocal.getMusicConfig();
        }

        this.tgVolume.isChecked = this._musicConfig.bgm_switch == 1;
        if (this._musicConfig.bgm_switch == 1) { // 声音开启
            this.labVolume.string = "开启"
        } else {
            this.labVolume.string = "关闭"
        }

        this.tgShock.isChecked = this._musicConfig.sfx_switch == 1;
        if (this._musicConfig.sfx_switch == 1) { // 音乐开关
            this.labShock.string = "开启"
        } else {
            this.labShock.string = "关闭"
        }
    }

    // 每秒
    OnUpdateSEC() {

    }

    // 每帧
    OnUpdate(dt) {

    }

    // 按钮回调
    OnClick(btnName, btnNode, eventData) {

        if (btnName == "tgVolume") { // 音量
            let isChecked = this.tgVolume.isChecked;
            if (isChecked == true) {
                this._musicConfig.bgm_switch = 1;
                AudioMgr.resumeMusic();
            } else {
                this._musicConfig.bgm_switch = 0;
                AudioMgr.pauseMusic();
            }
            DLocal.setMusicConfig(this._musicConfig);
            this.initUI();

        } else if (btnName == "tgShock") { // 音乐

            let isChecked = this.tgShock.isChecked;
            if (isChecked == true) {
                this._musicConfig.sfx_switch = 1;
            } else {
                this._musicConfig.sfx_switch = 0;
            }
            DLocal.setMusicConfig(this._musicConfig);
            this.initUI();

        } else if (btnName == "btnPlayerInformation") {
            showPlayerInformation(this.node);
        } else if (btnName == "btnClear") { // 清理存档

            if (this.node.getChildByName("ConfirmErase")) return;
            const { shade, body } = modal("ConfirmErase", 632, 463, this.node);
            const center = cc.Label.HorizontalAlign.CENTER;
            skin(body,"ticket");
            lettering(body,"确定清除本机存档？",0,136,521,37,ink);
            label(body,"关卡、英雄、道具和远征纪录都会清除。",0,45,550,24,ink,center);
            lettering(body,"清除后无法恢复。",0,-6,520,27,"#af2727");
            keycap(body,"CancelErase","保留存档",-138,-120,251,84,()=>discard(shade),"mint",28);
            keycap(body,"Erase","确认清除",139,-120,250,84,()=>{
                discard(shade);
                DLocal.clearLocalCache();
                cc.game.end();
            });
        }
    }

    // 关闭回调
    OnClose() {
        closePlayerInformation(this.node);
        const confirm = this.node.getChildByName("ConfirmErase");
        if (confirm) discard(confirm);
    }
}
