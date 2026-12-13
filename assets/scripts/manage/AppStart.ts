/*
 * @Author: your name
 * @Date: 2021-06-28 11:24:01
 * @LastEditTime: 2021-07-08 18:19:09
 * @LastEditors: Please set LastEditors
 * @Description: In User Settings Edit
 * @FilePath: \BasePro\assets\scripts\manage\AppStart.ts
 */
import { ResetFunc } from "./ResetFunc";
import AudioMgr from "./AudioMgr";
import GameLan from "../common/GameLan";
import Utils from "../utils/Utils";
import DLocal from "../data/DLocal";
import SDKMgr from "../sdk/SDKMgr";

export default class AppStart {
    private static _install: AppStart = null;

    public static getInstance() {
        if (this._install == null) {
            this._install = new AppStart();
        }
        return this._install;
    }

    public UpdateBeforeInit() {
        cc.macro.ENABLE_CULLING = false;
        cc.macro.ENABLE_MULTI_TOUCH = false;
        ResetFunc.getInstance();
        this.initData();
        AudioMgr.initAudio();
        GameLan.initLan();
        SDKMgr.InitSdk();
    }

    private initData() {
        DLocal.InitData();
        if (Utils.IsWeChatGame() && typeof wx !== "undefined" && typeof wx.setKeepScreenOn === "function") {
            wx.setKeepScreenOn({ keepScreenOn: true });
        }
    }
}
