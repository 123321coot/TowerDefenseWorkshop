import { MusicPath } from "../common/GameEnum";
import GameEvent from "../common/GameEvent";
import Msg from "../common/Msg";
import DLocal from "../data/DLocal";
import AudioMgr from "../manage/AudioMgr";
import Utils from "../utils/Utils";
import { putArt } from "./VoyageView";
import BattleClock from "./BattleClock";


const { ccclass, property } = cc._decorator;

@ccclass
export default class Monster extends cc.Component {


    // LIFE-CYCLE CALLBACKS:

    // onLoad () {}

    private _attackTime = 0; // 时间间隔
    private _stepTime = 0; // 当前时间
    private _isStartAttack = false; // 是否开始攻击

    private _skeleton = null;
    private _pbBlood = null;
    private _labHurt = null;
    private _bloodArr = [];

    private _totalBlood = 100; // 总血量
    private _nowBlood = 100; // 当前血量
    private _monsterAttack = 1; // 怪物攻击力
    private _initMonsterAttack = 1; // 怪物攻击力
    private _monsterSpeed = 80; // 怪物速度
    private _initMonsterSpeed = 80; // 怪物速度

    private _remote2PosY = -500; // 远程战斗目标点
    private _remote1PosY = -644; // 远程战斗目标点
    private _meleePosY = -828; // 近战斗目标点
    private _attackState = 0; // 0代表近战 1代表远程 2代表更远
    private _attackCallFunc = null; // 攻击回调
    private _battleSelf = null;
    private _monsterId = null;
    private _monsterIns = null;
    private _isBoss = false; // 是否是boss
    private _monsterRewardCount = 0; // 奖励数量
    private _allSkillEnum = {}; // 所有的技能枚举
    private _skillWithTypeMap = {};

    private _monsterSpeedPercent = 0;
    private _monsterSpeedTempPercent = 0;
    private _monsterAttackTimePercent = 0;
    private _monsterAttackPercent = 0; // 攻击力百分比
    private _initMonsterAttackTime = 0;
    private _isStop = false; // 是否暂停向前跑
    private _coolTimer = null; // 减速计时器

    private _xunyunSkillIns = null; // 眩晕技能
    private _distanceY = 0; // 距离
    private _isAddLife1 = false; // 自身血量在50%以下时回满生命，只能触发一次
    private _blastPrecent = 0; // 自爆
    private _isCanAttacked = true; // 是否能被攻击
    private _attackPercent1 = 0; // 攻击力百分比
    private _singleTreat = 0; // 单个治疗
    private _stepSingleTreatTime = 0; // 治疗冷却时间
    private _intervalSingleTreatTime = 0; // 治疗冷却时间
    private _stepGroupTreatTime = 0; // 群体治疗时间
    private _intervalGroupTreatTime = 0; // 群体治疗时间间隔
    private _groupTreat = 0; // 群体治疗
    private _continueHurtSkillAdd = 0; // 持续伤害叠加
    private _continueHurtSkillTime = 0; // 持续伤害时间
    private _skillId = 0; // 技能id
    private _intervalTimer = null;
    private _probability = 0; // 概率
    private _reduceHurtSkillAdd = 0; // 技能增幅
    private _reduceHurtSkillContinueTime = 0; // 持续时间
    private _reduceHurtSkillColdTime = 0; // 冷却时间
    private _reduceHurtStepTime = 0; // 减伤当前时间
    private _reduceHurtTimer = null; // 时间戳
    private _life3SkillAdd = 0; // 回血3 参数
    private _backLifeSkillAdd = 0; // 复活加血
    private _isReduceHeroAttackSpeed = false; // 是否减英雄攻击速度
    private _lifeAttackSkillAdd = 0; // 生命值低于50%触发攻击的增幅

    private _dundiName = "dundi";
    private _isDundi = false; // 是否遁地
    private spawnRevision = 0;
    private retired = true;
    public species = -1;
    private seaSprite: cc.Sprite = null;
    private wakeShadow:cc.Node=null;
    private age = 0;
    private hits = 0;
    private bites = 0;
    private pulse = 0;
    private bloodY = 0;
    private focusRing: cc.Node = null;
    private approachScale = 1;
    private commandSlowMultiplier = 1;
    private commandSlowUntil = 0;

    private get battleClock(): BattleClock | undefined {
        return this._battleSelf?.battleClock;
    }

    public get encounter(): number {
        return this.spawnRevision;
    }

    public isActiveEncounter(encounter: number): boolean {
        return !this.retired && this.spawnRevision === encounter && cc.isValid(this.node, true) && this.node.activeInHierarchy;
    }

    public get canTakeCommandDamage(): boolean {
        return this.isActiveEncounter(this.encounter) && this.node.name === "node" && this._nowBlood > 0;
    }

    public get maximumLife() { return this._totalBlood; }

    public markPriority(state: boolean) {
        if (!this.focusRing && state) {
            this.focusRing = new cc.Node("Priority");
            this.node.getChildByName("nodeBlood").addChild(this.focusRing);
            const draw = this.focusRing.addComponent(cc.Graphics);
            draw.fillColor = cc.color(255, 229, 97);
            draw.strokeColor = cc.color(55, 32, 24);
            draw.lineWidth = 3;
            draw.moveTo(-16, 34); draw.lineTo(0, 17); draw.lineTo(16, 34); draw.close();
            draw.fill(); draw.stroke();
        }
        if (this.focusRing) this.focusRing.active = state;
    }

    public get isBossEncounter(): boolean {
        return this._isBoss;
    }

    public applyCommandSlow(multiplier: number, durationMs: number) {
        const now = this.battleClock?.nowMs;
        if (now === undefined || !this.canTakeCommandDamage || multiplier >= 1 || durationMs <= 0) return;
        if (now < this.commandSlowUntil && multiplier > this.commandSlowMultiplier) return;
        this.commandSlowMultiplier = Math.max(.25, multiplier);
        this.commandSlowUntil = now + durationMs;
    }

