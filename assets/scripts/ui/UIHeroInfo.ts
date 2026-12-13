import { MusicPath } from "../common/GameEnum";
import GameEvent from "../common/GameEvent";
import Msg from "../common/Msg";
import { UIPath } from "../common/UIPath";
import DLocal from "../data/DLocal";
import AudioMgr from "../manage/AudioMgr";
import UIBase from "../manage/UIBase";
import UIManager from "../manage/UIManager";
import Utils from "../utils/Utils";
import { art, skin, keycap, lettering, changeArt, brown, cream, ink, type } from "./Wharf";
import { discard, picture, putArt } from "./VoyageView";
import { bindPress, colors, label, modal, plate, tintLabel } from "./CampaignPresentation";
import { getHeroUltimate, HERO_ULTIMATE_UNLOCK_LEVEL } from "./HeroUltimates";

const { ccclass, property } = cc._decorator;


@ccclass
export default class UIHeroInfo extends UIBase {


    @property(cc.Label)
    private labTitle: cc.Label = null;
    @property(cc.Label)
    private labHeroName: cc.Label = null;
    @property(cc.Label)
    private labSkills: cc.Label = null;
    @property(cc.Label)
    private labAttackType: cc.Label = null;
    @property(cc.Label)
    private labHeroPiece: cc.Label = null;
    @property(cc.Label)
    private labGoldNum: cc.Label = null;
    @property(cc.Label)
    private labHeroLv: cc.Label = null;
    @property(cc.Label)
    private labAttack1: cc.Label = null;
    @property(cc.Label)
    private labSpeed1: cc.Label = null;
    @property(cc.Label)
    private labCooling1: cc.Label = null;
    @property(cc.Label)
    private labLift1: cc.Label = null;
    @property(cc.Label)
    private labHeroLv2: cc.Label = null;
    @property(cc.Label)
    private labAttack2: cc.Label = null;
    @property(cc.Label)
    private labSpeed2: cc.Label = null;
    @property(cc.Label)
    private labCooling2: cc.Label = null;
    @property(cc.Label)
    private labLift2: cc.Label = null;
    @property(cc.Label)
    private labSkillExplain1: cc.Label = null;
    @property(cc.Label)
    private labSkillExplain2: cc.Label = null;
    @property(cc.Label)
    private labLvArr: cc.Label[] = [];
    @property(cc.Label)
    private labLvExplainArr: cc.Label[] = [];

    @property(cc.Sprite)
    private bgProfession: cc.Sprite = null;
    @property(cc.Sprite)
    private imgProfession: cc.Sprite = null;
    @property(cc.Sprite)
    private imgAttribute: cc.Sprite = null;
    @property(cc.Sprite)
    private bar: cc.Sprite = null;
    @property(cc.Sprite)
    private imgHero: cc.Sprite = null;
    @property(cc.ProgressBar)
    private pbHeroUpgrade: cc.ProgressBar = null;

    @property(cc.Node)
    private nodeHeroAttribute: cc.Node = null;
    @property(cc.Node)
    private nodePreview: cc.Node = null;
    @property(cc.Node)
    private nodeDisable: cc.Node = null;
    @property(cc.Node)
    private nodeBattle: cc.Node = null;
    @property(cc.Node)
    private nodeLock: cc.Node = null;
    @property(cc.Label)
    private labHeroNowLv: cc.Label = null;

    private _heroId = 0; // 英雄id
    private _heroProfession = null;
    private _attackType = null;
    private _selectIdx = 0; // 选择第几个
    private _heroNum = 0; // 当前拥有的英雄数量
    private _upgradeArr = {}; // 等级
    private ultimatePanel: cc.Node = null;
    private ultimateName: cc.Label = null;
    private ultimateStatus: cc.Label = null;

