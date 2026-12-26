
import { MusicPath } from "../common/GameEnum";
import GameEvent from "../common/GameEvent";
import Msg from "../common/Msg";
import { UIPath } from "../common/UIPath";
import { calculateBattleRewards } from "../data/BattleRewards";
import DLocal from "../data/DLocal";
import AudioMgr from "../manage/AudioMgr";
import UIBase from "../manage/UIBase";
import UIManager from "../manage/UIManager";
import Utils from "../utils/Utils";
import Hero from "./Hero";
import Monster from "./Monster";
import { BattlePlan, getBattlePlan } from "./BattlePlans";
import { drawRecruitment, recruitmentCost, RecruitmentHero, ReservedOffer } from "./BattleRecruitment";
import BattlePresentation, { RecruitmentOfferView } from "./BattlePresentation";
import { releaseBattleTheatre, setBattleTheatre, colorNightSea } from "./BattleTheatre";
import BattleClock, { BattleRate } from "./BattleClock";
import { getMonsterPrefabPath } from "./MonsterAppearance";
import BattleCommandDisplay from "./BattleCommandDisplay";
import { castHeroUltimate, getHeroUltimate, HERO_ULTIMATE_UNLOCK_LEVEL } from "./HeroUltimates";
import { art, lettering, ink, cream, changeArt } from "./Wharf";
import { trackMission } from "./Commissions";
import { beasts, beastOf, captains, currents, logbook, relicDraft, relics, saveLog, saveSurvival, survivalRow, todayIndex } from "./Voyage";
import { chooseRelic, discard, picture, showDebrief } from "./VoyageView";
import { bindPress } from "./CampaignPresentation";
import { defaultWarship, getSelectedWarship, getWarshipHull, Warship, warships } from "./Warships";
import { NightOptions, wakeBook, writeWake, nightWave, titans, raiders, pilots } from "./StarWake";
import TideCannon from "./TideCannon";
import { nightEnd, choosePass } from "./NightHarbor";

const { ccclass, property } = cc._decorator;


@ccclass
export default class UIBattle extends UIBase {

    protected get cleanupOnClose(): boolean {
        // The battle view is cached. Its generated controls keep their touch listeners between battles.
        return false;
    }

    @property(cc.Label)
    private labUnLockCost: cc.Label = null;
    @property(cc.Label)
    private labRefreshCost: cc.Label = null;
    @property(cc.Label)
    private labGold: cc.Label = null;
    @property(cc.Label)
    private labPlayerHp: cc.Label = null;
    @property(cc.Label)
    private labLevelName: cc.Label = null;

    @property(cc.Prefab)
    private silvercoin: cc.Prefab = null;
    @property(cc.Prefab)
    private monsterDie: cc.Prefab = null;
    @property(cc.Node)
    private labMonsterHurt: cc.Node = null;
    @property(cc.Node)
    private nodeSilver: cc.Node = null;
    @property(cc.Node)
    private nodeMonsterBirth: cc.Node = null;
    @property(cc.Node)
    private nodeSkill: cc.Node = null;
    @property(cc.ProgressBar)
    private pbPlayer: cc.ProgressBar = null;
    @property(cc.Node)
    private nodeShield: cc.Node = null;
    @property(cc.Label)
    private labShield: cc.Label = null;
    @property(cc.Node)
    private nodeBoss: cc.Node = null;
    @property(cc.ProgressBar)
    private pbBoss: cc.ProgressBar = null;
    @property(cc.Label)
    private labTitle: cc.Label = null;
    @property(cc.Label)
    private labWarshipHurt: cc.Label = null;
    @property(cc.Node)
    private nodePos1: cc.Node = null;
    @property(cc.Node)
    private nodePos2: cc.Node = null;
    @property(cc.Node)
    private nodePos3: cc.Node = null;
    @property(sp.Skeleton)
    private spWarship: sp.Skeleton = null;
    @property(cc.LabelAtlas)
    private generalAtlas: cc.LabelAtlas = null;
    @property(cc.LabelAtlas)
    private criticalAtlas: cc.LabelAtlas = null;
    @property(cc.Node)
    private nodeBloodAction: cc.Node = null;
    @property(cc.Node)
    private nodeDown: cc.Node = null;
    @property(cc.Node)
    private nodeWarship: cc.Node = null;
    @property(cc.Node)
    private nodeFetter: cc.Node = null;

    @property(cc.Sprite)
    private bgHeroCardArr: cc.Sprite[] = [];
    @property(cc.Sprite)
    private heroCardArr: cc.Sprite[] = [];
    @property(cc.Node)
    private lockArr: cc.Node[] = [];
    @property(cc.Node)
    private heroAnimArr: cc.Node[] = [];
    @property(cc.Sprite)
    private heroStarArr: cc.Sprite[] = []; // 英雄星级
    @property(cc.Node)
    private heroClickArr: cc.Node[] = []; // 上阵英雄的点击事件

    private _unlockIndex = 0; // 解锁等级
    private _nowGameLevel = 1001; // 当前游戏关卡
    private _haveHeroList = []; // 拥有的英雄数据
    private _selectHero: (number | null)[] = [];
    private _reservedOffer: ReservedOffer | null = null;
    private _offerRevision = 0;
    private _recruitmentPending = false;
    private _hasRecruitmentAlternatives = false;
    private _isGuideBattle = false;
    private _battleRun = 0;
    private _recruits = 0;
    readonly battleClock = new BattleClock();
    private _battlePresentation: BattlePresentation | null = null;
    private _battleHeroMap = {}; // 上阵英雄
    private _isSlow = false;
    private _waveIdx = 0; // 第几波怪物
    private _waveArrivalsPending = false;
    private _wavesStarted = false;

    private _monsterBattleArr = {}; // 上阵怪物
    private _monsterLowerArr: Record<string, cc.Node[]> = {};
    private pooledMonsters = 0;
    private _monsterPrefabPaths = new WeakMap<cc.Node, string>();

    private _HeroBattleArr = []; // 上阵英雄
    private _heroLowerArr = []; // 下阵英雄

    private _bulleLowerArr = {}; // 下阵子弹

    private _silverArr = []; // 怪物掉落的银币
    private _monsterAnmiArr = []; // 怪物死亡动画
    private _monsterHurtArr = []; // 怪物飘伤害

    private _heroAllBlood = 0; // 所有玩家血量
    private _playerNowBlood = 0; // 当前玩家血量
    private _monsterPosArr = [-182, -130, -78, -26, 27, 79, 131, 184];
    private _monsterZIndex = 300; // 怪物层级

    private _silverNum = 0; // 拥有的银币数量
    private _refreshConsume = 0; // 刷新所消耗
    private _nowWarshipLevel = 1; // 战舰等级
    private _warshipConsume = 0; // 战舰消耗

    private _isCopyBattle = false; // 是否是副本战斗
    private _heroStarMap = {};// 英雄星级
    private _maxStar = 5; // 最大星星
    private _isBattleEnd = false; // 是否战斗结束

    private _transmitArr = [];
    private _battleHeroList = [];
    private _shieldValue = 0; // 护盾加成
    private _skillAnmiMap = {}; // 技能列表
    private _heroWork = null; // 上阵特效
    private _heroUpGrade = null; // 升级特效
    private _fzblAnmi1 = null; // 风之壁垒特效1
    private _fzblAnmi2 = null; // 风之壁垒特效2
    private _settlementTimer = null; // 结算定时器
    private _bossBulletId = 1; // boss子弹id
    private _monsterBulletId = 1; // 怪物子弹id
    private _warshipHurtList: cc.Node[] = []; // 战舰伤害列表
    private _fetterMap = {}; // 羁绊Map
    private _battlePlan: BattlePlan = getBattlePlan("standard");
    private _warship: Warship = defaultWarship;
    private _warshipShots = 0;
    private _warshipAttack = 0;
    private _commandDisplay: BattleCommandDisplay | null = null;
    private readonly _heroUltimateReadyAt = new Map<number, number>();
    private readonly _ultimateHeroTypes: number[] = [];
    private readonly _heroPressStarted = new Map<cc.Node, number>();
    private _ultimateShield = 0;
    private _ultimateShieldTimer: number | null = null;


    //每次显示界面被调用
    private survival = false;
    private voyageDay = 0;
    private captain = -1;
    private orderButton: cc.Node = null;
    private orderTime: cc.Label = null;
    private orderReady = 0;
    private lastTick = -1;
    private victories = 0;
    private orders = 0;
    private cleared = 0;
    private baseHull = 0;
    private powers: number[] = [];
    private interruption: cc.Node = null;
    private choosing = false;
    private priority: Monster = null;
    private priorityId = 0;
    private lastLane = -1;
    private nextBadge = 0;
    private hidden = false;
    private lastTip = 0;
    private damageCount = 0;
    public lightEffects = false;
    private cannon:TideCannon=null;
    private night:NightOptions=null;
    private danger=false;
    private aid=false;

    private loadGuns(){
        this.cannon=new TideCannon({
            root:this.node,clock:this.battleClock,enemies:this.nodeMonsterBirth,night:!!this.night,
            pilot:this.night?this.night.pilot:wakeBook().pilot,
            focus:()=>this.priorityTarget,light:()=>this.lightEffects,
            blocked:()=>this._isBattleEnd||this.choosing||this.hidden||cc.director.isPaused(),
            hint:s=>this._battlePresentation.feedback(s),
            silver:n=>this.grantSilver(n),
            repair:f=>this.backBlood(Math.ceil(f*this._heroAllBlood)),
            disaster:i=>{
                if(i===1)this.orderReady=Math.max(this.orderReady,this.battleClock.nowMs)+5000;
                const damage=Math.ceil(this._heroAllBlood*[.16,.12,.22][i]);
                this._battlePresentation.feedback(titans[i].attack+"  ·  "+titans[i].effect,"warning");
                if(this.getTotalShieldBlood()>0)this.setShieldBlood(damage);
                else this.hurtHeroUpdateBlood(damage);
            }
        });
    }

    private initVoyage(endless: boolean) {
        this.survival = endless;
        this.voyageDay = todayIndex();
        this.captain = this._isGuideBattle || this._isCopyBattle ? -1 : logbook().captain;
        this.lightEffects = logbook().light;
        this.orderReady = this.victories = this.orders = this.cleared = this.nextBadge = this.lastTip = 0;
        this.powers = relics.map(() => 0);
        this.baseHull = this._heroAllBlood;
        this.lastTick = this.lastLane = -1;
        this.priority = null;
        if (this.orderButton) discard(this.orderButton);
        this.orderButton = null;
        if (!this._isGuideBattle) {
            cc.game.on(cc.game.EVENT_HIDE, this.hideVoyage, this);
            cc.game.on(cc.game.EVENT_SHOW, this.restoreVoyage, this);
        }
        if (this.captain < 0) return;
        this.loadGuns();
        if(this.night){
            this.grantSilver(25);
            this.labLevelName.string="逐鲸夜航";
        }
        if (endless) {
            this.grantSilver(currents[this.voyageDay % currents.length].start);
            this.labLevelName.string = "无尽远征";
        }
        const captain = captains[this.captain];
        // At the outer edge of the battlefield, clear of the deployment slots and capsule.
        const node = this.orderButton = art(this.node,"leaf",0,0,128,152,"CaptainOrder");
        node.zIndex = 400;
        this.alignOrder();
        picture(node, "Officer", 0, 33, 98, "voyage/chief" + this.captain);
        lettering(node,captain.order,0,-22,116,24,cream);
        this.orderTime = lettering(node,"",0,-49,110,21,"#ffe09a");
        bindPress(node, () => this.issueOrder());
        this.updateOrder();
        this.node.on(cc.Node.EventType.SIZE_CHANGED, this.alignOrder, this);
    }

    private alignOrder() {
        if (!this.orderButton) return;
        const w = this.node.width || 750;
        this.orderButton.x = w / 2 - 76;
        this.orderButton.y = Math.max(-54, 612 - this.node.height / 2);
    }

