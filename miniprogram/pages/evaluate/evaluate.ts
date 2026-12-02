// evaluate.ts
import {
  certificates,
  regions,
  retirementOptions,
  partTimeOptions,
  socialInsuranceOptions,
  evaluateCertificate,
  EvaluateResult,
  Region,
  Option,
  SocialInsuranceOption,
} from '../../utils/certificates';
import { saveEvaluation } from '../../utils/cloudEvaluate';

const PHONE_STORAGE_KEY = 'user_phone';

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
    socialInsuranceOptions: socialInsuranceOptions as SocialInsuranceOption[],
    certId: '',
    region: '',
    regionQuery: '',
    regionOpen: false,
    regionError: false,
    retirement: 'no',
    partTime: 'yes',
    socialInsurance: '',
    socialInsuranceIndex: -1,
    phone: '',
    phoneError: false,
    socialError: false,
    agreed: false,
  },
  methods: {
    onLoad() {
      // 读取缓存手机号，允许修改
      const cached = wx.getStorageSync(PHONE_STORAGE_KEY);
      if (cached) {
        this.setData({ phone: String(cached) });
      }
    },

    onPhoneInput(e: WechatMiniprogram.Input) {
      this.setData({ phone: e.detail.value, phoneError: false });
    },

    onAgreeChange(e: WechatMiniprogram.SwitchChange) {
      this.setData({ agreed: e.detail.value });
    },

    goAgreement() {
      wx.navigateTo({ url: '/pages/agreement/agreement' });
    },

    goPrivacy() {
      wx.navigateTo({ url: '/pages/privacyPolicy/privacyPolicy' });
    },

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
      const retirement = retirementOptions[index].value;
      // 切换到退休时清空社保选择（退休时不显示社保字段）
      this.setData({
        retirement,
        socialInsurance: retirement === 'yes' ? '' : this.data.socialInsurance,
        socialInsuranceIndex: retirement === 'yes' ? -1 : this.data.socialInsuranceIndex,
        socialError: false,
      });
    },

    onPartTimeChange(e: WechatMiniprogram.PickerChange) {
      const index = Number(e.detail.value);
      this.setData({ partTime: partTimeOptions[index].value });
    },

    onSocialInsuranceChange(e: WechatMiniprogram.PickerChange) {
      const index = Number(e.detail.value);
      this.setData({
        socialInsurance: socialInsuranceOptions[index].value,
        socialInsuranceIndex: index,
        socialError: false,
      });
    },

    async submit() {
      const { certId, region, regionQuery, retirement, partTime, socialInsurance, phone } = this.data;
      if (!certId) {
        wx.showToast({ title: '请选择证书类型', icon: 'none' });
        return;
      }
      if (!region) {
        this.setData({ regionError: true, regionOpen: true });
        wx.showToast({ title: '请选择注册地', icon: 'none' });
        return;
      }
      // 手机号必填 + 中国大陆手机号格式校验
      if (!/^1[3-9]\d{9}$/.test(phone.trim())) {
        this.setData({ phoneError: true });
        wx.showToast({ title: '请输入正确的手机号', icon: 'none' });
        return;
      }
      // 未退休时社保类型必填
      if (retirement !== 'yes' && !socialInsurance) {
        this.setData({ socialError: true });
        wx.showToast({ title: '请选择社保类型', icon: 'none' });
        return;
      }
      // 必须先同意用户服务协议和隐私政策（手机号收集授权）
      if (!this.data.agreed) {
        wx.showToast({ title: '请先阅读并同意用户协议和隐私政策', icon: 'none' });
        return;
      }

      const result: EvaluateResult | null = evaluateCertificate({
        certId, region, retirement, partTime, socialInsurance,
      });
      if (!result) return;

      const cleanPhone = phone.trim();

      // 1. 本地缓存：手机号 + 评估结果（手机号下次进入自动带出）
      wx.setStorageSync(PHONE_STORAGE_KEY, cleanPhone);
      wx.setStorageSync('cert_result', JSON.stringify(result));

      // 2. 云端保存：表单数据 + 手机号（云函数按 openid 隔离，未开通时静默降级）
      const cert = certificates.find(c => c.id === certId);
      const regionItem = regions.find(r => r.value === region);
      wx.showLoading({ title: '保存中', mask: true });
      await saveEvaluation({
        phone: cleanPhone,
        certId,
        certName: cert ? cert.name : certId,
        region,
        regionLabel: regionItem ? regionItem.label : regionQuery,
        retirement,
        partTime,
        socialInsurance,
        result,
      });
      wx.hideLoading();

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
