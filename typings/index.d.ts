/// <reference path="./types/index.d.ts" />
/// <reference path="../miniprogram/utils/cloudUser.ts" />

interface IAppOption {
  globalData: {
    userInfo?: WechatMiniprogram.UserInfo,
    currentUser?: UserRecord,
  }
  userInfoReadyCallback?: WechatMiniprogram.GetUserInfoSuccessCallback,
}