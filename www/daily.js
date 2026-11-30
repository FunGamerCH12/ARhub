(()=>{
const $=s=>document.querySelector(s);
const ls=(k,d)=>{try{return JSON.parse(localStorage.getItem("schoolhub."+k))??d}catch{return d}};
const sv=(k,v)=>localStorage.setItem("schoolhub."+k,JSON.stringify(v));
const K=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const h=(t,a={},...c)=>{const e=document.createElement(t);Object.assign(e,a);e.append(...c);return e};
const card=h("section",{className:"dl"});
$("#home .home-header").after(card);
const sec=h("section",{className:"set-sec"});
$("#settings").append(sec);

function render(){
  const g=ls("goal",null),t3=ls("top3",{}),today=K(new Date());
  const items=t3.d===today?t3.items:[];
  card.replaceChildren();
  if(!g){
    const i=h("input",{placeholder:L("Satu target utama untuk 90 hari","One main goal for 90 days"),maxLength:80});
    card.append(h("div",{className:"dl-row"},i,h("button",{textContent:L("Mulai 90 hari","Start 90 days"),onclick:()=>{if(i.value.trim()){sv("goal",{title:i.value.trim(),start:today,id:""});render()}}})));
  }else{
    const n=Math.min(90,Math.floor((new Date(today+"T00:00")-new Date(g.start+"T00:00"))/864e5)+1);
    card.append(
      h("div",{className:"dl-n"},h("b",{textContent:n}),h("span",{textContent:"/90"})),
      h("p",{className:"dl-t",textContent:g.title}),
      h("i",{className:"dl-bar"},h("u",{style:"width:"+n/.9+"%"})),
      h("input",{value:g.id,placeholder:L("Aku orang yang...","I am someone who..."),maxLength:80,onchange:e=>{g.id=e.target.value;sv("goal",g)}}),
      h("button",{textContent:L("Ganti target","Change goal"),onclick:()=>{if(confirm(L("Hapus target ini?","Delete this goal?"))){localStorage.removeItem("schoolhub.goal");render()}}}));
  }
  const save=()=>{sv("top3",{d:today,items});render()};
  const a=h("input",{placeholder:items.length<3?L("Tambah prioritas hari ini","Add today's priority"):L("Maksimal 3 prioritas","Max 3 priorities"),disabled:items.length>=3,maxLength:80,onkeydown:e=>{if(e.key==="Enter"&&a.value.trim()){items.push({t:a.value.trim(),done:false});save()}}});
  card.append(h("h3",{textContent:L("3 prioritas hari ini","Top 3 today")}),
    h("ul",{className:"dl-l"},...items.map((x,j)=>h("li",{className:x.done?"on":""},
      h("input",{type:"checkbox",checked:x.done,onchange:e=>{x.done=e.target.checked;save()}}),
      h("span",{textContent:x.t}),
      h("button",{textContent:L("Hapus","Delete"),onclick:()=>{items.splice(j,1);save()}})))),a);
  const cells=[];
  try{const its=ls("routines",[]),log=ls("routineLog",{});
    for(let j=89;j>=0;j--){const d=new Date();d.setDate(d.getDate()-j);cells.push(h("i",{className:"hm "+rtDayInfo(K(d),d,null,its,log).state,title:K(d)}))}
  }catch{}
  card.append(h("h3",{textContent:L("90 hari terakhir","Last 90 days")}),h("div",{className:"dl-hm"},...cells));
}

function renderSet(){
  const seg=(k,d,o)=>h("div",{className:"seg"},...o.map(([v,l])=>h("button",{textContent:l,className:(prefs()[k]||d)===v?"on":"",onclick:()=>setPref(k,v)})));
  sec.replaceChildren(
    h("h3",{textContent:L("Tema","Theme")}),seg("theme","auto",[["auto",L("Otomatis","Auto")],["light",L("Terang","Light")],["dark",L("Gelap","Dark")]]),
    h("h3",{textContent:L("Bahasa","Language")}),seg("lang","id",[["id","Indonesia"],["en","English"]]));
}
addEventListener("prefs",()=>{render();renderSet()});
render();renderSet();
})();