    private hideVoyage() {
        this.cannon?.cancel();
        this.hidden = !this._isBattleEnd && !this.choosing && !cc.director.isPaused();
    }

    private restoreVoyage() {
        if (!this.hidden) return;
        this.hidden = false;
        if (!this._isBattleEnd && !this.choosing && !cc.director.isPaused() && !UIManager.isOpenViewByName(UIPath.UIBattleQuit)) {
            UIManager.ShowForm(UIPath.UIBattleQuit);
        }
    }

    private updateOrder() {
        if (!this.orderButton || !this.orderButton.active) return;
        const cd = Math.max(0, Math.ceil((this.orderReady - this.battleClock.nowMs) / 1000));
        if (cd === this.lastTick) return;
        this.lastTick = cd;
        this.orderTime.string = cd ? cd + " 秒" : "点击施放";
        changeArt(this.orderButton,cd?"pearl":"leaf");
        this.orderButton.opacity = cd ? 216 : 255;
    }

    private grantSilver(amount: number) {
        if (amount <= 0) return;
        this._silverNum += amount;
        this.updateSliver();
        this.updateHeroConsumeColor();
        this.updateAirshipConsumeColor();
    }

    private issueOrder() {
        if (this._isBattleEnd || this.choosing || this.captain < 0 || cc.director.isPaused()) return;
        if (this.battleClock.nowMs < this.orderReady) {
            this.recruitmentTip("指令冷却中 · 还需 " + this.lastTick + " 秒");
            return;
        }
        const enemies: Monster[] = [];
        for (const n of this.nodeMonsterBirth.children) {
            const m = n.getComponent(Monster);
            if (m?.canTakeCommandDamage) enemies.push(m);
        }
        if (!enemies.length) { this.recruitmentTip("等待敌人进入战场"); return; }
        const captain = captains[this.captain];
        const points: cc.Vec2[] = [];
        enemies.sort((a,b) => this.captain === 3 ? a.getBlood() - b.getBlood() : a.node.y - b.node.y);
        const blast = (m: Monster, amount: number, boss: number) => {
            if (points.length < 6) points.push(m.node.convertToWorldSpaceAR(cc.v2()));
            m.playHurt(Math.ceil(m.maximumLife * (m.isBossEncounter ? boss : amount)), true);
        };
        switch (this.captain) {
            case 0:
                enemies.slice(0, 4).forEach(m => blast(m, .32, .07));
                break;
            case 1:
                this.backBlood(Math.ceil(this._heroAllBlood * .1));
                this.addUltimateShield(this._heroAllBlood * .08, 6000);
                break;
            case 2:
                enemies.forEach(m => {
                    m.applyCommandSlow(m.isBossEncounter ? .675 : .35, 5000);
                    blast(m, .14, .07);
                });
                break;
            case 3:
                this.grantSilver(9);
                this._heroUltimateReadyAt.forEach((deadline, id) => this._heroUltimateReadyAt.set(id, Math.max(0, deadline - 6000)));
                enemies.slice(0, 2).forEach(m => blast(m, .24, .045));
                break;
        }
        this.orderReady = this.battleClock.nowMs + captain.seconds * 1000 * (1 - .15 * this.powers[2]);
        this.orders++;
        trackMission("orders");
        this.updateOrder();
        this.updateUltimateBadges();
        if (!this.lightEffects) this._commandDisplay.play(this.orderButton.convertToWorldSpaceAR(cc.v2()), points, captain.color);
        this._battlePresentation.feedback(captain.name + " · " + captain.order);
        AudioMgr.playEffect(MusicPath.RISELEVEL);
    }

    public focusEnemy(monster: Monster) {
        if (this._isGuideBattle || this._isBattleEnd || this.choosing || cc.director.isPaused()) return;
        const clear = this.priority === monster;
        if (this.priority) this.priority.markPriority(false);
        this.priority = clear ? null : monster;
        this.priorityId = monster.encounter;
        if (this.priority) monster.markPriority(true);
        const species = beasts[monster.species]||raiders[monster.species-9];
        this._battlePresentation.feedback(clear ? "已恢复自动索敌" : species ? "集火" + species.name + " · " + species.tip : "已集火 · 点左侧炮手轰击目标");
    }

    public get priorityTarget(): Monster | undefined {
        if (this.priority?.isActiveEncounter(this.priorityId) && this.priority.canTakeCommandDamage) return this.priority;
    }

    public showPulse(m: Monster, text: string) {
        if (this.battleClock.nowMs - this.lastTip > 3300) {
            this._battlePresentation.feedback(text, "warning");
            this.lastTip = this.battleClock.nowMs;
        }
    }

    public scaleStrike(amount: number, boss: boolean) {
        if (this.captain < 0) return amount;
        const risk=this.night?this.cannon.score.risk:0;
        const scale = (1 + .12 * this.powers[0] + .15*risk + (this.captain === 0 ? .05 : 0)) * (boss ? 1 + .35 * this.powers[6] : 1)
            * (boss && this.cannon?.guarding ? .42 : 1);
        return amount > 0 ? Math.max(1, Math.round(amount * scale)) : 0;
    }

    public enemyFelled(m: Monster) {
        this.cannon?.killed(m);
        if(m.isBossEncounter)this.hideBossBlood();
        if (this.priority === m) this.priority = null;
        this.victories++;
        if (this.captain >= 0 && m.isBossEncounter) trackMission("boss");
        if(this.night&&m.isBossEncounter){
            writeWake({seen:wakeBook().seen|(1<<(m.species-6))});return;
        }
        if (m.species < 0 || m.species >= beasts.length) return;
        trackMission("beast");
        const bit = 1 << m.species;
        if (!(logbook().catalog & bit)) saveLog({ catalog: logbook().catalog | bit });
        if (m.species === 4) this._battlePresentation.feedback("藏金海龟 · 额外获得 10 银币");
    }

    private creatureIndex(wave: number) {
        if(this.night)return -1;
        return this.survival ? (this.voyageDay + wave) % beasts.length : beastOf(this._nowGameLevel, wave);
    }

    private clearWave() {
        this.cleared = this._waveIdx;
        if (this.survival) saveSurvival(this.voyageDay, this.cleared);
        if (this.captain < 0) { this.startWave(); return; }
        const regen = this.powers[3] * .03 + (this.captain === 1 ? .02 : 0);
        if (regen > 0) this.backBlood(Math.ceil(this._heroAllBlood * regen));
        const run = this._battleRun;
        if(this.night&&this.cleared%3===0){
            this.choosing=true;
            this.cannon.cancel();
            this.interruption=choosePass(this.node,this.cleared,this._playerNowBlood/this._heroAllBlood,risk=>{
                if(!this.isBattleActive(run)||!this.choosing)return;
                this.interruption=null;this.choosing=false;
                cc.director.resume();
                this.danger=risk;this.aid=!risk;
                if(risk)this.cannon.score.risk++;
                else {this.backBlood(Math.round(this._heroAllBlood*.25));this.grantSilver(25)}
                this.startWave();
            });
            cc.director.pause();return;
        }
        if (this.night ? this.cleared%3!==1 : this.cleared !== 2 && this.cleared % 5 !== 0) { this.startWave(); return; }
        this.cannon?.cancel();
        const next = this.night ? raiders[Math.floor(this.cleared/3)] : beasts[this.creatureIndex(this.cleared + 1)];
        this.choosing = true;
        this.interruption = chooseRelic(this.node, this.cleared, relicDraft(this.powers), next.name + " · " + next.tip, id => {
            if (!this.isBattleActive(run) || !this.choosing) return;
            this.interruption = null;
            this.choosing = false;
            cc.director.resume();
            this.powers[id]++;
            trackMission("relic");
            if (id === 2) this.orderReady = 0;
            if (id === 3) this.backBlood(Math.ceil(.18 * this._heroAllBlood));
            if (id === 4) this.grantSilver(12);
            if (id === 5) {
                const increase = Math.ceil(this.baseHull * .18);
                this._heroAllBlood += increase;
                this.backBlood(increase);
            }
            if (id === 7) { this.grantSilver(36); this.backBlood(Math.ceil(this._heroAllBlood * .08)); }
            if (id === 9) { this.grantSilver(20); this._heroUltimateReadyAt.clear(); }
            if (id === 10) {
                if (this._playerNowBlood >= this._heroAllBlood) this.grantSilver(30);
                else this.backBlood(Math.ceil(this._heroAllBlood * .35));
            }
            this.updateUltimateBadges();
            this.updateOrder();
            this.startWave();
            this._battlePresentation.feedback("已打捞 · " + relics[id].name);
        });
        cc.director.pause();
    }

    private finishVoyage(reason?: string) {
        saveSurvival(this.voyageDay, this.cleared);
        this.interruption = showDebrief(this.node, this.cleared, this.victories, this.orders, logbook().best, reason,
            () => UIManager.ShowForm(UIPath.UIBattle, 10004, false, false, undefined, "standard", true),
            () => {
                GameEvent.dispatchEvent(Msg.OPEN_MAIN_VIEW);
                UIManager.closeOther();
            });
    }

    private settleNight(reason?:string){
        const opt=this.night;
        this.cannon.dispose();
        AudioMgr.playEffect(this.cleared===9?MusicPath.BATTLEWIN:MusicPath.BATTLEFAIL);
        this.interruption=nightEnd(this.node,opt,this.cannon.score,this.cleared,this._playerNowBlood/this._heroAllBlood,reason,
            ()=>UIManager.ShowForm(UIPath.UIBattle,10004,false,false,undefined,"standard",false,opt),
            ()=>{GameEvent.dispatchEvent(Msg.OPEN_MAIN_VIEW);UIManager.closeOther()});
    }

