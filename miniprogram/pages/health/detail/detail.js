// 当日详情页：加载单日记录 + 导出当日Excel + 跳转编辑
const config = require('../../../utils/config.js');
const DateUtil = require('../../../utils/dateUtil.js');
const recordService = require('../../../service/recordService.js');
const exportService = require('../../../service/exportService.js');

Page({
  data: {
    date: '', // 当前日期（YYYY-MM-DD）
    week: '', // 星期
    recordList: [], // 当日记录列表
    totalCalorie: 0 // 当日总卡路里
  },

  onLoad(options) {
    // 获取跳转传参的日期，或使用当前日期
    const targetDate = options.date ? new Date(options.date) : new Date();
    const dateStr = DateUtil.formatDate(targetDate);
    const weekDay = ['日','一','二','三','四','五','六'][targetDate.getDay()];
    
    this.setData({ date: dateStr, week: `周${weekDay}` });
    this.loadDayDetail();
  },

  // 页面显示时调用正确的刷新函数
  onShow() {
    // 仅刷新数据，不修改date
    this.loadDayDetail();
  },

  // 加载单日详情（调用service）
  async loadDayDetail() {
    const { list, total } = await recordService.loadDayDetailData(this.data.date);
    this.setData({ recordList: list, totalCalorie: total });
  },

  // 返回上一页
  goBack() { wx.navigateBack(); },

  // 跳转：新增记录页
  goToAddRecord() {
    wx.navigateTo({ url: `${config.path.edit}?date=${this.data.date}` });
  },

  // 跳转：编辑页
  goToEdit(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `${config.path.edit}?id=${id}` });
  },

  // 导出当日记录（Excel，调用service）
  async exportDayRecord() {
      
    // 1. 前置校验：无数据时提示（安全校验list，先判断是否为数组）
    const recordList = this.data.recordList || [];
    const currentDate = this.data.date;
    console.log('recordList: ', recordList);
    console.log('currentDate: ', currentDate);
    if (recordList.length === 0) {
      wx.showToast({ title: '暂无当日记录可导出', icon: 'none' });
      return;
    }

    // 2. 调用ExportService导出当日记录（复用已有逻辑）
    wx.showLoading({ title: '导出中...', mask: true });
    try {
      const exportResult = await exportService.exportDayRecord(currentDate);
    } catch (err) {
      wx.showToast({ title: '导出失败，请重试', icon: 'none' });
      console.error(`导出${currentDate}记录失败：`, err);
    } finally {
      wx.hideLoading();
    }
  },
});