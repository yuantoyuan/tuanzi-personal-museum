const config = require("../../utils/config.js");

// 健康/运动列表页：仅处理页面跳转，无业务逻辑
Page({
  // 返回上一页（首页）
  goBack() {
    wx.navigateBack();
  },

  // 跳转到饮食首页（核心）
  goToDiet() {
    wx.navigateTo({
      url: config.path.diet // 用常量，无需手写路径
    });
  },

  // 运动管理提示（预留）
  showTips() {
    wx.showToast({
      title: '功能即将上线',
      icon: 'none'
    });
  },

  // 跳转到关于作者页（原有）
  goToAboutAuthor() {
    wx.navigateTo({
      url: config.path.aboutDetail 
    });
  }
});