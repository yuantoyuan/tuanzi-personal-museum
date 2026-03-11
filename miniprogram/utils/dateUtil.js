// 日期工具类：封装所有日期相关逻辑，复用性高

class DateUtil {
  // 格式化日期为 YYYY-MM-DD（无论入参是什么都不报错）
  static formatDate(date) {
    // 1. 兜底：如果入参为空/无效，直接用当前日期
    let targetDate;
    if (!date) {
      targetDate = new Date();
    } 
    // 2. 如果是 Date 对象，直接用
    else if (date instanceof Date) {
      targetDate = date;
    } 
    // 3. 如果是字符串/数字，尝试转为 Date 对象
    else {
      targetDate = new Date(date);
      // 4. 转失败则用当前日期
      if (isNaN(targetDate.getTime())) {
        targetDate = new Date();
      }
    }
    // 5. 安全格式化
    const year = targetDate.getFullYear();
    const month = String(targetDate.getMonth() + 1).padStart(2, '0');
    const day = String(targetDate.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // 从 recordTime（YYYY-MM-DD HH:mm）提取日期
  static extractDateFromRecordTime(recordTime) {
    if (!recordTime || typeof recordTime !== 'string') {
      return this.formatDate(new Date()); // 兜底：返回当前日期
    }
    const [datePart] = recordTime.split(' ');
    return this.formatDate(datePart); // 现在 formatDate 能处理任意入参
  }

  // 从 recordTime 提取时间
  static extractTimeFromRecordTime(recordTime) {
    if (!recordTime || typeof recordTime !== 'string') {
      return '00:00';
    }
    const [_, timePart] = recordTime.split(' ');
    return timePart || '00:00';
  }

  // 生成最近7天日期（格式：YYYY-MM-DD）
  static getLast7Days(n = 7) {
    const result = [];
    for (let i = 0; i < n; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const date = DateUtil.formatDate(d); // 复用工具类格式化
      const [year, month, day] = date.split('-');
      result.push({
        date: date,
        label: `${month}月${day}日`
      });
    }
    return result;
  }

  // 生成指定月份的日历数据（日历页核心）
  static getMonthDays(year, month) {
    const result = [];
    const targetYear = Number(year);
    const targetMonth = Number(month);
    const today = new Date();
    const todayDateStr = DateUtil.formatDate(today); // 今日日期 YYYY-MM-DD

    // 当月第一天/最后一天
    const firstDay = new Date(targetYear, targetMonth - 1, 1);
    const lastDay = new Date(targetYear, targetMonth, 0);
    const firstDayWeek = firstDay.getDay();

    // 补上月剩余天数
    const prevMonthLastDay = new Date(targetYear, targetMonth - 1, 0);
    const prevMonthDayCount = prevMonthLastDay.getDate();
    for (let i = firstDayWeek - 1; i >= 0; i--) {
      const date = new Date(targetYear, targetMonth - 1, -i);
      const dateStr = DateUtil.formatDate(date);
      result.push({
        day: prevMonthDayCount - i,
        date: dateStr,
        isCurrent: false, // 非当月
        isToday: dateStr === todayDateStr, // 是否是今日
        hasRecord: false
      });
    }

    // 当月天数（核心：补充isCurrent/isToday）
    const monthDayCount = lastDay.getDate();
    for (let i = 1; i <= monthDayCount; i++) {
      const date = new Date(targetYear, targetMonth - 1, i);
      const dateStr = DateUtil.formatDate(date);
      result.push({
        day: i,
        date: dateStr,
        isCurrent: true, // 当月
        isToday: dateStr === todayDateStr, // 是否是今日
        hasRecord: false
      });
    }

    // 补下月天数
    const nextMonthDayCount = 42 - result.length;
    for (let i = 1; i <= nextMonthDayCount; i++) {
      const date = new Date(targetYear, targetMonth, i);
      const dateStr = DateUtil.formatDate(date);
      result.push({
        day: i,
        date: dateStr,
        isCurrent: false, // 非当月
        isToday: dateStr === todayDateStr, // 是否是今日
        hasRecord: false
      });
    }
    return result;
  }

  // 获取年月格式化字符串
  static formatYearMonth(year, month) {
    return `${year}-${String(month).padStart(2, '0')}`;
  }  

  // 获取本周起止日期
  static getWeekRange() {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    const weekEnd = new Date(now);
    weekEnd.setDate(now.getDate() + (6 - now.getDay()));
    return {
      start: this.formatDate(weekStart),
      end: this.formatDate(weekEnd)
    };
  }
}

module.exports = DateUtil;
