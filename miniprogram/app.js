App({
  onLaunch() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上基础库')
    } else {
      wx.cloud.init({
        env: '你的环境ID',
        traceUser: true
      })
    }
  }
})