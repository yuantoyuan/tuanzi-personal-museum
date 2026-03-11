const config = require('../../../utils/config.js');
const calendarService = require('../../../service/calendarService.js');

Page({
  data: {
    year: 0,
    month: 0,
    weekList: ['日', '一', '二', '三', '四', '五', '六'],
    calendarData: [],
    isRefreshing: false // 新增：防抖标记
  },

  onLoad() {
    const now = new Date();
    this.setData({
      year: now.getFullYear(),
      month: now.getMonth() + 1
    });
    this.refreshCalendar();
  },

  // 刷新日历（纯交互层，仅调用业务层） 
  async refreshCalendar() {
    // 防抖：避免重复请求
    if (this.data.isRefreshing) return;
    this.setData({ isRefreshing: true });
    wx.showLoading({ title: '加载日历中...', mask: true });

    const { year, month } = this.data;
    try {
      // 1. 调用业务层生成日历数据（包含isCurrent/isToday字段）
      let calendarData = calendarService.generateCalendarData(year, month);
      // 2. 调用业务层标记有记录的日期
      calendarData = await calendarService.markRecordDot(year, month, calendarData);
      // 3. 仅做页面渲染，无任何业务逻辑
      this.setData({ calendarData });
    } catch (err) {
      console.error('日历加载失败：', err);
      wx.showToast({ title: '日历加载失败', icon: 'none' });
    } finally {
      this.setData({ isRefreshing: false });
      wx.hideLoading();
    }
  },

  // 上月
  prevMonth() {
    let { year, month } = this.data;
    month--;
    if (month < 1) {
      month = 12; year--;
    }
    this.setData({ year, month });
    this.refreshCalendar();
  },

  // 下月
  nextMonth() {
    let { year, month } = this.data;
    month++;
    if (month > 12) {
      month = 1; year++;
    }
    this.setData({ year, month });
    this.refreshCalendar();
  },

  // 点击日期 → 跳当日详情
  tapDay(e) {
    const date = e.currentTarget.dataset.date;
    wx.navigateTo({
      url: `${config.path.detail}?date=${date}`
    });
  },

  // 导出Excel（最终版，调用业务层/service）
  async exportExcel() {
    const { year, month } = this.data;
    // 1. 调用业务层导出逻辑
    const exportResult = await calendarService.exportMonthRecord(year, month);
    if (!exportResult || !exportResult.fileUrl) return;

    // 2. 处理文件下载
    await calendarService.handleExcelDownload(exportResult.fileUrl, year, month);
  },
});