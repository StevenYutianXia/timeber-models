/* Photo-guided sRGB base colours; no calibrated on-site colour measurement. */
window.NANCHAN_PALETTE={
 timber:['#88735d','wood',.89,0],timberLight:['#aa9276','wood',.88,0],
 timberDark:['#50463b','wood',.94,0],redwood:['#8b7761','wood',.90,0],
 facadeWood:['#956c49','wood',.88,0],rafterRed:['#79503e','wood',.92,0],
 plaster:['#c3c0af','stone',.97,0],wallRed:['#a36e61','stone',.96,0],stone:['#a3a399','stone',.96,0],stoneDark:['#747770','stone',.96,0],
 tile:['#777c78','stone',.94,0],tileDark:['#585e5b','stone',.96,0],ridgePale:['#999c90','stone',.96,0],
 bronze:['#746548',null,.65,1],
 clayOchre:['#a79879','stone',.93,0],clayRed:['#a06d62','stone',.94,0],
 clayGreen:['#7a9384','stone',.94,0],claySkin:['#b4aa8e','stone',.94,0],
 clayDark:['#4c514b','stone',.96,0],goldOld:['#ad8c4d','stone',.63,.55],goldFace:['#b79550','stone',.56,.7]
};
window.finishModelMaterials=function(api){
 for(const p of api.parts){
  if(p.layer==='walls'&&['redwood','timber'].includes(p.material))p.material='facadeWood';
  if(p.layer==='rafters'&&['前后坡椽','山面下檐椽','屋面望板'].includes(p.assembly))p.material='rafterRed';
 }
};
