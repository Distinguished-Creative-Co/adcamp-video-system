import React, {type CSSProperties, type ReactNode} from 'react';
import {AbsoluteFill, Img, OffthreadVideo, staticFile} from 'remotion';

// All distances in the 720 x 1280 design plane, all times in local frames at 30 fps.
export const clamp = (v:number) => Math.min(1,Math.max(0,v));
export const out = (t:number) => 1 - (1-clamp(t))**3;
export const smooth = (t:number) => clamp(t)**2*(3-2*clamp(t));
export const mix = (a:number,b:number,p:number) => a+(b-a)*p;
export const windowAt = (f:number,a:number,b:number,r=12) => smooth((f-a)/r)*smooth((b-f)/r);
type TextProps = {f:number; children:ReactNode; style?:CSSProperties};
export const Rise = ({f,children,style}:TextProps) => (
  <div style={{overflow:'hidden',...style}}><div style={{transform:'translateY('+((1-out(f/12))*106)+'%)'}}>{children}</div></div>
);
export const Marker = ({f,color,children,style}:TextProps & {color:string}) => (
  <span style={{display:'inline-block',position:'relative',...style}}>
    <span style={{position:'absolute',inset:'51% -2% 2%',background:color,transformOrigin:'left',
      transform:'rotate(-1deg) scaleX('+out(f/14)+')'}}/><span style={{position:'relative'}}>{children}</span>
  </span>
);
export const SignatureLine = ({f,color,width=320}:{f:number;color:string;width?:number}) => (
  <svg viewBox="0 0 320 32" width={width} height={width/10}>
    <path d="M6 24Q108 0 311 10Q175 11 91 24" stroke={color} strokeLinecap="round" strokeWidth={5}
      pathLength={1} strokeDasharray={1} strokeDashoffset={1-out(f/19)} fill="none"/>
  </svg>
);
export function Presenter({src,offset=0,dock=0,push=0,shade=0}:{
  src:string;offset?:number;dock?:number;push?:number;shade?:number;
}) {
  // Scale the original frame uniformly to preserve the portrait. Docking reserves
  // an uninterrupted upper region for proof, with a full bleed lower crop.
  const p=clamp(dock);
  return <AbsoluteFill style={{top:540*p,height:1280-540*p,overflow:'hidden',borderRadius:32*p+'px '+32*p+'px 0 0'}}>
    <OffthreadVideo muted src={staticFile(src)} startFrom={offset} style={{position:'absolute',width:720,height:1280,
      top:-144*p,transformOrigin:'50% 33%',transform:'scale('+(1+.06*clamp(push))+')'}}/>
    <AbsoluteFill style={{opacity:clamp(shade),background:'radial-gradient(ellipse 55% 49% at 48% 34%,transparent 25%,#071027b0 100%)'}}/>
    <AbsoluteFill style={{background:'linear-gradient(180deg,transparent '+mix(46,29,p)+'%,rgba(6,12,22,.74) 93%,rgba(6,12,22,.88))'}}/>
  </AbsoluteFill>;
}
export function Photo({src,f,length,style,position='center'}:{src:string;f:number;length:number;style?:CSSProperties;position?:string}) {
  return <div style={{position:'absolute',overflow:'hidden',...style}}>
    <Img src={staticFile(src)} style={{width:'100%',height:'100%',objectFit:'cover',objectPosition:position,
      transform:'scale('+mix(1.01,1.09,smooth(f/length))+')'}}/>
  </div>;
}
export const Pin = ({f,color}:{f:number;color:string}) => (
  <svg width={84} height={94} viewBox="0 0 84 94">
    {[0,12].map(d=><ellipse key={d} cx={42} cy={74} rx={38*clamp((f-d)/40)} ry={15*clamp((f-d)/40)}
      stroke={color} strokeWidth={2.5} opacity={1-clamp((f-d)/40)} fill="none"/>)}
    <path transform={'translate(0 '+(-48*(1-out(f/11)))+')'} d="M42 74C32 60 14 42 14 30a28 28 0 1 1 56 0C70 45 55 55 42 74ZM42 19a11 11 0 1 0 .1 0" fillRule="evenodd" fill={color}/>
  </svg>
);
export const Ripple = ({f,color}:{f:number;color:string}) => (
  <svg width={398} height={90} viewBox="0 0 398 90">
    {[0,6,12].map(d=>{const p=clamp((f-d)/44);return <ellipse key={d} cx={199} cy={45} rx={194*Math.sqrt(p)} ry={40*Math.sqrt(p)}
      stroke={color} strokeWidth={3} opacity={1-p} fill="none"/>})}
  </svg>
);
export function Progress({f,marks,color,track,width=490}:{f:number;marks:number[];color:string;track:string;width?:number}){
  const step=width/Math.max(1,marks.length-1);
  const x=marks.slice(1).reduce((a,t)=>a+smooth((f-t+5)/9)*step,0);
  return <svg width={width+44} height={44}>
    <g transform="translate(22 22)">
      <path d={'M0 0H'+width} stroke={track} strokeWidth={3}/>
      <path d={'M0 0H'+x} stroke={color} strokeWidth={4}/>
      {marks.map((t,i)=><circle key={t} cx={i*step} cy={0} r={7} fill={f>=t?color:track}/>)}
      <circle cx={x} cy={0} r={20} stroke={color} strokeWidth={2} fill="none"/>
      <circle cx={x} cy={0} r={11} fill={color}/>
    </g>
  </svg>;
}
export function ProofWindow({src,from,to,f,duration,style}:{src:string;from:number;to:number;f:number;duration:number;style:CSSProperties}){
  const y=mix(from,to,smooth((f-6)/Math.max(1,duration-21)));
  return <div style={{position:'absolute',overflow:'hidden',...style}}>
    <Img src={staticFile(src)} style={{display:'block',width:'100%',transform:'translateY('+(-y)+'px)'}}/>
  </div>;
}
export const Message = ({text,f,color,ink}:{text:string;f:number;color:string;ink:string})=>{
  const send=smooth((f-27)/9);
  return <div style={{display:'flex',alignItems:'center',gap:20,padding:'15px 15px 15px 30px',background:'#fff',color:ink,
    borderRadius:60,width:496,height:98,boxSizing:'border-box',boxShadow:'0 12px 40px #0003',fontSize:41,fontWeight:800}}>
    <div style={{flex:1}}>{text.slice(0,Math.floor(clamp((f-3)/16)*text.length))}<span style={{color:ink,opacity:send?0:.45}}>|</span></div>
    <div style={{width:68,height:68,display:'grid',placeItems:'center',borderRadius:'50%',background:color}}>
      <svg width={40} height={40} viewBox="0 0 40 40" stroke={ink} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M20 33V7M7 20L20 7L33 20" opacity={1-send} transform={'translate(0 '+(-16*send)+')'}/>
        <path d="M6 21L15 30L34 10" pathLength={1} strokeDasharray="1" strokeDashoffset={1-send}/>
      </svg>
    </div>
  </div>
};