    // 初始相当于onLoad
    OnInit() {
        this._heroProfession = {
            "1": "战士",
            "2": "射手",
            "3": "法师",
            "4": "异灵",
            "5": "辅助",
        }

        this._attackType = {
            "0": "无法攻击",
            "1": "普通",
            "2": "穿刺",
            "3": "魔法",
        }

        this._upgradeArr = {
            "1": [4, 8, 12, 16, 20],
            "2": [3, 6, 10, 14, 18],
            "3": [3, 6, 9, 12, 16],
            "4": [3, 6, 9, 12, 15],
        }

        const images = cc.find("ct/nodeImg",this.node);
        skin(images.getChildByName("fb2_bg_2"),"paper",616,1030);
        skin(images.getChildByName("New Sprite"),"flag",562,109);
        skin(images.getChildByName("bgHeroInfo"),"iron",523,449);
        skin(cc.find("btnHeroUpdate/Background",images),"gold",210,69);
        for(const node of images.children) if(node.name==="yxxq_bg_1") skin(node,"sea");
        for(const node of images.getChildByName("New ToggleContainer").children){
            skin(node.getChildByName("Background"),"stone");
            skin(node.getChildByName("checkmark"),"mint");
        }
        for (const page of [this.nodeHeroAttribute,this.nodePreview]) {
            for(const node of page.children){
                if(node.name==="New Sprite") {
                    const s=node.getComponent(cc.Sprite);
                    if(s) s.enabled=false;
                }
                const text=node.getComponent(cc.Label);
                if(text){
                    const outline=node.getComponent(cc.LabelOutline);
                    if(outline)outline.enabled=false;
                    tintLabel(text,node.name==="labHeroLv2"||node.name.includes("Skill")?"#ffdf9c":"#f6ebd4");
                }
            }
        }
        const link = plate(this.node.getChildByName("ct"), "PortraitGallery", 210, 304, 65, 44, colors.plate, colors.brass, 5);
        skin(link,"ruby",91,57);
        link.setContentSize(108,76);
        lettering(link,"画廊",0,1,69,23,cream,ink);
        const gallery = () => { if (!DLocal.isGuildChapter()) this.openGallery(); };
        bindPress(link, gallery);
        this.imgHero.node.on(cc.Node.EventType.TOUCH_END, gallery, this);
        this.ultimatePanel = plate(this.node.getChildByName("ct"), "HeroUltimatePreview",
            128, 115, 205, 60, colors.raised, colors.brass, 8);
        skin(this.ultimatePanel,"slate",229,64);
        const centered = cc.Label.HorizontalAlign.CENTER;
        this.ultimateName = label(this.ultimatePanel, "", 0, 13, 188, 20, colors.brass, centered, true);
        this.ultimateStatus = label(this.ultimatePanel, "", 0, -13, 188, 17, colors.muted, centered);
        bindPress(this.ultimatePanel, () => {
            const hero = DLocal.GetCfgData("tfyingxiong")[this._heroId];
            const ultimate = getHeroUltimate(Number(hero.yx_type));
            if (ultimate) UIManager.ShowForm(UIPath.UIFlyTip, ultimate.description);
        });
    }

    //每次显示界面被调用
    public OnShow(...argList) {
        this._heroId = argList[0];
        this.node.getChildByName("ct").getChildByName("PortraitGallery").active=!DLocal.isGuildChapter();
        this._selectIdx = argList[1];

        this.initLab();
        this.initUI();
        this.advanceGuideAt(25);
        if (DLocal.getGuildChapterIdx() === 26 && this.upgradeBlockReason()) {
            this.advanceGuideAt(26);
        }
    }

