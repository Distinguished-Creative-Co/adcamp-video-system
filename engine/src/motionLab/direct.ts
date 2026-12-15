import type {ReelConfig} from '../methodology/ReelConfig';

export type Beat = {at:number; text:string; detail?:string; detailAt?:number; icon?:number};
export type Cue = {kind:'visit'|'story'|'rating'|'reply'|'location'|'topic'|'review'; start:number; end:number; beats:Beat[]};

// Derive from final aligned words at render time. A retime, a different take or
// an operator override therefore cannot leave a stale scene in the render.
export function direct(c:ReelConfig): Cue[] {
  const policy=c.motionLab;
  if (!policy || policy.off || c.placement==='paid' || c.fps!==30) return [];
  const words=c.words.filter(w=>w.t.trim());
  const token=words.map(w=>w.t.toLowerCase().replace(/’/g,"'").replace(/^[^a-z0-9]+|[^a-z0-9]+$/g,''));
  const at=(i:number)=>Math.round(words[i].s*30);
  const end=(i:number)=>Math.round(words[i].e*30);
  const text=(a:number,b:number)=>words.slice(a,b).map(w=>w.t).join(' ').replace(/^[“"]|[.,!?”"]+$/g,'');
  const cues:Cue[]=[];
  const proposals:Cue[]=[];
  function add(kind:Cue['kind'],beats:Beat[],stop:number) {
    const start=Math.max(0,beats[0].at-14);
    const finish=Math.min(c.frames,Math.max(stop+14,start+67));
    if (finish-start<48 || beats.some(b=>!b.text || b.text.length>40 || b.at>=finish-12)) return;
    proposals.push({kind,start,end:finish,beats});
  }
  const steps:Beat[]=[];
  let last=0;
  function flush(){
    if (steps.length>=2) add('visit',steps.splice(0),last);
    steps.length=0;
  }
  for(let i=0;i<words.length;i++){
    const t=token[i], next=token[i+1];
    const before=words.slice(Math.max(0,i-6),i).filter(w=>w.sent===words[i].sent).map(w=>w.t.toLowerCase().replace(/’/g,"'").replace(/[.,]/g,'')).join(' ');
    const neg=/\b(no|not|never|skip|without|don't|doesn't|isn't|won't|avoid|refuse|can't|cannot|shouldn't|isn’t)\b/.test(before);
    if (neg) {flush();continue;}
    const beat=(b:number):Beat=>({at:at(i),text:text(i,b)});
    if (policy.reply && i>words.length*.55 && /^(dm|comment|reply|type|send|text)$/.test(t)) {
      const says=token.slice(i+1,i+9).findIndex(x=>/^(saying|word|keyword)$/.test(x));
      const a=i+(says<0?1:says+2);
      if(a>=words.length || words[a].sent!==words[i].sent) continue;
      const keyword=says<0 && /^[A-Z]{2,14}[.!?,]?$/.test(words[a].t);
      if(says<0 && !keyword && !/^[“"']/.test(words[a].t)) continue;
      let b=a+1;
      while(!keyword && b<words.length && b<a+4 && !/[.!?,”"]$/.test(words[b-1].t) && !/^(and|to|for|below|in)$/.test(token[b])) b++;
      const copy=text(a,b).replace(/^[‘']|[’']$/g,'');
      if (copy.length<=15 && !/^(DM|ME|MY|YOUR|US|YOU|HERE|BELOW)$/i.test(copy) && !/\d|@|https|\b(me your|your|phone|name|email)\b/i.test(copy))
        add('reply',[{at:Math.max(at(i),at(a)-25),text:copy,detail:/^(dm|text|send)$/.test(t)?'Send a message':'Comment'}],end(b-1)+10);
    }
    if(!policy.cards) continue;
    if (/^[0-5](\.\d)?$/.test(t) && Number(t)<=5 && next==='rating' && /\breviews?\b/.test(token.slice(i,i+13).join(' ')))
      {
        const count=token.findIndex((v,k)=>k>i+1 && k<i+12 && words[k].sent===words[i].sent && /^\d[\d,]*$/.test(v) && /^reviews?$/.test(token[k+1]));
        const rating=beat(i+2);
        if(count>=0) {rating.detail=text(count,count+2); rating.detailAt=at(count);}
        add('rating',[rating],count>=0?end(count+1):end(i+1)+42);
      }
    if (/^(since|in|opened|graduated)$/.test(t) && /^(19|20)\d\d$/.test(next) && /\b(married|graduated|opened|founded|started|serving|practicing)\b/.test(before+' '+t)){
      const a=i>=1 && /^(married|opened|founded|started|serving|practicing)$/.test(token[i-1])?i-1:i;
      add('story',[{at:at(a),text:text(a,i+2)}],end(i+1)+16);
    }
    if (/^(on|at)$/.test(t)){
      const count=token.slice(i+1,i+6).findIndex(x=>/^(road|street|avenue|boulevard|drive|lane)$/.test(x));
      if(count>=1 && words.slice(i+1,i+count+2).every(w=>/^[A-Z]/.test(w.t)))
        add('location',[{at:at(i+1),text:text(i+1,i+count+2)}],end(i+count+1)+10);
    }
    if (/^(wrote|shared|said)$/.test(t) && /\b(patient|review)\b/.test(before) && /\b(patient|review)\b/.test(token.slice(Math.max(0,i-3),i).join(' ')))
      add('review',[{at:at(i),text:'Patient story'}],end(i)+52);
    if (/^(neck|back|shoulder|hip|knee|joint|wrist|jaw|heel|ankle)$/.test(t) && /^(pain|stiffness|mobility|movement)$/.test(next) && i<25)
      add('topic',[beat(i+2)],end(i+1)+18);
    if (/^(first|second|next|initial|follow-up)$/.test(t) && /^(visit|appointment|consultation)$/.test(next) && !/\b(if|might|may)\b/.test(before))
      add('topic',[beat(i+2)],end(i+1)+10);
    const scan=t==='myovision' && next==='exam';
    const xray=/^x-?rays?$/.test(t);
    if (!(scan || xray || /^(exam|consultation|assessment|adjustment|evaluation|history|screening)$/.test(t))) continue;
    if (/^(process|room|table|fee|cost|form|paperwork|results)$/.test(next) || (t==='exam' && token[i-1]==='myovision')) continue;
    if (steps.length && (at(i)-last>54 || steps.length===5)) flush();
    let b=i+(scan?2:1);
    const item=beat(b);
    if(t==='adjustment' && token[i-1]==='first') item.text=text(i-1,b);
    item.icon=scan?1:xray?2:t==='adjustment'?3:0;
    if (/^(isn't|is|was|isn’t|doesn't|won't|may|might|can|could|or)$/.test(token[b])) {flush();continue;}
    if (/^(if|when|only)$/.test(token[b])) {
      let j=b;
      while(j<words.length && j<b+8 && words[j].sent===words[i].sent) j++;
      if(j===b || words[j]?.sent===words[i].sent || text(b,j).length>37){flush();continue;}
      item.detail=text(b,j); b=j;
    } else if(xray || /\b(if|might|may|sometimes|could)\b/.test(before)) {flush();continue;}
    if(steps.length && (at(i)-steps.at(-1)!.at<23 || steps.some(s=>s.text.toLowerCase()===item.text.toLowerCase()))) flush();
    steps.push(item); last=end(b-1);
    i=b-1;
  }
  flush();
  const rank=['visit','reply','rating','story','location','review','topic'];
  for(const q of proposals.sort((a,b)=>rank.indexOf(a.kind)-rank.indexOf(b.kind))){
    const overlap=(a:number,b:number)=>a<q.end+12 && b>q.start-12;
    if(policy.skip?.includes(q.kind)) continue;
    if(cues.length>=Math.ceil(c.frames/300) || cues.some(x=>x.kind===q.kind || overlap(x.start-30,x.end+30))) continue;
    if(c.scenes.some((s,i)=>s.mode!=='full' && overlap(s.from,c.scenes[i+1]?.from??c.frames))) continue;
    if([...c.swaps,...c.backText??[],...c.inserts??[]].some(e=>overlap(e.in,e.out))) continue;
    if(c.effects?.some(e=>e.kind==='transition'?overlap(e.at-12,e.at+12):overlap(e.in,e.out))) continue;
    cues.push(q);
  }
  return cues.sort((a,b)=>a.start-b.start);
}
