import { UIPath } from "../common/UIPath";
import { calculateBattleRewards } from "../data/BattleRewards";
import DLocal from "../data/DLocal";
import UIBase from "../manage/UIBase";
import UIManager from "../manage/UIManager";
import { BattleBriefView, BriefMode, showBattleBrief } from "./BattleBrief";

const { ccclass, property } = cc._decorator;


@ccclass
export default class UIChapterInfo extends UIBase {

    @property(cc.Label)
    private labTitle: cc.Label = null;
    @property(cc.Label)
    private labLevel: cc.Label = null;
    @property(cc.Label)
    private labGoldNum: cc.Label = null;
    @property(cc.Label)
    private labDiamondStar1: cc.Label = null;
    @property(cc.Label)
    private labSweep: cc.Label = null;
    @property(cc.Label)
    private labBattle: cc.Label = null;
    @property(cc.Node)
    private btnSweep: cc.Node = null;
    @property(cc.Toggle)
    private tgOrdinary: cc.Toggle = null;
    @property(cc.Node)
    private imgFinishArr: cc.Node[] = [];
    @property(cc.Node)
    private heroCardArr: cc.Node[] = [];

    private _levelId = 0; // 关卡id
    private _selectLevel = 0; // 选中关卡
    private _eliteId = 0; // 精英id
    private _difficultyId = 0; // 困难
    private _brief: BattleBriefView = null;

    // 初始相当于onLoad
    OnInit() {

    }

    //每次显示界面被调用
    public OnShow(...argList) {
        this.clearBrief();
        this._levelId = argList[0];
        this._selectLevel = this._levelId;
        this._eliteId = this._levelId + 1000;
        this._difficultyId = this._levelId + 2000;
        const guide = DLocal.isGuildChapter();
        this.node.getChildByName("bg").opacity = guide ? 255 : 0;
        this.node.getChildByName("ct").opacity = guide ? 255 : 0;
        if (guide) {
            this.initLab(this._levelId);
            this.tgOrdinary.check();
            return;
        }

        const modes: BriefMode[] = [
            { levelId: this._levelId, name: "普通", available: false, completed: false },
            { levelId: this._eliteId, name: "精英", available: false, completed: false },
            { levelId: this._difficultyId, name: "困难", available: false, completed: false },
        ];
        for (const mode of modes) {
            mode.lockReason = DLocal.getCampaignLockReason(mode.levelId);
            mode.available = !mode.lockReason;
            mode.completed = !!DLocal.getLevelReward(mode.levelId);
        }
        this._brief = showBattleBrief(argList[1] || this._levelId, (plan, levelId) => this.launch(levelId, plan.id),
            () => this.CloseForm(), { parent: this.node, modes, onSweep: levelId => this.sweep(levelId) });
    }

    // 初始化label
    initLab(nowLevelId) {

        let levelItemCfg = DLocal.GetCfgData("zongguanqia")[nowLevelId];
        this.labTitle.string = levelItemCfg.zhangjie;
        this.labLevel.string = levelItemCfg.gqmc;
        this.labGoldNum.string = levelItemCfg.cg_num;

        let isRecv = DLocal.getLevelReward(nowLevelId) != 0;
        this.imgFinishArr[0].active = isRecv;
        this.labDiamondStar1.node.active = !isRecv;
        if (isRecv == false) {
            this.labDiamondStar1.string = levelItemCfg.st_num;
        }

        for (let i = 0; i < this.heroCardArr.length; i++) {
            this.heroCardArr[i].active = false;
        }
        let posX = -159;
        if (nowLevelId == this._levelId) {
            this.heroCardArr[0].active = true;
            this.heroCardArr[1].active = true;
            this.heroCardArr[0].x = posX;
            this.heroCardArr[1].x = posX + 105;
        } else if (nowLevelId == this._eliteId) {
            this.heroCardArr[0].active = true;
            this.heroCardArr[1].active = true;
            this.heroCardArr[2].active = true;
            this.heroCardArr[0].x = posX;
            this.heroCardArr[1].x = posX + 105;
            this.heroCardArr[2].x = posX + 105 * 2;
        } else if (nowLevelId == this._difficultyId) {
            this.heroCardArr[3].active = true;
            this.heroCardArr[1].active = true;
            this.heroCardArr[2].active = true;
            this.heroCardArr[1].x = posX;
            this.heroCardArr[2].x = posX + 105;
            this.heroCardArr[3].x = posX + 105 * 2;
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
        if (btnName == "btnBattle") { // 战斗
            this.launch(this._selectLevel);
        } else if (btnName == "btnSweep") {
            this.sweep(this._selectLevel);
        } else if (btnName == "tgOrdinary") {
            this._selectLevel = this._levelId;
            this.initLab(this._selectLevel);
        } else if (btnName == "tgElite") {
            const locked = DLocal.getCampaignLockReason(this._eliteId);
            if (locked) {
                this.tgOrdinary.check();
                UIManager.ShowForm(UIPath.UIFlyTip, locked);
                return;
            }
            this._selectLevel = this._eliteId;
            this.initLab(this._selectLevel);
        } else if (btnName == "tgDifficulty") {
            const locked = DLocal.getCampaignLockReason(this._difficultyId);
            if (locked) {
                this.tgOrdinary.check();
                UIManager.ShowForm(UIPath.UIFlyTip, locked);
                return;
            }
            this._selectLevel = this._difficultyId;
            this.initLab(this._selectLevel);
        }
    }

    // 关闭回调
    OnClose() {
        this.clearBrief();
    }

    private launch(levelId: number, planId?: string) {
        const locked = DLocal.getCampaignLockReason(levelId);
        if (locked) {
            UIManager.ShowForm(UIPath.UIFlyTip, locked);
            return;
        }
        this.CloseForm();
        UIManager.ShowForm(UIPath.UIBattle, levelId, false, false, undefined, planId);
        UIManager.CloseForm(UIPath.UILevel);
    }

    private sweep(levelId: number) {
        if (!DLocal.getLevelReward(levelId)) {
            UIManager.ShowForm(UIPath.UIFlyTip, "首次通关当前难度后才可扫荡");
            return;
        }
        const rewardList = calculateBattleRewards(levelId);
        if (this._brief) this.CloseForm();
        UIManager.ShowForm(UIPath.UIBattleResults, true, levelId, rewardList, 3, true);
        DLocal.setFinishTaskData(20002, 1);
        DLocal.updateAchievementCount(20002, 1);
    }

    private clearBrief() {
        if (!this._brief) return;
        this._brief.close();
        this._brief = null;
    }
}
