'use strict';
const official='https://www.chemodanturtmn.ru/';
const social={tg:'https://t.me/chemodanturtmn',vk:'https://vk.com/4emodan_tur',reviews:'https://vk.com/topic-59884476_32634083'};
const tel='tel:+73452499529',email='mailto:dar757@mail.ru';
const mode=matchMedia('(max-width: 760px)'),host=document.querySelector('#hotspots'),landmarks=document.querySelector('#landmarks');
const modal=document.querySelector('#dialog'),head=document.querySelector('#dialog-title'),body=document.querySelector('#dialog-body');
const labels=['Таиланд','Египет','ОАЭ','Сочи'];
const defaultFilters={city:'Тюмень',country:'Любая страна',date:'',nights:'7–10',people:'2'};
const filters={...defaultFilters},keys=Object.keys(filters);
let current=0;
const A=(s,a,b,c,d,fn)=>[s,a,b,c,d,fn];
const desktop=[
 A('В начало',44,5,138,45,'top'),A('Туры',282,8,50,39,'#dest'),A('Горящие туры',341,8,97,39,official+'#hot'),A('О нас',443,8,41,39,'#team'),A('Отзывы',491,8,50,39,'#reviews'),A('Контакты',550,8,60,39,'#contacts'),A('Позвонить в агентство',704,7,111,40,tel),A('Telegram',818,7,39,40,social.tg),
 A('Подобрать с агентом',50,312,236,45,'agent'),
 A('Город вылета',64,451,125,50,'city'),A('Страна',191,451,139,50,'country'),A('Дата вылета',333,451,145,50,'date'),A('Число ночей',480,451,105,50,'nights'),A('Число туристов',587,451,122,50,'people'),A('Найти тур',713,450,127,53,'search'),
 A('Предыдущее направление',776,551,39,46,'prev'),A('Следующее направление',815,551,39,46,'next'),
 ...[[50,613,240,212],[299,613,177,212],[487,613,177,212],[673,613,176,212]].map((b,i)=>A(labels[i],...b,'dest'+i)),
 A('Обсудить поездку',48,1101,164,50,'agent'),A('Все отзывы в VK',47,1293,114,42,social.reviews),A('Предыдущие отзывы на сайте агентства',773,1343,42,45,official+'#reviews'),A('Следующие отзывы в VK',815,1343,41,45,social.reviews),
 A('Позвонить в агентство',571,1452,130,35,tel),A('Написать на почту',570,1485,100,26,email),A('Telegram',769,1448,84,38,social.tg),A('ВКонтакте',769,1486,84,37,social.vk)
];
const mobile=[
 A('В начало',12,4,185,54,'top'),A('Позвонить в агентство',286,10,44,45,tel),A('Меню',331,10,44,45,'menu'),A('Подобрать с агентом',31,305,328,61,'agent'),
 A('Город вылета',32,676,148,60,'city'),A('Страна',193,676,158,60,'country'),A('Дата вылета',32,737,148,60,'date'),A('Число ночей',193,737,158,60,'nights'),A('Число туристов',32,799,151,61,'people'),A('Найти тур',190,801,168,60,'search'),
 A('Предыдущее направление',288,916,42,47,'prev'),A('Следующее направление',331,916,43,47,'next'),
 ...[[20,976,170,202],[200,976,170,202],[20,1188,170,205],[200,1188,170,205]].map((b,i)=>A(labels[i],...b,'dest'+i)),
 A('Обсудить поездку',16,1649,223,63,'agent'),A('Все отзывы в VK',227,2026,146,52,social.reviews),A('Предыдущие отзывы на сайте агентства',288,2246,42,48,official+'#reviews'),A('Следующие отзывы в VK',331,2246,43,48,social.reviews),
 A('Позвонить в агентство',15,2510,171,47,tel),A('Написать на почту',15,2553,146,44,email),A('Telegram',15,2596,115,44,social.tg),A('ВКонтакте',135,2596,114,44,social.vk)
];
function open(title,...nodes){
 head.textContent=title;body.replaceChildren(...nodes);if(!modal.open)modal.showModal();document.querySelector('.close').focus({preventScroll:true});
}
function p(v,tag='p'){const n=document.createElement(tag);n.textContent=v;return n}
function link(v,href,kind='row'){const a=document.createElement('a');a.textContent=v;a.href=href;a.className=kind;return a}
function button(v,fn,kind='row'){const a=document.createElement('button');a.type='button';a.textContent=v;a.className=kind;a.onclick=fn;return a}
function focusSection(id){const e=document.getElementById(id);if(e){if(modal.open)modal.close();e.focus({preventScroll:true});e.scrollIntoView()}}
function edit(focus){
 const titles={city:'Город вылета',country:'Направление',date:'Дата вылета',nights:'Ночей',people:'Взрослых'};
 const options={city:['Тюмень','Екатеринбург'],country:['Любая страна',...labels],nights:['3–6','7–10','11–14','15 и больше'],people:['1','2','3','4','5']};
 open('Подбор тура',...Object.entries(titles).map(([k,t])=>{
   const lbl=document.createElement('label');lbl.textContent=t;const i=document.createElement(k==='date'?'input':'select');
   i.id='filter-'+k;
   if(k==='date')i.type='date';else options[k].forEach(v=>i.add(new Option(v,v)));
   i.value=filters[k];i.addEventListener('change',()=>{filters[k]=i.value});lbl.append(i);return lbl;
 }),p('Демо сохраняет параметры только в этой вкладке. Для цен и бронирования используйте поиск на официальном сайте: параметры нужно выбрать там заново.','small'),link('Открыть поиск тура ↗',official+'#tours','primary'));
 if(keys.includes(focus))document.getElementById('filter-'+focus).focus({preventScroll:true});
}
function act(fn){
 if(fn==='menu'){open('Чемодан-Тур',button('Туры',()=>focusSection('dest')),link('Горящие туры ↗',official+'#hot'),button('О нас',()=>focusSection('team')),button('Отзывы',()=>focusSection('reviews')),button('Контакты',()=>focusSection('contacts')),p('Интерактивное демо. Это не официальный сайт агентства.','small'));return}
 if(fn==='agent'){open('Обсудить поездку',p('Подбор и бронирование выполняет агентство. Демо не отправляет заявки.','small'),link('Позвонить: +7 (3452) 499-529',tel,'primary'),link('Открыть контакты агентства ↗',official+'#contacts'));return}
 if(fn==='prev'||fn==='next'){current=(current+(fn==='next'?1:3))%4;host.querySelector('[data-slot="dest'+current+'"]').focus();return}
 if(/^dest[0-3]$/.test(fn)){current=Number(fn.slice(-1));filters.country=labels[current];edit('country');return}
 if(fn==='top'){window.scrollTo(0,0);return}
 if(fn==='search'||keys.includes(fn))edit(fn);
}
function draw(){
 const m=mode.matches,[w,h]=m?[390,2666]:[900,1553.125];
 const locations=m?{dest:920,team:1452,reviews:2029,contacts:2328}:{dest:553,team:906,reviews:1248,contacts:1433};
 landmarks.replaceChildren(...Object.entries(locations).map(([id,y])=>{const x=p({dest:'Куда полетим?',team:'Кто соберёт ваш «Чемодан»?',reviews:'Отзывы',contacts:'Контакты турагентства'}[id],'h2');x.id=id;x.className='anchor sr';x.tabIndex=-1;x.style.top=(y/h*100)+'%';return x}));
 host.replaceChildren(...(m?mobile:desktop).map(([name,x,y,width,height,fn])=>{
   const nav=/^(https:|tel:|mailto:|#)/.test(fn);
   const item=document.createElement(nav?'a':'button');item.className='hit';item.setAttribute('aria-label',name);item.dataset.slot=fn;
   Object.assign(item.style,{left:(x/w*100)+'%',top:(y/h*100)+'%',width:(width/w*100)+'%',height:(height/h*100)+'%'});
   if(nav){item.href=fn;if(fn[0]==='#')item.addEventListener('click',e=>{e.preventDefault();focusSection(fn.slice(1));})}
   else{item.type='button';item.addEventListener('click',()=>act(fn));if(!['top','next','prev'].includes(fn))item.setAttribute('aria-haspopup','dialog')}
   return item;
 }));
}
modal.addEventListener('click',event=>{if(event.target===modal)modal.close()});
mode.addEventListener('change',draw);draw();
