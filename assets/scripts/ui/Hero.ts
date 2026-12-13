import { MusicPath } from "../common/GameEnum";
import GameEvent from "../common/GameEvent";
import Msg from "../common/Msg";
import DLocal from "../data/DLocal";
import AudioMgr from "../manage/AudioMgr";
import Utils from "../utils/Utils";
import BattleClock from "./BattleClock";
import { drawHeroAttack } from "./HeroAttackEffects";
import Monster from "./Monster";

type NormalShot = {
    light: boolean;
    target: Monster;
    encounter: number;
    wave: number;
    origin: cc.Vec2;
    elapsedMs: number;
    travelMs: number;
    effect: cc.Graphics;
};

type NormalImpact = { origin: cc.Vec2; position: cc.Vec2; elapsedMs: number; effect: cc.Graphics };

const ATTACK_TRAVEL_SPEED = 900;
const ATTACK_IMPACT_MS = 180;

const { ccclass, property } = cc._decorator;

@ccclass
export default class Hero extends cc.Component {


    // LIFE-CYCLE CALLBACKS:

    @property(cc.Node)
    private nodeEffect: cc.Node = null;

    @property(sp.Skeleton)
    private heroSpine: sp.Skeleton = null;

    private _attackInitTime1 = 0; // 初始化时间间隔
    private _attackTime = 0; // 时间间隔
    private _stepTime = 0; // 当前时间
    private _skillNode: cc.Node = null;
    private _monsterNode: cc.Node = null;

    private _heroId = 0; // 英雄id

    private _heroHp = 1; // 英雄血量
    private _heroAttack = 1; // 英雄攻击力
    private _heroInitAttack = 1; // 英雄攻击力
    private _battleSelf = null; // battle控制
    private _isStartAttack = false; // 是否开始攻击

    private readonly normalShots: NormalShot[] = [];
    private readonly normalImpacts: NormalImpact[] = [];
    private readonly normalEffects: cc.Graphics[] = [];
    private _initAttack = 0; // 初始攻击力
    private _heroType = 0;

    private battleRevision = 0;

    private get battleClock(): BattleClock | undefined {
        return this._battleSelf?.battleClock;
    }

    private _skillCffs1 = 0; // 技能1 方式
    private _skillAttribute1 = 0; // 技能参数
    private _allSkillEnum = {}; // 所有的技能枚举
    private _bjgl = 0; // 暴击率
    private _bjsh = 0; // 暴击率伤害
    private _bjgl1 = 0; // 暴击率
    private _bjsh1 = 0; // 暴击率伤害
    private _skillGL1 = 0; // 技能1概率
    private _skillAdd1 = 0; // 百分比
    private _skillPercent1; // 自然数
    private _skillEffectId1 = 0; // 技能1
    private _speedGrowthRate1 = 0; // 攻击速度增幅
    private _reduceColdPresent1 = 0; // 减少冷却百分比
    private _nowSkillColdTime1 = 0; // 技能当前冷却时间
    private _skillColdTime1 = 0; // 技能冷却时间
    private _initSkillColdTime1 = 0; // 初始化技能冷却时间
    private _skillCxtime1 = 0; // 技能1效果持续时间
    private _skillType = 0; // 技能类型
    private _skillId1 = 0; // 技能id


    private _skillCffs2 = 0; // 技能1 方式
    private _skillAttribute2 = 0; // 技能参数
    private _skillGL2 = 0; // 技能1概率
    private _skillAdd2 = 0; // 百分比
    private _skillPercent2; // 自然数
    private _skillEffectId2 = 0; // 技能1
    private _speedGrowthRate2 = 0; // 攻击速度增幅
    private _reduceColdPresent2 = 0; // 减少冷却百分比
    private _nowSkillColdTime2 = 0; // 技能当前冷却时间
    private _skillColdTime2 = 0; // 技能冷却时间
    private _initSkillColdTime2 = 0; // 初始化技能冷却时间
    private _skillCxtime2 = 0; // 技能1效果持续时间
    private _skillId2 = 0; // 技能id
    private _skillType2 = 0; // 技能类型

    private _shieldValue = 0; // 护盾值
    private _shieldTimer1 = null; // 定时器
    private _shieldTimer2 = null; // 定时器
    private _attackPrecent = 0; // 增加攻击力百分比
    private _riseSkillPrecent = 0; // 提升技能百分比

    private _composeSkill1 = 0; // 组合技能1
    private _composeSkill2 = 0; // 组合技能2
    private _shieldAddBloodTimer1 = null; // 护盾加血定时器
    private _shieldAddBloodTimer2 = null; // 护盾加血定时器

