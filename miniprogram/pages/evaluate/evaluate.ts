// evaluate.ts
import {
  certificates,
  regions,
  retirementOptions,
  partTimeOptions,
  evaluateCertificate,
  EvaluateResult,
  Region,
  Option,
} from '../../utils/certificates';

interface CertView {
  id: string;
  name: string;
  desc: string;
}

Component({
  data: {
    certificates: certificates.map((c): CertView => ({ id: c.id, name: c.name, desc: c.desc })),
    filteredRegions: regions as Region[],
    retirementOptions: retirementOptions as Option[],
    partTimeOptions: partTimeOptions as Option[],
    certId: '',
    region: '',
    regionQuery: '',
    regionOpen: false,
    regionError: false,
    retirement: 'no',
    partTime: 'yes',
  },
  methods: {
    onCertTap(e: WechatMiniprogram.TouchEvent) {
      const id = e.currentTarget.dataset.id as string;
      this.setData({ certId: id });
    },

    onRegionInput(e: WechatMiniprogram.Input) {
      const query = e.detail.value;
      const q = query.trim().toLowerCase();
      const filtered = q ? regions.filter(r => r.label.toLowerCase().indexOf(q) >= 0) : regions;
      this.setData({
        regionQuery: query,
        filteredRegions: filtered,
        regionOpen: true,
        regionError: false,
      });
    },

    onRegionFocus() {
      this.setData({ regionOpen: true });
    },

    onRegionSelect(e: WechatMiniprogram.TouchEvent) {
      const value = e.currentTarget.dataset.value as string;
      const picked = regions.find(r => r.value === value);
      if (!picked) return;
      this.setData({
        region: picked.value,
        regionQuery: picked.label,
        filteredRegions: regions,
        regionOpen: false,
        regionError: false,
      });
    },

    onRegionClear() {
      this.setData({
        region: '',
        regionQuery: '',
        filteredRegions: regions,
        regionOpen: true,
        regionError: false,
      });
    },

    onRetirementChange(e: WechatMiniprogram.PickerChange) {
      const index = Number(e.detail.value);
      this.setData({ retirement: retirementOptions[index].value });
    },

    onPartTimeChange(e: WechatMiniprogram.PickerChange) {
      const index = Number(e.detail.value);
      this.setData({ partTime: partTimeOptions[index].value });
    },

    submit() {
      const { certId, region, retirement, partTime } = this.data;
      if (!certId) {
        wx.showToast({ title: '请选择证书类型', icon: 'none' });
        return;
      }
      if (!region) {
        this.setData({ regionError: true, regionOpen: true });
        wx.showToast({ title: '请选择注册地', icon: 'none' });
        return;
      }

      const result: EvaluateResult | null = evaluateCertificate({ certId, region, retirement, partTime });
      if (!result) return;

      wx.setStorageSync('cert_result', JSON.stringify(result));
      wx.navigateTo({ url: '/pages/result/result' });
    },

    // 转发给好友 / 群聊
    onShareAppMessage() {
      return {
        title: '执业药师证书价值评估 · 输入证书与注册地即可估算',
        path: '/pages/evaluate/evaluate',
      };
    },

    // 分享到朋友圈
    onShareTimeline() {
      return {
        title: '执业药师证书价值评估 · 输入证书与注册地即可估算',
        query: '',
      };
    },
  },
});
