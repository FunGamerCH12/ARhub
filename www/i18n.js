(()=>{
const EN={"Saldo awal bulan":"Opening balance","Saldo":"Balance","Buka":"Open","Mulai":"Start","Lihat semua":"See all","Detail":"Details","aktif":"active","selesai":"done","Konsistensi":"Consistency","90 HARI TERAKHIR":"LAST 90 DAYS","Berhasil":"Done","Terlewat":"Missed","Istirahat":"Rest","PENGELUARAN BULAN INI":"SPENDING THIS MONTH","Anggaran":"Budget","jam":"h","menit":"min","Selamat datang.":"Welcome.","Fokus hari ini":"Focus today","Rutinitas hari ini":"Today's routine","Ringkasan tugas":"Task summary","Tugas terdekat":"Upcoming tasks","Keuangan":"Finance","Tugas":"Tasks","Fokus":"Focus","Catatan":"Notes","Lainnya":"More","Pengaturan":"Settings","Rutinitas":"Routine","Cadangan":"Backup","Ringkasan":"Summary","Template cepat":"Quick templates","Anggaran bulanan":"Monthly budget","Transaksi baru":"New transaction","Catatan baru":"New note","Tugas baru":"New task","Kegiatan baru":"New activity","Semua tugas":"All tasks","Mulai sesuatu":"Start something","Per kategori":"By category","Pengeluaran 6 bulan":"6-month spending","DAFTAR PEKERJAAN":"TO-DO LIST","KONSISTENSI":"CONSISTENCY","PROGRAM HARIAN":"DAILY PROGRAM","NOTIFIKASI":"NOTIFICATIONS","HARI INI":"TODAY","MINGGU INI":"THIS WEEK","PRAKTIS":"QUICK","ANGGARAN":"BUDGET","TREN":"TREND","RINCIAN":"DETAILS","PREFERENSI":"PREFERENCES","Memuat...":"Loading..."};
let p;try{p=window.OrbitDataCore?(window.OrbitDataCore.read("schoolhub.prefs",{})||{}):(JSON.parse(localStorage.getItem("schoolhub.prefs"))||{})}catch{p={}}
window.L=(id,en)=>p.lang==="en"?en:id;
window.prefs=()=>p;
const orig=new WeakMap();
function walk(r){const w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const o=orig.has(n)?orig.get(n):n.nodeValue,k=o.trim();if(!EN[k])continue;orig.set(n,o);n.nodeValue=p.lang==="en"?o.replace(k,EN[k]):o}}
const mq=matchMedia("(prefers-color-scheme: light)");
function theme(){const t=p.theme||"auto";document.documentElement.dataset.theme=t==="auto"?(mq.matches?"light":"dark"):t;const m=document.querySelector('meta[name=theme-color]');if(m)m.content=document.documentElement.dataset.theme==="light"?"#F4F4F6":"#0E0E10"}
window.setPref=(k,v)=>{
const previous=p[k];
p[k]=v;
try{
  if(window.OrbitDataCore)window.OrbitDataCore.write("schoolhub.prefs",p);else localStorage.setItem("schoolhub.prefs",JSON.stringify(p));
}catch(error){
  p[k]=previous;
  console.warn("Gagal menyimpan preferensi Orbit:",error);
  if(typeof window.showAlert==="function") window.showAlert(L("Preferensi tidak tersimpan. Periksa ruang penyimpanan perangkat.","Preferences could not be saved. Check device storage."));
  return false;
}
theme();document.documentElement.lang=p.lang||"id";walk(document.body);dispatchEvent(new Event("prefs"));return true;
};
theme();mq.addEventListener("change",theme);
document.documentElement.lang=p.lang||"id";
walk(document.body);
new MutationObserver(()=>{if(p.lang==="en")walk(document.body)}).observe(document.body,{childList:true,subtree:true});
})();
