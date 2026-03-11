// 封装日历核心业务（生成年月日历、记录圆点、导出记录、处理excel下载）
// 业务逻辑层（核心业务封装，与页面解耦)
const {dietDb} = require('../model/dbModel.js');
const DateUtil = require('../utils/dateUtil.js');
const ValidateUtil = require('../utils/validateUtil.js');

class CalendarService {
  // 生成指定年月的日历数据
  generateCalendarData(year, month) {
    return DateUtil.getMonthDays(year, month);
  }

  // 标记有记录的日期（小圆点）
  async markRecordDot(year, month, calendarData) {
    // 兜底1：calendarData为空时直接返回
    if (!calendarData || !Array.isArray(calendarData)) {
      console.warn('日历基础数据为空');
      return [];
    }

    const openid = getApp().globalData.openid;
    if (!ValidateUtil.validateOpenid(openid)) return calendarData;

    try {
      // 构造当月日期范围
      const monthStr = String(month).padStart(2, '0');
      const firstDate = `${year}-${monthStr}-01`;
      const lastDate = DateUtil.formatDate(new Date(year, month, 0));

      // 查询当月所有有记录的日期
      const records = await dietDb.query({ date: dietDb.command.gte(firstDate).and(dietDb.command.lte(lastDate)) }, { orderBy: { field: 'date', direction: 'asc' } } );

      // 兜底2：安全打印：先判断是否为Set
      const dateArray = recordDateSet instanceof Set ? Array.from(recordDateSet) : [];
      console.log('当月有记录的日期：', dateArray);

      // 提取日期集合 + 标记有记录的日期
      const recordDateSet = new Set(records.map(item => item.date));
      return calendarData.map(item => ({
        ...item,
        hasRecord: recordDateSet.has(item?.date || '')  
      }));
    } catch (err) {
      console.error('标记记录日期失败：', err);
      return calendarData;
    }
  }

  // 导出当月记录（调用云函数）
  async exportMonthRecord(year, month) {
    if (!year || !month) {
      wx.showToast({ title: '年月参数错误', icon: 'none' });
      return false;
    }
    wx.showLoading({ title: '正在生成Excel...', mask: true });
    try {
      // 调用云函数导出
      const res = await wx.cloud.callFunction({
        name: 'exportMonthExcel',
        data: { year, month }
      });
      console.log('云函数返回结果:', res);
      if (!res.result || !res.result.success) {
        throw new Error(res.result?.message || '云函数调用失败');
      }
      return res.result;
    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: `导出失败: ${err.message}`, icon: 'none', duration: 3000 });
      return false;
    } finally {
      wx.hideLoading();
    }
  }

  // 处理Excel下载（分真机/开发者工具）
  async handleExcelDownload(fileUrl, year, month) {
    const monthStr = String(month).padStart(2, '0');
    try {
      // 方案1: 在开发者工具中，直接复制链接到浏览器下载
      // #ifdef DEVTOOL
      await wx.setClipboardData({ data: fileUrl });
      wx.showModal({
        title: '开发者模式',
        content: '文件链接已复制，请在浏览器中打开下载。',
        showCancel: false
      });
      // #endif

      // 方案2: 在真机上，正常下载并打开
      // #ifndef DEVTOOL
      const downloadRes = await wx.downloadFile({
        url: fileUrl,
        filePath: `${wx.env.USER_DATA_PATH}/饮食记录_${year}年${monthStr}月.xlsx`
      });

      if (downloadRes.statusCode !== 200) {
        throw new Error(`文件下载失败，状态码: ${downloadRes.statusCode}`);
      }

      await wx.openDocument({
        filePath: downloadRes.filePath,
        showMenu: true,
        success: () => wx.showToast({ title: '导出成功', icon: 'success' }),
        fail: (err) => {
          throw new Error(`打开文件失败: ${err.message}`);
        }
      });
      // #endif
      return true;
    } catch (err) {
      wx.showToast({ title: `导出失败: ${err.message}`, icon: 'none', duration: 3000 });
      return false;
    }
  }
}

module.exports = new CalendarService();