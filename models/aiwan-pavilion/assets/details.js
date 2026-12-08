(function(){
function painting(kind){
 const c=document.createElement('canvas');c.width=kind==='beam'?1536:512;c.height=512;const g=c.getContext('2d'),w=c.width,h=c.height;
 g.fillStyle=kind==='beam'?'#c5c4b0':kind==='top'?'#d8d0b8':'#364e61';g.fillRect(0,0,w,h);
 const line=(x,y,a,b,col,lw)=>{g.strokeStyle=col;g.lineWidth=lw;g.strokeRect(x,y,a,b);};
 line(8,8,w-16,h-16,'#d3cdb3',18);line(27,27,w-54,h-54,'#8a3d3a',14);line(43,43,w-86,h-86,'#c6b694',8);
 function flower(x,y,r){g.save();g.translate(x,y);g.strokeStyle='#b8aa7f';g.lineWidth=3;g.beginPath();g.arc(0,0,r*1.08,0,Math.PI*2);g.stroke();for(let i=0;i<12;i++){g.save();g.rotate(i*Math.PI/6);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-r*.28,-r*.24,-r*.35,-r*.73,0,-r);g.bezierCurveTo(r*.35,-r*.73,r*.28,-r*.24,0,0);g.fillStyle=i%2?'#87a6a2':'#acb99d';g.fill();g.stroke();g.restore();}g.beginPath();g.arc(0,0,r*.22,0,Math.PI*2);g.fillStyle='#bc914e';g.fill();g.restore();}
 if(kind==='beam'){g.fillStyle='#8e3032';g.fillRect(w*.25,h*.35,w*.5,h*.3);flower(w*.13,h/2,125);flower(w*.87,h/2,125);}else flower(w/2,h/2,kind==='top'?85:175);
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;
 const m=new THREE.MeshStandardMaterial({color:0xffffff,map:t,roughness:.86});m.userData={source:'Procedural approximation of photographed lotus/painted borders; not traced complete historic ornament',colorManagement:'sRGB image with neutral white material'};return m;
}
window.AIWAN_MATERIALS=()=>({lotusPaint:painting('lotus'),topPaint:painting('top'),beamPaint:painting('beam')});
window.buildAiwanDetails=function(R,P,H){
 const {add,box,sideTransform,contact}=H;
 for(const p of R.parts)if(p.semanticId==='coffer.top')p.material='topPaint';
 // Ceiling extends through the outer ring rather than leaving the eave interior empty.
 for(let s=0;s<4;s++){
  for(let k=0;k<5;k++){const end=s%2===1&&Math.abs(k-2)===2,w=end?.26:.94,x=end?Math.sign(k-2)*1.57:(k-2)*.96;box(`ceiling.outer.${s}.${k}`,'檐下莲纹天花','ceiling',5,w,.055,.68,'lotusPaint',sideTransform(s,x,3.91,2.05),[0,s*Math.PI/2,0]);}
  box(`paint.beam.${s}`,'梁枋花卉彩绘面','ornament',2,4.59,.24,.009,'beamPaint',sideTransform(s,0,3.79,2.612),[0,s*Math.PI/2,0]);
 }
 // Preserve the mounting geometry and leave the inscription surface blank.
 for(const [side,s] of [['east',0],['west',2]]){
  const rot=[0,s*Math.PI/2,0],base=sideTransform(s,0,5.55,1.735);
  box(`plaque.${side}.board`,'爱晚亭红漆匾板','plaques',5,2.02,.94,.060,'plaqueRed',base,rot,{module:side,description:'公开版保留红漆匾面和挂木。板厚推定。'});
  for(const x of [-.65,.65])box(`plaque.${side}.hanger.${x}`,'匾背挂木','plaques',5,.07,.85,.11,'darkWood',sideTransform(s,x,5.70,1.675),rot,{module:side,description:'隐蔽挂木为展示连接推定。'});
 }
 // Interior western poem board follows the slight slope of the pale well wall.
 const ang=Math.atan(.09/1.11),py=4.47,pz=-1.65+(py-3.94)*.09/1.11+.040;
 box('interior.poem.frame','沁园春长沙题词板框','stage',5,2.42,.69,.04,'darkWood',[0,py,pz],[ang,0,0],{system:'interior',description:'西侧井壁的题词板。公开版保留匾框与板面。'});
 box('interior.poem.panel','亭内素面题词板','stage',5,2.30,.59,.012,'ink',[0,py,pz+.025],[ang,0,0],{system:'interior'});
 // Narrow panels on the outer columns mark the engraved couplets, left unlettered where handwriting evidence is insufficient.
 for(const sign of [-1,1])box('couplet.panel.'+sign,'外柱楹联刻字区（未摹刻）','ornament',1,.24,2.35,.006,'stone',[sign*2.45,2.12,2.623],undefined,{description:'楹联文字见研究说明，未以系统字体替代现场刻字。'});
};
})();
