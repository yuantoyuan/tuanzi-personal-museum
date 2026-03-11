// 数据校验工具

class ValidateUtil {
  // 校验openid是否有效
  static validateOpenid(openid) {
    if (!openid) {
      wx.showToast({ title: '用户未登录', icon: 'none' });
      console.warn('openid为空，无法加载数据');
      return false;
    }
    return true;
  }

  // 校验记录表单
  static validateRecordForm(formData) {
    if (!formData.mealType) {
      wx.showToast({ title: '请选择餐型', icon: 'none' });
      return false;
    }
    if (formData.calorie && isNaN(Number(formData.calorie))) {
      wx.showToast({ title: '卡路里请输入数字', icon: 'none' });
      return false;
    }
    return true;
  }

  // 校验日期格式
  static validateDate(dateStr) {
    const reg = /^\d{4}-\d{2}-\d{2}$/;
    if (!reg.test(dateStr)) {
      wx.showToast({ title: '日期格式错误', icon: 'none' });
      return false;
    }
    return true;
  }
}

module.exports = ValidateUtil;