// 云存储操作（上传下载封装）;数据层（仅数据读写，无业务逻辑）

const fs = wx.getFileSystemManager();
const config = require('../utils/config.js');

class StorageModel {
  // 上传文件
  async uploadFile(tempFilePath, cloudPath = '') {
    if (!tempFilePath) return null;
    try {
      wx.showLoading({ title: '上传中...' });
      // 生成唯一文件名（避免重复）
      const fileName = `${cloudPath || config.cloudPath.photos}${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`;
      const res = await wx.cloud.uploadFile({
        cloudPath: fileName,
        filePath: tempFilePath   // 直接传临时路径字符串
      });
      wx.hideLoading();
      return res.fileID;
    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: '上传失败', icon: 'none' });
      console.error('上传文件失败：', err);
      return null;
    }
  }

  // 下载文件
  async downloadFile(fileID) {
    if (!fileID) return null;
    try {
      const res = await wx.cloud.downloadFile({ fileID });
      // 校验下载结果
      if (!res || !res.tempFilePath) {
        console.error('下载失败：无临时文件路径', res);
        return null;
      }
      return res.tempFilePath;
    } catch (err) {
      console.error('下载文件失败：', err);
      return null;
    }
  }

  // 保存文件到本地
  async saveFile(tempFilePath) {
    if (!tempFilePath) return false;
    try {
      await wx.saveFile({ tempFilePath });
      return true;
    } catch (err) {
      console.error('保存文件失败：', err);
      return false;
    }
  }
}

module.exports = new StorageModel();