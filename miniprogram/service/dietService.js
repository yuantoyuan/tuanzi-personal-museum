// 饮食业务层（数据组装-今日数据+7天数据+单日详情数据; 增删改查-保存/删除记录）
// 仅处理业务逻辑，调用通用数据层，与页面解耦

const { dietDb } = require('../model/dbModel.js'); // 引入饮食集合实例
const DateUtil = require('../utils/dateUtil.js');

class DietService {
  /**
   * 解析单日期记录为三餐结构
   * @param {Array} records - 原始记录列表
   * @returns {Object} {breakfast, lunch, dinner}
   */
  parseDayRecord(records) {
    const result = { breakfast: null, lunch: null, dinner: null };
    if (!Array.isArray(records)) return result;

    records.forEach(r => {
      // 兼容mealType为空/非法的情况
      if (r.mealType && ['breakfast', 'lunch', 'dinner'].includes(r.mealType)) {
        result[r.mealType] = {
          photo: r.photoUrl || '',
          calorie: Number(r.calorie) || 0,
          id: r._id // 补充ID，便于后续编辑/删除
        };
      }
    });
    return result;
  }

  /**
   * 获取今日饮食记录
   * @param {string} openid - 用户唯一标识
   * @param {string} todayDate - 今日日期（YYYY-MM-DD）
   * @returns {Promise<Object>} 三餐结构数据
   */
  async getTodayData(openid, todayDate) {
    try {
      // 调用通用数据层查询
      // 关键：加入openid查询条件，确保只查当前用户数据
      const records = await dietDb.query({ 
        _openid: openid,
        date: todayDate 
      });
      return this.parseDayRecord(records);
    } catch (err) {
      console.error('获取今日数据失败：', err);
      return { breakfast: null, lunch: null, dinner: null };
    }
  }

  /**
   * 获取最近7天饮食记录
   * @param {string} openid - 用户唯一标识
   * @returns {Promise<Array>} 7天数据列表（含日期标签+三餐）
   */
  async getSevenDaysData(openid) {
    try {
      // 1. 生成7天日期列表
      const sevenDays = DateUtil.getLast7Days();
      const dateList = sevenDays.map(d => d.date);

      // 2. 调用通用数据层批量查询
      const records = await dietDb.query({
        _openid: openid, // 补充openid，与详情页查询条件一致
        date: dietDb.command.in(dateList)  // 使用暴露的command
      });

      // 3. 初始化7天空结构
      const sevenDaysData = sevenDays.map(d => ({
        date: d.date,
        dateLabel: d.label,
        breakfast: null,
        lunch: null,
        dinner: null
      }));

      // 4. 填充记录数据（业务逻辑）
      records.forEach(r => {
        // 提取数据库记录的纯日期（去掉时间/空格）
        const recordDate = (r.date || '').split(' ')[0];
        // 匹配7天数据中对应的日期项
        const idx = sevenDaysData.findIndex(item => item.date === recordDate);
        if (idx === -1) return;
        if (r.mealType && ['breakfast', 'lunch', 'dinner'].includes(r.mealType)) {
          sevenDaysData[idx][r.mealType] = {
            photo: r.photoUrl || '',
            calorie: Number(r.calorie) || 0,
            id: r._id
          };
        }
      });
      return sevenDaysData;
    } catch (err) {
      console.error('获取7天数据失败：', err);
      return [];
    }
  }

  /**
   * 新增/编辑饮食记录
   * @param {Object} data - 饮食记录数据
   * @param {string} [id] - 记录ID（编辑时传）
   * @returns {Promise<Object>} {success: boolean, message?: string}
   */
  async saveRecord(data, id) {
    if (id) {
      // 编辑已有记录
      const res = await dietDb.update(id, data);
      return res.success; // 保持返回布尔值，兼容页面层
    } else {
      // 新增记录
      const res = await dietDb.add(data);
      return res.success; // 保持返回布尔值，兼容页面层
    }
  }

  /**
   * 删除饮食记录
   * @param {string} id - 记录ID
   * @returns {Promise<Object>} {success: boolean, message?: string}
   */
  async deleteRecord(id) {
    const res = await dietDb.delete(id);
    return res.success; // 保持返回布尔值，兼容页面层
  }
}

// 导出饮食业务实例
module.exports = new DietService();