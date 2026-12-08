/* Model metres. Origin: podium centre at ground; +Z west, +X south, Y up. All dimensions are interpretive. */
window.PAGODA_PLAN={version:'1.1.0',seed:20261106,name:'晋祠水镜台',width:17,depth:17.5,height:14.1,baseY:1.4,columnBase:1.68,columnTop:6.05,
 evidence:'依据公开建筑介绍与实物照片建立的解释性装配模型。西侧卷棚戏台、东侧重檐后台；全部尺寸、隐蔽梁架及雕花简化均为建模推定，非测绘或施工模型。',
 levels:[{id:0,name:'台基',y:.7},{id:1,name:'柱网 · 围护',y:3.5},{id:2,name:'梁架 · 雕饰',y:6.5},{id:3,name:'三组屋面',y:10}],
 categories:{base:{name:'台基 · 石栏',color:'#aba99e'},columns:{name:'内外柱网',color:'#873c32'},beams:{name:'梁枋 · 抬梁',color:'#75543d'},brackets:{name:'斗栱 · 雀替',color:'#aa8660'},walls:{name:'后台 · 门窗',color:'#ba9d69'},rafters:{name:'檩椽 · 望板',color:'#a88b63'},roof:{name:'瓦作 · 脊饰',color:'#586468'},ornament:{name:'垂莲 · 飞罩',color:'#7c9a98'},stage:{name:'台板 · 帷幕',color:'#4a6b63'},plaques:{name:'东西匾额',color:'#bba574'}},
 roofs:[{id:'stage',name:'西前台卷棚',type:'juanpeng',cx:0,cz:4.5,halfWidth:8.5,halfDepth:4.2,eaveY:7.2,ridgeY:9.4,gableHalfWidth:6.2,breakDepth:2.2,breakY:7.95,cornerLift:.6},{id:'back-lower',name:'东后台下檐',type:'skirt',cx:0,cz:-4.2,halfWidth:8.5,halfDepth:4.6,eaveY:7.0,innerHalfWidth:5,innerHalfDepth:2.2,innerY:8.2,cornerLift:.6},{id:'back-upper',name:'东后台上檐',type:'xieshan',cx:0,cz:-4.2,halfWidth:6.5,halfDepth:3.7,eaveY:10,ridgeY:12.3,gableHalfWidth:4.2,breakDepth:1.65,breakY:10.9,cornerLift:.5}],
 sources:['https://culture.people.com.cn/n1/2020/0718/c1013-31788263.html','https://shilun.xafa.edu.cn/info/1036/6788.htm'],
 visualContract:{seed:20261106,units:'m',front:'+Z=west',identity:['西卷棚无正脊','东重檐歇山','三面开敞戏台','圆窗与双匾','垂莲柱和飞罩'],scope:'解释性构造；无逐件测绘、真实卯口、力学或施工约束'},
 structure:{stageX:[-6.4,-2.7,2.7,6.4],stageZ:[1.1,3.1,5.1,7.1],backX:[-6.4,-2.7,2.7,6.4],backZ:[-7.1,-3.5,.5]}
};
