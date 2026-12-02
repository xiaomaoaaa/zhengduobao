// 评估表单云端保存（微信云开发 · 云函数）
// 云函数：cloudfunctions/saveEvaluation
// 未开通云开发 / 云函数未部署时自动降级，不影响小程序正常使用

import { EvaluateResult } from './certificates';

export interface EvaluationPayload {
  phone: string;
  certId: string;
  certName: string;
  region: string;
  regionLabel: string;
  retirement: string;
  partTime: string;
  socialInsurance: string;
  result: EvaluateResult;
}

function maskPhone(phone: string): string {
  return phone.length === 11 ? phone.slice(0, 3) + '****' + phone.slice(7) : phone || '(空)';
}

/**
 * 提交评估表单时调用云函数保存数据
 * 云端会把手机号同步到 users 集合，并写入一条评估记录到 evaluate_records
 */
export async function saveEvaluation(payload: EvaluationPayload): Promise<boolean> {
  const TAG = '[cloudEvaluate]';
  const startedAt = Date.now();

  if (!wx.cloud) {
    console.warn(TAG, 'wx.cloud 不可用（基础库过低或未开通云开发），跳过云端保存');
    return false;
  }

  const data = {
    phone: payload.phone,
    certId: payload.certId,
    certName: payload.certName,
    region: payload.region,
    regionLabel: payload.regionLabel,
    retirement: payload.retirement,
    partTime: payload.partTime,
    socialInsurance: payload.socialInsurance,
    socialInsuranceLabel: payload.result.socialInsuranceLabel,
    estimated: payload.result.estimated,
    lower: payload.result.lower,
    upper: payload.result.upper,
    baseValue: payload.result.baseValue,
    socialDeduction: payload.result.socialDeduction,
  };

  console.log(TAG, '====== 调用云函数 saveEvaluation 开始 ======');
  console.log(TAG, '入参:', JSON.stringify(Object.assign({}, data, { phone: maskPhone(data.phone) })));

  try {
    const res = await wx.cloud.callFunction({
      name: 'saveEvaluation',
      data,
    });
    const cost = Date.now() - startedAt;
    console.log(TAG, '云函数返回, 耗时', cost, 'ms, result:', JSON.stringify(res.result));

    const cloudResult = res.result as { success?: boolean; error?: string } | undefined;
    if (cloudResult && cloudResult.success) {
      console.log(TAG, '====== 云端保存成功 ======');
      return true;
    }
    console.warn(TAG, '云端保存返回失败:', JSON.stringify(cloudResult));
    return false;
  } catch (err) {
    const e = err as { errCode?: number; errMsg?: string };
    const cost = Date.now() - startedAt;
    console.error(TAG, '====== 调用异常 ====== 耗时', cost, 'ms');
    console.error(TAG, 'errCode:', e && e.errCode !== undefined ? e.errCode : '(无)');
    console.error(TAG, 'errMsg:', e && e.errMsg ? e.errMsg : String(err));
    console.error(TAG, '完整错误对象:', err);
    return false;
  }
}