    public OnShow(...argList) {

        AudioMgr.playBattleMusic();
        this.stopBattleCallbacks();
        this.night=argList[6]&&pilots[argList[6].pilot]?{pilot:argList[6].pilot,high:!!argList[6].high&&!!wakeBook().clears}:null;
        this.danger=this.aid=false;
        this._battlePlan = getBattlePlan(argList[4]);
        this._fetterMap = {};
        this._heroStarMap = {}; // 英雄身的星级
        GameEvent.addEventHandler(Msg.DELETE_BATTLE_HERO, this.deleteBattleHeroFunc.bind(this), this);
        GameEvent.addEventHandler(Msg.UPDATE_MONSTER_START, this.updateMonsterStartFunc.bind(this), this);
        GameEvent.addEventHandler(Msg.NOTICE_CREATE_MONSTER, this.updateMonsterStartFunc.bind(this), this);

        this.deleteAllSkill();
        this.removeWarshipHurt();
        this._waveIdx = 0;
        this._waveArrivalsPending = false;
        this._monsterZIndex = 300;
        this._recruits = 0;
        this._warshipShots = 0;

        let isGuild = argList[2]; // 是否新手引导
        this._isGuideBattle = !!isGuild;
        this._warship = this._isGuideBattle || this.night ? defaultWarship : getSelectedWarship();
        if (!this._battlePresentation) {
            this._battlePresentation = new BattlePresentation(this.node, index => this.toggleReservedOffer(index),
                rate => this.setBattleRate(rate), () => {
                    if (!this._isGuideBattle && !this.choosing && !this.hidden && !cc.director.isPaused()) this.refreshRecruitment();
                });
        }
        if (!this._commandDisplay) {
            this._commandDisplay = new BattleCommandDisplay(this.heroClickArr, this.heroAnimArr[0].parent,
                this.nodeMonsterBirth.parent, this.battleClock, index => {
                    const data = this.heroClickArr[index].getComponent(cc.Button).clickEvents[0].customEventData;
                    this.tryHeroUltimate(Number(data));
                });
            for (const button of this.heroClickArr) {
                button.on(cc.Node.EventType.TOUCH_START, () => this._heroPressStarted.set(button, new Date().getTime()), this);
                button.on(cc.Node.EventType.TOUCH_CANCEL, () => this._heroPressStarted.delete(button), this);
            }
        }
        this._commandDisplay.setArmed(this._warship.attackIntervalMs > 0);
        this._battlePresentation.clearFeedback();
        this._battlePresentation.setSpeed(1, false);
        let guildCallback = argList[3]; // 新手引导
        if (!argList[1]) { // 是否为副本
            this._isCopyBattle = false;
        } else {
            this._isCopyBattle = true;
        }

        this._monsterBattleArr = {};

        let monsterArr = [];
        for (let i = 0; i < this.nodeMonsterBirth.childrenCount; i++) {
            if (this.nodeMonsterBirth.children[i]) {
                monsterArr.push(this.nodeMonsterBirth.children[i]);
            }
        }
        for (let i = 0; i < monsterArr.length; i++) {
            if (monsterArr[i]) {
                monsterArr[i].destroy();
            }
        }

        let skillArr = [];
        for (let i = 0; i < this.nodeSkill.childrenCount; i++) {
            if (this.nodeSkill.children[i]) {
                skillArr.push(this.nodeSkill.children[i]);
            }
        }
        for (let i = 0; i < skillArr.length; i++) {
            if (skillArr[i]) {
                skillArr[i].destroy();
            }
        }
        this.deleteAllHero();
        this.deleteSkillFetter();

        DLocal.deleteAllSkill();
        for (let i = 0; i < this.heroStarArr.length; i++) {
            this.heroStarArr[i].node.active = false;
            this.heroClickArr[i].active = false;
        }
        this._unlockIndex = 0;
        this._selectHero = [];
        this._reservedOffer = null;
        this._hasRecruitmentAlternatives = false;

        this._shieldValue = 0;
        this._battleHeroMap = {};
        this._battleHeroList = [];
        this.pbPlayer.progress = 1;
        this._nowGameLevel = argList[0];
        setBattleTheatre(this.node, this._nowGameLevel, this._isCopyBattle, !!this.night);

        this.loadShield();

        this.getHaveHeroData();
        if(this.night)this._haveHeroList=Array.from({length:12},(_,i)=>({id:101003+i*1000,count:1}));
        this.initHeroStand(this._unlockIndex);

        this.initRefreshAndUp();
        this.initPlayerBlood();
        this._isBattleEnd = false;
        this.updateHeroConsumeColor();
        this.updateAirshipConsumeColor();

        this.updateWaveCount();

        this.rollOffers(this.recruitmentPool(), false);

        this.hideBossBlood();

        let levelCfg = DLocal.GetCfgData("zongguanqia")[this._nowGameLevel];
        this.labLevelName.string = this._isCopyBattle ? "逆水行舟" : levelCfg.gqmc;
        this.initVoyage(argList[5] === true);
        if (!this._isGuideBattle) this.updateMonsterStartFunc();
        this.prepareWarshipCannon();
        if (guildCallback) guildCallback();
    }

    // 获取拥有的英雄数据
    getHaveHeroData() {
        // this._nowGameLevel = DLocal.getLevelData(); // 保存关卡

        let allHero = DLocal.getHeroList();
        this._haveHeroList = [];
        let nowLimitHero = DLocal.getNowLimitHeroList();
        for (let i = 0; i < allHero.length; i++) {
            let isLimit = false;
            for (let j = 0; j < nowLimitHero.length; j++) {
                if (allHero[i].id == nowLimitHero[j].id) {
                    isLimit = true;
                    break;
                }
            }
            if (isLimit != true) {
                this._haveHeroList.push(allHero[i]);
            }
        }
    }

    // 添加玩家英雄数据
    addHaveHero(heroId) {
        if (!this._haveHeroList) {
            this._haveHeroList = [];
        }
        let isHave = false;
        for (let i = 0; i < this._haveHeroList.length; i++) {
            if (this._haveHeroList[i]["id"] == heroId) {
                isHave = true;
                break;
            }
        }
        if (isHave == false) {
            this._haveHeroList.push({ "id": heroId, "count": 0 });
        }
    }

    // 通过解锁第几个去加载对应的底座数据
    initHeroStand(index) {
        for (let i = 0; i < this.heroAnimArr.length; i++) {
            if (index >= i) {
                this.heroAnimArr[i].active = false;
                this.lockArr[i].active = false;
            } else {
                this.heroAnimArr[i].active = false;
                this.lockArr[i].active = true;
            }
            for (let j = 0; j < this.heroAnimArr[i].childrenCount; j++) {
                if (this.heroAnimArr[i].children[j]) {
                    this.heroAnimArr[i].children[j].destroy();
                }
            }
        }
    }

    // 计算当前玩家血量
    initPlayerBlood() {

        let allHero = DLocal.getHeroList();
        let allHeroBlood = 0;
        for (let i = 0; i < allHero.length; i++) {
            let heroId = allHero[i].id;
            allHeroBlood += DLocal.GetCfgData("tfyingxiong")[heroId].yx_hp;
        }
        this._playerNowBlood = getWarshipHull(DLocal.getWarshipBaseBlood() + allHeroBlood, this._battlePlan.hull, this._warship);
        if(this.night)this._playerNowBlood=9200;
        this._heroAllBlood = this._playerNowBlood;
        this.updateBlood();
    }

    // 通过上阵英雄增加血量
    addPlayerBlood(heroId) {

        for (let i = 0; i < this._haveHeroList.length; i++) {
            if (this._haveHeroList[i].id == heroId) {
                this._playerNowBlood += DLocal.GetCfgData("tfyingxiong")[heroId].yx_hp * 0.5;
                return;
            }
        }
    }

    // 计算总血量
    getTotalBlood() {
        // this._heroAllBlood = 3000; // 战舰基础值
        // for (let i = 0; i < this._haveHeroList.length; i++) {
        //     let heroId = this._haveHeroList[i].id;

        //     this._heroAllBlood += DLocal.GetCfgData("tfyingxiong")[heroId].yx_hp;
        //     // if (this._battleHeroMap[heroId]) {
        //     //     this._heroAllBlood += DLocal.GetCfgData("tfyingxiong")[heroId].yx_hp;
        //     // } else {
        //     //     this._heroAllBlood += DLocal.GetCfgData("tfyingxiong")[heroId].yx_hp * 0.5;
        //     // }
        // }
        // this._heroAllBlood += this._warshipBlood;

    }

    // 更新血条
    updateBlood() {
        let nowBlood = Math.ceil(this._playerNowBlood);
        let percent = nowBlood / this._heroAllBlood;
        this.labPlayerHp.string = "HP:" + nowBlood;
        this.pbPlayer.progress = percent;
    }

    // 飘血伤害
    setWarshipHurt(blood) {
        const node = this._warshipHurtList.pop() || cc.instantiate(this.labWarshipHurt.node);
        const labWarship = node.getComponent(cc.Label);
        node.parent = this.nodeWarship;
        labWarship.string = "-" + blood;
        node.position = cc.v3(0, 0);
        cc.tween(node)
            .to(0.15, { opacity: 255 })
            .by(0.4, { position: cc.v3(0, 50, 10) })
            .to(0.6, { opacity: 0 })
            .call(() => {
                if (cc.isValid(node, true)) {
                    node.removeFromParent();
                    this._warshipHurtList.push(node);
                }
            })
            .start()
    }

    // 移除战舰上飘的伤害
    removeWarshipHurt() {
        for (const item of this.nodeWarship.children.slice()) {
            cc.Tween.stopAllByTarget(item);
            item.removeFromParent();
            this._warshipHurtList.push(item);
        }
    }

    // 上阵英雄引起血量变化
    goBattleHeroUpdateBloodWithId(heroId) {
        // this.addPlayerBlood(heroId);
        this.getTotalBlood();
        this.updateBlood();
    }

    // 怪物伤害英雄更新血条
    hurtHeroUpdateBlood(hurt) {
        if (this._isBattleEnd) return;
        this.setWarshipHurt(hurt);
        this._playerNowBlood = Math.max(0, this._playerNowBlood - hurt);
        // this.getTotalBlood();
        this.updateBlood();
        if (this._playerNowBlood <= 0) this.failBattle();
    }

    private failBattle(reason?: string) {
        if (this._isBattleEnd) return;
        this._isBattleEnd = true;
        this.hideBossBlood();
        this.battleClock.reset();
        this._commandDisplay?.clear();
        this._battlePresentation?.setSpeed(1, false);
        this.updateRecruitmentView();
        for (const child of [...this.nodeMonsterBirth.children, ...this.nodeSkill.children]) {
            child.removeFromParent();
            child.destroy();
        }
        this._monsterBattleArr = {};
        UIManager.CloseForm(UIPath.UIBattleHeroInfo);
        UIManager.CloseForm(UIPath.UIBattleQuit);
        if (this.orderButton) this.orderButton.active = false;
        this.cannon?.dispose();
        if(this.night){
            this.settleNight(reason);
        }else if (this.survival) {
            this.finishVoyage(reason);
        } else if (this._isCopyBattle) {
            UIManager.ShowForm(UIPath.UIBattleCopyResults, false, []);
            if (reason) UIManager.ShowForm(UIPath.UIFlyTip, reason);
        } else {
            UIManager.ShowForm(UIPath.UIBattleResults, false, this._nowGameLevel, [], null, false,
                { ...this.battleReport(), reason });
        }
    }

    // 当前波数
    updateWaveCount() {
        const total = this.totalWaves;
        const current = Math.min(this._waveIdx, total);
        this.labTitle.string = "波数\n" + current + "/" + total;
        if (this._battlePresentation) this._battlePresentation.setWave(this.survival ? this._waveIdx : current, this.survival ? 0 : total);
    }

    private get totalWaves(): number {
        if(this.night)return 9;
        const level = DLocal.GetCfgData("zongguanqia")[this._nowGameLevel];
        return level.gq_id_last - level.gq_id_first + 1;
    }

    public get targetableWave(): number {
        return this._isBattleEnd ? 0 : this._waveIdx;
    }

    private battleReport() {
        const totalWaves = this.totalWaves;
        return {
            waves: Math.min(this._waveIdx, totalWaves),
            totalWaves,
            hull: Math.ceil(this._playerNowBlood),
            maxHull: this._heroAllBlood,
            recruits: this._recruits,
            planId: this._battlePlan.id,
            shipTitle: this._warship.attackIntervalMs > 0 ? this._warship.title : undefined,
            captain: captains[this.captain]?.name, orders: this.orders, enemies: this.victories,
            streak:this.cannon?.score.peak,shots:this.cannon?.score.shots,
            cannonShots: this._warshipShots,
            newShip: warships.find(ship => ship.unlockLevel === this._nowGameLevel && !DLocal.getLevelReward(ship.unlockLevel))?.title,
        };
    }

    // 显示boss血条
    showBossBlood() {
        this.nodeBoss.active = true;
        this.pbBoss.progress = 1;
    }

    // 隐藏boss血条
    hideBossBlood() {
        this.nodeBoss.active = false;
    }

    // 更新boss血条
    updateBossBlood(bossBloodPrecent) {
        if(bossBloodPrecent<=0){this.hideBossBlood();return}
        if (this.nodeBoss.active != true) {
            this.nodeBoss.active = true;
        }
        this.pbBoss.progress = bossBloodPrecent;
    }

    // 打开当前位置
    openNowPos(index) {
        if (this.heroAnimArr.length <= index) {
            return;
        }
        this.heroAnimArr[index].active = false;
        this.lockArr[index].active = false;
    }

    private recruitmentPool(): RecruitmentHero[] {
        const table = DLocal.GetCfgData("tfyingxiong");
        return this._haveHeroList.map(item => table[item.id])
            .filter(hero => hero && (this._heroStarMap[hero.yx_type] || 0) < this._maxStar)
            .map(hero => ({ id: Number(hero.yxid), type: Number(hero.yx_type) }));
    }

    private get freeHeroPosition(): cc.Node | null {
        return this.heroAnimArr.find((node, index) => index <= this._unlockIndex && !node.active) || null;
    }

