// 云函数：分页查询评估报告列表
// 云函数端有管理员权限，可读全部用户记录；客户端受 _openid 权限限制只能读自己的，所以必须走云函数
// 支持筛选：证书类型 certId / 是否退休 retirement / 社保类型 socialInsurance
// 返回完整手机号（按需求用于展示与联系客服）

const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const RECORDS = 'evaluate_records'
const TAG = '[queryReports]'
const DEFAULT_PAGE_SIZE = 10
const MAX_PAGE_SIZE = 20

exports.main = async (event) => {
  const startedAt = Date.now()
  const {
    page = 1,
    pageSize = DEFAULT_PAGE_SIZE,
    certId = '',
    retirement = '',
    socialInsurance = '',
  } = event || {}

  console.log(TAG, '入参:', JSON.stringify({ page, pageSize, certId, retirement, socialInsurance }))

  try {
    // 组装查询条件（空字符串表示不筛选）
    const where = {}
    if (certId) where.certId = certId
    if (retirement) where.retirement = retirement
    if (socialInsurance) where.socialInsurance = socialInsurance
    console.log(TAG, '查询条件:', JSON.stringify(where))

    const size = Math.min(Number(pageSize) || DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE)
    const p = Math.max(Number(page) || 1, 1)
    const skip = (p - 1) * size

    const collection = db.collection(RECORDS)
    const query = Object.keys(where).length > 0 ? collection.where(where) : collection

    // 并行取总数和当前页数据
    const [countRes, listRes] = await Promise.all([
      query.count(),
      query.orderBy('createdAt', 'desc').skip(skip).limit(size).get(),
    ])

    const total = countRes.total || 0
    const list = (listRes.data || []).map(item => ({
      _id: item._id,
      certId: item.certId || '',
      certName: item.certName || '',
      retirement: item.retirement || '',
      retirementLabel: item.retirement === 'yes' ? '是' : item.retirement === 'no' ? '否' : '',
      socialInsurance: item.socialInsurance || '',
      socialInsuranceLabel: item.socialInsuranceLabel || '',
      phone: item.phone || '',
      regionLabel: item.regionLabel || '',
      estimated: item.estimated || 0,
      createdAt: item.createdAt || 0,
    }))

    console.log(TAG, '成功, 总数', total, '本页', list.length, '耗时', Date.now() - startedAt, 'ms')

    return {
      success: true,
      list,
      total,
      page: p,
      pageSize: size,
      hasMore: skip + list.length < total,
    }
  } catch (err) {
    const e = err || {}
    console.error(TAG, '失败, 耗时', Date.now() - startedAt, 'ms', e.code || '', e.message || String(err))
    return { success: false, list: [], total: 0, hasMore: false, error: e.message || String(err) }
  }
}
