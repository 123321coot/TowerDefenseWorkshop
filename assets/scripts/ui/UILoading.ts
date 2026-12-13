import GameEvent from "../common/GameEvent";
import Msg from "../common/Msg";
import UIBase from "../manage/UIBase";

const { ccclass, property } = cc._decorator;

@ccclass
export default class UILoading extends UIBase {
    @property(cc.Label)
    private labProgress: cc.Label = null;
    @property(cc.ProgressBar)
    private pbLoading: cc.ProgressBar = null;

    private progress = 0;
    private painted = -1;
    private finished = false;
    private retry: (() => void) | null = null;
    private normalColor: cc.Color;

    OnInit() {
        this.normalColor = this.labProgress.node.color.clone();
        this.labProgress.node.on(cc.Node.EventType.TOUCH_END, this.retryLoad, this);
    }

    public OnShow(begin?: (panel: UILoading) => void) {
        this.reset();
        GameEvent.addEventHandler(Msg.UPDATE_CLOSE_LOADING, () => { this.finished = true; }, this);
        if (begin) begin(this);
    }

    public showLoadError(retry: () => void) {
        this.retry = retry;
        this.labProgress.node.color = cc.color(255, 185, 142);
        this.labProgress.string = "加载失败 · 点击重试";
    }

    OnUpdate(dt: number) {
        if (this.retry) return;
        const limit = this.finished ? 100 : 90;
        this.progress = Math.min(limit, this.progress + Math.max(0, dt) * (this.finished ? 255 : 78));
        this.paintProgress();
        if (this.progress >= 100) this.CloseForm();
    }

    private reset() {
        this.progress = 0;
        this.painted = -1;
        this.finished = false;
        this.retry = null;
        this.labProgress.node.color = this.normalColor;
        this.paintProgress();
    }

    private paintProgress() {
        const percent = Math.floor(this.progress);
        if (percent === this.painted) return;
        this.painted = percent;
        this.labProgress.string = percent + "%";
        this.pbLoading.progress = percent / 100;
    }

    private retryLoad() {
        if (!this.retry) return;
        const run = this.retry;
        this.reset();
        run();
    }
}
