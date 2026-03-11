App({
  globalData: {
    openid: ''
  },

  onLaunch() {
    // 初始化云开发（替换为你的云环境ID）
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        env: 'your env', // 替换自己的云环境ID
        traceUser: true, // 跟踪用户行为
      });
    }

    // 获取用户OpenID（全局存储，用于数据隔离）
    wx.cloud.callFunction({
      name: 'getOpenid', // 这里改成你实际的云函数名
      data: {},
      success: res => {
        if (res.result && res.result.userInfo  && res.result.userInfo.openId) {
          this.globalData.openid = res.result.userInfo.openId;
          console.log('获取 openid 成功：', this.globalData.openid);
        } else {
          console.error('云函数返回的 openid 为空：', res);
        }
      },
      fail: err => {
        console.error('调用 getOpenid 云函数失败：', err);
      }
    });
  },
});