    onLoad() {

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
            "addSkillAttack": 9, // 增加我方技能冷却
            "addsilvercoin": 10, // 增加我方银币数量
            "reduceEnemyMonsterSpeed": 11, // 降低敌方移动速度
            "addBulletCount": 12, // 增加子弹数量
            "control": 13, // 控制技能(持续时间)
            "addLife1": 14, // 恢复生命(通过生命值)怪物
            "addLife2": 15, // 恢复生命(通过攻击力)怪物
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
            "skillTriggerBlood": 33, // 释放技能触发，持续治疗
        }
    }

    // 是否开始攻击
    setStartAttack(isPause = true) {
        this._isStartAttack = isPause;
    }

    // 设置攻击时间间隔
    setAttackTime(attackTime) {
        this._attackTime = attackTime;
        this._stepTime = this._attackTime
        this._attackInitTime1 = this._attackTime
    }

    // 设置英雄血量和攻击力
    setHeroBloodAndAttack(blood, attack) {
        this._heroHp = blood;
        this._heroAttack = attack;
        this._heroInitAttack = attack;
        this._initAttack = attack;
    }

    // 跟据星级设置英雄战斗力
    setBattleWithStar(starNum) {

        let starCfg = DLocal.GetCfgData("zd-juneishengxing")[starNum];
        if (starCfg) {
            this._heroAttack = Math.floor(this._initAttack * (100 + starCfg.yxjc_atk) / 100);
            this._heroInitAttack = this._heroAttack;
            if (starNum == 5) {
                this.initFullStar();
            }
        }
    }

    // 设置battle
    setBattleCtr(self, heroType, heroId) {
        this._battleSelf = self;
        this.battleRevision++;
        this.battleClock.trackSkeleton(this.heroSpine);
        this._heroType = heroType;
        this._heroId = heroId;
        this._riseSkillPrecent = 0;
        GameEvent.addEventHandler(Msg.UPDATE_SKILL_INFO, this.updateSkillInfoFunc.bind(this), this);

        this.initSkill1();
        this.initSkill2(1);
        let skillList = DLocal.getSkillList();
        for (let i = 0; i < skillList.length; i++) {
            if (this._skillId1 != skillList[i].id && skillList[i].id != this._skillId2) {
                let skillCfg = DLocal.GetCfgData("yingxiongjineng")[skillList[i].id];
                if (skillCfg.skill1_type == 2 && skillCfg.skill_object == 2) { // 我方
                    this.updateSkillInfoFunc(skillList[i]);
                }
            }
        }
    }

    getHeroType() {
        return this._heroType;
    }

    // 站
    playStand() {
        // if (!this._skeleton) {
        //     this._skeleton = this.getComponent(sp.Skeleton);
        // }
        // this._skeleton.setAnimation(0, 'stand', true);
    }

    // 播放攻击
    playAttack() {

        // if (!this._skeleton) {
        //     this._skeleton = this.getComponent(sp.Skeleton);
        // }
        // this._skeleton.setAnimation(0, 'attack');
        // this._skeleton.setCompleteListener(() => {
        //     this._skeleton.setAnimation(0, 'stand', true);
        //     this._skeleton.setCompleteListener(() => { })
        // });
    }

    // 播放普攻
    playHeroGeneralAttack() {
        this.heroSpine.setAnimation(0, 'jn1', false);
        this.heroSpine.setCompleteListener(() => {
            this.heroSpine.setCompleteListener(() => { });
            this.heroSpine.setAnimation(0, 'animation', true);
        });
    }

    // 播放技能  比如抬手
    playHeroAttack() {
        this.heroSpine.setAnimation(0, 'jn2', false);
        this.heroSpine.setCompleteListener(() => {
            this.heroSpine.setCompleteListener(() => { });
            this.heroSpine.setAnimation(0, 'animation', true);
        });
    }

    // 设置技能父节点以及怪物父节点
    setSkillAndMonsterNode(skillNode, monsterNode) {
        this._skillNode = skillNode;
        this._monsterNode = monsterNode;
    }

    private attackPoint(node: cc.Node, lift: number): cc.Vec2 {
        return this._skillNode.convertToNodeSpaceAR(node.convertToWorldSpaceAR(cc.v2(0, lift)));
    }

    private findNormalTarget(): Monster | undefined {
        const priority = this._battleSelf?.priorityTarget;
        if (priority) return priority;
        let nearest: Monster | undefined;
        for (const node of this._monsterNode?.children || []) {
            if (node.name !== "node" || (nearest && node.y >= nearest.node.y)) continue;
            const monster = node.getComponent(Monster);
            if (monster?.canTakeCommandDamage) nearest = monster;
        }
        return nearest;
    }

    isHaveMonster() {
        return (this._monsterNode?.childrenCount || 0) > 0;
    }

    heroAttackMonster() {
        const wave = this._battleSelf?.targetableWave;
        const target = this.findNormalTarget();
        if (!wave || !target || !cc.isValid(this._skillNode, true)) return;

        const encounter = target.encounter;
        this.launchNormalShot(target, encounter, wave);

        const count = this.normalVolleySize();
        for (let shot = 1; shot < count; shot++) {
            this.battleClock.after(this, () => this.launchNormalShot(target, encounter, wave), shot * 100);
        }

        const hero = DLocal.GetCfgData("tfyingxiong")[this._heroId];
        if (hero.yx_zy === 1) AudioMgr.playEffect(MusicPath.WARRIOR);
        else if (hero.yx_zy === 3) AudioMgr.playEffect(MusicPath.MASTER);
        this.playHeroGeneralAttack();
    }

    private normalVolleySize(): number {
        const extraShots = this._allSkillEnum["addBulletCount"];
        if (this._skillAttribute1 === extraShots && this.getAttackSkillGL1()) return Math.max(1, this._skillPercent1);
        if (this._skillAttribute2 === extraShots && this.getAttackSkillGL2()) return Math.max(1, this._skillPercent2);
        return 1;
    }

    private isNormalTarget(monster: Monster, encounter: number): boolean {
        return monster.isActiveEncounter(encounter) && monster.canTakeCommandDamage && monster.node.parent === this._monsterNode;
    }

    private launchNormalShot(preferred: Monster, encounter: number, wave: number) {
        if (wave !== this._battleSelf.targetableWave) return;
        const target = this.isNormalTarget(preferred, encounter) ? preferred : this.findNormalTarget();
        if (!target) return;

        const origin = this.attackPoint(this.node, 42);
        const aim = this.attackPoint(target.node, 25);
        const distance = Math.hypot(aim.x - origin.x, aim.y - origin.y);
        const travelMs = Math.min(620, Math.max(105, distance * 1000 / ATTACK_TRAVEL_SPEED));
        const effect = this.acquireNormalEffect();
        this.normalShots.push({ light: this._battleSelf.lightEffects, target, encounter: target.encounter, wave, origin, elapsedMs: 0, travelMs, effect });
        if (this._battleSelf.lightEffects) {
            effect.fillColor = cc.color(255, 218, 118);
            effect.rect(-4, -4, 8, 8);
            effect.fill();
            effect.node.setPosition(origin);
        } else drawHeroAttack(effect, this._heroType, origin, aim, 0, "travel");
    }

    private advanceNormalAttacks(dtMs: number) {
        for (let i = this.normalImpacts.length - 1; i >= 0; i--) {
            const impact = this.normalImpacts[i];
            impact.elapsedMs += dtMs;
            if (impact.elapsedMs >= ATTACK_IMPACT_MS || !cc.isValid(impact.effect.node, true)) {
                this.normalImpacts.splice(i, 1);
                this.releaseNormalEffect(impact.effect);
                continue;
            }
            drawHeroAttack(impact.effect, this._heroType, impact.origin, impact.position, impact.elapsedMs / ATTACK_IMPACT_MS, "impact");
        }

        for (let i = this.normalShots.length - 1; i >= 0; i--) {
            const shot = this.normalShots[i];
            if (shot.wave !== this._battleSelf.targetableWave) {
                this.normalShots.splice(i, 1);
                this.releaseNormalEffect(shot.effect);
                continue;
            }
            if (!this.isNormalTarget(shot.target, shot.encounter)) {
                const replacement = this.findNormalTarget();
                if (!replacement) {
                    this.normalShots.splice(i, 1);
                    this.releaseNormalEffect(shot.effect);
                    continue;
                }
                shot.target = replacement;
                shot.encounter = replacement.encounter;
            }

            shot.elapsedMs += dtMs;
            const position = this.attackPoint(shot.target.node, 25);
            const progress = shot.elapsedMs / shot.travelMs;
            if (progress < 1) {
                if (shot.light) {
                    shot.effect.node.setPosition(shot.origin.x + (position.x - shot.origin.x) * progress, shot.origin.y + (position.y - shot.origin.y) * progress);
                } else if (cc.isValid(shot.effect.node, true)) drawHeroAttack(shot.effect, this._heroType, shot.origin, position, progress, "travel");
                continue;
            }

            this.normalShots.splice(i, 1);
            this.resolveNormalHit(shot.target, position);
            if (shot.light) this.releaseNormalEffect(shot.effect);
            else if (cc.isValid(shot.effect.node, true)) {
                shot.effect.node.setPosition(0,0);
                this.normalImpacts.push({ position, origin: shot.origin, elapsedMs: 0, effect: shot.effect });
                drawHeroAttack(shot.effect, this._heroType, shot.origin, position, 0, "impact");
            }
        }
    }

    private resolveNormalHit(monster: Monster, position: cc.Vec2) {
        const attackValue = this.normalSkillAttack(1, monster, position) ??
            this.normalSkillAttack(2, monster, position) ?? this._heroAttack;
        const attack = this.getCriticalHit(this._bjgl, this._bjsh, attackValue);
        monster.playHurt(attack, attack > attackValue);
    }

    private normalSkillAttack(slot: 1 | 2, monster: Monster, position: cc.Vec2): number | undefined {
        const first = slot === 1;
        const trigger = first ? this._skillCffs1 : this._skillCffs2;
        const attribute = first ? this._skillAttribute1 : this._skillAttribute2;
        if (trigger !== 1) return;

        const skills = this._allSkillEnum;
        const appliesDebuff = attribute === skills["control"] || attribute === skills["reduceEnemyMonsterSpeed"];
        const damageBoost = attribute === skills["addAttack"];
        const volley = attribute === skills["addBulletCount"];
        if (!appliesDebuff && !damageBoost && !volley) return;
        if (!volley && !(first ? this.getAttackSkillGL1() : this.getAttackSkillGL2())) return;

        if (first) this.playSkill1Music();
        else this.playSkill2Music();

        if (appliesDebuff) {
            monster.updateSkillInfoFunc({ id: first ? this._skillId1 : this._skillId2 });
            return this._heroAttack;
        }

        const effectId = first ? this._skillEffectId1 : this._skillEffectId2;
        if (effectId) this.playSkill(position, effectId, null);
        if (!damageBoost) return this._heroAttack;

        const bonusRate = first ? this._skillAdd1 : this._skillAdd2;
        const bonusAmount = first ? this._skillPercent1 : this._skillPercent2;
        const boosted = this._heroAttack * (1 + bonusRate / 100) + bonusAmount;
        return boosted * (1 + Math.max(0, this._riseSkillPrecent));
    }

    private acquireNormalEffect(): cc.Graphics {
        let effect: cc.Graphics;
        while (this.normalEffects.length && !cc.isValid(effect, true)) effect = this.normalEffects.pop();
        if (!cc.isValid(effect, true)) {
            const node = new cc.Node("HeroNormalAttack");
            effect = node.addComponent(cc.Graphics);
        }
        effect.node.setPosition(0,0);
        this._skillNode.addChild(effect.node, 12);
        return effect;
    }

    private releaseNormalEffect(effect: cc.Graphics) {
        if (!cc.isValid(effect, true) || !cc.isValid(effect.node, true)) return;
        effect.clear();
        effect.node.removeFromParent(false);
        this.normalEffects.push(effect);
    }

    private clearNormalAttacks() {
        const effects = [...this.normalEffects, ...this.normalShots.map(shot => shot.effect), ...this.normalImpacts.map(impact => impact.effect)];
        for (const effect of effects) {
            if (cc.isValid(effect, true) && cc.isValid(effect.node, true)) effect.node.destroy();
        }
        this.normalShots.length = 0;
        this.normalImpacts.length = 0;
        this.normalEffects.length = 0;
    }

    // 技能1声音
    playSkill1Music() {
        if (this._skillEffectId1 == 10001) {
            AudioMgr.playEffect(MusicPath.FROZEN); // 冰冻
        } else if (this._skillEffectId1 == 10002) {
            AudioMgr.playEffect(MusicPath.PARALYSIS); // 麻痹
        } else if (this._skillEffectId1 == 10003) {
            AudioMgr.playEffect(MusicPath.DEMONICCLAW); // 恶魔之爪
        } else if (this._skillEffectId1 == 10004) {
            AudioMgr.playEffect(MusicPath.MISSSILE); // 奥术飞弹
        } else if (this._skillEffectId1 == 10005) {
            AudioMgr.playEffect(MusicPath.FIREBALL); // 炽热火球
        } else if (this._skillEffectId1 == 10006) {
            AudioMgr.playEffect(MusicPath.DECELERATE); // 移速降低
        } else if (this._skillEffectId1 == 10007) {
            AudioMgr.playEffect(MusicPath.TEARING); // 撕裂
        } else if (this._skillEffectId1 == 20010) {
            AudioMgr.playEffect(MusicPath.FROZEN); // 冰冻
        } else if (this._skillEffectId1 == 20001) {
            AudioMgr.playEffect(MusicPath.THUNDER); // 雷暴
        } else if (this._skillEffectId1 == 20008) {
            AudioMgr.playEffect(MusicPath.FIREBALL); // 爆裂火焰
        } else if (this._skillEffectId1 == 20009) {
            AudioMgr.playEffect(MusicPath.CATFIST); // 猫猫拳
        } else if (this._skillEffectId1 == 20012) {
            AudioMgr.playEffect(MusicPath.LHZD); // 灵魂震荡
        } else if (this._skillEffectId1 == 20011) {
            AudioMgr.playEffect(MusicPath.FZBL); // 风之壁垒
        }
    }
    // 技能2声音
    playSkill2Music() {
        if (this._skillEffectId2 == 10001) {
            AudioMgr.playEffect(MusicPath.FROZEN); // 冰冻
        } else if (this._skillEffectId2 == 10002) {
            AudioMgr.playEffect(MusicPath.PARALYSIS); // 麻痹
        } else if (this._skillEffectId2 == 10003) {
            AudioMgr.playEffect(MusicPath.DEMONICCLAW); // 恶魔之爪
        } else if (this._skillEffectId2 == 10004) {
            AudioMgr.playEffect(MusicPath.MISSSILE); // 奥术飞弹
        } else if (this._skillEffectId2 == 10005) {
            AudioMgr.playEffect(MusicPath.FIREBALL); // 炽热火球
        } else if (this._skillEffectId2 == 10006) {
            AudioMgr.playEffect(MusicPath.DECELERATE); // 移速降低
        } else if (this._skillEffectId2 == 10007) {
            AudioMgr.playEffect(MusicPath.TEARING); // 撕裂
        } else if (this._skillEffectId2 == 20010) {
            AudioMgr.playEffect(MusicPath.FROZEN); // 冰冻
        } else if (this._skillEffectId2 == 20001) {
            AudioMgr.playEffect(MusicPath.THUNDER); // 雷暴
        } else if (this._skillEffectId2 == 20008) {
            AudioMgr.playEffect(MusicPath.FIREBALL); // 爆裂火焰
        } else if (this._skillEffectId2 == 20009) {
            AudioMgr.playEffect(MusicPath.CATFIST); // 猫猫拳
        } else if (this._skillEffectId2 == 20012) {
            AudioMgr.playEffect(MusicPath.LHZD); // 灵魂震荡
        } else if (this._skillEffectId2 == 20011) {
            AudioMgr.playEffect(MusicPath.FZBL); // 风之壁垒
        }
    }

    // 初始化技能1
    initSkill1() {
        let heroItemCfg = DLocal.GetCfgData("tfyingxiong")[this._heroId];

        this._bjgl = heroItemCfg.yx_bjgl;
        this._bjsh = heroItemCfg.yx_bjsh;
        this._speedGrowthRate1 = 0;
        this._reduceColdPresent1 = 0;
        this._skillId1 = heroItemCfg.jn1_id;
        this._composeSkill1 = heroItemCfg.zhjn1;
        this._composeSkill2 = heroItemCfg.zhjn2;
        // this._skillId1 = 10074;

        if (this._skillId1 != 0) {

            let heroSkillItemCfg = DLocal.GetCfgData("yingxiongjineng")[this._skillId1];
            // let heroSkillItemCfg = DLocal.GetCfgData("yingxiongjineng")[heroItemCfg.jn1_id];
            this._skillCffs1 = heroSkillItemCfg.skill1_cffs;
            this._skillGL1 = heroSkillItemCfg.skill1_gl;
            this._skillAdd1 = heroSkillItemCfg.skill1_add;
            this._skillEffectId1 = heroSkillItemCfg.skill1_tx;
            this._skillPercent1 = heroSkillItemCfg.skill1_percent;
            this._skillColdTime1 = heroSkillItemCfg.cold1_time;
            this._nowSkillColdTime1 = this._skillColdTime1;
            this._initSkillColdTime1 = heroSkillItemCfg.cold1_time;
            this._skillAttribute1 = heroSkillItemCfg.skill1_attribute_parameter;
            this._skillType = heroSkillItemCfg.skill1_type;
            this._skillId1 = heroSkillItemCfg.jn_id;
            this._skillCxtime1 = heroSkillItemCfg.skill1_cxtime;

            if (this._skillCffs1 == 0) {// 无条件限制 (一直在)
                if (heroSkillItemCfg.skill1_type == 1) { // 单体技能

                    if (heroSkillItemCfg.skill1_attribute_parameter == this._allSkillEnum["addBaoji"]) { // 增加暴击率
                        this._bjgl += heroSkillItemCfg.skill1_add;
                    } else if (heroSkillItemCfg.skill1_attribute_parameter == this._allSkillEnum["addBaojiHurt"]) { // 增加暴击伤害                     
                        this._bjsh += heroSkillItemCfg.skill1_add;
                    } else if (heroSkillItemCfg.skill1_attribute_parameter == this._allSkillEnum["addAttackSpeed"]) { // 增加攻击速度
                        this._speedGrowthRate1 += heroSkillItemCfg.skill1_add / 100;
                        this._attackTime = this._attackInitTime1 / (1 + this._speedGrowthRate1);
                    } else if (heroSkillItemCfg.skill1_attribute_parameter == this._allSkillEnum["reduceColdTime"]) { // 减少我方技能冷却
                        this._reduceColdPresent1 += heroSkillItemCfg.skill1_add / 100
                        this._skillColdTime1 = this._initSkillColdTime1 * (1 + this._reduceColdPresent1);
                    }
                } else if (heroSkillItemCfg.skill1_type == 2) { // 群体技能

                    let skillData = { "id": heroSkillItemCfg.jn_id, "add": 1 };
                    if (heroSkillItemCfg.skill_object == 1) { // 敌方      
                        GameEvent.dispatchEvent(Msg.UPDATE_ENEMY_SKILL_INFO, skillData);
                    } else if (heroSkillItemCfg.skill_object == 2) { // 我方
                        GameEvent.dispatchEvent(Msg.UPDATE_SKILL_INFO, skillData);
                    }
                    this.playSkill(cc.v3(0, -30), this._skillEffectId1, () => {
                    }, true, this.nodeEffect);
                    DLocal.addSkillList(skillData);
                }
            }
        }
    }

    // 技能2
    initSkill2(star) {

        let heroItemCfg = DLocal.GetCfgData("tfyingxiong")[this._heroId];
        if (star != 5) {
            this._skillId2 = heroItemCfg.yx_jnid01;
        } else {
            this._skillId2 = heroItemCfg.yx_jnid02;
        }
        this._composeSkill1 = heroItemCfg.zhjn1;
        this._composeSkill2 = heroItemCfg.zhjn2;

        let heroSkillItemCfg = DLocal.GetCfgData("yingxiongjineng")[this._skillId2];
        this._skillCffs2 = heroSkillItemCfg.skill1_cffs;
        this._skillGL2 = heroSkillItemCfg.skill1_gl;
        this._skillAdd2 = heroSkillItemCfg.skill1_add;
        this._skillEffectId2 = heroSkillItemCfg.skill1_tx;
        this._skillPercent2 = heroSkillItemCfg.skill1_percent;
        this._skillColdTime2 = heroSkillItemCfg.cold1_time;
        this._nowSkillColdTime2 = this._skillColdTime2;
        this._initSkillColdTime2 = heroSkillItemCfg.cold1_time;
        this._skillAttribute2 = heroSkillItemCfg.skill1_attribute_parameter;
        this._skillType2 = heroSkillItemCfg.skill1_type;
        this._skillCxtime2 = heroSkillItemCfg.skill1_cxtime;

        if (this._skillCffs2 == 0) {// 无条件限制 (一直在)

            let star1Add = 0;
            if (star == 5) {
                let heroSkillItemCfg1 = DLocal.GetCfgData("yingxiongjineng")[heroItemCfg.yx_jnid01];
                star1Add = heroSkillItemCfg1.skill1_add;
            }
            if (heroSkillItemCfg.skill1_type == 1) { // 单体技能
                if (heroSkillItemCfg.skill1_attribute_parameter == this._allSkillEnum["addBaoji"]) { // 增加暴击率
                    this._bjgl -= star1Add;
                    this._bjgl += heroSkillItemCfg.skill1_add;
                } else if (heroSkillItemCfg.skill1_attribute_parameter == this._allSkillEnum["addBaojiHurt"]) { // 增加暴击伤害
                    this._bjsh -= star1Add;
                    this._bjsh += heroSkillItemCfg.skill1_add;
                } else if (heroSkillItemCfg.skill1_attribute_parameter == this._allSkillEnum["addAttackSpeed"]) { // 增加攻击速度

                    this._attackTime = this._attackInitTime1 / (1 + this._speedGrowthRate1 + heroSkillItemCfg.skill1_add / 100);
                } else if (heroSkillItemCfg.skill1_attribute_parameter == this._allSkillEnum["reduceColdTime"]) { // 减少我方技能冷却

                    this._skillColdTime2 = this._initSkillColdTime2 * (1 + this._reduceColdPresent1 + heroSkillItemCfg.skill1_add / 100);
                }
            } else if (heroSkillItemCfg.skill1_type == 2) { // 群体技能

                let skillData = { "id": heroSkillItemCfg.jn_id, "add": 1 };
                if (heroSkillItemCfg.skill_object == 1) { // 敌方
                    if (star == 5) {
                        GameEvent.dispatchEvent(Msg.UPDATE_ENEMY_SKILL_INFO, { "id": heroItemCfg.yx_jnid01, "add": -1 });
                    }
                    GameEvent.dispatchEvent(Msg.UPDATE_ENEMY_SKILL_INFO, skillData);
                } else if (heroSkillItemCfg.skill_object == 2) { // 我方
                    if (star == 5) {
                        GameEvent.dispatchEvent(Msg.UPDATE_SKILL_INFO, { "id": heroItemCfg.yx_jnid01, "add": -1 });
                    }
                    GameEvent.dispatchEvent(Msg.UPDATE_SKILL_INFO, skillData);
                }

                this.playSkill(cc.v3(0, -30), this._skillEffectId2, () => {

                }, true, this.nodeEffect);

                DLocal.addSkillList(skillData);

                if (star == 5) {
                    DLocal.deleteSkill(heroItemCfg.yx_jnid01);
                }
            }
        }
    }

    // 技能满星
    initFullStar() {
        let heroItemCfg = DLocal.GetCfgData("tfyingxiong")[this._heroId];

        let skillId1 = heroItemCfg.yx_jnid01;
        let skillId2 = heroItemCfg.yx_jnid02;
        let heroSkillItemCfg1 = DLocal.GetCfgData("yingxiongjineng")[skillId1];
        let heroSkillItemCfg2 = DLocal.GetCfgData("yingxiongjineng")[skillId2];

        this._skillCffs2 = this._skillCffs2 - heroSkillItemCfg1.skill1_cffs + heroSkillItemCfg2.skill1_cffs;
        this._skillGL2 = this._skillGL2 - heroSkillItemCfg1.skill1_gl + heroSkillItemCfg2.skill1_gl;
        this._skillAdd2 = this._skillAdd2 - heroSkillItemCfg1.skill1_add + heroSkillItemCfg2.skill1_add;
        this._skillEffectId2 = this._skillEffectId2 - heroSkillItemCfg1.skill1_tx + heroSkillItemCfg2.skill1_tx;
        this._skillPercent2 = this._skillPercent2 - heroSkillItemCfg1.skill1_percent + heroSkillItemCfg2.skill1_percent;
        this._skillColdTime2 = this._skillColdTime2 - heroSkillItemCfg1.cold1_time + heroSkillItemCfg2.cold1_time;
        this._nowSkillColdTime2 = this._skillColdTime2;
        this._initSkillColdTime2 = this._skillColdTime2;
        this._skillAttribute2 = this._skillAttribute2 - heroSkillItemCfg1.skill1_attribute_parameter + heroSkillItemCfg2.skill1_attribute_parameter;
        this._skillType2 = this._skillType2 - heroSkillItemCfg1.skill1_type + heroSkillItemCfg2.skill1_type;
        this._skillCxtime2 = this._skillCxtime2 - heroSkillItemCfg1.skill1_cxtime + heroSkillItemCfg2.skill1_cxtime;


        if (this._skillCffs2 == 0) {// 无条件限制 (一直在)
            let star1Add = heroSkillItemCfg1.skill1_add;
            if (heroSkillItemCfg2.skill1_type == 1) { // 单体技能
                if (heroSkillItemCfg2.skill1_attribute_parameter == this._allSkillEnum["addBaoji"]) { // 增加暴击率
                    this._bjgl -= star1Add;
                    this._bjgl += heroSkillItemCfg2.skill1_add;
                } else if (heroSkillItemCfg2.skill1_attribute_parameter == this._allSkillEnum["addBaojiHurt"]) { // 增加暴击伤害
                    this._bjsh -= star1Add;
                    this._bjsh += heroSkillItemCfg2.skill1_add;
                } else if (heroSkillItemCfg2.skill1_attribute_parameter == this._allSkillEnum["addAttackSpeed"]) { // 增加攻击速度
                    this._attackTime = this._attackInitTime1 / (1 + this._speedGrowthRate1 + heroSkillItemCfg2.skill1_add / 100);
                } else if (heroSkillItemCfg2.skill1_attribute_parameter == this._allSkillEnum["reduceColdTime"]) { // 减少我方技能冷却
                    this._skillColdTime2 = this._initSkillColdTime2 * (1 + this._reduceColdPresent1 + heroSkillItemCfg2.skill1_add / 100);
                }
            } else if (heroSkillItemCfg2.skill1_type == 2) { // 群体技能
                let skillData = { "id": heroSkillItemCfg2.jn_id, "add": 1 };
                if (heroSkillItemCfg2.skill_object == 1) { // 敌方
                    GameEvent.dispatchEvent(Msg.UPDATE_ENEMY_SKILL_INFO, { "id": skillId1, "add": -1 });
                    GameEvent.dispatchEvent(Msg.UPDATE_ENEMY_SKILL_INFO, skillData);
                } else if (heroSkillItemCfg2.skill_object == 2) { // 我方
                    GameEvent.dispatchEvent(Msg.UPDATE_SKILL_INFO, { "id": skillId1, "add": -1 });
                    GameEvent.dispatchEvent(Msg.UPDATE_SKILL_INFO, skillData);
                }
                this.playSkill(cc.v3(0, -30), this._skillEffectId2, () => {
                }, true, this.nodeEffect);
                DLocal.addSkillList(skillData);

                DLocal.deleteSkill(heroItemCfg.yx_jnid01);
            }
        }
    }


    // 删除英雄 去除整体增幅技能
    deleteHero() {

        let heroSkillItemCfg1 = DLocal.GetCfgData("yingxiongjineng")[this._skillId1];
        if (heroSkillItemCfg1 && heroSkillItemCfg1.skill1_type == 2) { // 群体
            if (heroSkillItemCfg1.skill1_cffs == 0) { // 一直存在
                GameEvent.dispatchEvent(Msg.UPDATE_SKILL_INFO, { "id": this._skillId1, "add": -1 });
                DLocal.deleteSkill(this._skillId1);
            }
        }
        let heroSkillItemCfg2 = DLocal.GetCfgData("yingxiongjineng")[this._skillId2];
        if (heroSkillItemCfg2 && heroSkillItemCfg2.skill1_type == 2) { // 群体
            if (heroSkillItemCfg2.skill1_cffs == 0) { // 一直存在
                if (heroSkillItemCfg2.skill_object == 2) { // 我方
                    GameEvent.dispatchEvent(Msg.UPDATE_SKILL_INFO, { "id": this._skillId2, "add": -1 });
                } else {
                    let skillData = { "id": this._skillId2, "add": -1 };
                    GameEvent.dispatchEvent(Msg.UPDATE_ENEMY_SKILL_INFO, skillData);
                }
                DLocal.deleteSkill(this._skillId2);
            }
        }
    }

    // 群体技能(默认都是有持续性)
    updateSkillInfoFunc(paramData) {
        let dataCfg = DLocal.GetCfgData("yingxiongjineng")[paramData.id];
        if (dataCfg["skill1_attribute_parameter"] == this._allSkillEnum["addBaoji"]) {
            if (paramData.add > 0) {
                this._bjgl = this._bjgl + dataCfg.skill1_add;
            } else {
                this._bjgl = this._bjgl - dataCfg.skill1_add;
            }
        } else if (dataCfg["skill1_attribute_parameter"] == this._allSkillEnum["addBaojiHurt"]) {
            if (paramData.add > 0) {
                this._bjsh = this._bjsh + dataCfg.skill1_add;
            } else {
                this._bjsh = this._bjsh - dataCfg.skill1_add;
            }
        } else if (dataCfg["skill1_attribute_parameter"] == this._allSkillEnum["addAttackSpeed"]) {
            if (paramData.add > 0) {
                this._speedGrowthRate1 += dataCfg.skill1_add / 100;
            } else {
                this._speedGrowthRate1 -= dataCfg.skill1_add / 100;
            }
            this._attackTime = Number((this._attackInitTime1 / (1 + this._speedGrowthRate1)).toFixed(2));
        } else if (dataCfg["skill1_attribute_parameter"] == this._allSkillEnum["reduceColdTime"]) {

            if (paramData.add > 0) {
                this._reduceColdPresent1 += dataCfg.skill1_add / 100;
            } else {
                this._reduceColdPresent1 -= dataCfg.skill1_add / 100;
            }
            this._skillColdTime1 = this._initSkillColdTime1 * (1 + this._reduceColdPresent1);
            this._skillColdTime2 = this._initSkillColdTime2 * (1 + this._reduceColdPresent1);
            if (this._skillColdTime1 != 0) {
                this._skillColdTime1 = Number((this._skillColdTime1).toFixed(2));
            }
            if (this._skillColdTime2 != 0) {
                this._skillColdTime2 = Number((this._skillColdTime2).toFixed(2));
            }
        } else if (dataCfg["skill1_attribute_parameter"] == this._allSkillEnum["addAttack"]) {
            if (paramData.add > 0) {
                this._attackPrecent += dataCfg.skill1_add / 100;
            } else {
                this._attackPrecent -= dataCfg.skill1_add / 100;
            }
            this._heroAttack = Math.floor(this._heroInitAttack * (1 + this._attackPrecent) + this._skillPercent1);
        } else if (dataCfg["skill1_attribute_parameter"] == this._allSkillEnum["riseSkillHurt"]) { // 提升技能伤害
            if (paramData.add > 0) {
                this._riseSkillPrecent += dataCfg.skill1_add / 100;
            } else {
                this._riseSkillPrecent -= dataCfg.skill1_add / 100;
            }
        } else if (dataCfg["skill1_attribute_parameter"] == this._allSkillEnum["reduceAttackSpeed"]) { // 降低战舰上所有英雄40%的攻击速度
            if (paramData.add > 0) {
                this._attackTime += this._attackTime * dataCfg.skill1_add / 100;
            } else {
                this._attackTime -= this._attackTime * dataCfg.skill1_add / 100;
            }
        } else if (dataCfg["skill1_attribute_parameter"] == this._allSkillEnum["reduceHeroAttackSpeed"]) { // 降低战舰上所有英雄40%的攻击速度
            if (paramData.add > 0) {
                this._attackTime += this._attackTime * dataCfg.skill1_add / 100;
            } else {
                this._attackTime -= this._attackTime * dataCfg.skill1_add / 100;
            }
        }
    }

    // 暴击伤害计算
    // bjgl 英雄基础暴击率
    // bjsh 英雄基础暴击伤害
    getCriticalHit(bjgl, bjsh, attack) {
        let random = Utils.getRandomInt(0, 100);
        if (random < bjgl) {
            return attack * bjsh / 100;
        }
        return attack;
    }

    // 攻击时有概率触发
    getAttackSkillGL1() {
        if (this._skillCffs1 == 1) {// 攻击时有概率触发
            let gl = Utils.getRandomInt(0, 100);
            if (gl <= this._skillGL1) {
                return true;
            }
        }
        return false;
    }

    // 攻击时有概率触发
    getAttackSkillGL2() {
        if (this._skillCffs2 == 1) {// 攻击时有概率触发
            let gl = Utils.getRandomInt(0, 100);
            if (gl <= this._skillGL2) {
                return true;
            }
        }
        return false;
    }

    //播放 技能1
    playSkill(pos, skillid, callback, isLoop = false, skillparent = null, zIndex = 0) {
        const revision = this.battleRevision;

        let skillAnmi = this._battleSelf.getSkillAnmiWithId(skillid);
        if (!skillAnmi) {
            let skillPath = "spine/skills/" + skillid;
            cc.resources.load(skillPath, (err, prefab: any) => {
                if (revision !== this.battleRevision || !cc.isValid(this.node, true) || !this.node.activeInHierarchy) return;
                if (err) {
                    console.error(err)
                    console.error(skillPath)
                    return;
                }
                let insSkill = cc.instantiate(prefab);
                if (skillparent) {
                    insSkill.parent = skillparent;
                } else {
                    insSkill.parent = this._skillNode;
                }
                insSkill.zIndex = zIndex;
                insSkill.position = pos;

                let skeleton = insSkill.getComponent(sp.Skeleton);
                this.battleClock.trackSkeleton(skeleton);
                let animName = skeleton.animation;
                skeleton.setAnimation(0, animName, isLoop);
                if (isLoop == false) {
                    skeleton.setCompleteListener(() => {
                        this.battleClock?.untrackSkeleton(skeleton);
                        insSkill.removeFromParent();
                        this._battleSelf.addSkillAnmi(skillid, insSkill);
                    });
                }
            })
        } else {
            skillAnmi.position = pos;
            if (skillparent) {
                skillAnmi.parent = skillparent;
            } else {
                skillAnmi.parent = this._skillNode;
            }

            let skeleton = skillAnmi.getComponent(sp.Skeleton);
            this.battleClock.trackSkeleton(skeleton);
            let animName = skeleton.animation;

            skeleton.setAnimation(0, animName, isLoop);
            if (isLoop == false) {
                skeleton.setCompleteListener(() => {
                    this.battleClock?.untrackSkeleton(skeleton);
                    skillAnmi.removeFromParent();
                    this._battleSelf.addSkillAnmi(skillid, skillAnmi);
                });
            }
        }

        if (callback) {
            callback();
        }
    }

    // 冷却时间触发
    coolingSkill1() {
        let monster = this.getMonster();
        if (!monster) {
            return;
        }
        this.playHeroAttack();
        if (this._skillType == 1) { // 单个
            if (this._skillAttribute1 == this._allSkillEnum["addAttack"]) { // 攻击力没有持续性
                let monsterClass = monster.getComponent(Monster);
                let attackValue = this._heroAttack * (1 + this._skillAdd1 / 100) + this._skillPercent1;
                let nowAttack = this.getCriticalHit(this._bjgl, this._bjsh, attackValue);
                let isCriticalHit = nowAttack > attackValue;
                let rateAttack = 0;
                if (this._riseSkillPrecent > 0) {
                    rateAttack = nowAttack * (this._riseSkillPrecent + 1);
                } else {
                    rateAttack = nowAttack;
                }
                if (monsterClass && monsterClass.damageMonsterFunc) {
                    monsterClass.damageMonsterFunc({ "effectId": this._skillEffectId1, "attack": rateAttack, "isCriticalHit": isCriticalHit })
                }
                this.playSkill1Music();

            } else if (this._skillAttribute1 == this._allSkillEnum["reduceAttackSpeed"]) { // 减少攻击速度

                if (this._skillEffectId1 == 20010) {
                    AudioMgr.playEffect(MusicPath.FROZEN); // 寒意
                }
                let monsterClass = monster.getComponent(Monster);
                let skillData = { "id": this._skillId1, "add": 1 };
                if (monsterClass && monsterClass.updateSkillInfoFunc) {
                    monsterClass.updateSkillInfoFunc(skillData);
                }

                this.playSkill1Music();
            } else if (this._skillAttribute1 == this._allSkillEnum["Shield"]) { // 护盾特效

                let shieldValue = this._heroAttack * (1 + this._skillAdd1 / 100) + this._skillPercent1;
                this._battleSelf.addShield({ "skillId": this._skillId1, "shield": shieldValue });

                if (this._shieldTimer1) {
                    this.battleClock.cancel(this._shieldTimer1);
                    this._shieldTimer1 = null;
                }
                this._shieldTimer1 = this.battleClock.after(this, () => {
                    if (!this || !this.node) {
                        return;
                    }
                    this._battleSelf.deleteShield();
                    this._shieldTimer1 = null;
                }, this._skillCxtime1 * 1000);

                if (this._composeSkill1 != 0) { // 触发技能
                    let heroSkillItemCfg = DLocal.GetCfgData("yingxiongjineng")[this._composeSkill1];
                    if (heroSkillItemCfg.skill1_attribute_parameter == this._allSkillEnum["skillTriggerBlood"]) { // 添加回血
                        if (this._shieldAddBloodTimer1) {
                            this.battleClock.cancel(this._shieldAddBloodTimer1);
                            this._shieldAddBloodTimer1 = null;
                        }
                        let idx = 1;
                        let bloodValue = this._heroAttack * heroSkillItemCfg.skill1_add / 100;
                        this._shieldAddBloodTimer1 = this.battleClock.every(this, () => {
                            if (!this || !this.node) {
                                if (this._shieldAddBloodTimer1) {
                                    this.battleClock.cancel(this._shieldAddBloodTimer1);
                                    this._shieldAddBloodTimer1 = null;
                                }
                                return;
                            }
                            if (idx > heroSkillItemCfg.skill1_cxtime) {
                                if (this._shieldAddBloodTimer1) {
                                    this.battleClock.cancel(this._shieldAddBloodTimer1);
                                    this._shieldAddBloodTimer1 = null;
                                }
                                return;
                            }
                            this._battleSelf.backBlood(bloodValue);
                            idx++;
                        }, 1000);
                    }
                }

                this.playSkill1Music();
            }
        } else if (this._skillType == 2) { // 群体

            // 这里播放一个英雄抬手动画
            if (this._skillAttribute1 == this._allSkillEnum["addAttack"]) { // 增加攻击力 英雄对怪物的全体伤害
                let attackValue = this._heroAttack * (1 + this._skillAdd1 / 100) + this._skillPercent1;
                let nowAttack = this.getCriticalHit(this._bjgl, this._bjsh, attackValue);
                let isCriticalHit = nowAttack > attackValue;
                let rateAttack = 0;
                if (this._riseSkillPrecent > 0) {
                    rateAttack = nowAttack * (this._riseSkillPrecent + 1);
                } else {
                    rateAttack = nowAttack;
                }
                if (20001 == this._skillEffectId1) { // 雷电
                    this.playSkill(cc.v3(0, -300), this._skillEffectId1, () => {
                        GameEvent.dispatchEvent(Msg.HERO_DAMAGE_MONSTER, { "effectId": this._skillEffectId1, "attack": rateAttack, "isCriticalHit": isCriticalHit });
                    });
                } else {
                    GameEvent.dispatchEvent(Msg.HERO_DAMAGE_MONSTER, { "effectId": this._skillEffectId1, "attack": rateAttack, "isCriticalHit": isCriticalHit });
                }

                this.playSkill1Music();
            } else {
                if (20012 == this._skillEffectId1) { // 全场眩晕
                    let skillId = this._skillEffectId1 + "_1";
                    let skillY = -300;
                    this.playSkill(cc.v3(0, skillY), skillId, () => {
                    });
                }
                let skillData = { "id": this._skillId1, "add": 1 };
                GameEvent.dispatchEvent(Msg.UPDATE_ENEMY_SKILL_INFO, skillData);

                this.playSkill1Music();
            }

        }
    }

    // 冷却时间触发
    coolingSkill2() {
        let monster = this.getMonster();
        if (!monster) {
            return;
        }
        this.playHeroAttack();
        if (this._skillType2 == 1) { // 单个

            if (this._skillAttribute2 == this._allSkillEnum["addAttack"]) { // 攻击力没有持续性
                let monsterClass = monster.getComponent(Monster);
                let attackValue = this._heroAttack * (1 + this._skillAdd2 / 100) + this._skillPercent2;
                let nowAttack = this.getCriticalHit(this._bjgl, this._bjsh, attackValue);
                let isCriticalHit = nowAttack > attackValue;

                let rateAttack = 0;
                if (this._riseSkillPrecent > 0) {
                    rateAttack = nowAttack * (this._riseSkillPrecent + 1);
                } else {
                    rateAttack = nowAttack;
                }
                if (monsterClass && monsterClass.damageMonsterFunc) {
                    monsterClass.damageMonsterFunc({ "effectId": this._skillEffectId2, "attack": rateAttack, "isCriticalHit": isCriticalHit });
                }

                this.playSkill2Music();
            } else if (this._skillAttribute2 == this._allSkillEnum["reduceAttackSpeed"]) { // 减少攻击速度
                let monsterClass = monster.getComponent(Monster);
                let skillData = { "id": this._skillId2, "add": 1 };
                if (monsterClass && monsterClass.updateSkillInfoFunc) {
                    monsterClass.updateSkillInfoFunc(skillData);
                }

                this.playSkill2Music();
            } else if (this._skillAttribute2 == this._allSkillEnum["Shield"]) { // 护盾特效
                let shieldValue = this._heroAttack * (1 + this._skillAdd2 / 100) + this._skillPercent2;
                this._battleSelf.addShield({ "skillId": this._skillId2, "shield": shieldValue });
                if (this._shieldTimer2) {
                    this.battleClock.cancel(this._shieldTimer2);
                    this._shieldTimer2 = null;
                }
                this._shieldTimer2 = this.battleClock.after(this, () => {
                    if (!this || !this.node) {
                        return;
                    }
                    this._shieldTimer2 = null;
                    this._battleSelf.deleteShield();
                }, this._skillCxtime2 * 1000);

                if (this._composeSkill2 != 0) { // 触发技能
                    let heroSkillItemCfg = DLocal.GetCfgData("yingxiongjineng")[this._composeSkill2];
                    if (heroSkillItemCfg.skill1_attribute_parameter == this._allSkillEnum["skillTriggerBlood"]) { // 添加回血
                        if (this._shieldAddBloodTimer2) {
                            this.battleClock.cancel(this._shieldAddBloodTimer2);
                            this._shieldAddBloodTimer2 = null;
                        }
                        let idx = 1;
                        let bloodValue = this._heroAttack * heroSkillItemCfg.skill1_add / 100;
                        this._shieldAddBloodTimer2 = this.battleClock.every(this, () => {
                            if (!this || !this.node) {
                                if (this._shieldAddBloodTimer2) {
                                    this.battleClock.cancel(this._shieldAddBloodTimer2);
                                    this._shieldAddBloodTimer2 = null;
                                }
                                return;
                            }
                            if (idx > heroSkillItemCfg.skill1_cxtime) {
                                if (this._shieldAddBloodTimer2) {
                                    this.battleClock.cancel(this._shieldAddBloodTimer2);
                                    this._shieldAddBloodTimer2 = null;
                                }
                                return;
                            }
                            this._battleSelf.backBlood(bloodValue);
                            idx++;
                        }, 1000);
                    }
                }

                this.playSkill2Music();
            }
        } else if (this._skillType2 == 2) { // 群体

            let height = cc.winSize.height;
            // 这里播放一个英雄抬手动画
            if (this._skillAttribute2 == this._allSkillEnum["addAttack"]) { // 增加攻击力 英雄对怪物的全体伤害

                let attackValue = this._heroAttack * (1 + this._skillAdd2 / 100) + this._skillPercent2;
                let nowAttack = this.getCriticalHit(this._bjgl, this._bjsh, attackValue);
                let isCriticalHit = nowAttack > attackValue;

                let rateAttack = 0;
                if (this._riseSkillPrecent > 0) {
                    rateAttack = nowAttack * (this._riseSkillPrecent + 1);
                } else {
                    rateAttack = nowAttack;
                }
                if (20001 == this._skillEffectId2) { // 雷电
                    this.playSkill(cc.v3(0, -(height - 500) / 2), this._skillEffectId2, () => {
                        GameEvent.dispatchEvent(Msg.HERO_DAMAGE_MONSTER, { "effectId": this._skillEffectId2, "attack": rateAttack, "isCriticalHit": isCriticalHit });
                    });
                } else {
                    GameEvent.dispatchEvent(Msg.HERO_DAMAGE_MONSTER, { "effectId": this._skillEffectId2, "attack": rateAttack, "isCriticalHit": isCriticalHit });
                }

                this.playSkill2Music();
            } else {
                if (20012 == this._skillEffectId2) {
                    let skillId = this._skillEffectId2 + "_1";
                    let skillY = -(height - 500) / 2;
                    this.playSkill(cc.v3(0, skillY), skillId, () => {

                    });
                }
                let skillData = { "id": this._skillId2, "add": 1 };
                GameEvent.dispatchEvent(Msg.UPDATE_ENEMY_SKILL_INFO, skillData);

                this.playSkill2Music();
            }
        }

    }

    // 获取怪物
    getMonster() {
        return this.findNormalTarget()?.node;
    }

    // 得到英雄id
    getHeroId() {
        return this._heroId;
    }

    // 攻击力
    getAttack() {
        return this._heroAttack;
    }

    // 攻击速度
    getAttackSpeed() {
        return this._attackTime;
    }

    // 技能冷却
    getSkillCooling() {
        return this._skillColdTime2;
    }

    update(dt) {
        const rate = this.battleClock?.rate ?? 1;
        dt = Math.min(.1, dt) * rate;
        this._stepTime += dt;
        this._nowSkillColdTime1 += dt;
        this._nowSkillColdTime2 += dt;
        this.advanceNormalAttacks(dt * 1000);
        if (this.isHaveMonster() != true) {
            return;
        }
        if (this._stepTime >= this._attackTime && this._attackTime != 0) {
            this._stepTime = 0;
            // this.playAttack();
            this.heroAttackMonster();
        }
        if (this._skillCffs1 == 3 && this._skillColdTime1 != 0 && this._nowSkillColdTime1 >= this._skillColdTime1) {
            this._nowSkillColdTime1 = 0;
            this.coolingSkill1();
        }
        if (this._skillCffs2 == 3 && this._skillColdTime2 != 0 && this._nowSkillColdTime2 >= this._skillColdTime2) {
            this._nowSkillColdTime2 = 0;
            this.coolingSkill2();
        }
    }

    onDisable() {
        this.battleRevision++;
        this.battleClock?.cancelFor(this);
        this.battleClock?.untrackSkeleton(this.heroSpine);
        this._shieldTimer1 = null;
        this._shieldTimer2 = null;
        this._shieldAddBloodTimer1 = null;
        this._shieldAddBloodTimer2 = null;
        GameEvent.removeLayerAllEvent(this);
        this.nodeEffect.removeAllChildren();
        this.clearNormalAttacks();

    }
}
