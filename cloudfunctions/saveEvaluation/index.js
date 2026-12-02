// 云函数：保存评估表单数据
// 写入 evaluate_records 集合，并把手机号同步到 users 集合（按 _openid 隔离）
// 部署：微信开发者工具左侧 cloudfunctions/saveEvaluation 右键 → 上传并部署：云端安装依赖

const cloud = require('wx-server-sdk')

cloud.init({
   env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const RECORDS = 'evaluate_records'
const USERS = 'users'
const TAG = '[saveEvaluation]'

// 手机号脱敏日志：138****1234
function maskPhone(phone) {
  const p = String(phone || '')
  return p.length === 11 ? p.slice(0, 3) + '****' + p.slice(7) : p || '(空)'
}

// 云函数端自动建集合：集合不存在时创建，已存在时忽略
async function ensureCollection(name) {
  try {
    await db.createCollection(name)
    console.log(TAG, '集合创建成功:', name)
  } catch (err) {
    console.log(TAG, '集合创建跳过（大概率已存在）:', name, 'code =', (err && err.code) !== undefined ? err.code : '(无)')
  }
}

exports.main = async (event) => {
  const startedAt = Date.now()
  console.log(TAG, '====== 开始 ======', new Date().toISOString())
  console.log(TAG, '入参:', JSON.stringify(Object.assign({}, event, { phone: maskPhone(event.phone) })))

  // 步骤0：确保集合存在（兜底，避免忘记在控制台手动创建）
  await ensureCollection(RECORDS)
  await ensureCollection(USERS)

  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID || ''
  console.log(TAG, 'OPENID:', openid || '(空)')
  console.log(TAG, '云环境 ENV:', wxContext.ENV || '(未获取)')

  const {
    phone = '',
    certId = '',
    certName = '',
    region = '',
    regionLabel = '',
    retirement = '',
    partTime = '',
    socialInsurance = '',
    socialInsuranceLabel = '',
    estimated = 0,
    lower = 0,
    upper = 0,
    baseValue = 0,
    socialDeduction = 0,
  } = event

  const now = Date.now()

  try {
    // 1. 按手机号 upsert 评估记录：存在则更新，否则新增
    console.log(TAG, '步骤1 按手机号查询评估记录 →', RECORDS, 'phone =', maskPhone(phone))
    const recordRes = await db.collection(RECORDS).where({ phone: phone }).limit(1).get()
    const existingRecord = recordRes.data && recordRes.data.length > 0 ? recordRes.data[0] : null
    console.log(TAG, '步骤1 查询结果:', existingRecord ? '找到记录 ' + existingRecord._id + '，将更新' : '未找到，将新增')

    // 要写入的业务字段（更新时保留原 createdAt）
    const recordData = {
      phone,
      certId,
      certName,
      region,
      regionLabel,
      retirement,
      partTime,
      socialInsurance,
      socialInsuranceLabel,
      estimated,
      lower,
      upper,
      baseValue,
      socialDeduction,
      updatedAt: now,
      _openid: openid,
    }

    let recordId
    let action
    if (existingRecord) {
      await db.collection(RECORDS).doc(existingRecord._id).update({ data: recordData })
      recordId = existingRecord._id
      action = 'update'
      console.log(TAG, '步骤1 更新成功, _id =', recordId, '耗时', Date.now() - startedAt, 'ms')
    } else {
      const addRes = await db.collection(RECORDS).add({
        data: Object.assign({ createdAt: now }, recordData),
      })
      recordId = addRes._id
      action = 'create'
      console.log(TAG, '步骤1 新增成功, _id =', recordId, '耗时', Date.now() - startedAt, 'ms')
    }

    // 2. 同步手机号到 users 集合：同样按手机号匹配，避免同一手机号产生多条用户记录
    console.log(TAG, '步骤2 查询用户记录 →', USERS, 'phone =', maskPhone(phone))
    const userRes = await db.collection(USERS).where({ phone: phone }).limit(1).get()
    const existing = userRes.data && userRes.data.length > 0 ? userRes.data[0] : null
    console.log(TAG, '步骤2 查询结果:', existing ? '找到记录 ' + existing._id : '未找到，将新建')

    if (existing) {
      await db.collection(USERS).doc(existing._id).update({
        data: { phone, updatedAt: now },
      })
      console.log(TAG, '步骤3 更新用户手机号成功')
    } else {
      const userAdd = await db.collection(USERS).add({
        data: {
          _openid: openid,
          phone,
          visitCount: 1,
          createdAt: now,
          updatedAt: now,
        },
      })
      console.log(TAG, '步骤3 新建用户记录成功, _id =', userAdd._id)
    }

    console.log(TAG, '====== 完成 success ====== action =', action, '总耗时', Date.now() - startedAt, 'ms')
    return { success: true, action, recordId }
  } catch (err) {
    const e = err || {}
    console.error(TAG, '====== 失败 ====== 耗时', Date.now() - startedAt, 'ms')
    console.error(TAG, '错误类型:', e.name || '(未知)')
    console.error(TAG, '错误码:', e.code !== undefined ? e.code : '(无)')
    console.error(TAG, '错误信息:', e.message || String(err))
    console.error(TAG, '完整错误对象:', err)
    return {
      success: false,
      step: 'unknown',
      error: e.message || String(err),
      errorCode: e.code !== undefined ? e.code : '',
      errorType: e.name || '',
    }
  }
}
