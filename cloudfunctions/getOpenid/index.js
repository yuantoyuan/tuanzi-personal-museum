// 云函数入口文件
const cloud = require('wx-server-sdk');

// 初始化云开发（自动适配当前环境）
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

// 云函数入口函数
exports.main = async (event, context) => {
  // 获取微信上下文（包含OpenID）
  const wxContext = cloud.getWXContext();
  return {
    openid: wxContext.OPENID,
    appid: wxContext.APPID,
    unionid: wxContext.UNIONID
  };
};