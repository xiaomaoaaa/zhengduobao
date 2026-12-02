// 隐私政策页
Component({
  data: {},
  methods: {
    onShareAppMessage() {
      return {
        title: '药证小助手 · 隐私政策',
        path: '/pages/privacyPolicy/privacyPolicy',
      };
    },
  },
});