    private rollOffers(pool: RecruitmentHero[], paid: boolean) {
        if (this._reservedOffer && !pool.some(hero => hero.id === this._reservedOffer.id)) {
            this._reservedOffer = null;
        }
        const previous = paid && !this._isGuideBattle ? this._selectHero : [];
        this._selectHero = drawRecruitment(pool, this.heroCardArr.length, this._reservedOffer,
            previous, count => Utils.getRandomInt(0, count - 1));
        this.updateOfferArtwork();
        this.updateRecruitmentView();
    }

    private clearOffers() {
        this._selectHero = [];
        this._reservedOffer = null;
        this.updateOfferArtwork();
        this.updateRecruitmentView();
    }

    private updateOfferArtwork() {
        const revision = ++this._offerRevision;
        const table = DLocal.GetCfgData("tfyingxiong");
        this.heroCardArr.forEach((icon, index) => {
            const hero = table[this._selectHero[index]];
            icon.node.active = !!hero;
            icon.spriteFrame = null;
            if (hero) {
                cc.resources.load("ui/heroIcon/x" + hero.yx_type, cc.SpriteFrame, (error, frame) => {
                    if (!error && revision === this._offerRevision && cc.isValid(icon)) {
                        icon.spriteFrame = frame as cc.SpriteFrame;
                    }
                });
            }
            const background = this.bgHeroCardArr[index];
            background.node.active = !!hero;
            if (!background.node.active) return;
            cc.resources.load("ui/common/sd2_bg_dilv_" + hero.yx_pj,
                cc.SpriteFrame, (error, frame) => {
                    if (!error && revision === this._offerRevision && cc.isValid(background)) {
                        background.spriteFrame = frame as cc.SpriteFrame;
                    }
                });
        });
    }

    private updateRecruitmentView() {
        if (!this._battlePresentation) return;
        const candidates = DLocal.GetCfgData("tfyingxiong");
        this._hasRecruitmentAlternatives = this.canReroll(this.recruitmentPool());
        const canDeploy = !!this.freeHeroPosition;
        const offers = this.heroCardArr.map((_, index): RecruitmentOfferView | null => {
            const id = this._selectHero[index];
            const hero = candidates[id];
            if (!hero) return null;
            const star = this._heroStarMap[hero.yx_type] || 0;
            const canMerge = !!this._battleHeroMap[id] && star < this._maxStar;
            const state = canMerge ? "merge" : (canDeploy && !star ? "deploy" : "blocked");
            const action = state === "merge" ? `升星  ${star} → ${star + 1}`
                : state === "deploy" ? (hero.yx_location ? `上阵 · ${hero.yx_location}` : "上阵")
                : star >= this._maxStar ? "已达最高星" : "先扩建站位";
            return { name: hero.name, quality: Number(hero.yx_pj), action, state,
                pinned: this._reservedOffer?.index === index,
                canPin: !this._isGuideBattle && !this._isBattleEnd && !this._recruitmentPending };
        });
        this._battlePresentation.setOffers(offers);
        this.updateHeroConsumeColor();
    }

    private toggleReservedOffer(index: number) {
        const hero = this._selectHero[index];
        if (this._isGuideBattle || this._isBattleEnd || this._recruitmentPending || hero == null) return;
        this._reservedOffer = this._reservedOffer?.index === index ? null : { index, id: hero };
        this.updateRecruitmentView();
        if (this._reservedOffer && this._battlePresentation) {
            const cost = this.getRecruitmentCost() - this._refreshConsume;
            this._battlePresentation.feedback(`已保留 · 下次招募额外 ${cost} 银币`);
        }
    }

    private useRecruitmentOffer(index: number) {
        const heroId = this._selectHero[index];
        if (this._isBattleEnd || this._recruitmentPending || heroId == null) return;
        const config = DLocal.GetCfgData("tfyingxiong")[heroId];
        const existing: cc.Node | undefined = this._battleHeroMap[heroId];
        const position = existing || this.freeHeroPosition;
        if ((this._heroStarMap[config.yx_type] || 0) >= this._maxStar) {
            this.recruitmentTip("该英雄已达到最高星。");
            return;
        }
        if (!position) {
            this.recruitmentTip("站位已满。可扩建战舰，或选择已有英雄升星。");
            return;
        }

        if (existing) {
            const star = this.applyRecruitmentStar(position, config.yx_type, heroId);
            if (star > 0) this.finishRecruitment(position, config.name, star, index);
            return;
        }

        const run = this._battleRun;
        const assetPath = "spine/hero/" + config.yx_type;
        this._recruitmentPending = true;
        this.updateRecruitmentView();
        cc.resources.load(assetPath, cc.Prefab, (error, asset) => {
            if (!this.isBattleActive(run)) return;
            this._recruitmentPending = false;
            if (error || !asset) {
                this.recruitmentTip("英雄资源未加载，请再试一次。");
                this.updateRecruitmentView();
                return;
            }
            const node = cc.instantiate(asset as cc.Prefab);
            const hero = node.getComponent("Hero") as Hero;
            if (!hero) {
                node.destroy();
                this.recruitmentTip("英雄资源不可用，请选择另一名英雄。");
                this.updateRecruitmentView();
                return;
            }

            position.active = true;
            this._battleHeroMap[heroId] = position;
            position.addChild(node);
            hero.playStand();
            hero.setAttackTime(config.cost_time);
            hero.setBattleCtr(this, config.yx_type, config.yxid);
            hero.setHeroBloodAndAttack(config.yx_hp, config.yx_attack1);
            hero.setSkillAndMonsterNode(this.nodeSkill, this.nodeMonsterBirth);
            const star = this.applyRecruitmentStar(position, config.yx_type, heroId);
            hero.setStartAttack();
            this.updateSkillFetter();
            this.finishRecruitment(position, config.name, star, index);
        });
    }

    private applyRecruitmentStar(position: cc.Node, heroType: number, heroId: number): number {
        const index = this.heroAnimArr.indexOf(position);
        const entry = position.children[0];
        const hero = entry && entry.getComponent("Hero") as Hero;
        if (index < 0 || !hero || !cc.isValid(entry, true)) return 0;
        const star = Math.min(this._maxStar, (this._heroStarMap[heroType] || 0) + 1);
        this._heroStarMap[heroType] = star;
        hero.setBattleWithStar(star);
        this.heroStarArr[index].node.active = true;
        this.heroClickArr[index].active = true;
        this.heroClickArr[index].getComponent(cc.Button).clickEvents[0].customEventData = String(heroId);
        const heroConfig = DLocal.GetCfgData("tfyingxiong")[heroId];
        this._ultimateHeroTypes[index] = !this._isGuideBattle && heroConfig.level >= HERO_ULTIMATE_UNLOCK_LEVEL ? heroType : 0;
        this.updateUltimateBadges();

        const run = this._battleRun;
        Utils.loadImg("ui/battle/yxxx_icon_star" + star, (frame: cc.SpriteFrame) => {
            if (this.isBattleActive(run) && frame && entry.parent === position && this._heroStarMap[heroType] === star) {
                this.heroStarArr[index].spriteFrame = frame;
            }
        });
        return star;
    }

    private finishRecruitment(position: cc.Node, name: string, star: number, index: number) {
        this._recruits++;
        if (this.captain >= 0) trackMission("recruit");
        if (index === 1) this.guildStep(DLocal.getGuildChapterIdx());
        this.clearOffers();
        this.updateBlood();
        this.playRecruitmentEffect(position, star > 1);
        AudioMgr.playEffect(MusicPath.RISELEVEL);
        if (!this._isGuideBattle && this._battlePresentation) {
            const heroType = this._ultimateHeroTypes[this.heroAnimArr.indexOf(position)];
            const message = star > 1 ? `${name}  ·  升至 ${star} 星` : `${name}  ·  已上阵`;
            this._battlePresentation.feedback(star === 1 && heroType ? `${name} · 点击施放大招，长按看详情` : message);
        }
    }

    private updateUltimateBadges() {
        const now = this.battleClock.nowMs;
        this._ultimateHeroTypes.forEach((type, index) => {
            const remaining = type ? Math.max(0, (this._heroUltimateReadyAt.get(type) || 0) - now) : null;
            this._commandDisplay?.setCooldown(index, remaining);
        });
    }

    private tryHeroUltimate(heroId: number): boolean {
        if (this._isBattleEnd || this._isGuideBattle || !this._wavesStarted || cc.director.isPaused()) return false;
        const position = this._battleHeroMap[heroId] as cc.Node | undefined;
        const config = DLocal.GetCfgData("tfyingxiong")[heroId];
        const hero = position?.children[0]?.getComponent("Hero") as Hero;
        if (!hero || !config || config.level < HERO_ULTIMATE_UNLOCK_LEVEL) return false;
        const type = config.yx_type;
        const ultimate = getHeroUltimate(type);
        if (!ultimate) return false;

        const now = this.battleClock.nowMs;
        const remaining = (this._heroUltimateReadyAt.get(type) || 0) - now;
        if (remaining > 0) {
            this._battlePresentation?.feedback(`${ultimate.name} · ${Math.ceil(remaining / 1000)}秒后可用`, "warning");
            return false;
        }

        const targets = new Map<string, { monster: Monster; encounter: number }>();
        const enemies = [];
        for (const node of this.nodeMonsterBirth.children) {
            const monster = node.getComponent(Monster);
            if (!monster?.canTakeCommandDamage) continue;
            targets.set(node.uuid, { monster, encounter: monster.encounter });
            enemies.push({ id: node.uuid, x: node.x, y: node.y, health: monster.getBlood(), boss: monster.isBossEncounter });
        }
        enemies.sort((a, b) => a.y - b.y);

        const effectPositions = new Map<string, cc.Vec2>();
        const withTarget = (id: string, action: (monster: Monster) => void) => {
            const target = targets.get(id);
            if (!target || !target.monster.isActiveEncounter(target.encounter) || !target.monster.canTakeCommandDamage) return;
            effectPositions.set(id, target.monster.node.convertToWorldSpaceAR(cc.v2()));
            action(target.monster);
        };
        const cast = castHeroUltimate(type, {
            attack: hero.getAttack(),
            hull: this._playerNowBlood,
            maxHull: this._heroAllBlood,
            enemies,
            damage: (id, damage) => withTarget(id, monster => monster.playHurt(Math.max(1, Math.round(damage)))),
            heal: amount => this.backBlood(amount),
            shield: (amount, duration) => this.addUltimateShield(amount, duration),
            slow: (id, multiplier, duration) => withTarget(id, monster => monster.applyCommandSlow(multiplier, duration)),
            rechargeAllies: milliseconds => {
                let recharged = false;
                for (const other of this._ultimateHeroTypes) {
                    const deadline = this._heroUltimateReadyAt.get(other) || 0;
                    if (other && other !== type && deadline > now) {
                        this._heroUltimateReadyAt.set(other, Math.max(now, deadline - milliseconds));
                        recharged = true;
                    }
                }
                return recharged;
            },
            gainSilver: amount => {
                this._silverNum += amount;
                this.updateSliver();
                this.updateHeroConsumeColor();
                this.updateAirshipConsumeColor();
            },
        });
        if (!cast) {
            this._battlePresentation?.feedback(`${ultimate.name} · 暂无合适目标`, "warning");
            return false;
        }

        this._heroUltimateReadyAt.set(type, now + ultimate.cooldownMs);
        this.updateUltimateBadges();
        this._commandDisplay?.play(position.convertToWorldSpaceAR(cc.v2()), Array.from(effectPositions.values()), ultimate.color);
        this._battlePresentation?.feedback(`${config.name} · ${ultimate.name}`);
        return true;
    }

    public pauseSummary() {
        const title = this.labLevelName.string + "   /   第 " + this._waveIdx + " 波   /   击败 " + this.victories;
        const collected = relics.map((r,i) => this.powers[i] ? r.name + (this.powers[i] > 1 ? " ×" + this.powers[i] : "") : "").filter(Boolean);
        const fire=this.cannon?"开炮 "+this.cannon.score.shots+" 次  ·  最高 "+this.cannon.score.peak+" 连破":"";
        return { title, relics: collected.join("   ·   ") || fire };
    }

