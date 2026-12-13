import BattleClock from "./BattleClock";
import { bindPress, colors, label, paintPlate, plate, tintLabel } from "./CampaignPresentation";

export default class BattleCommandDisplay {
    private readonly badges: cc.Label[];
    private readonly field: cc.Node;
    private readonly turret: cc.Node;

    constructor(private readonly heroButtons: cc.Node[], deck: cc.Node, battlefield: cc.Node,
        private readonly clock: BattleClock, onUltimate: (index: number) => void) {
        const badgeLayer = new cc.Node("HeroUltimateControls");
        deck.parent.addChild(badgeLayer, 340);
        this.badges = heroButtons.map((_, index) => {
            const badge = plate(badgeLayer, "HeroUltimateBadge" + index, 0, 0, 68, 32, colors.inset, colors.border, 5);
            bindPress(badge, () => onUltimate(index));
            badge.active = false;
            return label(badge, "", 0, 0, 58, 19, colors.ivory, cc.Label.HorizontalAlign.CENTER, true);
        });
        this.field = new cc.Node("BattleCommandEffects");
        battlefield.addChild(this.field, 305);
        this.turret = plate(deck, "WarshipCannon", 0, 80, 43, 31, colors.dark, colors.brass, 6);
        const draw = this.turret.getComponent(cc.Graphics);
        draw.fillColor = cc.color(179, 133, 81);
        draw.roundRect(-8, 1, 16, 23, 4);
        draw.fill();
        draw.fillColor = cc.color(255, 223, 164);
        draw.rect(-5, 19, 10, 4);
        draw.fill();
        this.turret.active = false;
    }

    public setArmed(armed: boolean) {
        this.turret.active = armed;
    }

    public cannonPosition(): cc.Vec2 {
        return this.turret.convertToWorldSpaceAR(cc.v2(0, 20));
    }

    public setCooldown(index: number, milliseconds: number | null) {
        const caption = this.badges[index];
        const badge = caption.node.parent;
        if (milliseconds === null) {
            badge.active = false;
            return;
        }
        if (!badge.active) {
            const anchor = this.heroButtons[index].convertToWorldSpaceAR(cc.v2(0, 69));
            badge.setPosition(badge.parent.convertToNodeSpaceAR(anchor));
            badge.active = true;
        }
        const ready = milliseconds <= 0;
        const text = ready ? "大招" : `${Math.ceil(milliseconds / 1000)}秒`;
        if (caption.string === text) return;
        caption.string = text;
        paintPlate(badge, ready ? colors.brass : colors.inset, ready ? colors.ivory : colors.border, 5);
        tintLabel(caption, ready ? colors.dark : colors.ivory);
    }

    public play(origin: cc.Vec2, targets: cc.Vec2[], color: string, cannon = false) {
        const effect = new cc.Node("BattleCommandFlash");
        this.field.addChild(effect);
        const draw = effect.addComponent(cc.Graphics);
        const tint = cc.Color.fromHEX(new cc.Color(), color);
        const start = this.field.convertToNodeSpaceAR(origin);
        const endpoints = targets.map(target => this.field.convertToNodeSpaceAR(target));
        draw.strokeColor = tint;
        draw.lineWidth = cannon ? 6 : 8;
        for (const end of endpoints.slice(0, 6)) {
            draw.moveTo(start.x, start.y);
            draw.lineTo(end.x, end.y + 15);
            draw.stroke();
        }
        draw.lineWidth = 4;
        for (const end of endpoints) {
            draw.circle(end.x, end.y + 14, cannon ? 13 : 22);
            draw.stroke();
        }
        draw.fillColor = tint;
        draw.circle(start.x, start.y, cannon ? 13 : 20);
        draw.fill();
        if (!endpoints.length) {
            draw.circle(start.x, start.y, 52);
            draw.stroke();
        }
        const seconds = (cannon ? .23 : .4) / this.clock.rate;
        cc.tween(effect).to(seconds, { opacity: 0 }).start();
        this.clock.after(this, () => {
            if (cc.isValid(effect, true)) effect.destroy();
        }, cannon ? 245 : 420);
    }

    public clear() {
        this.clock.cancelFor(this);
        for (const effect of this.field.children.slice()) {
            cc.Tween.stopAllByTarget(effect);
            effect.destroy();
        }
        this.badges.forEach((_, index) => this.setCooldown(index, null));
        this.setArmed(false);
    }
}
