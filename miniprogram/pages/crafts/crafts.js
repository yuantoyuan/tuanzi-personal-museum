const db = wx.cloud.database();
Page({
  data:{craftList:[]},
  onLoad(){this.fetchCrafts()},
  fetchCrafts(){
    db.collection('user_crafts').orderBy('create_time','desc').get({
      success:res=>this.setData({craftList:res.data})
    })
  },
  formatDate(t){
    if(!t)return'';const d=new Date(t);
    return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
  },
  goToDetail(e){
    const i=e.currentTarget.dataset.item;
    wx.navigateTo({url:`/pages/craftDetail/craftDetail?id=${i._id}`})
  }
});