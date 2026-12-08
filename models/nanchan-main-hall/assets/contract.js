window.NANCHAN_PLAN = {
 title:'南禅寺大殿',year:782,unit:'m',seed:782,
 width:11.55,depth:9.9,xs:[-5.775,-2.475,2.475,5.775],zs:[-4.95,-1.65,1.65,4.95],
 floorY:1.05,columnBase:1.15,columnTop:5.05,bracketTop:6.6175,
 eaveY:6.444024379120866,ridgeY:8.9625,roofHalfWidth:8.115,roofHalfDepth:7.4015,gableX:4.0,shoulderZ:2.475,gableSetback:.22,bargeProjection:.10,
 eavePurlinZ:5.7255,purlinTop:6.6175,roofOffset:0.20,
 // Table 13: middle purlin 165 mm below ridge/eave-purlin chord.
 // Quadratic interpolation and the projected eave continuation are explanatory.
 roofY(z){z=Math.abs(z);const E=this.eavePurlinZ,M=this.shoulderZ,b=.165/(M*(E-M)),a=(this.ridgeY-this.purlinTop-this.roofOffset)/E+b*E;return this.ridgeY-a*z+b*z*z;},
 evidence:'依据公开建筑史与形制资料的精细结构解释模型；采用2022年数字测绘研究提出的理想柱网与材分尺寸，构件截面、内部榫卯及部分修缮细部采用参数化推定，不是实测复原。',
 layers:[
 {id:'base',name:'台基 · 柱础',short:'台基',color:'#a5a394',lift:0},
 {id:'columns',name:'柱网 · 阑额',short:'柱网',color:'#926342',lift:1.4},
 {id:'walls',name:'围护 · 门窗',short:'围护',color:'#ac755e',lift:1},
 {id:'interior',name:'佛坛 · 彩塑',short:'佛坛',color:'#879583',lift:2.8},
 {id:'brackets',name:'斗栱 · 铺作',short:'斗栱',color:'#b48852',lift:4},
 {id:'frame',name:'梁架 · 槫',short:'梁架',color:'#8c6444',lift:7.5},
 {id:'rafters',name:'椽望 · 角梁',short:'椽望',color:'#c19e6c',lift:11},
 {id:'roof',name:'瓦作 · 屋脊',short:'瓦作',color:'#657b7c',lift:15}
 ]
};
