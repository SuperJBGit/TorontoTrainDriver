const colours={UP:'#cfd36e',LW:'#ff8073',LE:'#ff9890',ST:'#93d487',BR:'#83c8ff',MI:'#ffb477',RH:'#7adbc2',KI:'#cda5ff',HA:'#ffd590'};
export function badges(el,lines){
  [...el.children].forEach((b,i)=>{
    const id=lines[i][0],code=({lsw:'LW',lwh:'LW',lni:'LW',rhi:'RH',lse:'LE',sto:'ST',kit:'KI',mil:'MI',bar:'BR'})[id]||id.toUpperCase();
    b.dataset.code=code;b.style.setProperty('--badge',colours[code]);
  });
}
export function trip(R,dir){
  const stops=R.routes[dir].stops,first=stops[0],last=stops.at(-1);
  const km=((last[1]-first[1])/1000).toFixed(1),mins=Math.round((last[2]-first[2])/60);
  document.getElementById('stats').textContent=km+' km   ·   '+mins+' min   ·   '+stops.length+' stops';
  document.getElementById('calling').replaceChildren(...stops.map(([name,,t])=>{
    const li=document.createElement('li'),time=document.createElement('span');
    time.textContent=Math.round((t-first[2])/60)+' min';li.append(name,time);return li;
  }));
}