    @property(sp.Skeleton)
    private monsterSkeleton: sp.Skeleton = null;
    @property(cc.ProgressBar)
    private pbBlood: cc.ProgressBar = null;

    onLoad() {
        this.getBloodAndHurt();
        const blood = this.node.getChildByName("nodeBlood");
        this.bloodY = blood.y;
        if(this.pbBlood?.barSprite)this.pbBlood.barSprite.node.color=cc.color(151,217,194);
        // Some bosses hide the whole health bar container and use a separate header.
        // Keep its independent touch surface available for focus fire.
        if (!blood.active) {
            this.pbBlood.node.active = false;
            blood.active = true;
        }
        const target = new cc.Node("Target");
        this.node.getChildByName("nodeBlood").addChild(target);
        target.setContentSize(this.pbBlood.node.active ? 92 : 154, this.pbBlood.node.active ? 96 : 156);
        target.setPosition(0, -32);
        target.on(cc.Node.EventType.TOUCH_END, () => {
            if (this.canTakeCommandDamage) this._battleSelf.focusEnemy(this);
        }, this);

        this._allSkillEnum = {
            "noEffect": 0, // 无技能效果
            "addAttack": 1, // 增加攻击力
            "addAttackAlways": 2, // 增加攻击力（持续时间）
            "addAttackSpeed": 3, // 增加攻击速度（自己）
            "addBaoji": 4, // 增加暴击概率
            "addBaojiHurt": 5, // 增加暴击伤害
            "addLifeLimit": 6, // 增加生命上限
            "reduceHurt": 7, // 减少伤害
            "reduceColdTime": 8, // 减少冷却时间
            "addSkillAttack": 9, // 触发攻击（生命在50%以下时发动一次强力远程攻击，造成150%攻击的伤害）
            "addsilvercoin": 10, // 增加我方银币数量
            "reduceEnemyMonsterSpeed": 11, // 降低敌方移动速度
            "addBulletCount": 12, // 增加子弹数量
            "control": 13, // 控制技能(持续时间)
            "addLife1": 14, // 恢复生命(通过生命值)
            "addLife2": 15, // 恢复生命(通过攻击力)
            "backLife": 16, // 复活
            "Shield": 17, // 护盾(持续时间)
            "reduceAttackSpeed": 18, // 减少攻击速度 （敌方）
            "blast": 19, // 自爆
            "dundi": 20, // 遁地
            "continueHurt": 21, // 持续伤害（燃烧，中毒等）
            "reducePhysicsHurt": 22, // 减少物理伤害
            "riseSkillHurt": 23, // 提升技能伤害
            "addLife3": 24, // 黄金聚合
            "reduceHeroAttackSpeed": 25, // 减英雄攻击速度
        }
    }

    start(): void {
        // this.node.y = 0;
        // this.clearBattleHurt();
    }

    // 加载枚举
    loadEnum() {
    }

    // 设置攻击时间间隔
    setAttackTime(attackTime) {
        this.node.pauseAllActions();
        this._attackTime = attackTime;
        this._initMonsterAttackTime = attackTime;
        this._distanceY = 0;
    }

    // 设置battle
    setBattleCtr(self, monsterId, monsterIns, isBoss, monsterRewardCount, monsterSpeed, monsterAttack, species = -1, entryY = 0) {

        GameEvent.addEventHandler(Msg.UPDATE_ENEMY_SKILL_INFO, this.updateSkillInfoFunc.bind(this), this);
        GameEvent.addEventHandler(Msg.HERO_DAMAGE_MONSTER, this.damageMonsterFunc.bind(this), this);
        this._monsterSpeedPercent = 0;
        this._monsterSpeedTempPercent = 0;
        this._monsterId = monsterId;
        // A reused node must never inherit crowd control, timers or a previous creature's ability.
        this._skillWithTypeMap = {};
        this._stepTime = this._stepSingleTreatTime = this._stepGroupTreatTime = this._reduceHurtStepTime = 0;
        this._backLifeSkillAdd = this._monsterAttackTimePercent = 0;
        this._skillId = 0;
        this._isAddLife1=this._isReduceHeroAttackSpeed=false;
        this._attackPercent1=this._singleTreat=this._groupTreat=this._blastPrecent=0;
        this._intervalSingleTreatTime=this._intervalGroupTreatTime=this._continueHurtSkillAdd=this._continueHurtSkillTime=0;
        this._reduceHurtSkillAdd=this._reduceHurtSkillColdTime=this._reduceHurtSkillContinueTime=0;
        this._life3SkillAdd=this._lifeAttackSkillAdd=this._probability=0;
        this.age = this.hits = this.bites = this.pulse = 0;
        this.species = species;
        this.markPriority(false);
        this.monsterSkeleton.enabled = true;
        this.monsterSkeleton.node.opacity = 255;
        if (this.seaSprite) this.seaSprite.node.active = false;
        if (this.wakeShadow) this.wakeShadow.active=false;
        const bar = this.node.getChildByName("nodeBlood");
        bar.y = this.bloodY;
        const target=bar.getChildByName("Target");
        if(target){
            target.y=-32;
            target.setContentSize(isBoss?154:92,isBoss?156:96);
        }
        this._battleSelf = self;
        this.retired = false;
        this.spawnRevision++;
        this.commandSlowMultiplier = 1;
        this.commandSlowUntil = 0;
        this.battleClock.trackSkeleton(this.monsterSkeleton);
        this._monsterIns = monsterIns;
        this._isBoss = isBoss;
        this._monsterRewardCount = monsterRewardCount;
        this.node.name = "node";

        for (let i = 0; i < this.node.childrenCount; i++) {
            if (this.node.children[i].name != "nodeMonster" && this.node.children[i].name != "nodeBlood") {
                this.node.children[i].destroy();
            }
        }

        this._monsterSpeed = monsterSpeed;
        this._initMonsterSpeed = monsterSpeed;
        this._isStartAttack = false;
        this._isStop = false;
        this._distanceY = 0;
        this._monsterAttackPercent = 0;
        this.node.y = 0;
        this._isDundi = false;
        this._monsterAttack = monsterAttack;
        this._initMonsterAttack = monsterAttack;
        // this.monsterSkeleton.clearTracks();
        this.clearBattleHurt();
        this.targetPos();
        this.approachScale = 1;
        this.node.y = entryY;
        if (species < 0) this.initMonsterSkill();
        else this.enterSeaCreature(species);
        this.playRun();
        let skillList = DLocal.getSkillList();
        for (let i = 0; i < skillList.length; i++) {
            let skillCfg = DLocal.GetCfgData("yingxiongjineng")[skillList[i].id];
            if (skillCfg.skill1_type == 2 && skillCfg.skill_object == 1) { // 敌方
                this.updateSkillInfoFunc(skillList[i]);
            }
        }
    }

