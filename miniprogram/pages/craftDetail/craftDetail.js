const db = wx.cloud.database();

Page({
  data: {
    item: {}
  },

  onLoad(options) {
    const itemId = options.id;
    if (!itemId) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      wx.navigateBack();
      return;
    }

    db.collection('user_crafts')
      .doc(itemId)
      .get({
        success: (res) => {
          console.log('手作详情数据：', res.data);
          this.setData({
            item: res.data
          });
        },
        fail: (err) => {
          wx.showToast({ title: '加载失败', icon: 'none' });
          console.error('手作详情加载失败：', err);
        }
      });
  }
});