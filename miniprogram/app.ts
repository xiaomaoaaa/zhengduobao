// app.ts
import { initCloud, ensureUser, UserRecord } from './utils/cloudUser';

App<IAppOption>({
  globalData: {},
  onLaunch() {
    // 初始化云开发并静默记录用户（未开通云开发时会自动降级，不影响小程序使用）
    initCloud();
    ensureUser().then((user: UserRecord | null) => {
      if (user) {
        this.globalData.currentUser = user;
      }
    });

    // 展示本地存储能力
    const logs = wx.getStorageSync('logs') || []
    logs.unshift(Date.now())
    wx.setStorageSync('logs', logs)

    // 登录
    wx.login({
      success: res => {
        console.log(res.code)
        // 发送 res.code 到后台换取 openId, sessionKey, unionId
      },
    })
  },
})