
import { RewardType } from "../common/GameEnum";
import GameEvent from "../common/GameEvent";
import Msg from "../common/Msg";
import { UIPath } from "../common/UIPath";
import DLocal from "../data/DLocal";
import UIBase from "../manage/UIBase";
import UIManager from "../manage/UIManager";
import { putArt } from "./VoyageView";
import { label, colors, plate } from "./CampaignPresentation";

const { ccclass, property } = cc._decorator;

type GuidedView = UIBase & { getGuideFocus?: (path: string) => cc.Node | null };

// 新手引导
@ccclass
export default class UIGuild extends UIBase {

    @property(cc.Mask)
    private mask: cc.Mask = null;
    @property(cc.Node)
    private nodeBlock: cc.Node = null;
    @property(cc.Node)
    private btnNext: cc.Node = null;
    @property(cc.Node)
    private imgHero: cc.Node = null;
    @property(cc.Node)
    private bgInfo: cc.Node = null;
    @property(cc.Label)
    private labContent: cc.Label = null;
    @property(cc.Node)
    private imgFinger: cc.Node = null;
    @property(cc.Node)
    private imgArrow: cc.Node = null;
    @property(cc.Node)
    private btnBack: cc.Node = null;
    @property(cc.Node)
    private nodeStr: cc.Node = null;
    @property(cc.Node)
    private btnReward: cc.Node = null;
    @property(sp.Skeleton)
    private lightRing: sp.Skeleton = null;

    private _guildChapter = 0; // 当前引导章节
    private _nextGuildChapter = 0; // 下一章节id
    private defaultMaskSize: cc.Size = null;
    private trackedFocus: { target: cc.Node; followHand: boolean; followArrow: boolean } | null = null;
    private battleFocusFrame: cc.Graphics = null;
    private battleGuidePanel: cc.Node = null;

    // 初始相当于onLoad
    OnInit() {
        this.defaultMaskSize = this.mask.node.getContentSize();
        this.imgHero.setContentSize(190, 190);
        this.imgHero.setPosition(-237, 204);
        putArt(this.imgHero.getComponent(cc.Sprite), "voyage/chief0");
        const tag = plate(this.imgHero, "OfficerName", 180, -62, 180, 52, colors.plate, colors.brass, 8);
        label(tag, "舰长  ·  白澜", 0, 0, 164, 24, colors.brass, cc.Label.HorizontalAlign.CENTER, true);
        this.labContent.fontSize = 29;
        this.labContent.lineHeight = 43;
        this.labContent.verticalAlign = cc.Label.VerticalAlign.CENTER;
        const frame = new cc.Node("BattleGuideFrame");
        this.mask.node.parent.addChild(frame);
        frame.setSiblingIndex(this.mask.node.getSiblingIndex() + 1);
        this.battleFocusFrame = frame.addComponent(cc.Graphics);
        frame.active = false;
        this.battleGuidePanel = plate(this.bgInfo, "BattleGuidePanel", 0, 0, this.bgInfo.width, this.bgInfo.height,
            colors.plate, colors.border, 12);
        this.battleGuidePanel.active = false;
    }

    //每次显示界面被调用
    public OnShow(...argList) {

        GameEvent.addEventHandler(Msg.UPDATE_GUILD_STEP, this.updateGuildStepFunc.bind(this), this);
        GameEvent.addEventHandler(Msg.UPDATE_CLOSE_GUILD, this.updateCloseFunc.bind(this), this);
        GameEvent.addEventHandler(Msg.UPDATE_CLOSE_GUILD_MASK, this.updateCloseMask.bind(this), this);
        this._guildChapter = argList[0];
        this.initUI();
    }

