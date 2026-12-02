// 医药类证书数据（示例参考值，非真实市场报价）
// 说明：以下数值仅用于演示评估模型，不代表任何真实交易价格

export interface Certificate {
  id: string;
  name: string;
  short: string;
  category: string;
  baseValue: number;
  partTimeBase: number;
  unit: string;
  desc: string;
  difficulty: number;
  marketDemand: number;
}

export interface Region {
  value: string;
  label: string;
  multiplier: number;
}

export interface Option {
  value: string;
  label: string;
  multiplier: number;
}

export interface SocialInsuranceOption {
  value: string;
  label: string;
  deduction: number;
}

export interface Factor {
  icon: string;
  name: string;
  impact: string;
  type: 'positive' | 'neutral';
}

export interface EvaluateParams {
  certId: string;
  region: string;
  retirement: string;
  partTime: string;
  socialInsurance?: string;
}

export interface EvaluateResult {
  cert: Certificate;
  region: Region;
  retirementLabel: string;
  partTimeLabel: string;
  socialInsurance: string;
  socialInsuranceLabel: string;
  socialDeduction: number;
  factors: Factor[];
  lower: number;
  upper: number;
  estimated: number;
  baseValue: number;
}

export const certificates: Certificate[] = [
  {
    id: 'dual_pharmacist',
    name: '双证药师（西药+中药）',
    short: '双证药师',
    category: '药学类',
    baseValue: 68000,
    partTimeBase: 14000,
    unit: '元/年',
    desc: '同时持有西药与中药执业药师资格，稀缺度最高',
    difficulty: 5,
    marketDemand: 5,
  },
  {
    id: 'tcm_pharmacist',
    name: '执业药师（中药）',
    short: '中药师',
    category: '药学类',
    baseValue: 52000,
    partTimeBase: 12000,
    unit: '元/年',
    desc: '中药经营企业必备资质，稀缺度较高',
    difficulty: 5,
    marketDemand: 4,
  },
  {
    id: 'licensed_pharmacist',
    name: '执业药师（西药）',
    short: '西药师',
    category: '药学类',
    baseValue: 45000,
    partTimeBase: 10000,
    unit: '元/年',
    desc: '药品生产、经营企业质量负责人必备资质',
    difficulty: 4,
    marketDemand: 4,
  },
];

const regionTiers: Array<{ multiplier: number; values: string[] }> = [
  {
    multiplier: 1.3,
    values: ['北京市', '上海市', '广东省', '浙江省', '江苏省'],
  },
  {
    multiplier: 1.15,
    values: ['天津市', '重庆市', '山东省', '福建省', '四川省', '湖北省', '湖南省', '河南省', '安徽省', '河北省', '海南省', '辽宁省'],
  },
  {
    multiplier: 1.0,
    values: ['江西省', '吉林省', '黑龙江省', '陕西省', '山西省', '广西壮族自治区', '内蒙古自治区', '贵州省', '云南省', '新疆维吾尔自治区', '宁夏回族自治区', '甘肃省', '香港特别行政区', '澳门特别行政区', '台湾省'],
  },
  {
    multiplier: 0.9,
    values: ['青海省', '西藏自治区'],
  },
];

export const regions: Region[] = regionTiers.reduce<Region[]>((acc, tier) => {
  tier.values.forEach(value => acc.push({ value, label: value, multiplier: tier.multiplier }));
  return acc;
}, []);

export const retirementOptions: Option[] = [
  { value: 'yes', label: '是', multiplier: 0.85 },
  { value: 'no', label: '否', multiplier: 1.0 },
];

export const partTimeOptions: Option[] = [
  { value: 'yes', label: '是', multiplier: 1.0 },
  { value: 'no', label: '否', multiplier: 1.15 },
];

// 社保类型：仅在「是否退休 = 否」时显示并必填，按固定金额扣减
export const socialInsuranceOptions: SocialInsuranceOption[] = [
  { value: 'government', label: '编制社保', deduction: 10000 },
  { value: 'private', label: '私企社保', deduction: 6000 },
  { value: 'flexible', label: '灵活就业社保或无社保', deduction: 0 },
];

export const PART_TIME_BASE = 10000;

