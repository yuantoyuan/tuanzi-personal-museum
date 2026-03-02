const db = wx.cloud.database();

Page({
  data: {
    projectList: []
  },

  onLoad() {
    this.fetchProjects();
  },

  fetchProjects() {
    db.collection('user_projects')
      .orderBy('create_time', 'desc')
      .get({
        success: (res) => {
          const projectList = res.data.map(item => {
            // 格式化时间：只显示 MM-DD
            const date = new Date(item.create_time);
            const month = (date.getMonth() + 1).toString().padStart(2, '0');
            const day = date.getDate().toString().padStart(2, '0');
            const timeStr = `${month}-${day}`;

            return {
              ...item,
              date: timeStr // 把格式化后的时间存到 date 字段
            };
          });
          this.setData({
            projectList: projectList
          });
        },
        fail: (err) => {
          console.error('获取项目失败：', err);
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
      url: `/pages/projectDetail/projectDetail?id=${item._id}`
    });
  }
});