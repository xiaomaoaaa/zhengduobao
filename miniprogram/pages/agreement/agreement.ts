// 用户服务协议页
Component({
  data: {},
  methods: {
    onShareAppMessage() {
      return {
        title: '药证小助手 · 用户服务协议',
        path: '/pages/agreement/agreement',
      };
    },
  },
});