    private enterSeaCreature(id: number) {
        const bar = this.node.getChildByName("nodeBlood");
        const titan=id>=6 && id<9, resource=id>=9?"voyage/minion"+(id-9):titan?"voyage/titan"+(id-6):"voyage/beast"+id;
        bar.y = titan?147:90;
        const token = this.encounter;
        if (!this.seaSprite) {
            const icon=new cc.Node("SeaCreature");
            bar.addChild(icon);
            this.seaSprite=icon.addComponent(cc.Sprite);
            this.seaSprite.node.setSiblingIndex(0);
            const wake=this.wakeShadow=new cc.Node("Footing");
            bar.addChild(wake);
            wake.setSiblingIndex(0);
            const foam=wake.addComponent(cc.Graphics);
            foam.fillColor=cc.color(6,36,51,116);
            foam.ellipse(0,0,40,10);foam.fill();
            foam.strokeColor=cc.color(162,234,228,137);
            foam.lineWidth=2;
            foam.moveTo(-43,3);foam.quadraticCurveTo(-44,-8,-14,-9);
            foam.moveTo(17,-9);foam.quadraticCurveTo(44,-7,43,2);foam.stroke();
        }
        const node = this.seaSprite.node;
        cc.Tween.stopAllByTarget(node);
        const size=titan?194:id>=9?95:103;
        this.wakeShadow.active=true;
        this.wakeShadow.y=titan?-147:-80;
        this.wakeShadow.scale=titan?1.86:1;
        node.setContentSize(size,size);
        const target=bar.getChildByName("Target");
        if(target&&titan){target.setContentSize(184,175);target.y=-73}
        node.active = true;
        node.color = cc.Color.WHITE;
        node.angle = 0;
        node.y = titan?-77:-45;
        node.scale = 1;
        this.monsterSkeleton.node.opacity = 0;
        putArt(this.seaSprite, resource, () => {
            if (!this.isActiveEncounter(token)) return;
            this.monsterSkeleton.node.opacity = 0;
            this.monsterSkeleton.enabled = false;
        }, () => {
            if(this.isActiveEncounter(token))this.monsterSkeleton.node.opacity=255;
        });
    }

    private updateSeaCreature(dt: number) {
        this.age += dt;
        const sprite = this.seaSprite.node;
        if(this.species>=6 && this.species<9){
            const t=this.age;
            sprite.y=-77+Math.sin(t*2.9)*6;
            sprite.angle=Math.sin(t*2.1)*3;
            return;
        }
        const beat = Math.sin(this.age * (this.species === 0 ? 11 : 5));
        sprite.y = -45 + beat * (this.species === 2 ? 7 : 3);
        sprite.angle = this.species === 1 ? beat * 10 : beat * 4;
        if ((this.species === 2 || this.species === 10) && Math.floor(this.age / 4) > this.pulse) {
            this.pulse++;
            let heals = 0;
            for (const node of this.node.parent.children) {
                const ally = node.getComponent(Monster);
                if (ally === this || !ally?.canTakeCommandDamage || ally._isBoss || ally._nowBlood >= ally._totalBlood) continue;
                ally.setBlood(Math.ceil(ally._totalBlood * .12));
                if (++heals === 2) break;
            }
            if (heals) this._battleSelf.showPulse(this, "水母治疗 +" + heals);
        }
    }

    private strike() {
        let attack = this._monsterAttack;
        if (this.species === 3 && this._nowBlood <= this._totalBlood / 2) attack *= 1.65;
        if (this.species === 11) attack *= this._nowBlood < this._totalBlood*.4 ? 1.75 : 1;
        if (this.species === 14) attack *= 1 + .35 * Math.min(4, this.bites++);
        if (this.species === 5) attack *= 1 + .2 * Math.min(6, this.bites++);
        if (this._attackCallFunc) this._attackCallFunc(Math.round(attack));
    }

    // 设置远程
    setAttackState(attackState, callfunc) {
        this._attackState = attackState;
        this._attackCallFunc = callfunc;
    }

    // 设置血量
    initBloodAndHurt(blood) {
        this.getBloodAndHurt();
        this._totalBlood = blood;
        this._nowBlood = blood;
        this._pbBlood.progress = 1;
    }

    // 是否开始攻击
    setStartAttack(isPause = true) {
        this._isStartAttack = isPause;
        if (isPause == true) {
            this._isCanAttacked = isPause;
            this.blastFunc();
            if (this.node.name != "node") { // 这里恢复躲避攻击的技能              
                this.node.name = "node";
            }
        }
    }

    getBlood() {
        return this._nowBlood;
    }

    // 得到血量百分比
    getBloodPrecent() {
        return this._pbBlood.progress;
    }

    setBlood(blood) {
        this._nowBlood += blood;
        if (this._nowBlood > this._totalBlood) {
            this._nowBlood = this._totalBlood;
        }
        let bloodPercent = this._nowBlood / this._totalBlood;
        this._pbBlood.progress = bloodPercent;
        if (this._isBoss) this._battleSelf.updateBossBlood(bloodPercent);
    }

