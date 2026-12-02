// 用户信息存储（微信云开发 · 云数据库）
// 使用前需在微信开发者工具「云开发」控制台创建集合：users
// 权限建议：仅创建者可读写（云数据库会自动写入 _openid，天然隔离每个用户）

const COLLECTION = 'users';

export interface UserProfile {
  nickName?: string;
  avatarUrl?: string;
  gender?: number;
  province?: string;
  city?: string;
  country?: string;
  language?: string;
}

export interface UserRecord extends UserProfile {
  _id?: string;
  _openid?: string;
  createdAt: number;
  updatedAt: number;
  visitCount: number;
}

const database = () => wx.cloud.database();

/**
 * 初始化云开发环境（在 app.onLaunch 调用）
 * DYNAMIC_CURRENT_ENV 表示使用当前默认环境，无需硬编码环境 ID
 */
export function initCloud(): void {
  if (!wx.cloud) {
    console.warn('[cloud] 当前基础库不支持云开发，请升级微信客户端');
    return;
  }
  wx.cloud.init({
    env: (wx.cloud as any).DYNAMIC_CURRENT_ENV,
    traceUser: true,
  });
}

/**
 * 获取或创建当前用户记录
 * 云数据库在小程序端 add 时会自动写入 _openid，天然按用户隔离
 */
export async function ensureUser(profile?: UserProfile): Promise<UserRecord | null> {
  try {
    const collection = database().collection(COLLECTION);
    const res = await collection.limit(1).get();
    const now = Date.now();

    if (res.data && res.data.length > 0) {
      const existing = res.data[0] as UserRecord;
      const patch: Record<string, any> = {
        updatedAt: now,
        visitCount: (existing.visitCount || 0) + 1,
      };
      if (profile) Object.assign(patch, profile);
      await collection.doc(String(existing._id)).update({ data: patch });
      return Object.assign({}, existing, patch) as UserRecord;
    }

    const created: UserRecord = Object.assign({
      createdAt: now,
      updatedAt: now,
      visitCount: 1,
    }, profile || {});
    const addRes = await collection.add({ data: created });
    return Object.assign({}, created, { _id: String(addRes._id) }) as UserRecord;
  } catch (err) {
    console.error('[cloud] ensureUser 失败', err);
    return null;
  }
}

/** 更新当前用户资料（昵称、头像等） */
export async function updateUserProfile(profile: UserProfile): Promise<boolean> {
  try {
    const collection = database().collection(COLLECTION);
    const res = await collection.limit(1).get();
    if (!res.data || res.data.length === 0) return false;
    await collection.doc(String(res.data[0]._id)).update({
      data: Object.assign({ updatedAt: Date.now() }, profile),
    });
    return true;
  } catch (err) {
    console.error('[cloud] updateUserProfile 失败', err);
    return false;
  }
}

/** 读取当前用户记录 */
export async function getUser(): Promise<UserRecord | null> {
  try {
    const res = await database().collection(COLLECTION).limit(1).get();
    return res.data && res.data.length > 0 ? (res.data[0] as UserRecord) : null;
  } catch (err) {
    console.error('[cloud] getUser 失败', err);
    return null;
  }
}