    private openGallery() {
        if (this.node.getChildByName("Heroes")) return;
        const { shade, body } = modal("Heroes", 672, 1040, this.node);
        const heroes = DLocal.getAllOneLevelHero().slice().sort((a,b) => a.yx_type - b.yx_type);
        const type = Number(DLocal.GetCfgData("tfyingxiong")[this._heroId].yx_type);
        let index = Math.max(0, heroes.findIndex(h => h.yx_type === type));
        const center = cc.Label.HorizontalAlign.CENTER;
        skin(body,"paper");
        const heading = lettering(body,"英雄画廊",-135,454,274,30,ink,"",cc.Label.HorizontalAlign.LEFT);
        keycap(body,"ExitGallery","返回",224,451,127,66,()=>discard(shade),"slate",24);
        const card = art(body,"iron",0,146,602,504,"PortraitStage");
        const sky = art(card,"foil0",0,7,562,450);
        const portrait = picture(card,"KeyArt",0,5,464,"ui/heroIcon/x"+type);
        const costume = art(body,"sea",0,-110,429,92);
        const name = lettering(costume,"",0,7,383,44,cream,ink);
        art(body,"slate",78,454,145,54);
        const stars = [0,1,2,3].map(i=>art(body,"star",i*42-60,455,34,34));
        const role = label(body,"",0,-193,550,25,brown,center);
        const ult = lettering(body,"",0,-259,555,30,ink);
        const note = label(body,"",0,-327,510,24,ink,center);
        note.enableWrapText = true;
        note.node.height = 86;
        const show = (offset: number) => {
            index = (index + offset + heroes.length) % heroes.length;
            const hero = heroes[index];
            const ultimate = getHeroUltimate(hero.yx_type);
            const owned = DLocal.getHeroList().find(h => DLocal.GetCfgData("tfyingxiong")[h.id].yx_type === hero.yx_type);
            heading.string = "英雄画廊    " + (index + 1) + " / " + heroes.length;
            putArt(portrait, "ui/heroIcon/x" + hero.yx_type);
            name.string = hero.name;
            role.string = this._heroProfession[hero.yx_zy] + "   /   " + hero.yx_location + "    ·    " +
                (owned ? "当前等级 " + DLocal.GetCfgData("tfyingxiong")[owned.id].level : "尚未解锁");
            ult.string = ultimate.name + "    ·    " + ultimate.cooldownMs / 1000 + " 秒";
            note.string = ultimate.description;
            tintLabel(ult,ink);
            changeArt(costume,["sea","jade","brass","night"][hero.yx_pj-1]||"sea");
            changeArt(sky,"foil"+((Number(hero.yx_zy)+4)%5));
            for(let n=0;n<stars.length;n++) {
                stars[n].active = n<hero.yx_pj;
                stars[n].x = 78+(n-(hero.yx_pj-1)/2)*30;
            }
        };
        keycap(body,"PrevHero","上一位",-139,-427,260,79,()=>show(-1),"brass");
        keycap(body,"NextHero","下一位",139,-427,260,79,()=>show(1),"mint");
        card.on(cc.Node.EventType.TOUCH_END, (event: cc.Event.EventTouch) => {
            const dx = event.getLocationX() - event.getStartLocation().x;
            if (Math.abs(dx) > 42) show(dx < 0 ? 1 : -1);
        });
        show(0);
    }

    private advanceGuideAt(step: number) {
        if (DLocal.getGuildChapterIdx() === step) {
            GameEvent.dispatchEvent(Msg.UPDATE_GUILD_STEP);
        }
    }

    private upgradeBlockReason(): string {
        const hero = DLocal.GetCfgData("tfyingxiong")[this._heroId];
        if (this.nodeLock.active) return "未解锁";
        if (!hero.next_id) return "已满级";
        if (this._heroNum < hero.unlock_sp) return "英雄不足";
        if (DLocal.getGold() < hero.unlock_jb) return "金币不足";
        return "";
    }

