(async function saveChat(){
  if(!['www.whif.io','whif.io'].includes(location.hostname)||!location.pathname.startsWith('/chat/')){
    alert('위프에서 저장할 대화방을 먼저 열어 주세요. 그 화면에서 등록한 즐겨찾기를 눌러 주세요.');return;
  }
  if(document.getElementById('whif-export-panel'))return;
  const sc=document.querySelector('[data-virtuoso-scroller]');
  if(!sc){alert('메시지가 보인 뒤 다시 눌러 주세요. 목록을 찾을 수 없습니다.');return;}
  const panel=document.createElement('section');
  panel.id='whif-export-panel';
  panel.style.cssText='position:fixed;top:max(12px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(380px,94vw);box-sizing:border-box;background:#fffaf1;color:#252e38;border:2px solid #23525a;border-radius:14px;padding:16px;box-shadow:0 6px 24px #1114;z-index:2147483647;font:17px/1.6 system-ui,sans-serif;max-height:85dvh;overflow:auto;text-align:left;overflow-wrap:anywhere';
  const title=document.createElement('strong'),info=document.createElement('div'),close=document.createElement('button');
  title.setAttribute('role','status');title.style.cssText='display:block;font-size:19px';
  close.textContent='수집 중단';
  close.style.cssText='background:#fff;color:#283439;border:1px solid #667777;border-radius:7px;padding:7px 14px;margin-top:10px;font:inherit';
  title.textContent='대화를 찾고 있어요';
  info.textContent='이전 대화를 읽는 중이에요. 이 화면을 켜 둔 채 기다려 주세요.';
  const partial=document.createElement('a');
  partial.textContent='지금까지 모은 글 저장';
  partial.style.cssText='display:inline-block;margin:8px 10px 0 0;padding:7px 12px;border:1px solid #386455;border-radius:8px;background:white;color:#174e42;text-decoration:underline;font:inherit';
  partial.hidden=true;
  panel.append(title,info,partial,close);(document.fullscreenElement||document.body).append(panel);
  let stopped=false,url,lock=null;
  const keepAwake=async()=>{try{if(navigator.wakeLock&&document.visibilityState==='visible'){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null;});}}catch(e){}};
  const onVisible=()=>{if(document.visibilityState==='visible'&&!stopped&&!lock)keepAwake();};
  const release=()=>{document.removeEventListener('visibilitychange',onVisible);if(lock){lock.release().catch(()=>{});lock=null;}};
  await keepAwake();
  document.addEventListener('visibilitychange',onVisible);
  close.onclick=()=>{stopped=true;release();panel.remove();if(url)setTimeout(()=>URL.revokeObjectURL(url),30000);};
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const start=location.href,rows=new Map(),seen=new Set();
  const ordered=()=>[...rows.values()].sort((a,b)=>a.order-b.order);
  const say=(text,color)=>{const p=document.createElement('p');p.style.cssText='margin:6px 0;color:'+(color||'#283439')+';font:inherit';p.textContent=text;info.append(p);};
  function prepareDownload(link,items,incomplete){
    const txt=items.map((r,i)=>'['+(i+1)+' | '+r.who+']\n'+r.text).join('\n\n');
    if(url){const previous=url;setTimeout(()=>URL.revokeObjectURL(previous),60000);}
    url=URL.createObjectURL(new Blob(['\uFEFF',txt],{type:'text/plain;charset=utf-8'}));
    link.href=url;link.download='위프_대화_'+(incomplete?'부분본_':'')+items.length+'개.txt';
  }
  partial.onclick=()=>{prepareDownload(partial,ordered(),true);};
  const collect=()=>{
    if(start!==location.href||!sc.isConnected)throw Error('대화방이 바뀌었습니다. 원하는 방에서 다시 시작해 주세요.');
    for(const el of sc.querySelectorAll('[data-item-index]')){
      const order=Number(el.dataset.itemIndex);seen.add(order);
      const msg=el.querySelector('[data-message-id]');
      if(!msg)continue;
      const body=msg.querySelector('.mb-1.justify-start,.mb-1.justify-end');
      let text=(body||msg).innerText.trim();
      if(!text&&(body||msg).querySelector('img,video'))text='(그림)';
      if(!text)continue;
      const who=body?(body.classList.contains('justify-end')?'나':'캐릭터'):'대화방 카드';
      rows.set(msg.dataset.messageId,{order,who,text});
    }
    if(rows.size){partial.hidden=false;if(!partial.hasAttribute('href'))partial.href='#';}
  };
  try{
    sc.scrollTop=sc.scrollHeight;await wait(700);sc.scrollTop=sc.scrollHeight;await wait(400);
    const TOP_WAIT=30000,STALL_WAIT=30000;
    let topSince=0,stallSince=0,previousTop=NaN,ended='';
    while(!stopped){
      const before=rows.size;collect();
      const now=Date.now(),atTop=sc.scrollTop<1,grew=rows.size!==before,moved=Math.abs(sc.scrollTop-previousTop)>=1;
      topSince=atTop&&!grew?(topSince||now):0;
      stallSince=!grew&&!moved?(stallSince||now):0;
      previousTop=sc.scrollTop;
      const n=rows.size.toLocaleString('ko-KR');
      if(topSince){
        const left=Math.ceil((TOP_WAIT-(now-topSince))/1000);
        title.textContent='대화 '+n+'개 · 처음 메시지 확인 중';
        info.textContent='맨 위에 닿았어요. 더 이전 글이 있는지 '+Math.max(left,0)+'초 더 기다려요. 이 화면을 켜 두세요.';
      }else{
        title.textContent='대화 '+n+'개를 모았어요';
        info.textContent='이전 대화를 읽는 중이에요. 이 화면을 켜 둔 채 기다려 주세요.';
      }
      if(topSince&&now-topSince>=TOP_WAIT){ended='top';break;}
      if(!atTop&&stallSince&&now-stallSince>=STALL_WAIT){ended='stall';break;}
      sc.scrollBy({top:-Math.max(80,sc.clientHeight*0.6),behavior:'instant'});
      await wait(atTop?500:120);
    }
    if(stopped)return;
    if(!rows.size)throw Error('글을 찾지 못했습니다. 메시지가 보이는지 확인해 주세요.');
    const sorted=ordered(),nums=[...seen].sort((a,b)=>a-b);
    const gap=ended==='stall'||nums.some((v,i)=>i>0&&v!==nums[i-1]+1);
    partial.remove();
    panel.style.borderColor=gap?'#a0522d':'#1f7a4d';panel.style.borderWidth='3px';
    title.textContent=(gap?'부분본으로 끝났어요 · ':'다 모았어요 · ')+rows.size.toLocaleString('ko-KR')+'개';
    info.replaceChildren();
    if(gap)say(ended==='stall'?'이전 글이 더 열리지 않아 멈췄어요. 앞부분이 빠졌을 수 있어요.':'중간에 빈 번호가 있어요. 빠진 글이 있을 수 있어요.','#8a3b12');
    say('처음 · '+sorted[0].text.slice(0,65));
    say('마지막 · '+sorted.at(-1).text.slice(-65));
    const link=document.createElement('a');
    prepareDownload(link,sorted,gap);
    link.textContent='대화 파일 저장';link.style.cssText='display:block;text-align:center;margin:10px 0 0;padding:12px 14px;border-radius:10px;background:#184e50;color:white;font:inherit;font-weight:700;text-decoration:none';
    const done=document.createElement('p');done.style.cssText='margin:8px 0 0;color:#1f5a3a;font:inherit';
    done.textContent='파일 받기를 시작했어요. 다운로드 알림이 안 보이면 위 버튼을 눌러 주세요.';
    let auto=true;link.addEventListener('click',()=>{if(auto)return;done.textContent='저장했어요. 다운로드 폴더에서 ‘위프_대화_’로 시작하는 파일을 찾아 주세요.';});
    panel.insertBefore(link,close);panel.insertBefore(done,close);close.textContent='닫기';
    try{navigator.vibrate&&navigator.vibrate(200);}catch(e){}
    release();
    setTimeout(()=>{try{link.click();}catch(e){}auto=false;},300);
  }catch(error){release();title.textContent='수집이 멈췄어요';info.textContent=error.message;close.textContent='닫기';}
})()