    public restartFromPause() {
        if (this._isBattleEnd || this.choosing || this._isGuideBattle) return;
        UIManager.ShowForm(UIPath.UIBattle, this._nowGameLevel, this._isCopyBattle, false, undefined, this._battlePlan.id, this.survival,this.night);
    }

    private prepareWarshipCannon() {
        if (this._warship.attackIntervalMs <= 0) return;
        const config = DLocal.GetCfgData("tfyingxiong");
        const attacks = this._haveHeroList.map(hero => config[hero.id]?.yx_attack1 || 0);
        const average = attacks.reduce((sum, attack) => sum + attack, 0) / Math.max(1, attacks.length);
        this._warshipAttack = Math.max(1, Math.round(average * this._warship.attackScale));
        this.battleClock.every(this, () => this.fireWarshipCannon(), this._warship.attackIntervalMs);
    }

    private fireWarshipCannon() {
        if (this._isBattleEnd || !this._wavesStarted || this._warship.attackIntervalMs <= 0 || cc.director.isPaused()) return;
        let front: Monster | undefined;
        for (const node of this.nodeMonsterBirth.children) {
            const monster = node.getComponent(Monster);
            if (monster?.canTakeCommandDamage && (!front || node.y < front.node.y)) front = monster;
        }
        if (!front) return;
        const impact = front.node.convertToWorldSpaceAR(cc.v2());
        this._warshipShots++;
        front.playHurt(this._warshipAttack);
        if (this._commandDisplay) this._commandDisplay.play(this._commandDisplay.cannonPosition(), [impact], "#ffd38b", true);
    }

    private playRecruitmentEffect(position: cc.Node, merge: boolean) {
        const run = this._battleRun;
        const path = merge ? "spine/other/heroUpGrade" : "spine/other/heroWork";
        const show = (node: cc.Node) => {
            const skeleton = node.getComponent(sp.Skeleton);
            if (!skeleton) return;
            node.parent = merge ? position : position.parent;
            node.position = merge ? cc.v3(0, 0) : cc.v3(position.x + 5, position.y + 8);
            this.battleClock.setSkeletonRate(skeleton, merge ? 1 : 1.5);
            skeleton.setAnimation(0, skeleton.animation, false);
            skeleton.setCompleteListener(() => {
                if (cc.isValid(node, true)) node.removeFromParent();
            });
        };
        const cached = merge ? this._heroUpGrade : this._heroWork;
        if (cc.isValid(cached, true)) {
            show(cached);
        } else {
            cc.resources.load(path, cc.Prefab, (error, prefab) => {
                if (error || !prefab || !this.isBattleActive(run) || !position.active) return;
                let node = merge ? this._heroUpGrade : this._heroWork;
                if (!cc.isValid(node, true)) {
                    node = cc.instantiate(prefab as cc.Prefab);
                    if (merge) this._heroUpGrade = node;
                    else this._heroWork = node;
                }
                show(node);
            });
        }
    }

    private recruitmentTip(message: string) {
        if (this._isGuideBattle || !this._battlePresentation) {
            UIManager.ShowForm(UIPath.UIFlyTip, message);
        } else {
            this._battlePresentation.feedback(message, "warning");
        }
    }

    private isBattleActive(run: number): boolean {
        return run === this._battleRun && !this._isBattleEnd && cc.isValid(this.node, true);
    }

    private canReroll(pool: RecruitmentHero[]): boolean {
        return this._isGuideBattle ? pool.length > 0 : pool.some(hero => this._selectHero.indexOf(hero.id) < 0);
    }

    private getRecruitmentCost(): number {
        return recruitmentCost(this._refreshConsume, this._reservedOffer !== null);
    }

    private refreshRecruitment() {
        if (this._isBattleEnd || this._recruitmentPending) return;
        const pool = this.recruitmentPool();
        if (!this.canReroll(pool)) {
            this.recruitmentTip("当前没有其他可招募的英雄。");
            return;
        }
        const cost = this.getRecruitmentCost();
        if (this._silverNum < cost) {
            this.recruitmentTip("银币不足。");
            return;
        }
        this.guildStep(5);
        this._silverNum -= cost;
        this.updateSliver();
        this.addHeroRefreshConsume();
        this.rollOffers(pool, true);
        this.updateAirshipConsumeColor();
        AudioMgr.playEffect(MusicPath.RISEREFRESH);
    }

    // 移除生成的怪物
    destroyMonster(monsterid, monster) {
        const active = this._monsterBattleArr[monsterid];
        const index = active ? active.indexOf(monster) : -1;
        if (index < 0) return;
        active[index] = active[active.length - 1];
        active.pop();
        monster.removeFromParent();
        const path = this._monsterPrefabPaths.get(monster) || "spine/monster/" + monsterid;
        const pool = this._monsterLowerArr[path] || (this._monsterLowerArr[path] = []);
        if (pool.length >= 10 || this.pooledMonsters >= 44) {
            monster.destroy();
        } else {
            pool.push(monster);
            this.pooledMonsters++;
        }
    }

    // 用原有波次配置出兵。结算前等待所有已排定的小队完成入场。
    private startWave() {
        const chapter = DLocal.GetCfgData("zongguanqia")[this._nowGameLevel];
        const waveId = chapter.gq_id_first + this._waveIdx;
        const row = this.night?nightWave(this._waveIdx+1,this.night.high,this.danger):this.survival ? survivalRow(this._waveIdx + 1, this.voyageDay) : DLocal.GetCfgData("guanqia")[waveId];
        const run = this._battleRun;
        this._waveArrivalsPending = true;
        this._waveIdx++;
        this._monsterZIndex = 300;
        if (this.captain === 3) this.grantSilver(4);
        if(this.night){
            this.cannon.wave(this._waveIdx);
            const zone=Math.floor((this._waveIdx-1)/3);
            colorNightSea(this.node,zone,this.danger);
            this.labLevelName.string=(this._waveIdx%3===0? titans[zone].name:["遗迹入口","雷雾环礁","龙眠神殿"][zone])+(this.danger?" · 风眼":this.aid?" · 顺流":"");
            if(this.aid)this.addUltimateShield(this._heroAllBlood*.1,14000);
            if(this._waveIdx>1&&this._waveIdx%3===1)this.orderReady=0;
        }
        if (this.powers[8]) this.addUltimateShield(this._heroAllBlood * .07 * this.powers[8], 14000);
        if (this.survival && this._waveIdx % 5 === 1) {
            const region = Math.floor((this._waveIdx - 1) / 5) % 5;
            setBattleTheatre(this.node, 10001 + region * 10);
            this.labLevelName.string = "无尽远征  ·  " + currents[this.voyageDay % currents.length].name;
        }
        this.updateWaveCount();
        const complete = () => {
            if (!this.isBattleActive(run)) return;
            this._waveArrivalsPending = false;
        };
        if (!row) {
            cc.error("Missing battle wave data:", waveId);
            this.failBattle("波次数据加载失败，请重新挑战。");
            return;
        }
        const primary = (done: () => void) => {
            this.monster(row.guai01_id, row.guai01_gjjg, Utils.getRandomInt(row.guai01_min, row.guai01_max),
                row.guai01_atk_fw, row.guai01_hp, row.guai01_atk, row.add01_num, row.guai01_ys, done, false, this.captain < 0 ? -1 : this.creatureIndex(this._waveIdx));
        };
        const secondary = (done: () => void) => {
            this.monster(row.guai02_id, row.guai02_gjjg, Utils.getRandomInt(row.guai02_min, row.guai02_max),
                row.guai02_atk_fw, row.guai02_hp, row.guai02_atk, row.add02_num, row.guai02_ys, done);
        };
        const bossWave = (this.night || this.survival || waveId === chapter.gq_id_last) && Number(row.guanqia) !== 1 && Number(row.boss_id) > 0;
        if (bossWave) {
            let groups = 2;
            const groupComplete = () => { if (--groups === 0) complete(); };
            primary(() => this.monster(row.boss_id, row.boss_gjjg, 1, row.boss_atk_fw, row.boss_hp,
                row.boss_atk, row.add03_num, row.boss_ys, groupComplete, true));
            secondary(groupComplete);
        } else {
            primary(() => secondary(complete));
        }
    }

    monster(monsterid, attackTime, monsterCount, attackState, monsterHp, monsterAttack, monsterRewardCount, monsterSpeed, finishFunc = null, isBoss = false, beast = -1) {
        if (!monsterid || monsterCount <= 0) {
            if (finishFunc) finishFunc();
            return;
        }
        const run = this._battleRun;
        const originalPath = "spine/monster/" + monsterid;
        let resPath = getMonsterPrefabPath(Number(monsterid), this._nowGameLevel, this._waveIdx,
            this._isGuideBattle || this._isCopyBattle || isBoss);
        let loadCount = monsterCount;
        let prefab: cc.Prefab = null;

        let monsterBulletId = 0;
        if (isBoss == true) {
            monsterBulletId = this._bossBulletId;
        } else {
            monsterBulletId = this._monsterBulletId;
        }
        let skillPath = "spine/bullets/" + monsterBulletId;
        let initMonsterFunc = (insMonster) => {
            if (!this._monsterBattleArr[monsterid]) {
                this._monsterBattleArr[monsterid] = [];
            }
            this._monsterBattleArr[monsterid].push(insMonster);

            const titan=this.night&&isBoss?Math.floor((this._waveIdx-1)/3):-1;
            const sector=Math.floor((this._waveIdx-1)/3);
            const species = titan>=0 ? 6+titan : this.night ? 9+sector+(attackState===0?0:3)
                : loadCount === monsterCount ? beast : -1;
            let lane = Utils.getRandomInt(0, 7);
            if (lane === this.lastLane) lane = (lane + 3) % 8;
            this.lastLane = lane;
            const randonX = isBoss ? 0 : this._monsterPosArr[lane] + Utils.getRandomInt(-8, 8);
            this._monsterZIndex--;
            insMonster.zIndex = this._monsterZIndex;
            insMonster.parent = this.nodeMonsterBirth;
            insMonster.x = randonX;
            let monster = insMonster.getComponent("Monster");
            monster.playStand();
            const bounty = Math.round(Number(monsterRewardCount || 0) * this._battlePlan.bounty) + this.powers[4] * 2;
            const speed = monsterSpeed * this._battlePlan.enemySpeed * (1 - .09 * this.powers[1] - (this.captain === 2 ? .06 : 0));
            monster.setBattleCtr(this, monsterid, insMonster, isBoss, bounty, speed, monsterAttack, species,
                this._battlePresentation.enemyEntryY(this.nodeMonsterBirth, isBoss));
            monster.setAttackTime(attackTime);
            monster.initBloodAndHurt(species < 0 || species>=6 || isBoss ? monsterHp : Math.round(monsterHp * (this.survival ? 1.8 : 1.35)));
            if(titan>=0){
                this.cannon.register(monster,titan);
                this._battlePresentation.feedback(titans[titan].name+"  ·  红圈出现时开炮","warning");
            }else if (species >= 0 && species<beasts.length) {
                const b = beasts[species];
                this._battlePresentation.feedback(this._waveIdx === 1 ? "点敌人集火 · 拖左侧炮手瞄准" : b.name + " · " + b.tip, "warning");
            }
            const spawnId = monster.encounter;
            monster.setAttackState(attackState, (nowMonsterAttack) => {
                if (!this.isBattleActive(run) || insMonster.parent !== this.nodeMonsterBirth) return;
                if (attackState == 0) {// 近战
                    monster.playAttack(() => {
                        if (!this.isBattleActive(run) || insMonster.parent !== this.nodeMonsterBirth) return;
                        this.playwarShip("hit");
                        if (this.getTotalShieldBlood() > 0) {
                            this.setShieldBlood(nowMonsterAttack);
                        } else {
                            this.hurtHeroUpdateBlood(nowMonsterAttack);
                        }
                    });
                } else {
                    if (this._bulleLowerArr[monsterBulletId] && this._bulleLowerArr[monsterBulletId].length > 0) {
                        let insSkill = this.getBullet(monsterBulletId);
                        let heroTargetPos = monster.getHeroTagetPos();
                        this.monsterHit(insSkill, insMonster, nowMonsterAttack, heroTargetPos);
                    } else {
                        cc.resources.load(skillPath, cc.Prefab, (err, prefab) => {
                            if (err || !prefab || !this.isBattleActive(run) || !monster.isActiveEncounter(spawnId) || insMonster.parent !== this.nodeMonsterBirth) return;
                            let insSkill = cc.instantiate(prefab);
                            let heroTargetPos = monster.getHeroTagetPos();
                            this.monsterHit(insSkill, insMonster, nowMonsterAttack, heroTargetPos);
                        })
                    }
                }
            });
            if (isBoss) this.showBossBlood();
        }

        const spawn = (node?: cc.Node) => {
            try {
                if (!node) node = cc.instantiate(prefab);
                this._monsterPrefabPaths.set(node, resPath);
                initMonsterFunc(node);
            } catch (error) {
                if (cc.isValid(node, true)) node.destroy();
                cc.error("Could not initialize battle enemy:", resPath, error);
                this.failBattle("怪物资源加载失败，请重新挑战。");
                return;
            }

            loadCount--;
            if (loadCount > 0) {
                this.battleClock.after(this, loadMonsterFunc, this.night?Utils.getRandomInt(425,660):this.survival ? Utils.getRandomInt(470, 850) : Utils.getRandomInt(700, 1400));
            } else if (finishFunc) {
                finishFunc();
            }
            if (this.lightEffects) return;
            if (this.night) {
                this.cannon.splash(node,isBoss);
                return;
            }
            const position = node.position;
            try {
                this.createTransmit(transmit => { transmit.position = position; });
            } catch (error) {
                cc.warn("Battle arrival effect unavailable:", error);
            }
        };
        let loadMonsterFunc = () => {
            if (!this.isBattleActive(run)) return;
            const pool = this._monsterLowerArr[resPath] || [];
            let node: cc.Node;
            while (pool.length && !cc.isValid(node, true)) {
                node = pool.pop();
                this.pooledMonsters--;
            }
            if (cc.isValid(node, true)) {
                spawn(node);
                return;
            }
            if (prefab) {
                spawn();
                return;
            }
            const handleLoadError = (error: Error) => {
                if (resPath !== originalPath) {
                    cc.warn("Alternative battle appearance unavailable:", resPath, error);
                    resPath = originalPath;
                    loadMonsterFunc();
                    return;
                }
                cc.error("Failed to load battle enemy:", resPath, error);
                this.failBattle("怪物资源加载失败，请重新挑战。");
            };
            let waiting = true;
            const watchdog = this.battleClock.after(this, () => {
                waiting = false;
                handleLoadError(new Error("Enemy asset load timed out"));
            }, 20000);
            cc.resources.load(resPath, cc.Prefab, (err, asset) => {
                if (!waiting) return;
                waiting = false;
                this.battleClock.cancel(watchdog);
                const finishLoad = () => {
                    if (!this.isBattleActive(run)) return;
                    if (err || !asset) {
                        handleLoadError(err || new Error("Missing enemy asset"));
                        return;
                    }
                    prefab = asset as cc.Prefab;
                    spawn();
                };
                if (cc.director.isPaused()) this.battleClock.after(this, finishLoad, 0);
                else finishLoad();
            });
        }
        loadMonsterFunc();
    }

