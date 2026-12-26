import { common, Want } from '@kit.AbilityKit';
import { BaseReq, BaseResp, SendAuthReq, SendAuthResp, WXApi, WXAPIFactory, WXApiEventHandler } from '@tencent/wechat_open_sdk';

interface WechatResult { code?: string; state?: string; cancelled?: boolean; }

export class WechatLogin implements WXApiEventHandler {
  private static current: WechatLogin | undefined;
  private api: WXApi;
  private state: string;
  private timer: number = -1;
  private grace: number = -1;
  private wentToWechat: boolean = false;
  private complete: (result: WechatResult | null) => void;

  private constructor(context: common.UIAbilityContext, appId: string, state: string,
    complete: (result: WechatResult | null) => void) {
    this.api = WXAPIFactory.createWXAPI(appId, context);
    this.state = state;
    this.complete = complete;
  }

  static async start(context: common.UIAbilityContext, appId: string, state: string): Promise<WechatResult | null> {
    if (WechatLogin.current || !/^wx[a-zA-Z0-9]+$/.test(appId) || !/^[a-f0-9]{32}$/.test(state)) return null;
    return new Promise<WechatResult | null>((resolve) => {
      const login = new WechatLogin(context, appId, state, resolve);
      WechatLogin.current = login;
      login.timer = setTimeout(() => login.finish({ cancelled: true }), 120000);
      login.send(context);
    });
  }

  private async send(context: common.UIAbilityContext): Promise<void> {
    try {
      const req = new SendAuthReq();
      req.scope = 'snsapi_userinfo';
      req.state = this.state;
      if (!this.api.isWXAppInstalled() || !(await this.api.sendReq(context, req))) this.finish(null);
    } catch (_) { this.finish(null); }
  }

  /** The app left the foreground while WeChat authorizes. */
  static noteBackground(): void {
    const login = WechatLogin.current;
    if (!login) return;
    login.wentToWechat = true;
    if (login.grace !== -1) {
      clearTimeout(login.grace);
      login.grace = -1;
    }
  }

  // WeChat may return without calling back (user pressed back). Give a real
  // response Want a moment to arrive, then treat the return as a cancel.
  static noteForeground(): void {
    const login = WechatLogin.current;
    if (!login || !login.wentToWechat || login.grace !== -1) return;
    login.grace = setTimeout(() => login.finish({ cancelled: true }), 1200);
  }

  static accept(want: Want): boolean {
    const login = WechatLogin.current;
    if (!login) return false;
    if (login.grace !== -1) {
      clearTimeout(login.grace);
      login.grace = -1;
    }
    try { return login.api.handleWant(want, login); } catch (_) { return false; }
  }

  onReq(req: BaseReq): void {}
  onResp(resp: BaseResp): void {
    if (!(resp instanceof SendAuthResp) || resp.state !== this.state) return;
    if (resp.errCode !== 0 || !resp.code) this.finish({ cancelled: true });
    else this.finish({ code: resp.code, state: resp.state });
  }

  private finish(result: WechatResult | null): void {
    if (WechatLogin.current !== this) return;
    WechatLogin.current = undefined;
    clearTimeout(this.timer);
    if (this.grace !== -1) clearTimeout(this.grace);
    this.grace = -1;
    this.complete(result);
  }
}
