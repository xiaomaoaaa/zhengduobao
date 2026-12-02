// 评估报告列表查询（微信云开发 · 云函数 queryReports）
// 云函数端读全部用户记录，返回完整手机号用于展示

export interface ReportItem {
  _id: string;
  certId: string;
  certName: string;
  retirement: string;
  retirementLabel: string;
  socialInsurance: string;
  socialInsuranceLabel: string;
  phone: string;
  regionLabel: string;
  estimated: number;
  createdAt: number;
}

export interface ReportQueryParams {
  page?: number;
  pageSize?: number;
  certId?: string;
  retirement?: string;
  socialInsurance?: string;
}

export interface ReportQueryResult {
  success: boolean;
  list: ReportItem[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
  error?: string;
}

const EMPTY_RESULT: ReportQueryResult = {
  success: false,
  list: [],
  total: 0,
  page: 1,
  pageSize: 10,
  hasMore: false,
};

/** 调用云函数查询报告列表，失败时返回空结果，不抛异常 */
export async function queryReports(params: ReportQueryParams): Promise<ReportQueryResult> {
  try {
    if (!wx.cloud) {
      console.warn('[cloudReports] wx.cloud 不可用');
      return EMPTY_RESULT;
    }
    const res = await wx.cloud.callFunction({
      name: 'queryReports',
      data: {
        page: params.page || 1,
        pageSize: params.pageSize || 10,
        certId: params.certId || '',
        retirement: params.retirement || '',
        socialInsurance: params.socialInsurance || '',
      },
    });
    const result = res.result as ReportQueryResult | undefined;
    if (!result || !result.success) {
      console.warn('[cloudReports] 查询失败', result);
      return EMPTY_RESULT;
    }
    return result;
  } catch (err) {
    console.error('[cloudReports] 调用异常', err);
    return EMPTY_RESULT;
  }
}
