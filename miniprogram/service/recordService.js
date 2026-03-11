// 记录相关业务（数据组装-今日数据+7天数据+单日详情数据; 增删改查-保存/删除记录）
// 业务逻辑层（核心业务封装，与页面解耦)

const { dietDb } = require('../model/dbModel.js'); 
const DateUtil = require('../utils/dateUtil.js');
const ValidateUtil = require('../utils/validateUtil.js');

class RecordService {
  /**
   * 加载今日饮食数据（组装为三餐结构）
   * @returns {Object} { breakfast, lunch, dinner }
   */
  async loadTodayData() {
    try {
      const todayDate = DateUtil.formatDate(new Date());
      const records = await dietDb.query({ date: todayDate });
      const todayData = { breakfast: null, lunch: null, dinner: null };
      records.forEach(r => {
        if (r.mealType && ['breakfast', 'lunch', 'dinner'].includes(r.mealType)) {
          todayData[r.mealType] = {
            photo: r.photoUrl || '',
            calorie: Number(r.calorie) || 0,
            id: r._id // 补充ID，便于后续编辑/删除
          };
        }
      });
      return todayData;
    } catch (err) {
      console.error('加载今日数据失败：', err);
      return { breakfast: null, lunch: null, dinner: null }; // 兜底返回空结构
    }
  }

  /**
   * 加载最近7天数据（组装为日期+三餐结构）
   * @returns {Array} 7天数据列表
   */
  async loadSevenDaysData() {
    try {
      const days = DateUtil.getLastNDays(7);
      const dateList = days.map(d => d.date);

      // 初始化空结构
      const initData = days.map(d => ({
        date: d.date,
        dateLabel: d.label,
        breakfast: null,
        lunch: null,
        dinner: null
      }));

      // 查询7天记录
      const records = await dietDb.query({
        date: dietDb.command.in(dateList)
      });

      // 填充数据
      records.forEach(r => {
        const idx = initData.findIndex(d => d.date === r.date);
        if (idx === -1) return;
        if (r.mealType && ['breakfast', 'lunch', 'dinner'].includes(r.mealType)) {
          initData[idx][r.mealType] = {
            photo: r.photoUrl || '',
            calorie: Number(r.calorie) || 0,
            id: r._id
          };
        }
      });
      return initData;
    } catch (err) {
      console.error('加载7天数据失败：', err);
      return []; // 兜底返回空数组
    }
  }

  /**
   * 加载单日详情数据（含总热量）
   * @param {string} date - 日期（YYYY-MM-DD）
   * @returns {Object} { list, total }
   */
  async loadDayDetailData(date) {
    try {
      if (!ValidateUtil.validateDate(date)) return { list: [], total: 0 };
      const records = await dietDb.query(
        { date },
        { orderBy: { field: 'time', direction: 'asc' } }
      );
      const totalCalorie = records.reduce((sum, item) => sum + (Number(item.calorie) || 0), 0);
      return { list: records, total: totalCalorie };
    } catch (err) {
      console.error('加载单日详情数据失败：', err);
      return { list: [], total: 0 }; // 兜底返回空数据
    }
  }

  /**
   * 保存记录（新增/编辑）
   * @param {Object} formData - 表单数据
   * @param {boolean} isEdit - 是否编辑（默认false）
   * @param {string} recordId - 记录ID（编辑时必填）
   * @returns {boolean} 保存是否成功
   */
  async saveRecord(formData, isEdit = false, recordId = '') {
    // 前置校验
    if (!ValidateUtil.validateRecordForm(formData)) {
      wx.showToast({ title: '表单数据不合法', icon: 'none' });
      return false;
    }
    if (isEdit && !recordId) {  
      wx.showToast({ title: '缺少记录ID', icon: 'none' });
      return false;
    }

    try {
      // 解析时间（补充兜底逻辑）
      const date = DateUtil.extractDateFromRecordTime?.(formData.recordTime) || DateUtil.formatDate(new Date());
      const time = DateUtil.extractTimeFromRecordTime?.(formData.recordTime) || new Date().toTimeString().slice(0, 8);
      if (!date) {
        wx.showToast({ title: '时间解析失败', icon: 'none' });
        return false;
      }

      // 组装数据
      const recordData = {
        date,
        time,
        mealType: formData.mealType,
        mealTypeName: formData.mealTypeName || '',
        photoUrl: formData.photoUrl || '',
        remark: formData.remark || '',
        calorie: Number(formData.calorie) || 0
      };

      wx.showLoading({ title: '保存中...', mask: true });
      let result = false;

      // 新增/编辑记录
      if (isEdit) {
        const updateRes = await dietDb.update(recordId, recordData);
        result = updateRes.success;
      } else {
        const addRes = await dietDb.add(recordData);  // 云数据库自动添加 _openid
        result = addRes.success;
      }
      wx.hideLoading();
      wx.showToast({ title: result ? '保存成功' : '保存失败', icon: result ? 'success' : 'none' });
      return result;
    } catch (err) {
      wx.hideLoading();
      console.error('保存记录失败：', err);
      wx.showToast({ title: '保存失败', icon: 'none' });
      return false;
    }
  }

  /**
   * 删除记录
   * @param {string} id - 记录ID
   * @returns {boolean} 删除是否成功
   */
  async deleteRecord(id) {
    if (!id) {   //** */
      wx.showToast({ title: '缺少记录ID', icon: 'none' });
      return false;
    }

    try {
      wx.showLoading({ title: '删除中...', mask: true });
      // 删除记录
      const deleteRes = await dietDb.delete(id);
      wx.hideLoading();
      const success = deleteRes.success;
      wx.showToast({ title: success ? '删除成功' : '删除失败', icon: success ? 'success' : 'none' });
      return success;
    } catch (err) {
      wx.hideLoading();
      console.error('删除记录失败：', err);
      wx.showToast({ title: '删除失败', icon: 'none' });
      return false;
    }
  }
}

module.exports = new RecordService();