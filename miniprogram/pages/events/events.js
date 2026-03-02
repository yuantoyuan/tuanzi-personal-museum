const db = wx.cloud.database();

Page({
  data: {
    eventList: []
  },

  onLoad() {
    this.fetchEvents();
  },

  fetchEvents() {
    db.collection('user_events')
      .orderBy('event_date', 'desc')
      .get({
        success: (res) => {
          const eventList = res.data.map(item => {
            const date = new Date(item.event_date);
            const timeStr = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
            return { ...item, date: timeStr };
          });
          this.setData({
            eventList: eventList
          });
        },
        fail: (err) => {
          console.error('获取活动失败：', err);
        }
      });
  },

  goToDetail(e) {
    const item = e.currentTarget.dataset.item;
    if (!item || !item._id) {
      wx.showToast({ title: '数据异常', icon: 'none' });
      return;
    }
    wx.navigateTo({
      url: `/pages/eventDetail/eventDetail?id=${item._id}`
    });
  }
});