    // 计算子弹起始位置
    targetPos() {
        let worldPos1 = this._battleSelf.nodePos1.parent.convertToWorldSpaceAR(this._battleSelf.nodePos1.position); // 世界坐标
        this._meleePosY = this.node.parent.convertToNodeSpaceAR(worldPos1).y;

        let worldPos2 = this._battleSelf.nodePos1.parent.convertToWorldSpaceAR(this._battleSelf.nodePos2.position); // 世界坐标
        this._remote1PosY = this.node.parent.convertToNodeSpaceAR(worldPos2).y;

        let worldPos3 = this._battleSelf.nodePos1.parent.convertToWorldSpaceAR(this._battleSelf.nodePos3.position); // 世界坐标
        this._remote2PosY = this.node.parent.convertToNodeSpaceAR(worldPos3).y;
    }

    // 目标位置
    getHeroTagetPos() {

        return this._meleePosY - 80;
    }

    // 受伤飘血
    playHurt(hurtNum, isCriticalHit = false) {
        if (this.retired || !this._totalBlood) {
            return;
        }
        const position = this.node.position.clone();
        this.getBloodAndHurt();

        hurtNum = this.reduceHurtFunc(hurtNum);
        if ((this.species === 0 || this.species === 12) && this.hits++ < 2) hurtNum *= .45;
        hurtNum = this._battleSelf.scaleStrike(hurtNum, this._isBoss);

        this._nowBlood -= hurtNum;
        if(this.species>=0&&this.seaSprite&&!this._battleSelf.lightEffects&&isCriticalHit){
            const target=this.seaSprite.node;
            target.color=cc.color(255,164,164);
            const revision=this.encounter;
            this.battleClock.after(this,()=>{if(this.isActiveEncounter(revision))target.color=cc.Color.WHITE},110);
        }
        let bloodPercent = this._nowBlood / this._totalBlood;
        this._pbBlood.progress = bloodPercent;

        this.backLifeFunc();
        if (this._nowBlood <= 0) {
            this.retire(position);
        } else {
            this.addLife1Func();
            this.resumeLife3Func();
        }
        if (this._isBoss) this._battleSelf.updateBossBlood(this._nowBlood / this._totalBlood);
        this._battleSelf.monsterHurtNumber(position, hurtNum, isCriticalHit);
    }

    // 增加英雄对怪物的伤害
    damageMonsterFunc(data) {

        if (!this || !this.node) {
            return;
        }
        if (data.effectId == 20001) { // 雷电
            if (data.attack && data.attack > 0) {
                if (!this || !this.node) {
                    return;
                }
                this.playHurt(data.attack, data.isCriticalHit);
            }
        } else {
            this.playSkill(cc.v3(0, 0, 0), data.effectId, () => {
                if (data.attack && data.attack > 0) {
                    if (!this || !this.node) {
                        return;
                    }
                    this.playHurt(data.attack, data.isCriticalHit);
                }
            }, 1, false);
        }
    }

