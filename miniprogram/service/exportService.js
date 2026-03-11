// service/ExportService.js
const ExcelUtil = require('../utils/excelUtil.js');
const recordService = require('./recordService.js');

class ExportService {
  async exportDayRecord(date) {
    wx.showLoading({ title: '导出中...', mask: true });
    try {
      // 1. 查询数据
      const dayData = await recordService.loadDayDetailData(date);
      const records = dayData?.list || [];
      if (records.length === 0) {
        wx.hideLoading();
        wx.showToast({ title: '暂无记录可导出', icon: 'none' });
        return false;
      }

      // 2. 生成CSV字符串（纯文本，无类型问题）
      const csvContent = ExcelUtil.generateExcel(records, `当日饮食记录-${date}`);
      if (!csvContent || typeof csvContent !== 'string') {
        wx.hideLoading();
        wx.showToast({ title: '文件生成失败', icon: 'none' });
        return false;
      }

      // 3. 写入本地临时文件（关键：指定编码为utf8）
      const fs = wx.getFileSystemManager();
      const tempFilePath = `${wx.env.USER_DATA_PATH}/当日饮食记录-${date}.xlsx`;
      // 核心修复：写入字符串+指定utf8编码，避免类型错误
      fs.writeFileSync(tempFilePath, csvContent, 'utf8');

      // 4. 保存文件到手机
      try {
        // 方式1：保存到本地文件
        const saveRes = await fs.saveFile({
          tempFilePath: tempFilePath
        });
        wx.hideLoading();
        wx.showModal({
          title: '导出成功',
          content: `文件已保存！路径：${saveRes.savedFilePath}`,
          showCancel: false
        });
        return true;
      } catch (err) {
        // 方式2：兜底保存到相册（兼容iOS/安卓）
        await wx.saveImageToPhotosAlbum({
          filePath: tempFilePath
        });
        wx.hideLoading();
        wx.showModal({
          title: '导出成功',
          content: '文件已保存到手机相册',
          showCancel: false
        });
        return true;
      }
    } catch (err) {
      wx.hideLoading();
      console.error(`[ExportService] 导出${date}失败：`, err);
      // 权限不足兜底
      if (err.errMsg.includes('auth deny')) {
        wx.showModal({
          title: '需要权限',
          content: '请允许小程序访问文件/相册权限',
          confirmText: '去授权',
          success: () => wx.openSetting()
        });
      } else {
        wx.showToast({ title: '导出失败', icon: 'none' });
      }
      return false;
    }
  }
}

module.exports = new ExportService();