    // 初始化
    initUI() {
        this.updateCloseMask();
        this.imgHero.active = false;
        this.bgInfo.active = false;
        this.labContent.node.active = false;
        this.imgArrow.active = false;
        this.btnBack.active = false;
        this.btnNext.active = false;
        this.btnReward.active = false;
        this.nodeStr.y = 0;

        // if (DLocal.isGuildChapter(this._guildChapter)) {
        //     this.OnClose_Click();
        //     return;
        // }
        if (this._guildChapter == 8) {
            this.nodeStr.y = -300;
        }
        let guildData = DLocal.getGuildChapterData(this._guildChapter);
        if (!guildData) {
            this.CloseForm();
            return;
        }

        if (guildData.str) {
            this.battleGuidePanel.active = true;
            this.bgInfo.getComponent(cc.Sprite).enabled = false;
            this.imgHero.active = true;
            this.bgInfo.active = true;
            this.labContent.node.active = true;
            this.labContent.string = guildData.str;
            this.btnBack.active = true;
            this.btnNext.active = true;
        }

        this._nextGuildChapter = guildData.nextId;
        const { ringPath, arrowPath, handPath } = guildData;
        if (ringPath || arrowPath || handPath) {
            const view: GuidedView = UIManager.getViewClass(guildData.view);
            if (!view) {
                this.CloseForm();
                return;
            }
            const ringTarget = ringPath && this.findTarget(view, ringPath);
            if (ringTarget) {
                this.btnNext.active = false;
                if (ringTarget.width > 0 && ringTarget.height > 0) {
                    // Dialog animations and scroll layout can move any guided control after opening.
                    this.trackedFocus = { target: ringTarget, followHand: ringPath === handPath, followArrow: ringPath === arrowPath };
                    this.mask.type = cc.Mask.Type.RECT;
                    this.layoutTrackedFocus();
                } else {
                    this.showLegacyMask(ringTarget);
                    this.lightRing.node.active = true;
                    this.lightRing.node.setPosition(this.targetPosition(ringTarget, this.lightRing.node.parent));
                    this.lightRing.setAnimation(0, this.lightRing.animation, true);
                }
            }
            const arrowTarget = arrowPath && this.findTarget(view, arrowPath);
            if (arrowTarget) {
                this.positionArrow(arrowTarget);
                this.imgArrow.active = true;
            }
            const handTarget = handPath && this.findTarget(view, handPath);
            if (handTarget) {
                this.positionHand(handTarget);
                this.imgFinger.active = true;
                if (!this.trackedFocus) this.showLegacyMask(handTarget);
            }
        }
        if (this._guildChapter == 6 || this._guildChapter == 8) { // 查看银币
            this.btnNext.active = true;
        }
        if (this._guildChapter == 28) { // 最后一关
            this.btnReward.active = true;
            this.btnNext.active = false;
        }
    }

    // 初始化label
    initLab() {
    }

    updateGuildStepFunc() {
        this.nextStep();

        if (this._guildChapter != 0) {
            DLocal.setGuildChapterIdx(this._guildChapter);
        }
    }

    // 引导下一步
    nextStep() {

        if (this._nextGuildChapter == 0 || this._guildChapter == 15 || this._guildChapter == 19) {
            GameEvent.dispatchEvent(Msg.NOTICE_CREATE_MONSTER);
            this._guildChapter = this._nextGuildChapter;
            DLocal.setGuildChapterIdx(this._guildChapter);
            this.OnClose_Click();
            return;
        }
        this._guildChapter = this._nextGuildChapter;
        this.initUI();
        DLocal.setGuildChapterIdx(this._guildChapter);
    }

    private findTarget(view: GuidedView, path: string): cc.Node | null {
        return view.getGuideFocus?.(path) || cc.find(path, view.node);
    }

    private targetPosition(target: cc.Node, parent: cc.Node): cc.Vec2 {
        return parent.convertToNodeSpaceAR(target.convertToWorldSpaceAR(cc.v2()));
    }

    private positionHand(target: cc.Node) {
        const { x, y } = this.targetPosition(target, this.imgFinger.parent);
        this.imgFinger.setPosition(x + 100, y);
    }

    private positionArrow(target: cc.Node) {
        const { x, y } = this.targetPosition(target, this.imgArrow.parent);
        this.imgArrow.setPosition(x, y + 60);
    }

    private showLegacyMask(target: cc.Node) {
        this.mask.type = cc.Mask.Type.ELLIPSE;
        this.mask.node.setContentSize(this.defaultMaskSize);
        this.mask.node.setPosition(this.targetPosition(target, this.mask.node.parent));
        this.mask.enabled = true;
    }

