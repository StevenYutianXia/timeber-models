/* Photo-derived inset field and four closed frame rails. No runtime fonts. */
(function(){'use strict';
window.buildHallPlaqueGeometry=function(R,P,materials){
 const d=BAIMA_PLAQUE_DATA,[x,y,z]=d.center,w=d.width,h=d.height,contacts=[];
 function add(name,g,pos,material,role,extra={}){const p=R.part({name,geometry:g,position:pos,material,category:'plaques',level:2,description:'2025年Yumeto实拍（CC BY-SA 4.0）校正匾面，右起读“大雄殿”。完整字面、四边匾框与背挂分开；边框凸起和隐藏挂接为展示推定，不是实测雕深。'});p.plaqueEvidence={role,text:'大雄殿',readDirection:'right-to-left',sourceURL:d.sourceURL,author:d.author,license:d.license,sourceSHA256:d.sourceSHA256,captureDate:d.captureDate,licenseURL:d.licenseURL,...extra};p.source=p.plaqueEvidence;return p;}
 const board=add('大雄殿匾·木胎',R.box(w,h,.105,.008),[x,y,z],'darkWood','board');
 const boardFace=z+.0525,rail=.085,top=.17,bottom=.17;
 function patch(name,x0,x1,y0,y1,depth,role){
  const cx=(x0+x1)/2,cy=(y0+y1)/2,g=R.box(x1-x0,y1-y0,depth,role==='frame'?.003:.001).clone();
  const pos=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
  for(let i=0;i<pos.count;i++){
   if(n.getZ(i)>.2)uv.setXY(i,(pos.getX(i)+cx)/w+.5,(pos.getY(i)+cy)/h+.5);else uv.setXY(i,.065,.125);
  }
  const p=add(name,g,[x+cx,y+cy,boardFace+depth/2],'plaquePhoto',role,{textureRegion:[x0/w+.5,y0/h+.5,x1/w+.5,y1/h+.5],depth});
  p.supportedBy=board.name;contacts.push({a:board.name,b:p.name,axis:'z',expectedGap:0,tolerance:.00001});return p;
 }
 patch('大雄殿匾·实拍完整字面',-w/2+rail,w/2-rail,-h/2+bottom,h/2-top,.004,'photoFace');
 patch('匾框·上横框',-w/2,w/2,h/2-top,h/2,.028,'frame');
 patch('匾框·下横框',-w/2,w/2,-h/2,-h/2+bottom,.028,'frame');
 patch('匾框·西立框',-w/2,-w/2+rail,-h/2+bottom,h/2-top,.028,'frame');
 patch('匾框·东立框',w/2-rail,w/2,-h/2+bottom,h/2-top,.028,'frame');
 for(const s of [-1,1]){
  const p=add('匾额·背挂木'+s,R.box(.11,1.15,.30,.002),[s*.95,y,z-.2025],'darkWood','hanger');
  p.supportedBy='南檐·额枋3';contacts.push({a:p.name,b:board.name,axis:'z',expectedGap:0,tolerance:.00001});
 }
 for(const item of d.ridge||[]){
  const g=new THREE.BoxGeometry(item.width,item.height,.01),uv=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<uv.count;i++)if(n.getZ(i)<.5)uv.setXY(i,.035,.035);
  const p=R.part({name:'正脊南面·实拍字块'+item.character,category:'roof',level:3,geometry:g,position:item.center,material:'ridgeInscription'+item.block,description:'2025年5月29日Yumeto照片（CC BY-SA 4.0）中的正脊字块，右起“正法久住”。图片纹理保留原笔形，板厚为展示采用值，不称实测字形浮雕。'});
  p.roofAssembly={layer:'ridge',outward:[0,0,1]};p.plaqueEvidence={role:'ridgeInscription',character:item.character,readingOrder:'正法久住'.indexOf(item.character)+1,sourceURL:d.sourceURL,author:d.author,license:d.license};p.source=p.plaqueEvidence;p.supportedBy='悬山屋面·正脊·浮雕板'+item.block;contacts.push({a:p.supportedBy,b:p.name,axis:'z',expectedGap:0,tolerance:.00001});
 }
 P.plaqueDiagnostics={mainText:'大雄殿',viewerGrid:[['殿','雄','大']],contacts,runtimeFontDependency:false,method:'photo field plus four UV-partitioned closed frame rails',license:d.license,frameProjection:.024,interpretation:'Frame relief is an explanatory depth, not a measured historical profile.'};return P.plaqueDiagnostics;
};
window.buildOriginalPlaques=async function(R,P,materials){
 const texture=await new Promise((resolve,reject)=>new THREE.TextureLoader().load(BAIMA_PLAQUE_DATA.texture,resolve,undefined,reject));texture.encoding=THREE.sRGBEncoding;texture.anisotropy=8;
 materials.plaquePhoto=new THREE.MeshStandardMaterial({map:texture,color:0xffffff,roughness:.96,metalness:0});
 for(const item of BAIMA_PLAQUE_DATA.ridge||[]){const map=await new Promise((ok,no)=>new THREE.TextureLoader().load(item.texture,ok,undefined,no));map.encoding=THREE.sRGBEncoding;map.anisotropy=4;materials['ridgeInscription'+item.block]=new THREE.MeshStandardMaterial({map,color:0xffffff,roughness:.97,metalness:0});}
 return buildHallPlaqueGeometry(R,P,materials);
};})();