const dropPath='M0 -60C-7 -42 -35 -15 -35 4A35 35 0 1 0 35 4C35 -15 7 -42 0 -60Z';
export const Drop=({x,y,k=1,color='#006f9c'}:{x:number;y:number;k?:number;color?:string})=><svg style={{position:'absolute',left:x-50,top:y-70,transform:'scale('+k+')'}} width={100} height={130} viewBox="-50 -70 100 130">
 <path d={dropPath} fill={color}/><path d="M-21 7Q-19 19 -7 23" fill="none" stroke="white" opacity={.8} strokeWidth={5} strokeLinecap="round"/></svg>;
export const visitPaths=[
 'M33 16H17V133H114V16H96 M43 8H87V29H43Z M34 57L41 64L54 48M65 56H97M34 86L41 93L54 77M65 85H97M35 113H97',
 'M6 28V10H29 M104 10H127V28 M6 114V132H29 M104 132H127V114 M8 74H29L40 59L54 95L73 34L88 86L98 74H126',
 'M17 8H115V133H17Z M66 27V112 M54 38Q26 34 30 61M78 38Q106 34 102 61 M54 56Q24 54 33 78 M78 56Q108 54 99 78 M54 74Q26 73 39 94M78 74Q106 73 93 94',
 'M12 29V15H29M101 15H120V29M12 109V125H29M101 125H120V109M44 72L60 88L94 50 M65 28A42 42 0 1 0 65.01 28'
] as const;

export const DrawPath = ({d,f,color}:{d:string;f:number;color:string}) => (
  <path d={d} stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round"
    fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1-out(f/21)}/>
);
