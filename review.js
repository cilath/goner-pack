/* GONER PACK 017: статусы позиций на экране проверки чека (без DOM; тот же код работает в app.js и в замерах tools/bench017.js).
   Порядок для каждой позиции (если сборщик не исправил её вручную):
   1) подтверждённое сборщиком исправление из обученного словаря 014 (точное совпадение исходного прочтения);
   2) решение по нейросети (017, ctc.js): auto — блюдо подставляется само («по нейросети»), suggest — до 3 вариантов одним нажатием,
      none — блюда нет в справочнике: текст OCR не подменяется (правило 010);
   3) прежнее сопоставление по тексту (matcher.js), если нейросетевого решения нет (Tesseract, вставленный текст, скриншот);
   Статусы: o — в справочнике (подтверждать не нужно), s — похоже, нужен один тап, u — нет в справочнике. Исходный текст OCR хранится в x.ocr. */
(function(r,f){const nd=typeof require==='function'&&typeof module==='object',m=f(nd?require('./matcher.js'):r.GPM,nd?require('./learning.js'):r.GPL);if(nd&&module.exports)module.exports=m;else r.GPR=m})(typeof self!=='undefined'?self:this,function(GPM,GPL){
'use strict';
const SAFE=['exact','alias','order','spacing'];
/* цена за единицу для записи справочника: самая свежая */
function priceMap(prices){const M=new Map();(prices||[]).forEach(p=>{if(!p||!p.k||!(p.unit>0))return;const e=M.get(p.k);if(!e||(p.t||0)>=(e.t||0))M.set(p.k,p)});return M}
function reviewItem(x,ctx,P){
 if(x.kind==='cutlery'){x.st='o';return x}
 if(x.ocr===undefined)x.ocr=x.name;
 if(x.qtyByPrice&&!x.qtyUser&&x.qtyRead!=null)x.qty=x.qtyRead;
 if(x._rd)x.doubt=(x.doubt||[]).filter(d=>!x._rd.includes(d));
 for(const k of ['_rd','price','priceOk','qtySug','qtyByPrice','qByPrice','sum','sumRaw','sumFix'])delete x[k];
 if(!x.userEdited){x.name=x.ocr;x.fixed=undefined;x.learned=false}
 let m=GPM.match(x.name,ctx.idx),dk=null;
 // Если оператор вводит своё название, похожее блюдо нельзя подставлять без подтверждения.
 if(x.userEdited&&m.st==='o'&&!SAFE.includes(m.how)&&m.name!==x.name)m={...m,st:'s',how:'manual-similar'};
 // 1) подтверждённое ранее правило; ручную правку не перезаписываем
 const rule=!x.userEdited&&GPL.key(x.name)===GPL.key(x.ocr)?GPL.resolve(x.ocr,ctx.rules,ctx.dict):null;
 const nn=!x.userEdited&&!rule&&x.nn&&ctx.dict&&ctx.dict.some(d=>d.n===x.nn.name)?x.nn:null;
 let cand=null;
 if(rule){m={st:'o',name:rule.target.n,how:'learned',alts:[],d:rule.target}}
 else if(nn&&nn.dec==='auto'){const d=ctx.dict.find(e=>e.n===nn.name);m={st:'o',name:nn.name,how:'neural',d,alts:[]}}
 else if(nn&&nn.dec==='suggest'){cand=nn.cands.map(c=>c.n).filter(n=>ctx.dict.some(d=>d.n===n)).slice(0,3);
  if(m.st==='o'&&SAFE.includes(m.how)&&m.name===cand[0]){/* текст строки точно совпал с лидером нейросети */}
  else m={st:'s',name:cand[0],how:'neural-suggest',alts:[]}}
 else if(nn&&nn.dec==='none'){ /* нейросеть: свободное прочтение лучше всех блюд — блюда нет в справочнике. Точное/переставленное совпадение текста оставляем, нечёткое — только предложение. */
  if(m.st==='o'&&!SAFE.includes(m.how))m={...m,st:'s',how:'similar'}}
 x.st=m.st;x.how=m.how;if(m.st==='o')dk=(m.d&&m.d.k)||null;
 x.gb=GPM.garbled(x.ocr||x.name);
 x.cand=m.st==='o'?[]:(cand&&cand.length?cand:GPL.alternatives(x.name,ctx.idx,GPM,3));
 x.sug=m.st==='s'?(m.name||''):'';
 if(m.st==='o'&&m.name!==x.name){x.fixed=x.ocr;x.name=m.name}
 x.dk=dk;return x}
function review(d,ctx){(d.items||[]).forEach(x=>reviewItem(x,ctx));return d}
return{review,reviewItem,priceMap}});