    // 英雄对怪物的技能
    updateSkillInfoFunc(data) {

        let heroSkillItemCfg = DLocal.GetCfgData("yingxiongjineng")[data.id];
        if (heroSkillItemCfg.skill1_cffs == 0) { // 一直存在
            if (heroSkillItemCfg.skill1_attribute_parameter == this._allSkillEnum["reduceEnemyMonsterSpeed"]) { // 集体减速

                if (data.add && data.add > 0) {
                    this._monsterSpeedPercent = heroSkillItemCfg.skill1_add;
                } else {
                    this._monsterSpeedPercent = 0;
                }
                this._monsterSpeed = this._initMonsterSpeed / (1 - (this._monsterSpeedTempPercent + this._monsterSpeedPercent) / 100);
            } else if (heroSkillItemCfg.skill1_attribute_parameter == this._allSkillEnum["addAttack"]) { // 减攻击力

                if (data.add && data.add > 0) {
                    this._monsterAttackPercent += heroSkillItemCfg.skill1_add;
                } else {
                    this._monsterAttackPercent -= heroSkillItemCfg.skill1_add;
                }
                this._monsterAttack = Math.floor(this._initMonsterAttack / (1 - this._monsterAttackPercent / 100));
            }

        } else if (heroSkillItemCfg.skill1_cffs == 1 || heroSkillItemCfg.skill1_cffs == 3) { //单个
            if (heroSkillItemCfg.skill1_attribute_parameter == this._allSkillEnum["reduceEnemyMonsterSpeed"]) { // 减速
                this._monsterSpeedTempPercent = heroSkillItemCfg.skill1_add;
                this._monsterSpeed = this._initMonsterSpeed / (1 - (this._monsterSpeedTempPercent + this._monsterSpeedPercent) / 100);
                // this._isStop = true;
                if (!this._skillWithTypeMap[heroSkillItemCfg.skill1_attribute_parameter]) {
                    this._skillWithTypeMap[heroSkillItemCfg.skill1_attribute_parameter] = 0;
                }

                this._skillWithTypeMap[heroSkillItemCfg.skill1_attribute_parameter]++;
                this.playSkill(cc.v3(0, 0), heroSkillItemCfg.skill1_tx, (skillid, skill) => {
                    this.battleClock.after(this, () => {
                        if (this && this.node) {

                            this._skillWithTypeMap[heroSkillItemCfg.skill1_attribute_parameter]--;
                            if (this._skillWithTypeMap[heroSkillItemCfg.skill1_attribute_parameter] <= 0) {
                                // this._isStop = false;
                                this._skillWithTypeMap[heroSkillItemCfg.skill1_attribute_parameter] = 0;
                            }

                            this._monsterSpeedTempPercent = 0;
                            this._monsterSpeed = this._initMonsterSpeed / (1 - this._monsterSpeedPercent / 100);
                            if (skill) {
                                skill.removeFromParent();
                                if (this._battleSelf && this._battleSelf.addSkillAnmi) {
                                    this._battleSelf.addSkillAnmi(skillid, skill);
                                }
                            }
                        }
                    }, heroSkillItemCfg.skill1_cxtime * 1000);
                });
            } else if (heroSkillItemCfg.skill1_attribute_parameter == this._allSkillEnum["control"]) { // 控制系
                // dd
                this._isStop = true;

                let isStartBattle = false;
                if (this._isStartAttack == true) {
                    this._isStartAttack = false;
                    isStartBattle = true;
                }

                if (!this._skillWithTypeMap[heroSkillItemCfg.skill1_attribute_parameter]) {
                    this._skillWithTypeMap[heroSkillItemCfg.skill1_attribute_parameter] = 0;
                }

                this._skillWithTypeMap[heroSkillItemCfg.skill1_attribute_parameter]++;

                let skillPos = cc.v3(0, 0);
                if (heroSkillItemCfg.skill1_tx == 20012) { // 灵魂震荡
                    skillPos = cc.v3(0, 50);
                }
                this.playSkill(skillPos, heroSkillItemCfg.skill1_tx, (skillid, skill) => {
                    this.battleClock.after(this, () => {
                        if (this && this.node) {

                            this._skillWithTypeMap[heroSkillItemCfg.skill1_attribute_parameter]--;
                            if (this._skillWithTypeMap[heroSkillItemCfg.skill1_attribute_parameter] <= 0) {
                                this._isStop = false;
                                if (isStartBattle || this._distanceY !== 0 && this.node.y <= this._distanceY) {
                                    this._isStartAttack = true;
                                }
                                this._skillWithTypeMap[heroSkillItemCfg.skill1_attribute_parameter] = 0;
                            }

                            if (skill) {
                                skill.removeFromParent();
                                if (this._battleSelf && this._battleSelf.addSkillAnmi) {
                                    this._battleSelf.addSkillAnmi(skillid, skill);
                                }
                            }
                        }
                    }, heroSkillItemCfg.skill1_cxtime * 1000);
                }, 1);

            } else if (heroSkillItemCfg.skill1_attribute_parameter == this._allSkillEnum["reduceAttackSpeed"]) { // 减少怪物攻击速度

                if (!this._skillWithTypeMap[heroSkillItemCfg.skill1_attribute_parameter]) {
                    this._skillWithTypeMap[heroSkillItemCfg.skill1_attribute_parameter] = 0;
                }
                this._skillWithTypeMap[heroSkillItemCfg.skill1_attribute_parameter]++;
                this._monsterAttackTimePercent = heroSkillItemCfg.skill1_add;
                this._attackTime = this._initMonsterAttackTime * (1 - this._monsterAttackTimePercent / 100);
                this.playSkill(cc.v3(0, 0, 0), heroSkillItemCfg.skill1_tx, (skillid, skill) => {
                    this.battleClock.after(this, () => {
                        if (this && this.node) {
                            this._skillWithTypeMap[heroSkillItemCfg.skill1_attribute_parameter]--;
                            if (this._skillWithTypeMap[heroSkillItemCfg.skill1_attribute_parameter] <= 0) {
                                this._attackTime = this._initMonsterAttackTime
                            }
                            if (skill) {
                                skill.removeFromParent();
                                if (this._battleSelf && this._battleSelf.addSkillAnmi) {
                                    this._battleSelf.addSkillAnmi(skillid, skill);
                                }
                            }
                        }
                    }, heroSkillItemCfg.skill1_cxtime * 1000);
                }, 1);

            }

        }
    }

    // 获得血条和伤害
    getBloodAndHurt() {
        if (!this._pbBlood) {
            this._pbBlood = this.pbBlood;
        }
    }

    //播放 技能1
    playSkill(pos, skillid, callback, zIndex = -1, isLoop = true, parent = null) {
        const encounter = this.encounter;
        if (!this.isActiveEncounter(encounter)) return;
        const show = (skill: cc.Node) => {
            skill.position = pos;
            skill.parent = parent || this.node;
            skill.zIndex = Number(skillid) === 20010 ? -1 : zIndex;
            const skeleton = skill.getComponent(sp.Skeleton);
            const animation = skeleton?.animation;
            if (!animation || !skeleton.findAnimation(animation)) {
                skill.destroy();
                callback?.(skillid, null);
                return;
            }
            this.battleClock.trackSkeleton(skeleton);
            skeleton.setAnimation(0, animation, isLoop);
            skeleton.setCompleteListener(() => {
                skeleton.setCompleteListener(() => { });
                if (!isLoop) {
                    this.battleClock?.untrackSkeleton(skeleton);
                    skill.removeFromParent();
                    this._battleSelf?.addSkillAnmi(skillid, skill);
                }
                if (this.isActiveEncounter(encounter)) callback?.(skillid, skill);
            });
        };
        const pooled = this._battleSelf.getSkillAnmiWithId(skillid);
        if (pooled) {
            show(pooled);
            return;
        }
        const skillPath = "spine/skills/" + skillid;
        cc.resources.load(skillPath, cc.Prefab, (err, prefab: cc.Prefab) => {
            if (!this.isActiveEncounter(encounter)) return;
            if (err || !prefab) {
                callback?.(skillid, null);
                return;
            }
            const skill = cc.instantiate(prefab);
            skill.name = "skill";
            show(skill);
        });
    }

    // 获取当前伤害文本
    getHurtLable() {
        // for (let i = 0; i < this._bloodArr.length; i++) {
        //     if (this._bloodArr[i].node.active == false) {
        //         return this._bloodArr[i];
        //     }
        // }
    }

    // 清理战斗伤害
    clearBattleHurt() {
        // for (let i = 0; i < this._bloodArr.length; i++) {
        //     this._bloodArr[i].node.active = false;
        // }
    }

