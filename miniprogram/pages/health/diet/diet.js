// 页面层：首页加载初始化：今日+7天数据
//（仅保留 UI 交互，调用 service 完成业务）
const app = getApp();
const config = require('../../../utils/config.js');
const DateUtil = require('../../../utils/dateUtil.js');
const dietService = require('../../../service/dietService.js');

Page({
  data: {
    todayDate: '',
    todayData: { breakfast: null, lunch: null, dinner: null },
    sevenDaysData: [],
    isLoading: false // 加载状态
  },

  // 首次加载初始化+加载数据
  onLoad() {
    this.initTodayDate();
    this.loadAllData();
  },

  // 页面显示时刷新数据
  onShow() {
    // 防抖：避免重复加载
    if (!this.data.isLoading) {
      this.loadAllData();  // 每次页面显示（包括从详情页返回），重新加载所有数据
    }
  },

  // 初始化今日日期
  initTodayDate() {
    const todayDate = DateUtil.formatDate(new Date());
    this.setData({ todayDate });
  },

  // 加载所有数据（今日+7天）
  async loadAllData() {
    const openid = app.globalData.openid;
    if (!openid) {   // 校验openid，避免查询失败
      wx.showToast({ title: '用户未登录', icon: 'none' });
      return;
    }

    this.setData({ isLoading: true });
    wx.showLoading({ title: '加载中...', mask: true });

    // 并行调用业务层方法，加载'今日数据+7天数据'，提升性能
    try {
      const [todayData, sevenDaysData] = await Promise.all([
        dietService.getTodayData(openid, this.data.todayDate),
        dietService.getSevenDaysData(openid) // 传入openid
      ]);
      this.setData({ todayData, sevenDaysData });
    } catch (err) {
      console.error('数据加载失败：', err);
      wx.showToast({ title: '数据加载失败', icon: 'none' });
    } finally {
      this.setData({ isLoading: false });
      wx.hideLoading();
    }
  },

  // 跳转日历页
  goToCalendar() {
    wx.navigateTo({ url: config.path.calendar });
  },

  // 跳转编辑页
  goToEdit() {
    wx.navigateTo({ url: config.path.edit,events: {
      refreshData: () => {
        this.loadAllData(); // 编辑页返回后强制刷新
      }
    } });
  },

  // 跳转今日详情页
  goToTodayDetail() {
    wx.navigateTo({
      url: `${config.path.detail}?date=${this.data.todayDate}`
    });
  },

  // 跳转指定日期详情页
  goToDetail(e) {
    const { date } = e.currentTarget.dataset;
    if (!date) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      return;
    }
    wx.navigateTo({
      url: `${config.path.detail}?date=${date}`
    });
  }
});