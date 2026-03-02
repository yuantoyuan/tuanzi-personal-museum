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

    db.collection('user_projects')
      .doc(itemId)
      .get({
        success: (res) => {
          console.log('项目详情数据：', res.data);
          this.setData({
            item: res.data
          });
        },
        fail: (err) => {
          wx.showToast({ title: '加载失败', icon: 'none' });
          console.error('项目详情加载失败：', err);
        }
      });
  },

  goToSource() {
    if (this.data.item.github_url) {
      wx.setClipboardData({
        data: this.data.item.github_url,
        success: () => {
          wx.showToast({ title: '源码地址已复制', icon: 'success' });
        }
      });
    } else {
      wx.showToast({ title: '暂无源码地址', icon: 'none' });
    }
  }
});