const db = wx.cloud.database();
Page({
  data:{item:{}},
  onLoad(o){
    db.collection('user_events').doc(o.id).get({
      success:res=>this.setData({item:res.data})
    })
  },
  formatDate(t){
    if(!t)return'';const d=new Date(t);
    return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
  }
});