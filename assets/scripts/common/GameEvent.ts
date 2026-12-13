type Listener = { callback: (data: any) => void; target: any };

class GameEvent {
    TEST_MESSAGE = "TEST_MESSAGE";
    TEST_MESSAGE1 = "TEST_MESSAGE1";
    TEST_MESSAGE2 = "TEST_MESSAGE2";

    MSG_LOGIN = "login";
    MSG_UPDATE_NEW_APK = "updateNewApk";
    MSG_UPDATE_HOT = "updateHot";
    MSG_UPDATE_PROGRESS = "updateProgress";
    MSG_UPDATE_RETRY = "updateRetry";
    MSG_SHOW_LOADING = "loading";

    private handlers: Record<string, (Listener | null)[]> = Object.create(null);
    private dispatchDepth: Record<string, number> = Object.create(null);
    private pendingCleanup = new Set<string>();

    initMessageProtocol() {
        this.handlers = Object.create(null);
        this.pendingCleanup.clear();
    }

    dispatchEvent(event: any, data: any = null) {
        const key = String(event);
        const listeners = this.handlers[key];
        if (!listeners || !listeners.length) return;

        this.dispatchDepth[key] = (this.dispatchDepth[key] || 0) + 1;
        const count = listeners.length;
        try {
            for (let i = 0; i < count; i++) {
                const listener = listeners[i];
                if (listener) listener.callback(data);
            }
        } finally {
            this.dispatchDepth[key]--;
            if (this.dispatchDepth[key] === 0) {
                delete this.dispatchDepth[key];
                if (this.pendingCleanup.delete(key) && this.handlers[key] === listeners) {
                    this.compact(key, listeners);
                }
            }
        }
    }

    addEventHandler(event: any, callback: (data: any) => void, target: any) {
        const key = String(event);
        const listeners = this.handlers[key] || (this.handlers[key] = []);
        const existing = listeners.find(listener => listener && listener.target === target);
        if (existing) existing.callback = callback;
        else listeners.push({ callback, target });
    }

    removeEventHandler(event: string, target: any) {
        const key = String(event);
        const listeners = this.handlers[key];
        if (!listeners) return;

        const index = listeners.findIndex(listener => listener && listener.target === target);
        if (index < 0) return;
        if (this.dispatchDepth[key]) {
            listeners[index] = null;
            this.pendingCleanup.add(key);
        } else {
            listeners.splice(index, 1);
            if (listeners.length === 0) delete this.handlers[key];
        }
    }

    removeLayerAllEvent(target: any) {
        for (const key of Object.keys(this.handlers)) this.removeEventHandler(key, target);
    }

    GetHand() {
        return this.handlers;
    }

    private compact(key: string, listeners: (Listener | null)[]) {
        let count = 0;
        for (const listener of listeners) {
            if (listener) listeners[count++] = listener;
        }
        listeners.length = count;
        if (count === 0) delete this.handlers[key];
    }
}

export default new GameEvent();