    //跑到攻击点
    runAttackPoint(dt: number) {

        if (this._isStop == true || this._distanceY != 0 && this.node.y <= this._distanceY) {
            return;
        }
        if (this._distanceY == 0) {
            if (this._attackState == 1) { // 1代表 中程
                this._distanceY = Utils.getRandomInt(this._remote1PosY - 20, this._remote1PosY + 80);
            } else if (this._attackState == 2) { // 2代表 远程
                this._distanceY = Utils.getRandomInt(this._remote2PosY - 20, this._remote2PosY + 80);
            } else {
                this._distanceY = Utils.getRandomInt(this._meleePosY - 20, this._meleePosY + 20);
            }
            // Start below the HUD. Keep the original walking time independent of the phone's top inset.
            if (this._distanceY < 0) {
                this.node.y = Math.max(this.node.y, this._distanceY * .75);
                this.approachScale = (this._distanceY - this.node.y) / this._distanceY;
            }
        }
        const slow = this.battleClock.nowMs < this.commandSlowUntil ? this.commandSlowMultiplier : 1;
        let speed = this._monsterSpeed;
        if (this.species === 9 && this.age < 1.25) speed *= 1.8;
        if (this.species === 13 && this.age % 2.8 > 2) speed *= 2;
        if (this.species === 1 && this.age % 4 > 3) speed *= 2.35;
        if (this.species === 3 && this._nowBlood <= this._totalBlood / 2) speed *= 1.65;
        if (this.species === 4) speed *= .7;
        this.node.y -= speed * slow * dt * this.approachScale;
        if (this.node.y <= this._distanceY) {
            this._stepTime = 0;
            if (this._attackState !== 0) this.playAttack();
            this.strike();
            this.setStartAttack();
        }
    }

    // 站
    playStand() {
        if (!this._skeleton) {
            this._skeleton = this.monsterSkeleton;
        }

        this._skeleton.setAnimation(0, 'run', true);
        // this._skeleton.setAnimation(0, 'stand', true);
    }

    // 跑
    playRun() {
        if (this.species >= 0) return;
        if (!this._skeleton) {
            this._skeleton = this.monsterSkeleton;
        }

        if (this.node.name == this._dundiName) {
            this._skeleton.setAnimation(0, 'down', false);
            this._skeleton.setCompleteListener(() => {
                this._skeleton.setCompleteListener(() => { });
                this._skeleton.setAnimation(0, 'run', true);
            });
        } else {
            this._skeleton.setAnimation(0, 'run', true);
        }
    }

    // 死亡
    playDie() {
        if (!this.retired) this.retire(this.node.position.clone());
    }

    private retire(position: cc.Vec3) {
        if (this.retired) return;
        this.retired = true;
        this._nowBlood = 0;
        const battle = this._battleSelf;
        const reward = this._monsterRewardCount;
        const boss = this._isBoss;
        battle.enemyFelled(this);
        battle.destroyMonster(this._monsterId, this._monsterIns);
        battle.dropSilver(position, reward + (this.species === 4 ? 10 : 0), boss);
    }

    // 播放攻击
    playAttack(callback = null) {
        if (this.species >= 0) {
            const sprite = this.seaSprite.node;
            if (!this._battleSelf.lightEffects) {
                cc.Tween.stopAllByTarget(sprite);
                cc.tween(sprite).to(.08, { scale: 1.15 }).to(.15, { scale: 1 }).start();
            }
            if (callback) callback();
            return;
        }
        if (this._isBoss == true) {
            if (this._attackState == 0) { // 近战
                AudioMgr.playEffect(MusicPath.NEARBATTLE);
            } else { // 远程
                AudioMgr.playEffect(MusicPath.FARBATTLE);
            }
        }

        if (!this._skeleton) {
            this._skeleton = this.monsterSkeleton;
        }
        this._skeleton.setAnimation(0, 'atk', false);
        this._skeleton.setCompleteListener(() => {
            this._skeleton.setCompleteListener(() => { });
            if (this._isDundi == true) {
                this._skeleton.setAnimation(0, 'run1', true);
            } else {
                this._skeleton.setAnimation(0, 'run', true);
            }
        });
        if (callback) {
            callback();
        }

        // 攻击时触发技能
        if (this._continueHurtSkillAdd) {
            let isSuccess = this.getAttackSkillGL(this._probability);
            if (isSuccess) {
                this.continueHurtFunc();
            }
        }
    }

    // 受击
    playHit() {
        if (!this._skeleton) {
            this._skeleton = this.monsterSkeleton;
        }
        this._skeleton.setAnimation(0, 'hit', false);
        this._skeleton.setCompleteListener(() => {
            this._skeleton.setCompleteListener(() => { });
            this._skeleton.setAnimation(0, 'run', true);
        });
    }