    // 生成传送阵
    createTransmit(callback) {
        const run = this._battleRun;

        if (this._transmitArr.length > 0) {
            let insMonster = this._transmitArr.pop();

            // insMonster.position = pos;
            insMonster.name = "transmit"
            insMonster.parent = this.nodeSilver;
            let skeleton = insMonster.getChildByName("nodeMonster").getComponent(sp.Skeleton);
            this.battleClock.trackSkeleton(skeleton);
            skeleton.setAnimation(0, 'animation', false);
            skeleton.setCompleteListener(() => {
                insMonster.removeFromParent();
                this._transmitArr.push(insMonster);
            });
            if (callback) {
                callback(insMonster);
            }

        } else {
            cc.resources.load("spine/other/transmit", (err, prefab: any) => {
                if (!this.isBattleActive(run)) return;

                if (err) {
                    console.log(err)
                    return
                }
                let insMonster = cc.instantiate(prefab);
                // insMonster.position = pos;
                insMonster.name = "transmit"
                insMonster.parent = this.nodeSilver;
                let skeleton = insMonster.getChildByName("nodeMonster").getComponent(sp.Skeleton);
                this.battleClock.trackSkeleton(skeleton);
                skeleton.setAnimation(0, 'animation', false);
                skeleton.setCompleteListener(() => {
                    insMonster.removeFromParent();
                    this._transmitArr.push(insMonster);
                });

                if (callback) {
                    callback(insMonster);
                }
            });
        }
    }

    // 怪物攻击运动以及表现
    monsterHit(insSkill, insMonster, monsterAttack, heroTargetPos) {
        const run = this._battleRun;
        const wave = this._waveIdx;
        if (this._isBattleEnd || !cc.isValid(insSkill, true)) return;
        insSkill.parent = this.nodeSkill;
        // insSkill.position = monster.position;
        insSkill.position = insMonster.position;
        insSkill.angle = 0;
        let targetEndPos = heroTargetPos;
        let time = (insMonster.y - targetEndPos) / 300;
        cc.tween(insSkill)
            .to(time / this.battleClock.rate, { position: cc.v3(insMonster.x, targetEndPos) })
            .call(() => {
                if (run !== this._battleRun || !cc.isValid(insSkill, true)) return;
                insSkill.removeFromParent();
                this.recoveryBullet(insSkill.name, insSkill);
                if (!this.isBattleActive(run) || this._waveIdx !== wave || this.choosing) return;
                this.playwarShip("hit");
                if (this.getTotalShieldBlood() > 0) {
                    this.setShieldBlood(monsterAttack);
                } else {
                    this.hurtHeroUpdateBlood(monsterAttack);
                }
                AudioMgr.playEffect(MusicPath.WARSHIPATTACK);
            })
            .start();
    }

    // 仅在这一波的所有小队到齐且场上已无存活怪物时推进。
    updateMonsterWaveFunc() {
        if (!this._wavesStarted || this._isBattleEnd || this.choosing || this._waveIdx === 0 || this._waveArrivalsPending ||
            this.nodeMonsterBirth.children.some(enemy => enemy.active && cc.isValid(enemy, true))) return;

        if (this.captain >= 0) trackMission("waves");
        if (this.survival || this._waveIdx < this.totalWaves) {
            this.clearWave();
            return;
        }

        if (this.orderButton) this.orderButton.active = false;
        this.cannon?.dispose();
        if (!this.night && this.captain >= 0 && !(logbook().medals & (1 << this.captain))) {
            saveLog({ medals: logbook().medals | (1 << this.captain) });
        }
        this._isBattleEnd = true;
        this.hideBossBlood();
        this.battleClock.reset();
        this._commandDisplay?.clear();
        this._battlePresentation?.setSpeed(1, false);
        this.updateRecruitmentView();
        UIManager.CloseForm(UIPath.UIBattleHeroInfo);
        UIManager.CloseForm(UIPath.UIBattleQuit);

        if(this.night){this.cleared=9;this.settleNight();return}
        const run = this._battleRun;
        const levelId = this._nowGameLevel;
        const report = this.battleReport();
        const resultPath = this._isCopyBattle ? UIPath.UIBattleCopyResults : UIPath.UIBattleResults;
        if (UIManager.isOpenViewByName(resultPath)) return;
        const copyRewards = this._isCopyBattle ? calculateBattleRewards(levelId, true) : null;
        // Consume a daily attempt together with the rewards on the result screen.
        this._settlementTimer = setTimeout(() => {
            if (run !== this._battleRun || !cc.isValid(this.node, true)) return;
            this._settlementTimer = null;
            if (UIManager.isOpenViewByName(resultPath)) return;
            if (this._isCopyBattle) {
                UIManager.ShowForm(resultPath, true, copyRewards);
                return;
            }

            UIManager.ShowForm(resultPath, true, levelId, calculateBattleRewards(levelId), null, false, report);
            DLocal.setAllLevelReward(levelId);
            const levels = DLocal.GetCfgData("zongguanqia");
            const next = levels[levels[levelId].next_id];
            if (!next) return;
            if (next.gq_zs === 1) DLocal.setSaveLevelData(next.id);
            else if (next.gq_zs === 2) DLocal.setSaveEliteLevel(next.id);
            else if (next.gq_zs === 3) DLocal.setSaveDifficultyLevel(next.id);
        }, 500);
    }

    // 回收子弹
    recoveryBullet(bulleId, insbulle) {
        if (!this._bulleLowerArr[bulleId]) {
            this._bulleLowerArr[bulleId] = [];
        }
        this._bulleLowerArr[bulleId].push(insbulle);
    }

    // 获取子弹
    getBullet(bulleId) {
        if (!this._bulleLowerArr[bulleId] || this._bulleLowerArr[bulleId].length == 0) {
            return;
        }
        return this._bulleLowerArr[bulleId].pop();
    }

    // 初始刷新和升级消耗
    initRefreshAndUp() {
        let zhandouCfg = DLocal.GetCfgData("zhandou");
        this._silverNum = Math.round(zhandouCfg[1].gold_cs * this._battlePlan.funds);
        this._refreshConsume = zhandouCfg[1].gold_csxh;
        this._nowWarshipLevel = 1; // 战舰等级
        this._warshipConsume = zhandouCfg[1].jzsj_xh;
        this.labUnLockCost.string = zhandouCfg[1].jzsj_xh;
        this.labRefreshCost.string = "" + this._refreshConsume;
        this.updateSliver();
    }

    // 更新战斗中获取的银币
    updateSliver() {
        this.labGold.string = "" + this._silverNum;
    }

    // 英雄刷新 添加消耗
    addHeroRefreshConsume() {
        let zhandouCfg = DLocal.GetCfgData("zhandou");
        let dataCfg = zhandouCfg[1];
        if (this._refreshConsume + dataCfg.gold_xhdz <= dataCfg.gold_xhmax) {
            this._refreshConsume += dataCfg.gold_xhdz;
        }
    }

    //英雄刷新 刷新消耗
    isHeroRefreshConsume() {
        return this.getRecruitmentCost() <= this._silverNum;
    }

    // 更新英雄刷新消耗字体颜色
    updateHeroConsumeColor() {
        let isHeroRefresh1 = this.isHeroRefreshConsume();
        this.labRefreshCost.string = String(this.getRecruitmentCost());
        if (isHeroRefresh1 == true) {
            this.labRefreshCost.node.color = cc.color(255, 255, 255);
        } else {
            this.labRefreshCost.node.color = cc.color(255, 0, 0);
        }
        if (this._battlePresentation) {
            const full = this.isAirshipFullLevel();
            this._battlePresentation.setEconomy(this._silverNum, this.getRecruitmentCost(), full ? -1 : this._warshipConsume,
                !this._isBattleEnd && !this._recruitmentPending && this._hasRecruitmentAlternatives && isHeroRefresh1,
                !this._isBattleEnd && !this._recruitmentPending && !full && this.isUpgradeConsume());
        }
    }

    // 更新战舰升级消耗字体颜色
    updateAirshipConsumeColor() {
        let isCanConsume = this.isUpgradeConsume();
        if (isCanConsume == true) {
            this.labUnLockCost.node.color = cc.color(255, 255, 255);
        } else {
            this.labUnLockCost.node.color = cc.color(255, 0, 0);
        }
    }

    // 判断战舰消耗是否足够的银币
    isUpgradeConsume() {
        if (this._warshipConsume > this._silverNum) {
            return false;
        }
        return true;
    }

    // 判断是否满级
    isAirshipFullLevel() {
        let zhandouCfg = DLocal.GetCfgData("zhandou");
        let dataCfg = zhandouCfg[this._nowWarshipLevel];
        if (dataCfg.jzsj_xh != 0) {
            return false;
        } else {
            return true;
        }
    }

