import React from 'react';
import {ACCENT_ON_FOOTAGE as accent} from '../components/vc/style';
import {accentFace} from '../components/vc/fonts';
import {DrawPath,Marker,Message,Pin,Progress,Rise,SignatureLine,visitPaths,windowAt} from './Motion';
import type {Cue} from './direct';

const ink='#112336';
const titles={visit:'Visit guide',story:'Our story',rating:'Reviews',location:'Location',reply:'Send a message',topic:'What to expect',review:'In their words'};
export function MotionBand({cue,frame,floating}:{cue:Cue;frame:number;floating:boolean}){
  const {kind,beats,start,end}=cue;
  const i=Math.max(0,beats.filter(b=>b.at<=frame).length-1);
  const beat=beats[i], f=frame-beat.at, t=frame-start;
  const visit=kind==='visit', human=kind==='story'||kind==='review';
  const opacity=windowAt(frame,start+4,end-3,9);
  const label=kind==='review'?'From the practice':kind==='reply'?beat.detail:titles[kind];
  const title=beat.text[0].toUpperCase()+beat.text.slice(1);
  const width=visit?402:kind==='location'?485:600;
  const size=Math.min(visit?56:83,width*1.66/Math.max(1,title.length));
  const serif=accentFace();
  if (floating) return <div style={{position:'absolute',left:160,top:989,transformOrigin:'top left',transform:'scale(1.5)',opacity}}>
    <Message text={beat.text} f={t-10} color={accent} ink={ink}/>
  </div>;
  return <div style={{position:'absolute',top:-639*(1-windowAt(frame,start,end,12)),left:0,width:720,height:426,transformOrigin:'top left',transform:'scale(1.5)',opacity,
    background:visit?'#edf6fa':human?'#fdf4e6':ink,color:visit||human?ink:'white'}}>
    <div style={{position:'absolute',top:92,left:61,fontSize:19,fontWeight:800,letterSpacing:3,textTransform:'uppercase',color:visit?'#02648a':human?'#6c4939':accent}}>
      {label}
    </div>
    {kind==='rating' && <div style={{position:'absolute',right:70,top:178,color:accent,fontSize:89,transform:'scale('+Math.min(1,t/15)+')'}}>★</div>}
    {visit && <>
      <div style={{position:'absolute',top:83,right:72,fontSize:34,fontWeight:800}}>0{i+1} / 0{beats.length}</div>
      <svg width={130} height={144} viewBox="0 0 134 143" style={{position:'absolute',top:162,left:59}}>
        <DrawPath f={f+3} d={visitPaths[beat.icon??0]} color="#036e95"/>
      </svg>
      <div style={{position:'absolute',left:59,top:341}}>
        <Progress f={frame} marks={beats.map(b=>b.at)} color="#036e95" track="#afcdd8" width={538}/>
      </div>
    </>}
    {kind==='location' && <div style={{position:'absolute',top:187,left:56}}><Pin f={t-6} color={accent}/></div>}
    <div style={{position:'absolute',left:visit?219:kind==='location'?157:60,top:137,height:199,width,display:'flex',justifyContent:'center',flexDirection:'column'}}>
      {kind==='reply'?<Message text={beat.text} f={t-10} color={accent} ink={ink}/>:<>
        <Rise f={visit?f+3:t-4} style={{fontSize:size,fontWeight:human?serif.weight:800,fontFamily:human?serif.family:undefined,lineHeight:1.32,letterSpacing:'-.035em'}}>
          {human?<Marker f={t-13} color="#f5c29d">{title}</Marker>:title}
        </Rise>
        {beat.detail && <Rise f={kind==='rating'?frame-(beat.detailAt??beat.at)+5:f-1} style={{color:visit?ink:accent,fontSize:Math.min(visit?30:44,640/beat.detail.length),fontWeight:700}}>{beat.detail}</Rise>}
        {!visit&&!human&&kind!=='location'&&kind!=='rating'&&<SignatureLine f={t-13} color={accent}/>}
      </>}
    </div>
  </div>;
}
