// utils/excelUtil.js
class ExcelUtil {
  static generateExcel(data, sheetName = '当日饮食记录') {
    if (!Array.isArray(data) || data.length === 0) return null;

    // 1. 构建CSV内容（纯字符串，无二进制兼容问题）
    const header = ['日期', '时间', '餐型', '餐型名称', '卡路里', '备注'];
    const rows = [
      header.join(','), // 表头
      ...data.map(item => [
        item.date || '',
        item.time || '',
        item.mealType || '',
        item.mealTypeName || '',
        item.calorie || 0,
        item.remark || ''
      ].join(',')) // 数据行
    ];
    // 转为带BOM的UTF-8字符串（解决中文乱码）
    const csvContent = '\ufeff' + rows.join('\n');
    
    return csvContent; // 返回纯字符串，而非二进制
  }
}

module.exports = ExcelUtil;