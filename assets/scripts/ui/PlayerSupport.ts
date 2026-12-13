export type PlayerNotice = {
    title: string;
    sections: { heading: string; text: string }[];
    action?: { label: string; run: (report: (message: string) => void) => void };
};

export const PLAY_REMINDER_MINUTES = 60;

type WeChatPage = "openPrivacyContract" | "openCustomerServiceConversation";

function openWeChatPage(method: WeChatPage, fallback: string, report: (message: string) => void) {
    const fail = () => report(fallback);
    if (typeof wx === "undefined" || typeof wx[method] !== "function") {
        fail();
        return;
    }

    try {
        if (method === "openPrivacyContract") {
            wx.openPrivacyContract({ fail });
        } else {
            wx.openCustomerServiceConversation({ showMessageCard: false, fail });
        }
    } catch (error) {
        fail();
    }
}

export function getPlayerNotices(): PlayerNotice[] {
    return [
        {
            title: "隐私协议",
            sections: [
                { heading: "设备端存档", text: "游戏在当前设备保存关卡进度、角色、道具、领取记录及声音设置，用于继续游玩。当前版本采用本机存档，换设备时请留意进度不会同步。" },
                { heading: "微信平台与客服", text: "运行在微信时，游戏会读取屏幕布局所需的窗口信息。微信平台按其规则处理你在客服会话中提交的内容。请通过下方入口查看平台展示的隐私指引。" },
                { heading: "清除存档与隐私问题", text: "可通过游戏设置中的「清除存档」清理主要本地进度，清除后无法从游戏中恢复。隐私疑问可通过「客服」反馈，运营者信息以微信小游戏资料页公示为准。" },
            ],
            action: {
                label: "查看微信隐私指引",
                run: report => openWeChatPage("openPrivacyContract", "暂时无法打开微信隐私指引。请在手机微信中查看本小游戏资料页的「服务隐私及数据提示」（如有）。", report),
            },
        },
        {
            title: "用户协议",
            sections: [
                { heading: "适用范围", text: "本协议适用于本小游戏的游玩与功能使用。微信账号、平台操作及客服会话同时适用微信相关规则。运营者信息以微信小游戏资料页公示为准。" },
                { heading: "游戏进度与道具", text: "游戏内金币、钻石及其他道具供本游戏玩法使用。关卡进度与道具记录保存在当前设备，清除存档会影响这些记录。" },
                { heading: "游戏使用规则", text: "请以正常方式游玩，避免使用外挂、修改存档获取奖励或干扰游戏运行。未成年人请在监护人指导下遵守游戏平台的实名与游玩时段规则。" },
                { heading: "问题处理", text: "遇到卡关、存档或其他异常，可通过「客服」反馈并提供关卡编号、波次和版本。协议更新时可在本页面查阅。" },
            ],
        },
        {
            title: "防沉迷",
            sections: [
                { heading: "未成年人保护", text: "按国家新闻出版署要求，网络游戏用户须实名。未成年人可游玩时段为周五、周六、周日及法定节假日的 20:00–21:00。" },
                { heading: "平台核验", text: "实名核验与时段限制依赖平台防沉迷能力，实际接入状态需由运营者核实。监护人可在微信搜索「腾讯成长守护」，了解绑定和管理功能。" },
                { heading: "休息提醒", text: `游戏在前台累计游玩 ${PLAY_REMINDER_MINUTES} 分钟时会提醒休息，切到后台时暂停计时。提醒功能在设备内运行。` },
            ],
        },
        {
            title: "客服",
            sections: [
                { heading: "反馈游戏问题", text: "在手机微信中点下方按钮尝试打开本小游戏客服会话。遇到故障时，请描述关卡、波次、设备及问题出现前的操作，必要时附上截图。" },
                { heading: "其他反馈入口", text: "客服会话不可用时，可查看本小游戏右上角「…」菜单中的「反馈与投诉」（以微信显示为准）。请勿发送身份证号、密码或验证码。" },
            ],
            action: {
                label: "打开微信客服",
                run: report => openWeChatPage("openCustomerServiceConversation", "暂时无法打开客服会话。请在手机微信打开本小游戏，并查看右上角「…」菜单中的反馈入口。", report),
            },
        },
    ];
}

const reminderInterval = PLAY_REMINDER_MINUTES * 60 * 1000;
let reminderCallback: () => void;

function reminderTime() {
    return typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now();
}

export function startPlayReminder(onReminder: () => void) {
    const alreadyStarted = Boolean(reminderCallback);
    reminderCallback = onReminder;
    if (alreadyStarted) return;

    let remaining = reminderInterval;
    let foregroundSince = 0;
    let timer: ReturnType<typeof setTimeout>;

    const pause = () => {
        if (timer === undefined) return;
        clearTimeout(timer);
        timer = undefined;
        remaining = Math.max(0, remaining - Math.max(0, reminderTime() - foregroundSince));
    };

    const resume = () => {
        if (timer !== undefined) return;
        foregroundSince = reminderTime();
        timer = setTimeout(() => {
            timer = undefined;
            remaining = reminderInterval;
            resume();
            reminderCallback();
        }, remaining);
    };

    cc.game.on(cc.game.EVENT_HIDE, pause);
    cc.game.on(cc.game.EVENT_SHOW, resume);
    if (!cc.game.isPaused()) resume();
}
