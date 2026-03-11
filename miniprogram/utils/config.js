// 常量配置：餐型映射、页面路径等，修改时只需改这里

module.exports = {
  // 餐型常量
  mealType: {
    breakfast: { key: 'breakfast', name: '早餐', icon: '🍳' },
    lunch: { key: 'lunch', name: '午餐', icon: '🍜' },
    afternoon: { key: 'afternoon', name: '下午茶', icon: '🍵' },
    dinner: { key: 'dinner', name: '晚餐', icon: '🍚' }
  },

  // 路由路径
  path: {
    diet: '/pages/health/diet/diet',
    calendar: '/pages/health/calendar/calendar',
    detail: '/pages/health/detail/detail',
    edit: '/pages/health/edit/edit',
    about: '/pages/about/about',
    aboutDetail: '/pages/aboutDetail/aboutDetail' 
  },

  // 云存储路径
  cloudPath: {
    photos: 'meal-photos/', // 照片存储路径
    exports: 'exports/'     // 导出文件路径
  },   
  
  // 接口配置（预留AI识别）
  api: {
    baiduAi: {
      tokenUrl: 'https://aip.baidubce.com/oauth/2.0/token',
      recognizeUrl: 'https://aip.baidubce.com/rest/2.0/image-classify/v2/ingredient'
    }
  }
};