    // 初始化label
    initLab() {
        let heroItemCfg = DLocal.GetCfgData("tfyingxiong")[this._heroId];

        this.labTitle.string = heroItemCfg.name;
        this.labHeroName.string = this._heroProfession[heroItemCfg.yx_zy];
        this.labSkills.string = "定位：" + heroItemCfg.yx_location;
        this.labAttackType.string = "攻击类型\n" + this._attackType[heroItemCfg.attack_type];

        this.labGoldNum.string = heroItemCfg.unlock_jb;

        this.labHeroNowLv.string = heroItemCfg.level;
        this.labHeroLv.string = "英雄等级：" + heroItemCfg.level;
        this.labAttack1.string = "攻击力：" + heroItemCfg.yx_attack1;
        this.labSpeed1.string = "攻击速度：" + heroItemCfg.cost_time + "s/次";

        let heroNextid = heroItemCfg.next_id;
        let skillItemCfg = null;
        skillItemCfg = DLocal.GetCfgData("yingxiongjineng")[heroItemCfg.yx_jnid01];
        this.labCooling1.string = "技能冷却：" + skillItemCfg.cold1_time;
        this.labLift1.string = "生命上限：" + heroItemCfg.yx_hp;

        // 下一级
        if (heroNextid != 0) {
            let heroItemCfg2 = DLocal.GetCfgData("tfyingxiong")[heroItemCfg.next_id];
            this.labHeroLv2.string = "下一级";
            this.labAttack2.string = "攻击力：" + heroItemCfg2.yx_attack1;
            this.labSpeed2.string = "攻击速度：" + heroItemCfg2.cost_time + "s/次";

            let heroNextid2 = heroItemCfg2.next_id;
            let skillItemCfg2 = null;
            skillItemCfg2 = DLocal.GetCfgData("yingxiongjineng")[heroItemCfg2.yx_jnid01];

            this.labCooling2.string = "技能冷却：" + skillItemCfg2.cold1_time;
            this.labLift2.string = "生命上限：" + heroItemCfg2.yx_hp;
        }


        let skill1ItemCfg = DLocal.GetCfgData("yingxiongjineng")[heroItemCfg.yx_jnid01];
        let skill2ItemCfg = DLocal.GetCfgData("yingxiongjineng")[heroItemCfg.yx_jnid02];
        this.labSkillExplain1.string = skill1ItemCfg.description;
        this.labSkillExplain2.string = skill2ItemCfg.description;

        let index = 0;
        let heroCfg = DLocal.GetCfgData("tfyingxiong");
        let upgradeArr = this._upgradeArr[heroItemCfg.yx_pj]
        for (const key in heroCfg) {
            if (Object.prototype.hasOwnProperty.call(heroCfg, key)) {
                if (heroCfg[key].yx_type == heroItemCfg.yx_type) {
                    for (let j = 0; j < upgradeArr.length; j++) {
                        if (upgradeArr[j] == heroCfg[key].level) {
                            this.labLvExplainArr[index].string = "" + heroCfg[key].yx_jn01;
                            this.labLvArr[index].string = heroCfg[key].level;
                            index++;
                        }
                    }
                }
            }
        }

    }

