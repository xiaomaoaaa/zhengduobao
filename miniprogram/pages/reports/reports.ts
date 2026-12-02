// 报告列表页：分页加载 + 证书类型/是否退休/社保类型筛选 + 联系客服弹窗
import { certificates, retirementOptions, socialInsuranceOptions } from '../../utils/certificates';
import { queryReports, ReportItem } from '../../utils/cloudReports';

const PAGE_SIZE = 10;

interface FilterOption {
  value: string;
  label: string;
}

Component({
  data: {
    list: [] as ReportItem[],
    total: 0,
    page: 1,
    hasMore: false,
    loading: false,
    loaded: false,

    // 筛选项：加一个「全部」选项，value 为空表示不筛选
    certOptions: [{ value: '', label: '全部证书' }].concat(
      certificates.map(c => ({ value: c.id, label: c.name }))
    ) as FilterOption[],
    retirementFilters: [{ value: '', label: '是否退休' }].concat(
      retirementOptions.map(o => ({ value: o.value, label: o.label }))
    ) as FilterOption[],
    socialFilters: [{ value: '', label: '全部社保' }].concat(
      socialInsuranceOptions.map(o => ({ value: o.value, label: o.label }))
    ) as FilterOption[],

    certIndex: 0,
    retirementIndex: 0,
    socialIndex: 0,

    // 联系客服弹窗
    contactVisible: false,
    qrPath: '/assets/pharmacist-qr.jpg',
  },

  lifetimes: {
    attached() {
      this.loadReports(true);
    },
  },

  methods: {
    async loadReports(reset: boolean) {
      if (this.data.loading) return;
      if (!reset && !this.data.hasMore) return;

      const page = reset ? 1 : this.data.page + 1;
      this.setData({ loading: true });

      const { certOptions, certIndex, retirementFilters, retirementIndex, socialFilters, socialIndex } = this.data;
      const res = await queryReports({
        page,
        pageSize: PAGE_SIZE,
        certId: certOptions[certIndex].value,
        retirement: retirementFilters[retirementIndex].value,
        socialInsurance: socialFilters[socialIndex].value,
      });

      const list = reset ? res.list : this.data.list.concat(res.list);
      this.setData({
        list,
        total: res.total,
        page,
        hasMore: res.hasMore,
        loading: false,
        loaded: true,
      });
    },

    onCertChange(e: WechatMiniprogram.PickerChange) {
      this.setData({ certIndex: Number(e.detail.value) });
      this.loadReports(true);
    },

    onRetirementChange(e: WechatMiniprogram.PickerChange) {
      this.setData({ retirementIndex: Number(e.detail.value) });
      this.loadReports(true);
    },

    onSocialChange(e: WechatMiniprogram.PickerChange) {
      this.setData({ socialIndex: Number(e.detail.value) });
      this.loadReports(true);
    },

    loadMore() {
      this.loadReports(false);
    },

    onContactTap() {
      this.setData({ contactVisible: true });
    },

    closeContact() {
      this.setData({ contactVisible: false });
    },

    // 阻止弹窗内容区点击冒泡到遮罩层
    stopPropagation() {},

    // 保存到相册（长按二维码时可用）
    saveQr() {
      wx.saveImageToPhotosAlbum({
        filePath: this.data.qrPath,
        success: () => wx.showToast({ title: '已保存到相册', icon: 'success' }),
        fail: () => wx.showToast({ title: '保存失败，请长按图片保存', icon: 'none' }),
      });
    },

    goEvaluate() {
      wx.navigateTo({ url: '/pages/evaluate/evaluate' });
    },

    onShareAppMessage() {
      return {
        title: '证书评估报告列表 · 查看最新评估记录',
        path: '/pages/reports/reports',
      };
    },

    onShareTimeline() {
      return {
        title: '证书评估报告列表 · 查看最新评估记录',
        query: '',
      };
    },
  },
});
