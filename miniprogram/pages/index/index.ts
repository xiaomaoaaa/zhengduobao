// index.ts
import { certificates } from '../../utils/certificates';

Component({
  data: {
    certificates: certificates.map(c => ({ id: c.id, name: c.name, desc: c.desc })),
  },
  methods: {
    goEvaluate() {
      wx.navigateTo({
        url: '/pages/evaluate/evaluate',
      });
    },

    // 转发给好友 / 群聊
    onShareAppMessage() {
      return {
        title: '证书职业价值评估 · 测测你的证书值多少',
        path: '/pages/index/index',
      };
    },

    // 分享到朋友圈
    onShareTimeline() {
      return {
        title: '证书职业价值评估 · 测测你的证书值多少',
        query: '',
      };
    },
  },
});