    private layoutTrackedFocus() {
        const { target, followHand, followArrow } = this.trackedFocus;
        const maskNode = this.mask.node;
        const frame = this.battleFocusFrame.node;
        if (!cc.isValid(target, true) || !target.activeInHierarchy) {
            this.mask.enabled = false;
            frame.active = false;
            return;
        }
        this.mask.enabled = true;
        const left = -target.width * target.anchorX;
        const bottom = -target.height * target.anchorY;
        const right = left + target.width;
        const top = bottom + target.height;
        const points = [cc.v2(left, bottom), cc.v2(right, bottom), cc.v2(right, top), cc.v2(left, top)]
            .map(point => maskNode.parent.convertToNodeSpaceAR(target.convertToWorldSpaceAR(point)));
        const xs = points.map(point => point.x);
        const ys = points.map(point => point.y);
        const x = (Math.min(...xs) + Math.max(...xs)) / 2;
        const y = (Math.min(...ys) + Math.max(...ys)) / 2;
        const width = Math.max(...xs) - Math.min(...xs) + 12;
        const height = Math.max(...ys) - Math.min(...ys) + 12;
        if (frame.active && Math.abs(x - maskNode.x) < .1 && Math.abs(y - maskNode.y) < .1 &&
            Math.abs(width - maskNode.width) < .1 && Math.abs(height - maskNode.height) < .1) return;

        maskNode.setPosition(x, y);
        maskNode.setContentSize(width, height);
        if (followHand) this.positionHand(target);
        if (followArrow) this.positionArrow(target);
        frame.setPosition(x, y);
        frame.active = true;
        this.battleFocusFrame.clear();
        this.battleFocusFrame.lineWidth = 2.5;
        this.battleFocusFrame.strokeColor = cc.color(255, 205, 132);
        this.battleFocusFrame.roundRect(-width / 2, -height / 2, width, height, 8);
        this.battleFocusFrame.stroke();
    }

    updateCloseFunc() {
        if (this._guildChapter == 9 || this._guildChapter == 15) {// 开始生成怪物
            GameEvent.dispatchEvent(Msg.NOTICE_CREATE_MONSTER);
        }
        if (this._nextGuildChapter != 0) {
            this._guildChapter = this._nextGuildChapter;
        }

        DLocal.setGuildChapterIdx(this._guildChapter);
        this.CloseForm();
    }

    // 关闭mask
    updateCloseMask() {
        this.trackedFocus = null;
        this.battleFocusFrame.node.active = false;
        this.mask.enabled = false;
        this.lightRing.node.active = false;
        this.imgFinger.active = false;
    }

    // 每秒
    OnUpdateSEC() {
    }

    // 每帧
    OnUpdate(dt) {
        if (this.trackedFocus) this.layoutTrackedFocus();
    }

    // 按钮回调
    OnClick(btnName, btnNode, eventData) {
        console.log(btnName)

        if (btnName == "btnBack") { // 返回
            this.nextStep();
        } else if (btnName == "btnNext") { // 下一步
            this.nextStep();
        } else if (btnName == "btnClick") { // 点击

        } else if (btnName == "btnReward") { // 领取奖励

            let rewardList = [];
            let rewardCfg = DLocal.GetCfgData("xsyd-jiangli");
            for (const key in rewardCfg) {
                if (rewardCfg[key]) {
                    rewardList.push({ "id": rewardCfg[key].yx_id, "count": rewardCfg[key].yx_num, "rewardType": RewardType.Hero });
                }
            }
            UIManager.ShowForm(UIPath.UIReward, rewardList, () => {
                GameEvent.dispatchEvent(Msg.UPDATE_HERO);
            });
            DLocal.saveGuildChapterIdx(28);

            this.CloseForm();
        }

        if (this._guildChapter != 0) {
            console.log("------- this._guildChapter = " + this._guildChapter)
            DLocal.setGuildChapterIdx(this._guildChapter);
        }
    }

    // 关闭回调
    OnClose() {
        this.trackedFocus = null;
        if (this._nextGuildChapter != 0) {
            this._guildChapter = this._nextGuildChapter;
        }

        DLocal.setGuildChapterIdx(this._guildChapter);
    }
}