    // 初始化怪物技能
    initMonsterSkill() {

        this._isAddLife1 = false;
        this._blastPrecent = 0;
        this._isCanAttacked = false;
        this._attackPercent1 = 0;
        this._singleTreat = 0;
        this._intervalSingleTreatTime = 0;
        this._groupTreat = 0;
        this._intervalGroupTreatTime = 0;
        this._continueHurtSkillAdd = 0;
        this._continueHurtSkillTime = 0;
        this._reduceHurtSkillAdd = 0;
        this._reduceHurtSkillContinueTime = 0;
        this._reduceHurtSkillColdTime = 0;
        this._life3SkillAdd = 0;
        this._isReduceHeroAttackSpeed = false;
        this._lifeAttackSkillAdd = 0;

        let monsterItemCfg = DLocal.GetCfgData("zong-guaiwu")[this._monsterId];
        if (!monsterItemCfg.gw_jnid) {
            return;
        }
        let skillItemCfg = DLocal.GetCfgData("yingxiongjineng")[monsterItemCfg.gw_jnid];
        if (!skillItemCfg) {
            return;
        }
        this._skillId = monsterItemCfg.gw_jnid;
        if (skillItemCfg.skill1_attribute_parameter == this._allSkillEnum["addLife1"]) {// 自身血量在50%以下时回满生命，只能触发一次
            this._isAddLife1 = true;
        } else if (skillItemCfg.skill1_attribute_parameter == this._allSkillEnum["blast"]) { // 到达攻击范围后自爆对战舰造成500%攻击力的伤害
            this._blastPrecent = skillItemCfg.skill1_add / 100;
        } else if (skillItemCfg.skill1_attribute_parameter == this._allSkillEnum["dundi"]) { // 遁地
            this._isCanAttacked = false;
            this.node.name = this._dundiName;
            this._isDundi = true;
        } else if (skillItemCfg.skill1_attribute_parameter == this._allSkillEnum["addLife2"]) { // 治疗
            if (skillItemCfg.skill1_type == 1) {
                this._singleTreat = skillItemCfg.skill1_add / 100;
                this._intervalSingleTreatTime = skillItemCfg.cold1_time;
            } else if (skillItemCfg.skill1_type == 2) {
                this._groupTreat = skillItemCfg.skill1_add / 100;
                this._intervalGroupTreatTime = skillItemCfg.cold1_time;
            }
        } else if (skillItemCfg.skill1_attribute_parameter == this._allSkillEnum["continueHurt"]) { // 灼烧 剧毒
            this._continueHurtSkillAdd = skillItemCfg.skill1_add / 100;
            this._continueHurtSkillTime = skillItemCfg.skill1_cxtime;
            this._probability = skillItemCfg.skill1_gl;
        } else if (skillItemCfg.skill1_attribute_parameter == this._allSkillEnum["reduceHurt"]) { // 钢铁之躯
            this._reduceHurtSkillAdd = skillItemCfg.skill1_add / 100;
            this._reduceHurtSkillContinueTime = skillItemCfg.skill1_cxtime * 1000;
            this._reduceHurtSkillColdTime = skillItemCfg.cold1_time
        } else if (skillItemCfg.skill1_attribute_parameter == this._allSkillEnum["addLife3"]) { // 黄金聚合
            this._life3SkillAdd = skillItemCfg.skill1_add / 100;
        } else if (skillItemCfg.skill1_attribute_parameter == this._allSkillEnum["backLife"]) { // 复活
            this._backLifeSkillAdd = skillItemCfg.skill1_add / 100;
        } else if (skillItemCfg.skill1_attribute_parameter == this._allSkillEnum["reduceHeroAttackSpeed"]) { // 极寒光环
            this._isReduceHeroAttackSpeed = true;
            GameEvent.dispatchEvent(Msg.UPDATE_SKILL_INFO, { "id": skillItemCfg.jn_id, "add": -1 });
        } else if (skillItemCfg.skill1_attribute_parameter == this._allSkillEnum["addSkillAttack"]) { // 雷枪 生命在50%以下时发动一次强力远程攻击，造成150%攻击的伤害
            this._lifeAttackSkillAdd = skillItemCfg.skill1_add / 100;
        }
    }

    // 怪物技能
    monsterSkill(data) {
        let monsterSkillItemCfg = DLocal.GetCfgData("yingxiongjineng")[data.id];
        if (monsterSkillItemCfg.skill1_cffs == 0) { // 一直存在

        } else if (monsterSkillItemCfg.skill1_cffs == 1 || monsterSkillItemCfg.skill1_cffs == 3) {
            if (monsterSkillItemCfg.skill1_attribute_parameter == this._allSkillEnum["addLife1"]) { // 自身血量在50%以下时回满生命，只能触发一次

            }
        }
    }

    // 复苏
    addLife1Func() {
        if (this._isAddLife1 == true && this._pbBlood.progress <= 0.5 && this._pbBlood.progress > 0) {
            this.playSkill(cc.v3(0, 0, 0), "10086", () => {
            }, 1, false);

            this._nowBlood = this._totalBlood;
            this._pbBlood.progress = 1;
            this._isAddLife1 = false;
        }
    }

    // 自爆
    blastFunc() {
        if (this._blastPrecent > 0) {
            this.playSkill(cc.v3(0, 0, 0), "10087", () => {
                this._nowBlood = 0;
                this._pbBlood.progress = 0;
                if (this._attackCallFunc) {
                    let monsterAttack = this._monsterAttack * (1 + this._blastPrecent);
                    this._attackCallFunc(monsterAttack);
                }
                this.playDie();
            }, 1, false);
        }
    }

    // 遁地
    escapeFunc() {

    }

    // 治疗
    treatFunc() {
        let leastBlood = 0;
        let monster = null;
        let leastClass = null;
        let monsterParent = this.node.parent;
        let len = monsterParent.childrenCount;
        for (let i = 0; i < len; i++) {
            let child = monsterParent.children[i];
            if (child) {
                let monsterClass = child.getComponent("Monster");
                if (monsterClass) {
                    let nowBlood = monsterClass.getBloodPrecent();
                    if (leastBlood == 0) {
                        leastBlood = nowBlood;
                        monster = child;
                        leastClass = monsterClass;
                    } else if (leastBlood > nowBlood) {
                        leastBlood = nowBlood;
                        monster = child;
                        leastClass = monsterClass;
                    }
                }
            }
        }
        if (leastBlood < 1) {
            this.playSkill(cc.v3(0, 0, 0), "10089", () => {
                let blood = this._monsterAttack * this._singleTreat;
                leastClass.setBlood(blood);
            }, 1, false, monster);
        }
    }

    // 群体治疗
    groupTreatFunc() {

        let monsterParent = this.node.parent;
        for (let i = 0; i < monsterParent.childrenCount; i++) {
            let child = monsterParent.children[i];
            if (child) {
                let monsterClass = child.getComponent("Monster");
                if (monsterClass) {
                    this.playSkill(cc.v3(0, 0, 0), "10090", () => {
                        let blood = this._monsterAttack * this._groupTreat;
                        monsterClass.setBlood(blood);
                    }, 1, false, child);
                }
            }
        }
    }