export const partTimeWageLevels: Record<string, number> = {
  '北京市': 1.30,
  '上海市': 1.25,
  '天津市': 0.90,
  '重庆市': 0.80,
  '河北省': 0.72,
  '山西省': 0.72,
  '内蒙古自治区': 0.75,
  '辽宁省': 0.75,
  '吉林省': 0.70,
  '黑龙江省': 0.68,
  '江苏省': 0.95,
  '浙江省': 1.00,
  '安徽省': 0.75,
  '福建省': 0.85,
  '江西省': 0.70,
  '山东省': 0.80,
  '河南省': 0.72,
  '湖北省': 0.80,
  '湖南省': 0.75,
  '广东省': 0.95,
  '广西壮族自治区': 0.70,
  '海南省': 0.75,
  '四川省': 0.78,
  '贵州省': 0.68,
  '云南省': 0.70,
  '西藏自治区': 0.85,
  '陕西省': 0.75,
  '甘肃省': 0.68,
  '青海省': 0.70,
  '宁夏回族自治区': 0.70,
  '新疆维吾尔自治区': 0.72,
  '香港特别行政区': 1.50,
  '澳门特别行政区': 1.30,
  '台湾省': 1.10,
};

const toThousands = (num: number): number => Math.round(num / 1000) * 1000;
const formatMoney = (num: number): string => num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/**
 * 评估证书价值
 */
export function evaluateCertificate(params: EvaluateParams): EvaluateResult | null {
  const cert = certificates.find(c => c.id === params.certId);
  if (!cert) return null;

  const region = regions.find(r => r.value === params.region) || regions[0];
  const retirement = retirementOptions.find(r => r.value === params.retirement) || retirementOptions[1];
  const partTime = partTimeOptions.find(p => p.value === params.partTime) || partTimeOptions[0];

  const isPartTime = params.partTime === 'yes';
  const isRetired = params.retirement === 'yes';

  let estimated: number;
  let baseValue: number;
  let factors: Factor[];

  if (isPartTime) {
    // 兼职：按证书兼职基准（西药1万/中药1.2万/双证1.4万）+ 工资水平折算，退休 ×1.3
    const wageLevel = partTimeWageLevels[region.label] !== undefined ? partTimeWageLevels[region.label] : 1.0;
    const retireMultiplier = isRetired ? 1.3 : 1.0;
    baseValue = cert.partTimeBase !== undefined ? cert.partTimeBase : PART_TIME_BASE;
    estimated = toThousands(baseValue * wageLevel * retireMultiplier);
    factors = [
      { icon: '🧾', name: `兼职基准 · ${cert.short}`, impact: `¥${formatMoney(baseValue)}/年`, type: 'neutral' },
      { icon: '📍', name: `注册地工资水平 · ${region.label}`, impact: `×${wageLevel.toFixed(2)}`, type: wageLevel > 1 ? 'positive' : 'neutral' },
      { icon: '👴', name: `退休系数 · ${retirement.label}`, impact: `×${retireMultiplier.toFixed(2)}`, type: retireMultiplier > 1 ? 'positive' : 'neutral' },
    ];
  } else {
    // 全职：证书基准价值 × 地区 × 退休 × 全职系数
    baseValue = cert.baseValue;
    const multiplier = region.multiplier * retirement.multiplier * partTime.multiplier;
    estimated = toThousands(cert.baseValue * multiplier);
    factors = [
      { icon: '📍', name: `注册地 · ${region.label}`, impact: `×${region.multiplier.toFixed(2)}`, type: region.multiplier > 1 ? 'positive' : 'neutral' },
      { icon: '👴', name: `是否退休 · ${retirement.label}`, impact: `×${retirement.multiplier.toFixed(2)}`, type: retirement.multiplier > 1 ? 'positive' : 'neutral' },
      { icon: '🕐', name: `是否兼职 · ${partTime.label}`, impact: `×${partTime.multiplier.toFixed(2)}`, type: partTime.multiplier > 1 ? 'positive' : 'neutral' },
    ];
  }

  // 社保扣减：仅在未退休时生效（退休时表单不显示社保类型）
  let socialInsuranceLabel = '';
  let socialDeduction = 0;
  let socialValue = '';
  if (!isRetired) {
    const social = socialInsuranceOptions.find(s => s.value === params.socialInsurance);
    if (social) {
      socialInsuranceLabel = social.label;
      socialDeduction = social.deduction;
      socialValue = social.value;
    }
  }
  if (socialDeduction > 0) {
    estimated = Math.max(0, toThousands(estimated - socialDeduction));
    factors.push({
      icon: '🧾',
      name: `社保类型 · ${socialInsuranceLabel}`,
      impact: `-¥${formatMoney(socialDeduction)}/年`,
      type: 'neutral',
    });
  }

  return {
    cert,
    region,
    retirementLabel: retirement.label,
    partTimeLabel: partTime.label,
    socialInsurance: socialValue,
    socialInsuranceLabel,
    socialDeduction,
    factors,
    lower: toThousands(estimated * 0.85),
    upper: toThousands(estimated * 1.15),
    estimated,
    baseValue,
  };
}
