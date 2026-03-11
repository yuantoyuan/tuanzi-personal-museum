// 云数据库操作（CRUD封装）;数据层（仅数据读写，无业务逻辑）
// model/dbModel.js - 通用数据库操作层

const db = wx.cloud.database();
const ValidateUtil = require('../utils/validateUtil.js');

class DbModel {
  /**
   * 构造函数：动态指定集合名
   * @param {string} collectionName - 集合名称（默认dietRecord）
   */
  constructor(collectionName = 'dietRecord') {
    if (!collectionName || typeof collectionName !== 'string') {
      throw new Error('集合名称必须为非空字符串');
    }
    this.collection = db.collection(collectionName);
    this.command = db.command; // 暴露云数据库指令
    this.serverDate = db.serverDate; // 暴露服务器时间方法
  }

  // ======核心通用方法（合并重复逻辑） ========
  /**
   * 通用查询：按条件查询记录（自动拼接_openid）
   * @param {Object} where - 查询条件
   * @param {Object} options - 可选配置：orderBy/size/skip
   * @returns {Promise<Array>} 记录列表（空数组兜底）
   */
  async query(where = {}, options = {}) {
    const openid = getApp().globalData?.openid;
    // 前置校验
    if (!ValidateUtil.validateOpenid(openid)) {
      console.warn('[DbModel] 查询失败：用户未登录（openid为空）');
      return [];
    }
    if (typeof where !== 'object') where = {};
    if (typeof options !== 'object') options = {};

    try {
      let query = this.collection.where({ _openid: openid, ...where });
      // 处理排序
      if (options.orderBy?.field) {
        query = query.orderBy(options.orderBy.field, options.orderBy.direction || 'asc');
      }
      // 处理分页
      if (typeof options.size === 'number') query = query.limit(options.size);
      if (typeof options.skip === 'number') query = query.skip(options.skip);

      const res = await query.get();
      return res.data || [];
    } catch (err) {
      console.error(`[DbModel-${this.collection.collectionName}] 查询失败：`, err);
      // 旧逻辑返回空数组，新逻辑抛错 → 兼容：既抛错又兜底（业务层可选择捕获）
      throw new Error(`查询失败：${err.message}`);
    }
  }

  /**
   * 查询单条记录（按ID）
   * @param {string} id - 记录ID
   * @returns {Promise<Object|null>} 单条记录/空
   */
  async getById(id) {
    if (!id || typeof id !== 'string') {
      console.warn('[DbModel] 查询单条记录失败：ID必须为非空字符串');
      return null;
    }

    try {
      const res = await this.collection.doc(id).get();
      return res.data || null;
    } catch (err) {
      console.error(`[DbModel-${this.collection.collectionName}] 查询ID=${id}失败：`, err);
      throw new Error(`查询记录失败：${err.message}`);
    }
  }

  /**
   * 新增单条记录
   * @param {Object} data - 记录数据
   * @returns {Promise<Object>} {success: boolean, _id?: string, message?: string}
   */
  async add(data) {
    const openid = getApp().globalData?.openid;
    if (!ValidateUtil.validateOpenid(openid)) {
      return { success: false, message: '用户未登录' };
    }
    if (!data || typeof data !== 'object') {
      return { success: false, message: '数据必须为非空对象' };
    }

    try {
      const res = await this.collection.add({
        data: {
          createTime: this.serverDate(),
          updateTime: this.serverDate(),
          ...data
        }
      });
      return { success: true, _id: res._id };
    } catch (err) {
      console.error(`[DbModel-${this.collection.collectionName}] 新增失败：`, err);
      return { success: false, message: `新增失败：${err.message}` };
    }
  }

  /**
   * 更新记录（按ID）
   * @param {string} id - 记录ID
   * @param {Object} data - 待更新数据
   * @returns {Promise<Object>} {success: boolean, message?: string}
   */
  async update(id, data) {
    if (!id || typeof id !== 'string') {
      return { success: false, message: 'ID必须为非空字符串' };
    }
    if (!data || typeof data !== 'object') {
      return { success: false, message: '更新数据必须为非空对象' };
    }

    try {
      await this.collection.doc(id).update({
        data: { updateTime: this.serverDate(), ...data }
      });
      return { success: true };
    } catch (err) {
      console.error(`[DbModel-${this.collection.collectionName}] 更新ID=${id}失败：`, err);
      return { success: false, message: `更新失败：${err.message}` };
    }
  }

  /**
   * 删除记录（按ID）
   * @param {string} id - 记录ID
   * @returns {Promise<Object>} {success: boolean, message?: string}
   */
  async delete(id) {
    if (!id || typeof id !== 'string') {
      return { success: false, message: 'ID必须为非空字符串' };
    }

    try {
      await this.collection.doc(id).remove();
      return { success: true };
    } catch (err) {
      console.error(`[DbModel-${this.collection.collectionName}] 删除ID=${id}失败：`, err);
      return { success: false, message: `删除失败：${err.message}` };
    }
  }

  /**
   * 批量操作（新增/删除，单次最多20条）
   * @param {Array} operations - 操作列表：[{type: 'add'|'remove', data?: Object, id?: string}]
   * @returns {Promise<Object>} {success: boolean, message?: string}
   */
  async batch(operations) {
    if (!Array.isArray(operations) || operations.length === 0) {
      return { success: false, message: '操作列表不能为空' };
    }
    if (operations.length > 20) {
      return { success: false, message: '单次批量操作最多支持20条' };
    }

    const openid = getApp().globalData?.openid;
    if (!ValidateUtil.validateOpenid(openid)) {
      return { success: false, message: '用户未登录' };
    }

    try {
      const batch = this.collection.batch();
      operations.forEach(op => {
        if (op.type === 'add' && op.data) {
          batch.add({
            data: {
              _openid: openid,
              createTime: this.serverDate(),
              updateTime: this.serverDate(),
              ...op.data
            }
          });
        } else if (op.type === 'remove' && op.id) {
          batch.remove({ doc: op.id });
        }
      });
      await batch.commit();
      return { success: true };
    } catch (err) {
      console.error(`[DbModel-${this.collection.collectionName}] 批量操作失败：`, err);
      return { success: false, message: `批量操作失败：${err.message}` };
    }
  }
}
// 导出：1. 通用类 2. 饮食记录集合默认实例（兼容旧代码）
module.exports = {
  DbModel,
  dietDb: new DbModel('dietRecord') // 饮食记录专属实例
};