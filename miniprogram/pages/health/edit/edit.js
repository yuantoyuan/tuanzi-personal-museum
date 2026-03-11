// 页面层：新增/编辑记录页核心逻辑：照片上传、表单处理、云端备份.
//（仅保留 UI 交互，调用 service 完成业务）

const config = require('../../../utils/config.js');
const DateUtil = require('../../../utils/dateUtil.js');
const recordService = require('../../../service/recordService.js');
const storageModel = require('../../../model/storageModel.js');
const { dietDb } = require('../../../model/dbModel.js'); 

Page({
  data: {
    isEdit: false,       // 是否为编辑模式
    recordId: '',        // 编辑模式下的记录ID
    mealType: 'lunch',   // 默认选中午餐
    photoUrl: '',        // 照片云存储地址
    recordTime: '',      // 记录时间（YYYY-MM-DD HH:mm）
    remark: '',          // 备注内容
    autoCalorie: 0,      // 自动识别卡路里（预留AI接口）
    calorie: 0           // 手动修改的卡路里
  },

  /**
   * 生命周期函数--监听页面加载（页面加载：初始化时间/回显编辑数据）
   */
  onLoad(options) {
    // 1. 优先使用传入的 date 参数（如 2026-03-02），无传参才用当前日期
    const targetDate = options.date ? new Date(options.date) : new Date();
    const targetDateStr = DateUtil.formatDate(targetDate);
    // 2. 拼接时间（日期用传入的，时间用当前）
    const now = new Date();
    const timePart = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const recordTimeStr = `${targetDateStr} ${timePart}`;

    this.setData({
      recordTime: recordTimeStr,
      isEdit: !!options.id, // 编辑模式
      recordId: options.id || ''
    });

    // 3.编辑模式：回显已有数据
    if (options.id) {
      this.loadRecordDetail(options.id);
    }
    // 4. 新增模式：如果传了date参数（从详情页跳转），替换日期
    if (options.date && !options.id) {
      const [_, time] = this.data.recordTime.split(' ');
      this.setData({ recordTime: `${options.date} ${time}` });
    }
  },

  /**
   * 加载编辑记录详情
   * @param {string} id - 记录ID
   */
  async loadRecordDetail(id) {
    if (!id) return;
    try {
      wx.showLoading({ title: '加载中...', mask: true });
      const record = await dietDb.getById(id);    //加载记录
      if (!record) {
        wx.showToast({ title: '记录不存在', icon: 'none' });
        wx.navigateBack();
        return;
      }
      // 回显数据
      this.setData({
        mealType: record.mealType || 'lunch',
        photoUrl: record.photoUrl || '',
        recordTime: `${record.date} ${record.time || '00:00'}`,
        remark: record.remark || '',
        calorie: record.calorie || 0
      });
    } catch (err) {
      console.error('加载记录详情失败：', err);
      wx.showToast({ title: '加载失败，请重试', icon: 'none' });
      wx.navigateBack();
    } finally {
      wx.hideLoading();
    }
  },

  /**
   * 选择餐型（早餐/午餐/下午茶/晚餐）
   * @param {Object} e - 事件对象
   */
  selectMealType(e) {
    const { type } = e.currentTarget?.dataset || {};
    if (type) {
      this.setData({ mealType: type });
    }
  },

  /**
   * 选择照片（拍照/从相册）+ 上传到云存储
   */
  async chooseImage() {
    try {
      const res = await wx.chooseImage({
        count: 1,    // 仅选1张
        sizeType: ['compressed'],    // 压缩照片（节省空间）
        sourceType: ['album', 'camera']     // 相册/拍照
      });
      if (res.tempFilePaths.length === 0) return;
      const fileID = await storageModel.uploadFile(res.tempFilePaths[0]);
      if (fileID) {
        this.setData({ photoUrl: fileID });
      } else {
        wx.showToast({ title: '照片上传失败', icon: 'none' });
      }
    } catch (err) {
      console.error('选择照片失败：', err);
      wx.showToast({ title: '选择照片失败', icon: 'none' });
    }
  },

  /**
   * 选择时间（替换不兼容的 showDateTimePicker）
   */
  chooseTime() {
    // 第一步：选择日期
    wx.showDatePicker({
      value: this.data.recordTime.split(' ')[0], // 提取日期部分
      success: (dateRes) => {
        // 第二步：选择时间
        wx.showTimePicker({
          value: this.data.recordTime.split(' ')[1] || '12:00', // 提取时间部分
          success: (timeRes) => {
            // 拼接日期+时间
            const recordTime = `${dateRes.date} ${timeRes.time}`;
            this.setData({ recordTime });
          },
          fail: () => {
            wx.showToast({ title: '选择时间失败', icon: 'none' });
          }
        });
      },
      fail: () => {
        wx.showToast({ title: '选择日期失败', icon: 'none' });
      }
    });
  },

  /**
   * 输入备注
   * @param {Object} e - 事件对象
   */
  inputRemark(e) {
    this.setData({ remark: e.detail.value || '' });
  },

  /**
   * 输入卡路里
   * @param {Object} e - 事件对象
   */
  inputCalorie(e) {
    // 仅允许数字输入
    const value = e.detail.value.replace(/\D/g, '');
    this.setData({ calorie: value || 0 });
  },

  /**
   * 保存记录（核心：云端备份，调用service）
   */
  async saveRecord() {
    // 基础校验
    if (!this.data.mealType) {
      wx.showToast({ title: '请选择餐型', icon: 'none' });
      return;
    }
    if (Number(this.data.calorie) < 0) {
      wx.showToast({ title: '卡路里不能为负数', icon: 'none' });
      return;
    }

    // 组装表单数据
    const formData = {
      mealType: this.data.mealType,
      mealTypeName: config.mealType?.[this.data.mealType]?.name || '',
      recordTime: this.data.recordTime,
      photoUrl: this.data.photoUrl,
      remark: this.data.remark,
      calorie: this.data.calorie
    };

    // 调用service层保存（解耦数据库操作）
    const result = await recordService.saveRecord(
      formData,
      this.data.isEdit,
      this.data.recordId
    );

    // 保存成功则返回上一页
    if (result) {
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }
  },

  /**
   * 删除记录（仅编辑模式）
   */
  async deleteRecord() {
    if (!this.data.isEdit || !this.data.recordId) return;

    const res = await wx.showModal({
      title: '确认删除',
      content: '删除后无法恢复，确定吗？',
      confirmColor: '#ff4d4f'
    });

    if (res.confirm) {
      const result = await recordService.deleteRecord(this.data.recordId);
      if (result) {
        wx.navigateBack();
      }
    }
  },

  /**
   * 返回上一页
   */
  goBack() {
    wx.navigateBack();
  }
});