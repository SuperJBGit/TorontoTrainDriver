import upURL from './diesel.wav?url';
import goURL from './go635.wav?url';
import {gain,loop} from './audio_engine.js';

// Independent decoding keeps the other fleet audible if one file is missing.
// GO 635 by Nicholas Moreau, CC BY 4.0. Source and edits in AUDIO.md.
export function diesel(A,out){
  function bed(url){
    const channel={level:gain(A,0,out),source:null};
    channel.ready=fetch(url).then(r=>{
      if(!r.ok)throw Error('Diesel sample unavailable');
      return r.arrayBuffer();
    }).then(b=>A.decodeAudioData(b)).then(b=>{
      channel.source=loop(A,b,channel.level);
      return true;
    }).catch(()=>false);
    return channel;
  }
  const up=bed(upURL),go=bed(goURL);
  let last;
  return {ready:Promise.all([up.ready,go.ready]).then(results=>results.every(Boolean)),update(s,kind,power,volume){
    const express=kind==='up',active=express?up:go;
    if(last&&last!==active)s(last.level.gain,0,.035);
    last=active;
    if(!active.source)return 1;
    const load=Math.sqrt(power);
    s(active.source.playbackRate,express?1.06+load*.53:.86+load*.57,express?.54:1.12);
    s(active.level.gain,volume*(express?1.85:2.32),.18);
    return .22;
  }};
}
