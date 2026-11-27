// result.ts
import { EvaluateResult } from '../../utils/certificates';

interface ResultView extends EvaluateResult {
  lowerText: string;
  upperText: string;
  estimatedText: string;
  baseValueText: string;
}

const formatMoney = (num: number): string => num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

Component({
  data: {
    result: null as ResultView | null,
  },
  lifetimes: {
    attached() {
      try {
        const stored = wx.getStorageSync('cert_result');
        if (stored) {
          const r = JSON.parse(stored) as EvaluateResult;
          this.setData({
            result: Object.assign({}, r, {
              lowerText: formatMoney(r.lower),
              upperText: formatMoney(r.upper),
              estimatedText: formatMoney(r.estimated),
              baseValueText: formatMoney(r.baseValue),
            }),
          });
        }
      } catch {
        this.setData({ result: null });
      }
    },
  },
  methods: {
    reEvaluate() {
      wx.navigateBack({ delta: 1 });
    },
    goHome() {
      wx.reLaunch({ url: '/pages/index/index' });
    },
  },
});
