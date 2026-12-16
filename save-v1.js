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
  title.setAttribute('role','status');
  close.textContent='수집 중단';
  close.style.cssText='background:#fff;color:#283439;border:1px solid #667777;border-radius:7px;padding:7px 14px;margin-top:10px;font:inherit';
  title.textContent='대화를 찾고 있어요';
  info.textContent='이 화면을 열어 두세요.';
  panel.append(title,info,close);document.body.append(panel);
  let stopped=false,url;
  close.onclick=()=>{stopped=true;panel.remove();if(url)setTimeout(()=>URL.revokeObjectURL(url),30000);};
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const start=location.href,rows=new Map();
  const collect=()=>{
    if(start!==location.href||!sc.isConnected)throw Error('대화방이 바뀌었습니다. 원하는 방에서 다시 시작해 주세요.');
    for(const el of sc.querySelectorAll('[data-item-index]')){
      const msg=el.querySelector('[data-message-id]');
      if(!msg)continue;
      const body=msg.querySelector('.mb-1.justify-start,.mb-1.justify-end');
      const text=(body||msg).innerText.trim();
      if(!text)continue;
      const who=body?(body.classList.contains('justify-end')?'나':'캐릭터'):'대화방 카드';
      rows.set(msg.dataset.messageId,{order:Number(el.dataset.itemIndex),who,text});
    }
    title.textContent='대화 '+rows.size.toLocaleString('ko-KR')+'개를 모았어요';
  };
  try{
    sc.scrollTop=sc.scrollHeight;await wait(700);sc.scrollTop=sc.scrollHeight;await wait(400);
    let still=0;
    while(!stopped&&still<28){
      const before=rows.size;collect();
      still=sc.scrollTop<1&&before===rows.size?still+1:0;
      sc.scrollBy(0,-Math.max(80,sc.clientHeight*0.6));
      await wait(sc.scrollTop<1?350:120);
    }
    if(stopped)return;
    if(!rows.size)throw Error('글을 찾지 못했습니다. 메시지가 보이는지 확인해 주세요.');
    const sorted=[...rows.values()].sort((a,b)=>a.order-b.order);
    const gap=sorted.some((r,i)=>i>0&&r.order!==sorted[i-1].order+1);
    info.replaceChildren();
    for(const line of [gap?'중간에 빈 번호가 있어요. 부분본으로 저장됩니다.':'처음과 끝이 맞는지 확인해 주세요.','처음 · '+sorted[0].text.slice(0,65),'마지막 · '+sorted.at(-1).text.slice(-65)]){
      const p=document.createElement('p');p.style.cssText='margin:6px 0;color:#283439;font:inherit';p.textContent=line;info.append(p);
    }
    const txt=sorted.map((r,i)=>'['+(i+1)+' | '+r.who+']\n'+r.text).join('\n\n');
    url=URL.createObjectURL(new Blob(['\uFEFF',txt],{type:'text/plain;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;link.download='위프_대화_'+(gap?'부분본_':'')+rows.size+'개.txt';
    link.textContent='대화 파일 저장';link.style.cssText='display:inline-block;margin:8px 10px 0 0;padding:8px 14px;border-radius:8px;background:#184e50;color:white;font:inherit;text-decoration:none';
    panel.insertBefore(link,close);close.textContent='닫기';
  }catch(error){title.textContent='수집이 멈췄어요';info.textContent=error.message;close.textContent='닫기';}
})()
