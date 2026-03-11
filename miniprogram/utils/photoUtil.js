// utils/photoUtil.js
class PhotoUtil {
  // 预览照片
  static previewImage(url) {
    wx.previewImage({
      current: url,
      urls: [url]
    });
  }

  // 删除云存储照片
  static deletePhoto(fileID) {
    return new Promise((resolve, reject) => {
      wx.cloud.deleteFile({
        fileList: [fileID],
        success: res => resolve(res),
        fail: err => reject(err)
      });
    });
  }
}

module.exports = PhotoUtil;