    // 灼烧 和剧毒
    continueHurtFunc() {
        if (this._continueHurtSkillTime == 0 || this._continueHurtSkillAdd == 0 || !this._continueHurtSkillAdd) {
            return;
        }

        let skillName = this._skillId + "";
        // this.playSkill(cc.v3(0, 0, 0), skillName, () => {
        // }, 1, false);

        let callback = () => {
            if (!this._continueHurtSkillAdd) {
                return;
            }
            let attack = this._monsterAttack * this._continueHurtSkillAdd;
            if (attack == 0) {
                console.log("------------- attack = " + attack)
            }
            if (this._battleSelf && this._battleSelf.hurtHeroUpdateBlood) {
                this._battleSelf.hurtHeroUpdateBlood(Math.floor(attack));
            }
        }
        if (this._intervalTimer) {
            this.battleClock.cancel(this._intervalTimer);
            this._intervalTimer = null;
        }

        let idx = 0;
        this._intervalTimer = this.battleClock.every(this, () => {
            if (!this || !this.node) {
                this.battleClock.cancel(this._intervalTimer);
                this._intervalTimer = null;
                return;
            }
            idx++;
            callback();
            if (this._continueHurtSkillTime <= idx) {
                this.battleClock.cancel(this._intervalTimer);
                this._intervalTimer = null;
                return;
            }
        }, 1000)
    }

    // 攻击时有概率触发
    getAttackSkillGL(value) {
        let gl = Utils.getRandomInt(0, 100);
        if (gl <= value) {
            return true;
        }
        return false;
    }

    // 钢铁之躯
    reduceHurtFunc(hurtNum) {
        if (this._reduceHurtTimer) { // 减少怪物伤害
            hurtNum = hurtNum / (1 - this._reduceHurtSkillAdd);
        }
        return hurtNum;
    }

    // 黄金聚合
    resumeLife3Func() {
        if (this._life3SkillAdd != 0) { // 每次攻击回血

            this._nowBlood += this._monsterAttack * this._life3SkillAdd;
            let bloodPercent = this._nowBlood / this._totalBlood;
            this._pbBlood.progress = bloodPercent;

            if (this._isBoss == true) {
                this._battleSelf.updateBossBlood(bloodPercent);
            }
        }
    }

    // 怪物生命在50%以下时，会直接发动一次超远程攻击
    monsterLifeAttack() {
        if (this._lifeAttackSkillAdd > 0 && this._pbBlood.progress < 0.5) {

            this._stepTime = 0;
            this.playAttack();
            if (this._attackCallFunc) {
                let attack = this._monsterAttack * (1 + this._lifeAttackSkillAdd);
                this._attackCallFunc(attack);
            }
            this._lifeAttackSkillAdd = 0;
        }
    }

    // 复活加血
    backLifeFunc() {
        if (this._nowBlood <= 0 && this._backLifeSkillAdd > 0) {
            this._nowBlood = this._totalBlood * this._backLifeSkillAdd;
            this._pbBlood.progress = this._backLifeSkillAdd;
            if (this._isBoss == true) {
                this._battleSelf.updateBossBlood(this._backLifeSkillAdd);
            }
            this._backLifeSkillAdd = 0;
        }
    }


    update(dt) {
        if (this.retired) return;
        const rate = this.battleClock?.rate ?? 1;
        dt = Math.min(.1, dt) * rate;
        if (this.species >= 0) this.updateSeaCreature(dt);
        this.runAttackPoint(dt);
        if (this.retired) return;
        this._stepTime += dt;
        this._stepSingleTreatTime += dt;
        this._stepGroupTreatTime += dt;
        this._reduceHurtStepTime += dt;
        if (this._isStartAttack == true && this._stepTime >= this._attackTime && this._attackTime != 0) {
            this._stepTime = 0;
            if (this._attackState !== 0) this.playAttack();
            this.strike();
        }
        if (this._intervalSingleTreatTime != 0 && this._stepSingleTreatTime >= this._intervalSingleTreatTime) {
            this._stepSingleTreatTime = 0;
            this.treatFunc();
        }
        if (this._intervalGroupTreatTime != 0 && this._stepGroupTreatTime >= this._intervalGroupTreatTime) {
            this._stepGroupTreatTime = 0;
            this.groupTreatFunc();
        }
        if (this._reduceHurtSkillColdTime != 0 && this._reduceHurtStepTime >= this._reduceHurtSkillColdTime) {
            this._reduceHurtStepTime = 0;

            if (this._reduceHurtTimer) {
                this.battleClock.cancel(this._reduceHurtTimer);
                this._reduceHurtTimer = null;
            }
            this._reduceHurtTimer = this.battleClock.after(this, () => {
                this._reduceHurtTimer = null;
            }, this._reduceHurtSkillContinueTime);
        }
        this.monsterLifeAttack();
    }

    onDisable() {
        if (this.seaSprite) cc.Tween.stopAllByTarget(this.seaSprite.node);
        this.monsterSkeleton.enabled = true;
        this.monsterSkeleton.node.opacity = 255;
        this.retired = true;
        this.battleClock?.cancelFor(this);
        this.battleClock?.untrackSkeleton(this.monsterSkeleton);
        this._intervalTimer = null;
        if (this._isReduceHeroAttackSpeed == true) {
            GameEvent.dispatchEvent(Msg.UPDATE_SKILL_INFO, { "id": this._skillId, "add": 1 });
        }
        GameEvent.dispatchEvent(Msg.BATTLE_UPDATE_WAVE);

        GameEvent.removeLayerAllEvent(this);
        this.node.stopAllActions();

        this._isAddLife1 = false;
        this._blastPrecent = 0;
        this._isCanAttacked = false;
        this._attackPercent1 = 0;
        this._singleTreat = 0;
        this._intervalSingleTreatTime = 0;
        this._groupTreat = 0;
        this._intervalGroupTreatTime = 0;
        this._continueHurtSkillAdd = 0;
        this._continueHurtSkillTime = 0;
        this._reduceHurtSkillAdd = 0;
        this._reduceHurtSkillContinueTime = 0;
        this._reduceHurtSkillColdTime = 0;
        this._life3SkillAdd = 0;
        this._lifeAttackSkillAdd = 0;
        this._reduceHurtTimer = null;
        for (let i = 0; i < this.node.childrenCount; i++) {
            if (this.node.children[i].name != "nodeMonster" && this.node.children[i].name != "nodeBlood") {
                this.node.children[i].destroy();
            }
        }
    }


}


