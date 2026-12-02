// result.ts
import { EvaluateResult, evaluateCertificate } from '../../utils/certificates';

interface ResultView extends EvaluateResult {
  lowerText: string;
  upperText: string;
  estimatedText: string;
  baseValueText: string;
}

const formatMoney = (num: number): string => num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const toResultView = (r: EvaluateResult): ResultView => Object.assign({}, r, {
  lowerText: formatMoney(r.lower),
  upperText: formatMoney(r.upper),
  estimatedText: formatMoney(r.estimated),
  baseValueText: formatMoney(r.baseValue),
});

// 分享链接里只带评估参数，避免整份结果对象过长
const buildShareQuery = (r: EvaluateResult): string => {
  const retirement = r.retirementLabel === '是' ? 'yes' : 'no';
  const partTime = r.partTimeLabel === '是' ? 'yes' : 'no';
  return `cert=${r.cert.id}&region=${encodeURIComponent(r.region.value)}&retirement=${retirement}&partTime=${partTime}&social=${r.socialInsurance || ''}`;
};

Component({
  data: {
    result: null as ResultView | null,
  },
  methods: {
    // Component 构造页面：页面参数在 onLoad 中获取
    onLoad(options: Record<string, string | undefined>) {
      // 分享进入：优先用页面参数还原报告
      if (options && options.cert && options.region) {
        const restored = evaluateCertificate({
          certId: options.cert,
          region: decodeURIComponent(options.region),
          retirement: options.retirement === 'yes' ? 'yes' : 'no',
          partTime: options.partTime === 'no' ? 'no' : 'yes',
          socialInsurance: options.social || '',
        });
        if (restored) {
          this.setData({ result: toResultView(restored) });
          return;
        }
      }
      // 正常评估流程：读本地缓存
      try {
        const stored = wx.getStorageSync('cert_result');
        if (stored) {
          this.setData({ result: toResultView(JSON.parse(stored) as EvaluateResult) });
        }
      } catch {
        this.setData({ result: null });
      }
    },

    reEvaluate() {
      wx.navigateBack({ delta: 1 });
    },
    goHome() {
      wx.reLaunch({ url: '/pages/index/index' });
    },

    // 转发给好友 / 群聊：朋友点开可直接看到这份报告
    onShareAppMessage() {
      const r = this.data.result;
      if (!r) {
        return { title: '证书职业价值评估 · 测测你的证书值多少', path: '/pages/index/index' };
      }
      return {
        title: `${r.cert.short}职业价值评估结果 · ${r.region.label}`,
        path: `/pages/result/result?${buildShareQuery(r)}`,
      };
    },

    // 分享到朋友圈：query 不带前导问号
    onShareTimeline() {
      const r = this.data.result;
      if (!r) {
        return { title: '证书职业价值评估 · 测测你的证书值多少', query: '' };
      }
      return {
        title: `${r.cert.short}职业价值评估结果 · ${r.region.label}`,
        query: buildShareQuery(r),
      };
    },
  },
});