    // 战舰升级消耗
    addAirshipConsume() {

        this._nowWarshipLevel++;
        let zhandouCfg = DLocal.GetCfgData("zhandou");
        let dataCfg = zhandouCfg[this._nowWarshipLevel];
        if (dataCfg.jzsj_xh != 0) {
            this._warshipConsume = dataCfg.jzsj_xh;
        }
    }

    // 英雄飘伤害
    monsterHurtNumber(hurtPos, hurtNum, isCriticalHit) {
        // Leave room for critical hits during volleys. The cap affects visuals only.
        const limit = this.lightEffects ? 6 : isCriticalHit ? 15 : 10;
        if ((this.lightEffects && !isCriticalHit) || this.damageCount >= limit) return;
        this.damageCount++;
        let damageCount = Math.floor(hurtNum);
        let nodeHurt = this._monsterHurtArr.pop();
        if (nodeHurt) {
            nodeHurt.position = hurtPos;
            this.monsterHurtAction(nodeHurt, damageCount, isCriticalHit);
        } else {
            let nodeHurt = cc.instantiate(this.labMonsterHurt);
            // silverNode.removeFromParent();
            nodeHurt.parent = this.nodeSilver;
            nodeHurt.zIndex = 100;
            nodeHurt.position = hurtPos;

            this.monsterHurtAction(nodeHurt, damageCount, isCriticalHit);
        }

    }

    // 怪物飘血动画
    monsterHurtAction(nodeHurt, hurtNum, isCriticalHit) {
        let labHurt = nodeHurt.getChildByName("labHurt").getComponent(cc.Label);
        nodeHurt.active = true;
        labHurt.string = hurtNum;
        labHurt.node.pauseAllActions();
        let signHit = nodeHurt.getChildByName("imgCriticalhit");
        if (isCriticalHit == true) {
            nodeHurt.scale = 1.09;
            labHurt.font = this.criticalAtlas;

            // let count = 0;
            // let numFunc = (num) => {
            //     count++;
            //     let remainNum = Math.floor(num / 10);
            //     if (remainNum > 0) {
            //         numFunc(remainNum);
            //     }
            // }
            // numFunc(hurtNum);
            // signHit.x = -(count * 10.5 + 10);
            signHit.active = true;
        } else {
            nodeHurt.scale = .92;
            signHit.active = false;
            labHurt.font = this.generalAtlas;
        }

        nodeHurt.opacity = 0;
        cc.tween(nodeHurt)
            .to(.06, { opacity: 255 })
            .by(.3, { position: cc.v3(0, 55, 10) })
            .to(.29, { opacity: 0 })
            .call(() => {
                if (!this || !this.node) {
                    return;
                }
                if (nodeHurt) {
                    this.damageCount = Math.max(0, this.damageCount - 1);
                    this._monsterHurtArr.push(nodeHurt);
                    nodeHurt.active = false;
                }
            })
            .start()
    }

    // 打怪掉落银币
    dropSilver(silverPos, silverNum, isBoss) {
        this._silverNum += silverNum;
        this.updateSliver();
        this.updateHeroConsumeColor();
        this.updateAirshipConsumeColor();
        if (this.lightEffects && !isBoss) return;
        this.playDropEffect(this.silvercoin, this._silverArr, silverPos);
        this.playDropEffect(this.monsterDie, this._monsterAnmiArr, silverPos, isBoss ? "animation2" : "animation",
            isBoss ? 0.4 : 1);
    }

    private playDropEffect(prefab: cc.Prefab, pool: cc.Node[], position: cc.Vec3, animation?: string, rate = 1) {
        let node: cc.Node;
        while (pool.length && !cc.isValid(node, true)) node = pool.pop();
        try {
            if (!cc.isValid(node, true)) node = cc.instantiate(prefab);
            node.parent = this.nodeSilver;
            node.position = position;
            const skeleton = node.getComponent(sp.Skeleton);
            this.battleClock.setSkeletonRate(skeleton, rate);
            skeleton.setAnimation(0, animation || skeleton.animation, false);
            skeleton.setCompleteListener(() => {
                if (!cc.isValid(node, true)) return;
                node.removeFromParent();
                pool.push(node);
            });
        } catch (error) {
            if (cc.isValid(node, true)) node.destroy();
            cc.warn("Battle drop effect unavailable:", error);
        }
    }

    // 删除英雄
    deleteBattleHeroFunc(heroId) {
        const parent: cc.Node | undefined = this._battleHeroMap[heroId];
        if (this._isBattleEnd || !parent) return;
        const heroItemCfg = DLocal.GetCfgData("tfyingxiong")[heroId];
        this._heroStarMap[heroItemCfg.yx_type] = 0;
        const model = parent.children[0];
        const hero = model && model.getComponent("Hero") as Hero;
        if (hero) hero.deleteHero();
        for (const child of parent.children.slice()) {
            child.removeFromParent();
            if (child !== this._heroUpGrade) child.destroy();
        }
        const index = this.heroAnimArr.indexOf(parent);
        parent.active = false;
        this.heroStarArr[index].node.active = false;
        this.heroClickArr[index].active = false;
        this._ultimateHeroTypes[index] = 0;
        this.updateUltimateBadges();
        delete this._battleHeroMap[heroId];
        this.deleteSkillFetter(heroId);
        this.updateSkillFetter(false);
        this.updateRecruitmentView();
    }

    // 通过类型获得星星
    getStarWithHeroType(heroType) {
        return this._heroStarMap[heroType];
    }

    // 播放风之护盾
    playFZBL() {
        if (!this._fzblAnmi1) {
            Utils.LoadPrefab("spine/other/bloodAction", this, (insSkill: any) => {
                this._fzblAnmi1 = insSkill;
                insSkill.parent = this.nodeBloodAction;
                let skeleton = insSkill.getComponent(sp.Skeleton);
                let animName = skeleton.animation;
                skeleton.setAnimation(0, animName, true);
            });
        } else {
            if (!this._fzblAnmi1.parent) {
                this._fzblAnmi1.parent = this.nodeBloodAction;
            }
            let skeleton = this._fzblAnmi1.getComponent(sp.Skeleton);
            let animName = skeleton.animation;
            skeleton.setAnimation(0, animName, true);
        }

        if (!this._fzblAnmi2) {
            Utils.LoadPrefab("spine/skills/20011", this, (insSkill: any) => {
                this._fzblAnmi2 = insSkill;
                this._fzblAnmi2.scale = 1.25;
                insSkill.parent = this.nodeDown;
                insSkill.zIndex = 10;
                let skeleton = insSkill.getComponent(sp.Skeleton);
                let animName = skeleton.animation;
                skeleton.setAnimation(0, animName, true);
                insSkill.y = 210;
            });
        } else {

            if (!this._fzblAnmi2.parent) {
                this._fzblAnmi2.parent = this.nodeDown;
            }
            this._fzblAnmi2.zIndex = 10;
            let skeleton = this._fzblAnmi2.getComponent(sp.Skeleton);
            let animName = skeleton.animation;
            skeleton.setAnimation(0, animName, true);
            this._fzblAnmi2.y = 210;
        }
    }

    // 添加护盾加成
    addShield(data) {
        this._shieldValue = data.shield;
        // this.playwarShip("fzbl");
        // 风之壁垒
        this.playFZBL();
        this.loadShield();
    }

    // 删除护盾加成
    deleteShield() {
        this._shieldValue = 0;
        if (this._fzblAnmi1) {
            this._fzblAnmi1.getComponent(sp.Skeleton).clearTracks();
            this._fzblAnmi1.removeFromParent();
        }
        if (this._fzblAnmi2) {
            this._fzblAnmi2.getComponent(sp.Skeleton).clearTracks();
            this._fzblAnmi2.removeFromParent();
        }
        this.loadShield();
    }

    // 获得护盾血量加成
    getTotalShieldBlood() {
        return this._shieldValue + this._ultimateShield;
    }

    // 扣的当前血量
    setShieldBlood(hurtValue) {
        if (this._ultimateShield > 0) {
            const absorbed = Math.min(this._ultimateShield, hurtValue);
            this._ultimateShield -= absorbed;
            hurtValue -= absorbed;
            this.loadShield();
            if (hurtValue <= 0) return;
            if (this._shieldValue <= 0) {
                this.hurtHeroUpdateBlood(hurtValue);
                return;
            }
        }
        const overflow = Math.max(0, hurtValue - this._shieldValue);
        this._shieldValue -= hurtValue;
        if (this._shieldValue > 0) {
            this.loadShield();
        } else {
            this.deleteShield();
            if (overflow) this.hurtHeroUpdateBlood(overflow);
        }
    }

    private addUltimateShield(points: number, durationMs: number) {
        if (this._ultimateShield > points && this._ultimateShieldTimer != null) return;
        this._ultimateShield = Math.max(this._ultimateShield, Math.round(points));
        this.battleClock.cancel(this._ultimateShieldTimer);
        this._ultimateShieldTimer = this.battleClock.after(this, () => {
            this._ultimateShield = 0;
            this._ultimateShieldTimer = null;
            this.loadShield();
        }, durationMs);
        this.loadShield();
    }

    // 加载护盾值
    loadShield() {
        let shieldValue = this.getTotalShieldBlood();
        if (shieldValue > 0) {
            this.nodeShield.active = true;
            this.labShield.string = "" + shieldValue;
        } else {
            this.nodeShield.active = false;
        }
    }

    // 回血
    backBlood(blood) {
        if (this._isBattleEnd) return;
        this._playerNowBlood += blood;
        if (this._playerNowBlood > this._heroAllBlood) {
            this._playerNowBlood = this._heroAllBlood;
        }
        let nowBlood = Math.ceil(this._playerNowBlood);
        let percent = nowBlood / this._heroAllBlood;
        this.labPlayerHp.string = "HP:" + nowBlood;
        this.pbPlayer.progress = percent;
    }

    // 战舰动画
    playwarShip(animName) {
        this.battleClock.trackSkeleton(this.spWarship);
        this.spWarship.setAnimation(0, animName, false);
        // if ("wait" != animName) {
        //     this.spWarship.setCompleteListener(() => {
        //         this.spWarship.setAnimation(0, 'wait', false);
        //     });
        // }
    }

    // 通过技能id 获得技能特效
    getSkillAnmiWithId(skillid) {
        let allSkillAnmi = this._skillAnmiMap[skillid];
        if (allSkillAnmi && allSkillAnmi.length > 0) {
            for (let i = 0; i < allSkillAnmi.length; i++) {
                if (allSkillAnmi[i]) {
                    if (allSkillAnmi[i].parent == null && allSkillAnmi[i].name != "") {
                        let skillAnmi = allSkillAnmi[i];
                        allSkillAnmi.splice(i, 1);
                        return skillAnmi;
                    } else {
                        if (allSkillAnmi[i].name == "") {
                            allSkillAnmi.splice(i, 1);
                        }
                    }
                }
            }
        }
        return null;
    }

    // 把技能特效加到缓存
    addSkillAnmi(skillid, insSkill) {
        if (!this._skillAnmiMap[skillid]) {
            this._skillAnmiMap[skillid] = [];
        }
        this._skillAnmiMap[skillid].push(insSkill);
    }

    // 删除所有英雄
    deleteAllHero() {
        for (let i = 0; i < this.heroAnimArr.length; i++) {
            let item = this.heroAnimArr[i];
            for (let j = 0; j < item.childrenCount; j++) {
                item.children[j].destroy();
            }
        }
    }

    // 通知开始生成怪物
    updateMonsterStartFunc() {
        if (this._wavesStarted || this._isBattleEnd) return;
        this._wavesStarted = true;
        this._battlePresentation?.setSpeed(this.battleClock.rate);
        const run = this._battleRun;
        const level = DLocal.GetCfgData("zongguanqia")[this._nowGameLevel];
        const firstWave = DLocal.GetCfgData("guanqia")[level.gq_id_first];
        const delay = Math.max(0, Number(firstWave?.cg_jiange) || 0) * 1000;
        if (!delay) {
            this.startWave();
            return;
        }
        this.battleClock.after(this, () => {
            if (this.isBattleActive(run)) this.startWave();
        }, delay);
    }

