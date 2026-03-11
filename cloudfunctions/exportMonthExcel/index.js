const cloud = require('wx-server-sdk');
const XLSX = require('xlsx');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  console.log('【极简版云函数启动】收到参数：', event);
  try {
    const { year, month } = event;
    const openid = cloud.getWXContext().OPENID;

    if (!year || !month || !openid) {
      return { success: false, message: '参数缺失或用户未登录' };
    }

    // 1. 构造日期范围（修复月份索引）
    const monthStr = String(month).padStart(2, '0');
    const startDate = `${year}-${monthStr}-01`;
    const endDate = `${year}-${monthStr}-${new Date(year, month - 1, 0).getDate()}`;

    // 2. 查询数据库记录
    const res = await db.collection('dietRecord')
      .where({
        _openid: openid,
        date: db.command.gte(startDate).and(db.command.lte(endDate))
      })
      .orderBy('date', 'asc')
      .orderBy('time', 'asc')
      .get();

    const records = res.data;
    if (records.length === 0) {
      return { success: false, message: '本月暂无饮食记录可导出' };
    }

    // 3. 提取所有cloud://链接，批量转换（先转换，再构造Excel）
    const cloudUrls = [];
    records.forEach(r => {
      if (r.photoUrl && r.photoUrl.startsWith('cloud://')) {
        cloudUrls.push(r.photoUrl);
      }
    });

    // 批量获取临时URL（核心：await必须在forEach外）
    const urlMap = {};
    if (cloudUrls.length > 0) {
      try {
        const tempRes = await cloud.getTempFileURL({ fileList: cloudUrls });
        tempRes.fileList.forEach(item => {
          // 用原cloud://链接作为key，临时HTTPS链接作为value
          urlMap[item.fileID] = item.tempFileURL || item.fileID;
          console.log(`转换成功：${item.fileID} → ${item.tempFileURL}`);
        });
      } catch (e) {
        console.error('批量转换URL失败：', e);
      }
    }

    // 4. 构造Excel数据（替换URL）
    const excelData = [['日期', '时间', '餐型', '卡路里(kcal)', '备注', '图片URL']];
    records.forEach(r => {
      let photoUrl = r.photoUrl || '';
      // 替换为可访问的HTTPS链接
      if (photoUrl.startsWith('cloud://') && urlMap[photoUrl]) {
        photoUrl = urlMap[photoUrl]; // 这里会替换成HTTPS链接
      }
      excelData.push([
        r.date || '',
        r.time || '',
        r.mealTypeName || '',
        r.calorie || 0,
        r.remark || '',
        photoUrl
      ]);
    });

    // 5. 生成Excel文件
    const ws = XLSX.utils.aoa_to_sheet(excelData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `${year}年${month}月饮食记录`);
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    // 6. 上传到云存储
    const fileName = `diet_${year}${month}_${openid}_${Date.now()}.xlsx`;
    const uploadRes = await cloud.uploadFile({
      cloudPath: `diet_export/${fileName}`,
      fileContent: buffer
    });

    // 7. 获取Excel文件的临时下载链接
    const urlRes = await cloud.getTempFileURL({ fileList: [uploadRes.fileID] });

    return {
      success: true,
      fileUrl: urlRes.fileList[0].tempFileURL,
      message: `导出成功（共${records.length}条记录）`
    };

  } catch (e) {
    console.error('【极简版云函数崩溃】', e);
    return { success: false, message: `导出失败: ${e.message}` };
  }
};