/* Metres; +Y up, +Z west/front. Public plan drives all part placements. */
window.FOGUANG_PLAN = {
  title: '佛光寺东大殿', date: 857, seed: 857,
  width: 34.02, depth: 17.64,
  xs: [-17.01,-12.60,-7.56,-2.52,2.52,7.56,12.60,17.01],
  zs: [-8.82,-4.41,0,4.41,8.82],
  floorY: 1.12, columnBase: 1.27, columnTop: 6.1075,
  bracketTop: 8.407, eaveY: 8.50, ridgeY: 13.88,
  roofHalfWidth: 20.748, roofHalfDepth: 12.558, ridgeHalf: 8.56,
  layers: [
    {id:'base',name:'台基与柱础',short:'台基',color:'#9d9889',lift:0,description:'条石台基、阶条、铺地与柱础。'},
    {id:'columns',name:'内外柱网',short:'柱网',color:'#885b3d',lift:2,description:'外圈22根檐柱与内圈14根内柱，组织七间四间的平面。'},
    {id:'walls',name:'墙体与门窗',short:'围护',color:'#a1614b',lift:1,description:'后墙、山墙、板门、直棂窗；围护可以独立移出。'},
    {id:'interior',name:'室内与彩塑',short:'室内',color:'#8a6f5b',lift:1,description:'佛坛、主尊与胁侍、扇面墙及装饰。彩塑为参考现存布局的解释性造型。'},
    {id:'brackets',name:'铺作斗栱',short:'铺作',color:'#b48b55',lift:5.5,description:'柱头铺作、补间铺作与转角铺作；斗、栱、昂均为可选部件。'},
    {id:'frame',name:'梁架与槫',short:'梁架',color:'#8b6c46',lift:10,description:'明栿、草栿、蜀柱、叉手与槫组成屋顶承重骨架。'},
    {id:'ceiling',name:'平闇与枋',short:'平闇',color:'#ad8559',lift:8,description:'格状平闇位于梁架之间，揭开后可观察草栿。'},
    {id:'rafters',name:'椽望与角梁',short:'椽望',color:'#bda27c',lift:14,description:'逐根椽、望板与转角构件承托瓦作。'},
    {id:'roof',name:'瓦作与屋脊',short:'瓦作',color:'#657573',lift:20,description:'四坡庑殿顶、仰覆板瓦、重唇檐瓦、脊饰；瓦件可独立取出。'}
  ],
  evidence: '依据公开测绘与结构研究制作的解释性模型；细部截面、榫卯与屋面局部尺寸为参数化近似，不是文物测绘成果。'
};

/* The model adopts survey-derived datums as purlin centres above the hall floor.
   The source's top/centre convention remains unresolved; see the 2026-12-01 roof review.
   The upper purlin is 315 mm below the ridge–eave line. The lower purlin
   and ox-ridge rail lie on the middle–eave line. Roof build-up is a model allowance. */
window.FOGUANG_PLAN.roofProfile = {
  eavePurlinRun:10.794, middlePurlinRun:4.410, upperPurlinRun:2.205,
  purlinRuns:[0,2.205,4.410,6.615,8.820,10.794],
  purlinToRoof:.4645, cornerRise:.24,
  purlinHeight(run){
    const ridge=12.2955, middle=9.8385, eave=7.4445;
    const upper=ridge-(ridge-eave)*2.205/10.794-.315;
    const knots=[[0,ridge],[2.205,upper],[4.410,middle],[10.794,eave]];
    const segment=knots.findIndex((point,i)=>i<knots.length-1&&run<=knots[i+1][0]);
    const i=segment<0?knots.length-2:segment;
    const [a,ha]=knots[i],[b,hb]=knots[i+1];
    return FOGUANG_PLAN.floorY+ha+(hb-ha)*(run-a)/(b-a);
  },
  height(run){return this.purlinHeight(run)+this.purlinToRoof;},
  hipHalfWidth(run){
    const P=FOGUANG_PLAN, cornerX=P.width/2+1.974;
    return run<=this.eavePurlinRun ? P.ridgeHalf+(cornerX-P.ridgeHalf)*run/this.eavePurlinRun : cornerX+run-this.eavePurlinRun;
  },
  hipRunAtWidth(x){
    const P=FOGUANG_PLAN,cornerX=P.width/2+1.974;
    return x<=cornerX ? (x-P.ridgeHalf)*this.eavePurlinRun/(cornerX-P.ridgeHalf) : this.eavePurlinRun+x-cornerX;
  },
  cornerLift(t){const q=Math.max(0,(t-10.794/12.558)/(1-10.794/12.558));return .24*q*q;}
};
window.FOGUANG_PLAN.eaveY=FOGUANG_PLAN.roofProfile.height(FOGUANG_PLAN.roofHalfDepth);