    // 初始化UI
    initUI() {

        let heroItemCfg = DLocal.GetCfgData("tfyingxiong")[this._heroId];

        let isHave = false; // 是否拥有
        let heroNum = 0;
        let haveHeroList = DLocal.getHeroList();
        for (let i = 0; i < haveHeroList.length; i++) {
            if (haveHeroList[i].id == this._heroId) {
                isHave = true;
                heroNum = haveHeroList[i].count;
                break;
            }
        }

        this._heroNum = heroNum;
        this.labHeroPiece.string = heroNum + "/" + heroItemCfg.unlock_sp;
        this.pbHeroUpgrade.progress = heroNum / heroItemCfg.unlock_sp;

        const ultimate = getHeroUltimate(Number(heroItemCfg.yx_type));
        this.ultimatePanel.active = !!ultimate;
        if (ultimate) {
            const unlocked = isHave && Number(heroItemCfg.level) >= HERO_ULTIMATE_UNLOCK_LEVEL;
            this.ultimateName.string = "大招 · " + ultimate.name;
            this.ultimateStatus.string = unlocked ? `战斗点击英雄 · ${ultimate.cooldownMs / 1000}秒`
                : `养成至${HERO_ULTIMATE_UNLOCK_LEVEL}级解锁`;
            tintLabel(this.ultimateName, unlocked ? ultimate.color : colors.brass);
            tintLabel(this.ultimateStatus, unlocked ? colors.ivory : colors.muted);
        }


        let heroQuality = heroItemCfg.yx_pj;
        Utils.loadImg("ui/hero/bgHeroQulity" + heroQuality, (sp) => {
            this.bgProfession.spriteFrame = sp;
        })

        let heroProfession = heroItemCfg.yx_zy;
        Utils.loadImg("ui/hero/imgProfession" + heroProfession, (sp) => {
            this.imgProfession.spriteFrame = sp;
        })

        Utils.loadImg("ui/hero/bgHeroQulity" + heroQuality, (sp) => {
            this.imgAttribute.spriteFrame = sp;
        })

        Utils.loadImg("ui/hero/imgPregress" + heroQuality, (sp) => {
            this.bar.spriteFrame = sp;
        })

        let heroType = heroItemCfg.yx_type;
        Utils.loadImg("ui/heroIcon/x" + heroType, (sp) => {
            this.imgHero.spriteFrame = sp;
        })

        this.nodeDisable.active = false;
        this.nodeBattle.active = false;
        this.nodeLock.active = false;

        // 判断是否拥有
        let isLimitHero = false;
        let limitHeroMap = DLocal.getLimitHeroMap();
        let limitHeroList = limitHeroMap[this._selectIdx];
        if (limitHeroList) {
            for (let i = 0; i < limitHeroList.length; i++) {
                if (limitHeroList[i].id == this._heroId) {
                    isLimitHero = true;
                    break;
                }
            }
        }
        if (isHave == true) {
            if (isLimitHero == false) {
                this.nodeDisable.active = true;
            } else {
                this.nodeBattle.active = true;
            }
        } else {
            if (isLimitHero == false) {
                this.nodeLock.active = true;
            } else {
                this.nodeDisable.active = true;
            }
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
        if (btnName == "tgHeroAttribute") {
            this.nodeHeroAttribute.active = true;
            this.nodePreview.active = false;
        } else if (btnName == "tgHeroPreview") {
            this.nodeHeroAttribute.active = false;
            this.nodePreview.active = true;
        } else if (btnName == "btnHeroUpdate") {
            const reason = this.upgradeBlockReason();
            if (reason) {
                UIManager.ShowForm(UIPath.UIFlyTip, reason);
                this.advanceGuideAt(26);
                return;
            }
            const heroCfg = DLocal.GetCfgData("tfyingxiong")[this._heroId];
            const heroes = DLocal.getHeroList();
            const hero = heroes.find(item => item.id == this._heroId);
            if (!hero) return;

            AudioMgr.playEffect(MusicPath.HERORISEORLOCK);
            hero.count -= heroCfg.unlock_sp;
            hero.id = this._heroId = heroCfg.next_id;
            DLocal.setSaveHaveheroData(heroes);
            DLocal.setGold(DLocal.getGold() - heroCfg.unlock_jb);
            GameEvent.dispatchEvent(Msg.UPDATE_HERO);
            GameEvent.dispatchEvent(Msg.UPDATE_GOLD);
            this.initLab();
            this.initUI();
            this.advanceGuideAt(26);
        } else if (btnName == "btnDisable") {
            GameEvent.dispatchEvent(Msg.DELETE_BATTLE_HERO, this._heroId);
            this.CloseForm();
        } else if (btnName == "btnBattle") {
            GameEvent.dispatchEvent(Msg.DELETE_BATTLE_HERO, this._heroId);
            this.CloseForm();
        }
    }

    // 关闭回调
    OnClose() {
        const gallery = this.node.getChildByName("Heroes");
        if (gallery) discard(gallery);
        this.advanceGuideAt(27);
    }
}
