// index.ts
import { queryReports, ReportItem } from '../../utils/cloudReports';

Component({
  data: {
    reports: [] as ReportItem[],
    loading: false,
    // 联系客服弹窗
    contactVisible: false,
    qrPath: '/assets/pharmacist-qr.jpg',
  },

  lifetimes: {
    attached() {
      this.loadReports();
    },
  },

  methods: {
    async loadReports() {
      if (this.data.loading) return;
      this.setData({ loading: true });

      // 只取最新 5 条，无筛选
      const res = await queryReports({ page: 1, pageSize: 5 });
      this.setData({
        reports: res.list.slice(0, 5),
        loading: false,
      });
    },

    goEvaluate() {
      wx.navigateTo({
        url: '/pages/evaluate/evaluate',
      });
    },

    goReports() {
      wx.navigateTo({
        url: '/pages/reports/reports',
      });
    },

    onContactTap() {
      this.setData({ contactVisible: true });
    },

    closeContact() {
      this.setData({ contactVisible: false });
    },

    // 阻止弹窗内容区点击冒泡到遮罩层
    stopPropagation() {},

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
