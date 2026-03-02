Page({
  goToPage(e) {
    wx.navigateTo({ url: e.currentTarget.dataset.path });
  }
});