    private setBattleRate(rate: BattleRate) {
        if (!this._wavesStarted || this._isBattleEnd) return;
        this.battleClock.setRate(rate);
        this._battlePresentation?.setSpeed(rate);
    }

    // 添加技能羁绊
    updateSkillFetter(isAddSkill = true) {
        let equalQualityMap = {};
        for (const key in this._battleHeroMap) {
            if (this._battleHeroMap[key]) {
                let heroItemCfg = DLocal.GetCfgData("tfyingxiong")[key];
                if (equalQualityMap[heroItemCfg.yx_zy]) {
                    equalQualityMap[heroItemCfg.yx_zy] += 1;
                } else {
                    equalQualityMap[heroItemCfg.yx_zy] = 1;
                }
            }
        }

        for (const key in equalQualityMap) {
            let count = equalQualityMap[key];
            if (count && count >= 3) {
                let quality = Number(key);
                let yxjibanCfg = DLocal.GetCfgData("yxjiban");
                for (const id in yxjibanCfg) {
                    let skillItemCfg = yxjibanCfg[id];
                    if (skillItemCfg.zy_id == quality) {
                        let skillId = 0;
                        let iconId = 0;

                        if (count >= 5 && skillItemCfg.jh_sxsl == 5) {
                            skillId = skillItemCfg.jb_id;
                            iconId = skillItemCfg.jb_icon;
                        } else if (count >= 3 && count < 5 && skillItemCfg.jh_sxsl == 3) {
                            skillId = skillItemCfg.jb_id;
                            iconId = skillItemCfg.jb_icon;
                        }
                        if (iconId != 0) {
                            if (!this._fetterMap[quality] || this._fetterMap[quality] != skillId) {
                                if (this._fetterMap[quality] != skillId) {
                                    let skillName = this._fetterMap[quality] + "";
                                    let firstSkill = this.nodeFetter.getChildByName(skillName);
                                    if (firstSkill) {
                                        firstSkill.removeFromParent();

                                        let lastSkillId = this._fetterMap[quality];
                                        let heroSkillItemCfg = DLocal.GetCfgData("yingxiongjineng")[lastSkillId];
                                        if (heroSkillItemCfg.skill1_type == 2 && heroSkillItemCfg.skill_object == 2) {
                                            if (isAddSkill == true) {
                                                GameEvent.dispatchEvent(Msg.UPDATE_SKILL_INFO, { "id": lastSkillId, "add": -1 });
                                            }
                                        }
                                    }
                                }

                                this._fetterMap[quality] = skillId;
                                Utils.LoadPrefab("prefabs/fetter/" + iconId, this, (insSkill: any) => {
                                    insSkill.x = this.nodeFetter.childrenCount * 60;
                                    insSkill.parent = this.nodeFetter;
                                    insSkill.name = skillId + "";
                                    Utils.ShowTipInfoView(insSkill, skillItemCfg.jiban_xgms);
                                });
                                let heroSkillItemCfg = DLocal.GetCfgData("yingxiongjineng")[skillId];
                                if (heroSkillItemCfg.skill1_type == 2 && heroSkillItemCfg.skill_object == 2) {
                                    if (isAddSkill == true) {
                                        GameEvent.dispatchEvent(Msg.UPDATE_SKILL_INFO, { "id": skillId, "add": 1 });
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    // 删除技能羁绊
    deleteSkillFetter(heroId = 0) {
        if (heroId != 0) {
            let heroItemCfg = DLocal.GetCfgData("tfyingxiong")[heroId];
            let skillId = this._fetterMap[heroItemCfg.yx_zy];
            if (!skillId) {
                return;
            }
            let skillIns = this.nodeFetter.getChildByName(skillId + "");
            if (skillIns) {
                skillIns.removeFromParent();
            }
            this._fetterMap[heroItemCfg.yx_zy] = 0;
            for (let i = 0; i < this.nodeFetter.childrenCount; i++) {
                this.nodeFetter.children[i].x = i * 60;
            }
            let heroSkillItemCfg = DLocal.GetCfgData("yingxiongjineng")[skillId];
            if (heroSkillItemCfg.skill1_type == 2 && heroSkillItemCfg.skill_object == 2) {
                GameEvent.dispatchEvent(Msg.UPDATE_SKILL_INFO, { "id": skillId, "add": -1 });
            }
        } else {
            let skillArr = [];
            for (let i = 0; i < this.nodeFetter.childrenCount; i++) {
                skillArr.push(this.nodeFetter.children[i]);
            }
            for (let i = 0; i < skillArr.length; i++) {
                let skillId = skillArr[i].name;
                skillArr[i].removeFromParent();
                let heroSkillItemCfg = DLocal.GetCfgData("yingxiongjineng")[skillId];
                if (heroSkillItemCfg.skill1_type == 2 && heroSkillItemCfg.skill_object == 2) {
                    GameEvent.dispatchEvent(Msg.UPDATE_SKILL_INFO, { "id": skillId, "add": -1 });
                }
            }
        }
    }

    // 每秒
    OnUpdateSEC() {

    }

    // 每帧
    OnUpdate(dt) {
        if (this._isBattleEnd) return;
        this.battleClock.advance(Math.min(.1, dt));
        this.cannon?.tick();
        this.updateMonsterWaveFunc();
        if (!this._isBattleEnd && this.battleClock.nowMs >= this.nextBadge) {
            this.nextBadge = this.battleClock.nowMs + 120;
            this.updateOrder();
            this.updateUltimateBadges();
        }
    }

    // 按钮回调 
    OnClick(btnName, btnNode, eventData) {

        if (btnName == "btnRefresh") {
            this.refreshRecruitment();
        } else if (btnName == "btnUnLock") {
            if (this._isBattleEnd || this._recruitmentPending) return;
            if (this.isAirshipFullLevel()) {
                this.recruitmentTip("战舰已完成扩建。");
            } else if (!this.isUpgradeConsume()) {
                this.recruitmentTip("银币不足。");
            } else {
                this.guildStep(4);
                this._silverNum -= this._warshipConsume;
                this.updateSliver();
                this._unlockIndex++;
                this.openNowPos(this._unlockIndex);
                this.addAirshipConsume();
                this.labUnLockCost.string = String(this._warshipConsume);
                this.updateRecruitmentView();
                this.updateAirshipConsumeColor();
                if (!this._isGuideBattle && this._battlePresentation) {
                    this._battlePresentation.feedback(`战舰扩建 · 已开放 ${this._unlockIndex + 1} 个站位`);
                }
                AudioMgr.playEffect(MusicPath.RISEWARSHIP);
            }
        } else if (btnName === "btnHeroCard1" || btnName === "btnHeroCard2" || btnName === "btnHeroCard3") {
            this.useRecruitmentOffer(Number(btnName.slice(-1)) - 1);
        } else if (btnName == "btnHeroClick") {
            if (this._isBattleEnd || cc.director.isPaused()) return;
            const heroId = Number(eventData);
            const position = this._battleHeroMap[heroId] as cc.Node | undefined;
            const hero = position?.children[0]?.getComponent("Hero") as Hero;
            if (!hero) return;
            const config = DLocal.GetCfgData("tfyingxiong")[heroId];
            const started = this._heroPressStarted.get(btnNode);
            this._heroPressStarted.delete(btnNode);
            const longPress = started !== undefined && new Date().getTime() - started >= 500;
            if (!this._isGuideBattle && config.level >= HERO_ULTIMATE_UNLOCK_LEVEL && !longPress) {
                this.tryHeroUltimate(heroId);
                return;
            }
            UIManager.ShowForm(UIPath.UIBattleHeroInfo, eventData, this._heroStarMap[config.yx_type], hero.getAttack(),
                hero.getAttackSpeed(), hero.getSkillCooling(), () => this.guildStep(7));
        } else if (btnName == "btnSuspend") {
            if (this._isBattleEnd || this.choosing || cc.director.isPaused() || UIManager.isOpenViewByName(UIPath.UIBattleQuit)) return;
            let isGuild = DLocal.isGuildChapter();
            if (isGuild == false) {
                UIManager.ShowForm(UIPath.UIBattleQuit);
            } else {
                UIManager.ShowForm(UIPath.UIFlyTip, "完成新手引导后开启");
            }
        }
    }

    public getGuideFocus(path: string): cc.Node | null {
        if (path === "ct/nodeDown/nodeHeroCard/bgHeroCard2") {
            return this._battlePresentation?.getRecruitmentTarget(1) || null;
        }
        if (path === "ct/nodeDown/nodeMoney/bgIcon") {
            return this._battlePresentation?.getFundsTarget() || null;
        }
        return null;
    }

    // 新手引导
    guildStep(stepIdx) {
        let isGuild = DLocal.isGuildChapter();
        if (isGuild == true) {
            let guildChapterIdx = DLocal.getGuildChapterIdx();
            if (guildChapterIdx == stepIdx) {
                GameEvent.dispatchEvent(Msg.UPDATE_GUILD_STEP);
            }
        }
    }

    // 删除所有技能和金币
    deleteAllSkill() {
        // 移除没有删除的资源
        for (let i = 0; i < this.nodeSilver.childrenCount; i++) {
            let child = this.nodeSilver.children[i];

            if (child.name == "silvercoin") {
                child.destroy();
                // child.removeFromParent();
                // this._silverArr.push(child);
            } else if (child.name == "nodeHurt") {
                if (child.active == true) {
                    child.active = false;
                }
            } else if (child.name == "monsterDie") {
                child.destroy();
                // child.removeFromParent();
                // this._monsterAnmiArr.push(child);
            } else if (child.name == "transmit") {
                child.destroy();
            }
        }
    }


    // 关闭回调
    OnClose() {
        this.stopBattleCallbacks();
        if (this._fzblAnmi1) {
            this._fzblAnmi1.removeFromParent();
        }
        if (this._fzblAnmi2) {
            this._fzblAnmi2.removeFromParent();
        }
        this.removeWarshipHurt();
        GameEvent.dispatchEvent(Msg.UPDATE_BATTLE_END);
        this.deleteAllHero();

        this.deleteAllSkill();
        AudioMgr.playMusic();
    }

    OnDestroy() {
        this.stopBattleCallbacks();
        GameEvent.removeLayerAllEvent(this);
        releaseBattleTheatre(this.node);
        this._battlePresentation?.dispose();
        for (const pool of Object.values(this._monsterLowerArr)) {
            for (const enemy of pool) if (cc.isValid(enemy, true)) enemy.destroy();
        }
        this._monsterLowerArr = {};
        this.pooledMonsters = 0;
    }

    private stopBattleCallbacks() {
        this.cannon?.dispose();
        this.cannon=null;
        this.night=null;
        cc.game.off(cc.game.EVENT_HIDE, this.hideVoyage, this);
        cc.game.off(cc.game.EVENT_SHOW, this.restoreVoyage, this);
        this.node.off(cc.Node.EventType.SIZE_CHANGED, this.alignOrder, this);
        this.hidden = false;
        this.survival = false;
        this.captain = -1;
        if (this.interruption) discard(this.interruption);
        this.interruption = null;
        if (this.choosing) cc.director.resume();
        this.choosing = false;
        if (this.orderButton) this.orderButton.active = false;
        this._battleRun++;
        this._offerRevision++;
        this._isBattleEnd = true;
        this._wavesStarted = false;
        this._waveArrivalsPending = false;
        this.damageCount = 0;
        this._recruitmentPending = false;
        this.battleClock.reset();
        this._commandDisplay?.clear();
        this._heroUltimateReadyAt.clear();
        this._ultimateHeroTypes.length = 0;
        this._heroPressStarted.clear();
        this._ultimateShield = 0;
        this._ultimateShieldTimer = null;
        if (this._settlementTimer != null) {
            clearTimeout(this._settlementTimer);
            this._settlementTimer = null;
        }
        this.unscheduleAllCallbacks();
    }
}
