import { useState, useRef, useCallback, useEffect } from "react";

// ─── FIREBASE CONFIG ─────────────────────────────────────────────────
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyA26_lzbsaiQs1HGj3EkEpfXUU6Ruw2Djc",
  authDomain: "ls-financeiro.firebaseapp.com",
  projectId: "ls-financeiro",
  storageBucket: "ls-financeiro.firebasestorage.app",
  messagingSenderId: "849191210052",
  appId: "1:849191210052:web:fa2f5d71e38c01a2118011",
};

let db = null;
let firebaseReady = false;

async function initFirebase() {
  if (firebaseReady) return;
  try {
    const { initializeApp, getApps } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js");
    const { getFirestore, doc, setDoc, getDoc, onSnapshot } = await import("https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js");
    if (!getApps().length) initializeApp(FIREBASE_CONFIG);
    db = getFirestore();
    firebaseReady = true;
    window._fsDoc = doc;
    window._fsSetDoc = setDoc;
    window._fsGetDoc = getDoc;
    window._fsOnSnapshot = onSnapshot;
  } catch(e) { console.warn("Firebase erro:", e.message); }
}

async function saveToFirebase(data) {
  if (!firebaseReady || !db) return false;
  try {
    await window._fsSetDoc(window._fsDoc(db, "appdata", "luciano_pessoal_main"), { data: JSON.stringify(data), updatedAt: Date.now() });
    return true;
  } catch(e) { return false; }
}

async function loadFromFirebase() {
  if (!firebaseReady || !db) return null;
  try {
    const snap = await window._fsGetDoc(window._fsDoc(db, "appdata", "luciano_pessoal_main"));
    if (snap.exists()) return JSON.parse(snap.data().data);
    return null;
  } catch { return null; }
}

function subscribeFirebase(callback) {
  if (!firebaseReady || !db) return () => {};
  try {
    return window._fsOnSnapshot(window._fsDoc(db, "appdata", "luciano_pessoal_main"), (snap) => {
      if (snap.exists()) { try { callback(JSON.parse(snap.data().data)); } catch {} }
    });
  } catch { return () => {}; }
}

const STORAGE_KEY = "luciano_pessoal_v1";
const MESES = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
const fmt = (v) => `R$ ${Number(v||0).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}`;
const mesAtual = () => { const d=new Date(); return `${MESES[d.getMonth()]}/${d.getFullYear()}`; };

const defaultData = {
  config: {
    metaRenda: 15000,
    metaReserva: 10000,
    catsEntrada: ["Pró-labore / Salário","Renda Extra","Outras Entradas"],
    catsSaida: ["Moradia","Alimentação","Transporte","Saúde","Educação","Lazer","Pagamento de Dívida","Outros"],
  },
  lancamentos: [],
  dividas: {
    urgentes: [
      { id:1, credor:"Mãe (empréstimo)", total:5000, pago:0, vencimento:"Imediato" },
      { id:2, credor:"Luz ap janeiro", total:620, pago:0, vencimento:"25/02/26" },
      { id:3, credor:"Luz ap fevereiro", total:702, pago:0, vencimento:"25/03/26" },
      { id:4, credor:"Luz ap março", total:596, pago:0, vencimento:"27/04/26" },
      { id:5, credor:"Prestação carro", total:1400, pago:0, vencimento:"01/04/26" },
      { id:6, credor:"Vivo pessoal", total:222, pago:0, vencimento:"17/04" },
    ],
    antigas: [
      { id:7, credor:"Cartão Nubank", total:1700, pago:0, vencimento:"Negociar" },
      { id:8, credor:"Santander", total:5700, pago:0, vencimento:"Negociar" },
      { id:9, credor:"Banco Inter", total:8500, pago:0, vencimento:"Negociar" },
      { id:10, credor:"Dívida Aluguel Lisani", total:5000, pago:0, vencimento:"Negociar" },
    ]
  },
  despesas: [
    { id:1, nome:"Aluguel Ap", valor:2540, dia:10, categoria:"Moradia", pago:false },
    { id:2, nome:"Despesas ap", valor:150, dia:10, categoria:"Moradia", pago:false },
    { id:3, nome:"Luz ap", valor:300, dia:25, categoria:"Moradia", pago:false },
    { id:4, nome:"Prestação Carro", valor:1400, dia:15, categoria:"Transporte", pago:false },
    { id:5, nome:"Gasolina", valor:400, dia:1, categoria:"Transporte", pago:false },
    { id:6, nome:"Mercado", valor:1200, dia:1, categoria:"Alimentação", pago:false },
    { id:7, nome:"Vivo pessoal", valor:105, dia:17, categoria:"Serviços", pago:false },
    { id:8, nome:"Cigarro", valor:150, dia:1, categoria:"Pessoal", pago:false },
    { id:9, nome:"iCloud", valor:20, dia:23, categoria:"Pessoal", pago:false },
  ],
  metas: [
    { id:1, fase:1, acao:"Pagar mãe — R$3k agora + R$2k dia 30", valor:5000, status:"pendente", prazo:"Este mês" },
    { id:2, fase:1, acao:"Quitar luz ap (3 contas atrasadas)", valor:1918, status:"pendente", prazo:"Urgente" },
    { id:3, fase:1, acao:"Pagar prestação carro atrasada", valor:1400, status:"pendente", prazo:"Urgente" },
    { id:4, fase:1, acao:"Pagar Vivo pessoal atrasada", valor:222, status:"pendente", prazo:"Urgente" },
    { id:5, fase:1, acao:"Cortar saídas e lazer — 60 dias", valor:0, status:"em_andamento", prazo:"60 dias" },
    { id:6, fase:2, acao:"Negociar Nubank (desconto no app)", valor:1700, status:"pendente", prazo:"Dia 30" },
    { id:7, fase:2, acao:"Negociar Inter e Santander", valor:14200, status:"pendente", prazo:"Dia 60" },
    { id:8, fase:2, acao:"Anotar entradas/saídas todo dia", valor:0, status:"pendente", prazo:"Hábito" },
    { id:9, fase:2, acao:"Separar financeiro pessoal x empresa", valor:0, status:"pendente", prazo:"Imediato" },
    { id:10, fase:3, acao:"Iniciar reserva de emergência (meta R$10k)", valor:10000, status:"pendente", prazo:"6 meses" },
    { id:11, fase:3, acao:"Zerar dívidas pessoais", valor:20900, status:"pendente", prazo:"12 meses" },
  ],
  config_fases: [
    { num:1, label:"FASE 1 — Apagar Incêndio", sub:"0 a 30 dias", color:"red" },
    { num:2, label:"FASE 2 — Estabilização", sub:"30 a 90 dias", color:"yellow" },
    { num:3, label:"FASE 3 — Construção", sub:"90 dias em diante", color:"green" },
  ],
  historico: [],
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Mono:wght@400;500&display=swap');
  *{box-sizing:border-box;margin:0;padding:0}
  :root{
    --bg:#080810;--surf:#0e0e1a;--card:#12121f;--border:#1a1a2e;
    --green:#05d890;--green-dim:#05d89015;
    --red:#ff3355;--red-dim:#ff335515;
    --yellow:#ffcc00;--yellow-dim:#ffcc0015;
    --blue:#38bdf8;--blue-dim:#38bdf815;
    --orange:#fb923c;--orange-dim:#fb923c15;
    --purple:#a78bfa;--purple-dim:#a78bfa15;
    --text:#eeeef5;--muted:#52526e;
    --font:'Syne',sans-serif;--mono:'DM Mono',monospace;
  }
  body{background:var(--bg);color:var(--text);font-family:var(--font);-webkit-font-smoothing:antialiased}
  input,select,button,textarea{font-family:var(--font)}
  input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none}
  ::-webkit-scrollbar{width:3px;height:3px}
  ::-webkit-scrollbar-track{background:transparent}
  ::-webkit-scrollbar-thumb{background:var(--border);border-radius:99px}
  .fi{animation:fi .2s ease both}
  @keyframes fi{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
  .mo{position:fixed;inset:0;background:rgba(0,0,0,.85);backdrop-filter:blur(4px);z-index:1000;display:flex;align-items:center;justify-content:center;padding:16px}
  .mb{background:var(--card);border:1px solid var(--border);border-radius:20px;padding:24px;width:100%;max-width:440px;max-height:88vh;overflow-y:auto}
  input::placeholder{color:var(--muted)}
`;

// ─── PRIMITIVES ───
const Card = ({children,style={},cn=""})=>(
  <div className={`fi ${cn}`} style={{background:"var(--card)",border:"1px solid var(--border)",borderRadius:14,padding:18,...style}}>{children}</div>
);
const Badge = ({color="green",children,style={}})=>(
  <span style={{background:`var(--${color}-dim)`,color:`var(--${color})`,border:`1px solid var(--${color})30`,borderRadius:5,padding:"2px 8px",fontSize:10,fontWeight:700,letterSpacing:".8px",textTransform:"uppercase",...style}}>{children}</span>
);
const Btn = ({onClick,color="green",children,style={},sm=false,disabled=false})=>(
  <button disabled={disabled} onClick={onClick}
    style={{background:`var(--${color}-dim)`,color:`var(--${color})`,border:`1px solid var(--${color})30`,borderRadius:8,padding:sm?"5px 12px":"10px 20px",fontSize:sm?11:13,fontWeight:700,cursor:disabled?"not-allowed":"pointer",transition:"all .15s",opacity:disabled?.5:1,letterSpacing:".3px",...style}}
    onMouseEnter={e=>{if(!disabled){e.currentTarget.style.background=`var(--${color})`;e.currentTarget.style.color="#000"}}}
    onMouseLeave={e=>{if(!disabled){e.currentTarget.style.background=`var(--${color}-dim)`;e.currentTarget.style.color=`var(--${color})`}}}
  >{children}</button>
);
const Inp = ({value,onChange,placeholder,type="text",style={},onKeyDown})=>(
  <input value={value} onChange={onChange} placeholder={placeholder} type={type} onKeyDown={onKeyDown}
    style={{background:"#0a0a14",border:"1px solid var(--border)",borderRadius:8,padding:"8px 12px",color:"var(--blue)",fontSize:13,width:"100%",outline:"none",fontFamily:"var(--mono)",...style}}/>
);
const Sel = ({value,onChange,options,style={}})=>(
  <select value={value} onChange={onChange} style={{background:"#0a0a14",border:"1px solid var(--border)",borderRadius:8,padding:"8px 12px",color:"var(--text)",fontSize:12,width:"100%",outline:"none",...style}}>
    {options.map(o=>typeof o==="string"?<option key={o} value={o}>{o}</option>:<option key={o.v} value={o.v}>{o.l}</option>)}
  </select>
);
const Lbl = ({children})=><div style={{fontSize:10,color:"var(--muted)",marginBottom:4,textTransform:"uppercase",letterSpacing:1.2,fontWeight:600}}>{children}</div>;
const Sec = ({children,color="green",dot=true})=>(
  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:14}}>
    {dot&&<div style={{width:6,height:6,borderRadius:"50%",background:`var(--${color})`,flexShrink:0}}/>}
    <span style={{fontSize:11,fontWeight:700,color:`var(--${color})`,textTransform:"uppercase",letterSpacing:1.8}}>{children}</span>
  </div>
);
const Stat = ({label,value,color="green",sub,big=false})=>(
  <Card style={{flex:1,minWidth:120}}>
    <div style={{fontSize:9,color:"var(--muted)",textTransform:"uppercase",letterSpacing:1.5,fontWeight:700,marginBottom:6}}>{label}</div>
    <div style={{fontSize:big?22:17,fontWeight:800,color:`var(--${color})`,fontFamily:"var(--mono)",lineHeight:1}}>{value}</div>
    {sub&&<div style={{fontSize:9,color:"var(--muted)",marginTop:4}}>{sub}</div>}
  </Card>
);
const Modal = ({title,onClose,children,color="green"})=>(
  <div className="mo" onClick={e=>e.target===e.currentTarget&&onClose()}>
    <div className="mb fi">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <span style={{fontWeight:800,fontSize:15,color:`var(--${color})`}}>{title}</span>
        <button onClick={onClose} style={{background:"none",border:"none",cursor:"pointer",color:"var(--muted)",fontSize:18,lineHeight:1}}>✕</button>
      </div>
      {children}
    </div>
  </div>
);

const TABS=[
  {key:"dashboard",label:"Início",emoji:"🏠"},
  {key:"lancamentos",label:"Lançar",emoji:"➕"},
  {key:"despesas",label:"Despesas",emoji:"📋"},
  {key:"dividas",label:"Dívidas",emoji:"💣"},
  {key:"historico",label:"Histórico",emoji:"📅"},
  {key:"metas",label:"Metas",emoji:"🎯"},
  {key:"config",label:"Config",emoji:"⚙️"},
];

export default function App() {
  const [tab,setTab]=useState("dashboard");
  const [syncStatus,setSyncStatus]=useState("syncing");
  const [data,setData]=useState(()=>{
    try{const s=localStorage.getItem(STORAGE_KEY);if(!s)return defaultData;const p=JSON.parse(s);return{...defaultData,...p,config:{...defaultData.config,...(p.config||{})}};}catch{return defaultData;}
  });
  const fileRef=useRef();
  const saveTimer=useRef(null);

  useEffect(()=>{
    setSyncStatus("syncing");
    initFirebase().then(async()=>{
      const cloud=await loadFromFirebase();
      if(cloud){
        const merged={...defaultData,...cloud,config:{...defaultData.config,...(cloud.config||{})}};
        setData(merged);
        try{localStorage.setItem(STORAGE_KEY,JSON.stringify(merged));}catch{}
      }
      setSyncStatus("synced");
      subscribeFirebase((cloud)=>{
        const merged={...defaultData,...cloud,config:{...defaultData.config,...(cloud.config||{})}};
        setData(merged);
        try{localStorage.setItem(STORAGE_KEY,JSON.stringify(merged));}catch{}
        setSyncStatus("synced");
      });
    }).catch(()=>setSyncStatus("error"));
  },[]);

  const save=useCallback((nd)=>{
    setData(nd);
    try{localStorage.setItem(STORAGE_KEY,JSON.stringify(nd));}catch{}
    setSyncStatus("syncing");
    if(saveTimer.current)clearTimeout(saveTimer.current);
    saveTimer.current=setTimeout(async()=>{
      const ok=await saveToFirebase(nd);
      setSyncStatus(ok?"synced":"error");
    },1500);
  },[]);

  const exportData=()=>{
    const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob);const a=document.createElement("a");
    a.href=url;a.download=`luciano-pessoal-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(url);
  };
  const importData=(e)=>{
    const file=e.target.files[0];if(!file)return;
    const r=new FileReader();r.onload=(ev)=>{try{const p=JSON.parse(ev.target.result);save({...defaultData,...p});alert("✅ Importado!");}catch{alert("❌ Arquivo inválido.");}};
    r.readAsText(file);e.target.value="";
  };

  const mes=mesAtual();
  const lancMes=data.lancamentos.filter(l=>l.mes===mes);
  const totalE=lancMes.filter(l=>l.tipo==="ENTRADA").reduce((s,l)=>s+l.valor,0);
  const totalS=lancMes.filter(l=>l.tipo==="SAÍDA").reduce((s,l)=>s+l.valor,0);
  const saldo=totalE-totalS;
  const totalDiv=[...data.dividas.urgentes,...data.dividas.antigas].reduce((s,d)=>s+(d.total-d.pago),0);

  return(
    <div style={{minHeight:"100vh",background:"var(--bg)",paddingBottom:80}}>
      <style>{css}</style>
      <input type="file" ref={fileRef} accept=".json" style={{display:"none"}} onChange={importData}/>

      {/* HEADER */}
      <div style={{background:"var(--surf)",borderBottom:"1px solid var(--border)",padding:"12px 18px",position:"sticky",top:0,zIndex:100}}>
        <div style={{maxWidth:860,margin:"0 auto",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <div style={{fontWeight:800,fontSize:14,letterSpacing:".5px",color:"var(--text)"}}>LUCIANO SALOMÃO</div>
            <div style={{fontSize:9,color:"var(--muted)",letterSpacing:2,marginTop:1}}>FINANÇAS PESSOAIS</div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{textAlign:"right"}}>
              <div style={{fontSize:9,color:"var(--muted)",letterSpacing:1}}>{mes.toUpperCase()}</div>
              <div style={{fontFamily:"var(--mono)",fontWeight:700,fontSize:14,color:saldo>=0?"var(--green)":"var(--red)"}}>{fmt(saldo)}</div>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:5,padding:"3px 10px",borderRadius:20,background:syncStatus==="synced"?"var(--green-dim)":syncStatus==="syncing"?"var(--yellow-dim)":"var(--red-dim)",border:`1px solid ${syncStatus==="synced"?"#22c55e30":syncStatus==="syncing"?"#ffd60a30":"#ff406030"}`}}>
              <div style={{width:6,height:6,borderRadius:"50%",background:syncStatus==="synced"?"var(--green)":syncStatus==="syncing"?"var(--yellow)":"var(--red)",animation:syncStatus==="syncing"?"pulse 1s infinite":"none"}}/>
              <span style={{fontSize:9,fontWeight:700,color:syncStatus==="synced"?"var(--green)":syncStatus==="syncing"?"var(--yellow)":"var(--red)",letterSpacing:1}}>
                {syncStatus==="synced"?"NUVEM":syncStatus==="syncing"?"SALVANDO...":"OFFLINE"}
              </span>
            </div>
            <Btn sm color="blue" onClick={exportData}>⬇ Export</Btn>
            <Btn sm color="orange" onClick={()=>fileRef.current.click()}>⬆ Import</Btn>
          </div>
        </div>
      </div>

      {/* TABS */}
      <div style={{background:"var(--surf)",borderBottom:"1px solid var(--border)",overflowX:"auto",position:"sticky",top:53,zIndex:99}}>
        <div style={{maxWidth:860,margin:"0 auto",display:"flex"}}>
          {TABS.map(t=>{const active=tab===t.key;return(
            <button key={t.key} onClick={()=>setTab(t.key)} style={{background:"none",border:"none",padding:"10px 12px",color:active?"var(--green)":"var(--muted)",borderBottom:active?"2px solid var(--green)":"2px solid transparent",cursor:"pointer",fontSize:10,fontWeight:700,whiteSpace:"nowrap",display:"flex",alignItems:"center",gap:5,letterSpacing:".5px",textTransform:"uppercase"}}>
              <span>{t.emoji}</span>{t.label}
            </button>
          );})}
        </div>
      </div>

      <div style={{maxWidth:860,margin:"0 auto",padding:"18px 14px"}}>
        {tab==="dashboard"   &&<Dashboard data={data} mes={mes} totalE={totalE} totalS={totalS} saldo={saldo} totalDiv={totalDiv} save={save}/>}
        {tab==="lancamentos" &&<Lancamentos data={data} save={save}/>}
        {tab==="despesas"    &&<Despesas data={data} save={save}/>}
        {tab==="dividas"     &&<Dividas data={data} save={save}/>}
        {tab==="historico"   &&<Historico data={data} save={save}/>}
        {tab==="metas"       &&<Metas data={data} save={save}/>}
        {tab==="config"      &&<Config data={data} save={save}/>}
      </div>
    </div>
  );
}

// ══ DASHBOARD ══════════════════════════════════════════════════════
function Dashboard({data,mes,totalE,totalS,saldo,totalDiv,save}){
  const cfg=data.config;
  const pct=cfg.metaRenda>0?Math.min((totalE/cfg.metaRenda)*100,100):0;
  const lancMes=data.lancamentos.filter(l=>l.mes===mes);
  const eByC=cfg.catsEntrada.map(cat=>({cat,val:lancMes.filter(l=>l.tipo==="ENTRADA"&&l.categoria===cat).reduce((s,l)=>s+l.valor,0)}));
  const sByC=cfg.catsSaida.map(cat=>({cat,val:lancMes.filter(l=>l.tipo==="SAÍDA"&&l.categoria===cat).reduce((s,l)=>s+l.valor,0)}));
  const despPendentes=data.despesas.filter(d=>!d.pago).reduce((s,d)=>s+d.valor,0);
  const totalDespesas=data.despesas.reduce((s,d)=>s+d.valor,0);

  return(
    <div className="fi">
      {/* SALDO DESTAQUE */}
      <Card style={{marginBottom:14,background:"linear-gradient(135deg,#0d0d1f,#12122a)",border:"1px solid var(--border)"}}>
        <div style={{fontSize:10,color:"var(--muted)",letterSpacing:2,textTransform:"uppercase",marginBottom:6}}>Saldo de {mes}</div>
        <div style={{fontFamily:"var(--mono)",fontSize:36,fontWeight:800,color:saldo>=0?"var(--green)":"var(--red)",lineHeight:1,marginBottom:10}}>{fmt(saldo)}</div>
        <div style={{display:"flex",gap:16}}>
          <div><div style={{fontSize:9,color:"var(--muted)",marginBottom:2}}>ENTRADAS</div><div style={{fontFamily:"var(--mono)",fontSize:14,fontWeight:700,color:"var(--green)"}}>{fmt(totalE)}</div></div>
          <div style={{width:1,background:"var(--border)"}}/>
          <div><div style={{fontSize:9,color:"var(--muted)",marginBottom:2}}>SAÍDAS</div><div style={{fontFamily:"var(--mono)",fontSize:14,fontWeight:700,color:"var(--red)"}}>{fmt(totalS)}</div></div>
          <div style={{width:1,background:"var(--border)"}}/>
          <div><div style={{fontSize:9,color:"var(--muted)",marginBottom:2}}>DÍVIDAS</div><div style={{fontFamily:"var(--mono)",fontSize:14,fontWeight:700,color:"var(--orange)"}}>{fmt(totalDiv)}</div></div>
        </div>
      </Card>

      {/* META RENDA */}
      <Card style={{marginBottom:14}}>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:8,alignItems:"flex-end"}}>
          <Sec color="yellow">Meta de Renda — {fmt(cfg.metaRenda)}/mês</Sec>
          <span style={{fontFamily:"var(--mono)",fontWeight:700,color:"var(--yellow)",fontSize:13}}>{pct.toFixed(0)}%</span>
        </div>
        <div style={{background:"var(--border)",borderRadius:99,height:7,overflow:"hidden",marginBottom:6}}>
          <div style={{height:"100%",width:`${pct}%`,background:"linear-gradient(90deg,var(--yellow),var(--green))",borderRadius:99,transition:"width .6s ease"}}/>
        </div>
        <div style={{fontSize:10,color:"var(--muted)",textAlign:"right"}}>Altere em Configurações</div>
      </Card>

      {/* DESPESAS DO MÊS */}
      <Card style={{marginBottom:14}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
          <Sec color="orange">Despesas Fixas do Mês</Sec>
          <div style={{fontFamily:"var(--mono)",fontSize:12,color:"var(--orange)",fontWeight:700}}>{fmt(totalDespesas-despPendentes)} / {fmt(totalDespesas)}</div>
        </div>
        <div style={{background:"var(--border)",borderRadius:99,height:5,overflow:"hidden",marginBottom:8}}>
          <div style={{height:"100%",width:`${totalDespesas>0?((totalDespesas-despPendentes)/totalDespesas)*100:0}%`,background:"var(--orange)",borderRadius:99,transition:"width .4s"}}/>
        </div>
        <div style={{fontSize:11,color:"var(--muted)"}}>{data.despesas.filter(d=>d.pago).length} de {data.despesas.length} despesas pagas — {fmt(despPendentes)} pendente</div>
      </Card>

      {/* ENTRADAS / SAÍDAS POR CATEGORIA */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:14}}>
        <Card>
          <Sec color="green">Entradas</Sec>
          {eByC.map(({cat,val})=>(<div key={cat} style={{display:"flex",justifyContent:"space-between",padding:"4px 0",borderBottom:"1px solid var(--border)"}}>
            <span style={{fontSize:11,color:"var(--muted)"}}>{cat}</span>
            <span style={{fontFamily:"var(--mono)",fontSize:11,color:val>0?"var(--green)":"var(--muted)",fontWeight:600}}>{fmt(val)}</span>
          </div>))}
          <div style={{display:"flex",justifyContent:"space-between",marginTop:7}}>
            <span style={{fontSize:11,fontWeight:700}}>TOTAL</span>
            <span style={{fontFamily:"var(--mono)",fontWeight:700,color:"var(--green)",fontSize:12}}>{fmt(totalE)}</span>
          </div>
        </Card>
        <Card>
          <Sec color="red">Saídas</Sec>
          {sByC.map(({cat,val})=>(<div key={cat} style={{display:"flex",justifyContent:"space-between",padding:"4px 0",borderBottom:"1px solid var(--border)"}}>
            <span style={{fontSize:11,color:"var(--muted)"}}>{cat}</span>
            <span style={{fontFamily:"var(--mono)",fontSize:11,color:val>0?"var(--red)":"var(--muted)",fontWeight:600}}>{fmt(val)}</span>
          </div>))}
          <div style={{display:"flex",justifyContent:"space-between",marginTop:7}}>
            <span style={{fontSize:11,fontWeight:700}}>TOTAL</span>
            <span style={{fontFamily:"var(--mono)",fontWeight:700,color:"var(--red)",fontSize:12}}>{fmt(totalS)}</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ══ LANÇAMENTOS ═════════════════════════════════════════════════════
function Lancamentos({data,save}){
  const [form,setForm]=useState({data:new Date().toLocaleDateString("pt-BR"),mes:mesAtual(),descricao:"",tipo:"ENTRADA",categoria:data.config.catsEntrada[0],valor:""});
  const [filtro,setFiltro]=useState(mesAtual());
  const cats=form.tipo==="ENTRADA"?data.config.catsEntrada:data.config.catsSaida;
  const meses=[...new Set(data.lancamentos.map(l=>l.mes))];
  if(!meses.includes(filtro))meses.unshift(filtro);
  const lista=data.lancamentos.filter(l=>l.mes===filtro);
  const sorted=[...lista].sort((a,b)=>b.id-a.id);
  const tE=lista.filter(l=>l.tipo==="ENTRADA").reduce((s,l)=>s+l.valor,0);
  const tS=lista.filter(l=>l.tipo==="SAÍDA").reduce((s,l)=>s+l.valor,0);
  const add=()=>{if(!form.descricao||!form.valor)return;save({...data,lancamentos:[...data.lancamentos,{...form,id:Date.now(),valor:+form.valor}]});setForm(f=>({...f,descricao:"",valor:""}));};
  const del=(id)=>save({...data,lancamentos:data.lancamentos.filter(l=>l.id!==id)});

  return(
    <div className="fi">
      <Card style={{marginBottom:16}}>
        <Sec color="green">Novo Lançamento</Sec>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10}}>
          <div><Lbl>Data</Lbl><Inp value={form.data} onChange={e=>setForm(f=>({...f,data:e.target.value}))} placeholder="01/05/2026"/></div>
          <div><Lbl>Mês/Ano</Lbl><Inp value={form.mes} onChange={e=>setForm(f=>({...f,mes:e.target.value}))} placeholder="Mai/2026"/></div>
        </div>
        <div style={{marginBottom:10}}><Lbl>Descrição</Lbl><Inp value={form.descricao} onChange={e=>setForm(f=>({...f,descricao:e.target.value}))} placeholder="Ex: Pró-labore maio"/></div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:12}}>
          <div><Lbl>Tipo</Lbl><Sel value={form.tipo} options={["ENTRADA","SAÍDA"]} onChange={e=>{const t=e.target.value;setForm(f=>({...f,tipo:t,categoria:t==="ENTRADA"?data.config.catsEntrada[0]:data.config.catsSaida[0]}));}}/></div>
          <div><Lbl>Categoria</Lbl><Sel value={form.categoria} options={cats} onChange={e=>setForm(f=>({...f,categoria:e.target.value}))}/></div>
          <div><Lbl>Valor (R$)</Lbl><Inp type="number" value={form.valor} onChange={e=>setForm(f=>({...f,valor:e.target.value}))} placeholder="0.00"/></div>
        </div>
        <Btn onClick={add} color="green" style={{width:"100%"}}>+ ADICIONAR</Btn>
      </Card>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:14}}>
        <Stat label="Entradas" value={fmt(tE)} color="green"/>
        <Stat label="Saídas" value={fmt(tS)} color="red"/>
        <Stat label="Saldo" value={fmt(tE-tS)} color={tE-tS>=0?"green":"red"}/>
      </div>

      <div style={{display:"flex",gap:7,marginBottom:14,overflowX:"auto",paddingBottom:4}}>
        {meses.map(m=>(
          <button key={m} onClick={()=>setFiltro(m)} style={{background:filtro===m?"var(--green)":"var(--card)",color:filtro===m?"#000":"var(--muted)",border:"1px solid var(--border)",borderRadius:20,padding:"4px 12px",fontSize:10,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap",letterSpacing:".5px"}}>{m}</button>
        ))}
      </div>

      <div style={{display:"flex",flexDirection:"column",gap:7}}>
        {sorted.length===0&&<Card><div style={{textAlign:"center",color:"var(--muted)",padding:20,fontSize:12}}>Nenhum lançamento em {filtro}.</div></Card>}
        {sorted.map(l=>(
          <Card key={l.id} style={{padding:"10px 14px"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div style={{flex:1}}>
                <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:3}}>
                  <Badge color={l.tipo==="ENTRADA"?"green":"red"} style={{fontSize:8}}>{l.tipo}</Badge>
                  <span style={{fontSize:10,color:"var(--muted)"}}>{l.data} · {l.mes}</span>
                </div>
                <div style={{fontSize:13,fontWeight:700,marginBottom:1}}>{l.descricao}</div>
                <div style={{fontSize:10,color:"var(--muted)"}}>{l.categoria}</div>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <span style={{fontFamily:"var(--mono)",fontWeight:700,fontSize:14,color:l.tipo==="ENTRADA"?"var(--green)":"var(--red)"}}>{l.tipo==="SAÍDA"?"-":"+"}{fmt(l.valor)}</span>
                <button onClick={()=>del(l.id)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--muted)",fontSize:14}}>🗑</button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ══ DESPESAS ════════════════════════════════════════════════════════
function Despesas({data,save}){
  const [form,setForm]=useState({nome:"",valor:"",dia:"",categoria:"Moradia",pago:false});
  const cats=["Moradia","Alimentação","Transporte","Saúde","Educação","Serviços","Pessoal","Outros"];
  const total=data.despesas.reduce((s,d)=>s+d.valor,0);
  const pagas=data.despesas.filter(d=>d.pago).reduce((s,d)=>s+d.valor,0);
  const sorted=[...data.despesas].sort((a,b)=>a.dia-b.dia);
  const catColors={Moradia:"blue",Alimentação:"green",Transporte:"orange",Saúde:"red",Educação:"purple",Serviços:"yellow",Pessoal:"red",Outros:"muted"};

  const add=()=>{if(!form.nome||!form.valor)return;save({...data,despesas:[...data.despesas,{...form,id:Date.now(),valor:+form.valor,dia:+form.dia}]});setForm({nome:"",valor:"",dia:"",categoria:"Moradia",pago:false});};
  const del=(id)=>save({...data,despesas:data.despesas.filter(d=>d.id!==id)});
  const toggle=(id)=>save({...data,despesas:data.despesas.map(d=>d.id===id?{...d,pago:!d.pago}:d)});
  const reset=()=>save({...data,despesas:data.despesas.map(d=>({...d,pago:false}))});

  return(
    <div className="fi">
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:16}}>
        <Stat label="Total Fixo/mês" value={fmt(total)} color="red"/>
        <Stat label="Pagas" value={fmt(pagas)} color="green"/>
        <Stat label="Pendentes" value={fmt(total-pagas)} color="orange"/>
      </div>

      <Card style={{marginBottom:16}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
          <Sec color="orange">Despesas do Mês</Sec>
          <Btn sm color="orange" onClick={reset}>↺ Novo mês</Btn>
        </div>

        {sorted.length===0&&<div style={{textAlign:"center",color:"var(--muted)",padding:16,fontSize:12}}>Nenhuma despesa cadastrada.</div>}
        {sorted.map(d=>{
          const cc=catColors[d.categoria]||"muted";
          return(
            <div key={d.id} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 0",borderBottom:"1px solid var(--border)"}}>
              <button onClick={()=>toggle(d.id)} style={{background:"none",border:"none",cursor:"pointer",fontSize:16,lineHeight:1,flexShrink:0}}>{d.pago?"✅":"⬜"}</button>
              <div style={{flex:1,opacity:d.pago?.45:1}}>
                <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:2}}>
                  <span style={{fontSize:13,fontWeight:700,textDecoration:d.pago?"line-through":"none"}}>{d.nome}</span>
                  <Badge color={cc} style={{fontSize:8}}>{d.categoria}</Badge>
                </div>
                <div style={{fontSize:10,color:"var(--muted)"}}>Vence dia {d.dia}</div>
              </div>
              <span style={{fontFamily:"var(--mono)",fontWeight:700,fontSize:13,color:d.pago?"var(--green)":"var(--red)"}}>{fmt(d.valor)}</span>
              <button onClick={()=>del(d.id)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--muted)",fontSize:13}}>🗑</button>
            </div>
          );
        })}
        <div style={{display:"flex",justifyContent:"space-between",marginTop:12,padding:"8px 12px",background:"var(--red-dim)",borderRadius:8,border:"1px solid var(--red)20"}}>
          <span style={{fontWeight:700,fontSize:12}}>TOTAL MENSAL</span>
          <span style={{fontFamily:"var(--mono)",fontWeight:700,color:"var(--red)",fontSize:13}}>{fmt(total)}</span>
        </div>
      </Card>

      <Card>
        <Sec color="orange">Adicionar Despesa Fixa</Sec>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10}}>
          <div><Lbl>Nome</Lbl><Inp value={form.nome} onChange={e=>setForm(f=>({...f,nome:e.target.value}))} placeholder="Ex: Academia"/></div>
          <div><Lbl>Valor (R$)</Lbl><Inp type="number" value={form.valor} onChange={e=>setForm(f=>({...f,valor:e.target.value}))} placeholder="0.00"/></div>
          <div><Lbl>Dia de Vencimento</Lbl><Inp type="number" value={form.dia} onChange={e=>setForm(f=>({...f,dia:e.target.value}))} placeholder="Ex: 10"/></div>
          <div><Lbl>Categoria</Lbl><Sel value={form.categoria} options={cats} onChange={e=>setForm(f=>({...f,categoria:e.target.value}))}/></div>
        </div>
        <Btn onClick={add} color="orange" style={{width:"100%"}}>+ ADICIONAR</Btn>
      </Card>
    </div>
  );
}

// ══ DÍVIDAS ═════════════════════════════════════════════════════════
function Dividas({data,save}){
  const [novaDiv,setNovaDiv]=useState({credor:"",total:"",pago:0,vencimento:"",tipo:"urgentes"});
  const [editId,setEditId]=useState(null);
  const [editVal,setEditVal]=useState("");
  const tU=data.dividas.urgentes.reduce((s,d)=>s+(d.total-d.pago),0);
  const tA=data.dividas.antigas.reduce((s,d)=>s+(d.total-d.pago),0);

  const addDiv=()=>{if(!novaDiv.credor)return;const e={...novaDiv,id:Date.now(),total:+novaDiv.total,pago:+novaDiv.pago};const t=novaDiv.tipo;save({...data,dividas:{...data.dividas,[t]:[...data.dividas[t],e]}});setNovaDiv({credor:"",total:"",pago:0,vencimento:"",tipo:"urgentes"});};
  const updPago=(tipo,id)=>{save({...data,dividas:{...data.dividas,[tipo]:data.dividas[tipo].map(d=>d.id===id?{...d,pago:+editVal}:d)}});setEditId(null);};
  const delDiv=(tipo,id)=>save({...data,dividas:{...data.dividas,[tipo]:data.dividas[tipo].filter(d=>d.id!==id)}});

  const DCard=({d,tipo})=>{
    const saldo=d.total-d.pago;const pct=d.total>0?(d.pago/d.total)*100:0;
    return(
      <Card style={{padding:"11px 14px",marginBottom:7}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6}}>
          <div><div style={{fontWeight:700,fontSize:13,marginBottom:2}}>{d.credor}</div><div style={{fontSize:10,color:"var(--muted)"}}>{d.vencimento}</div></div>
          <div style={{textAlign:"right"}}><div style={{fontFamily:"var(--mono)",fontWeight:700,fontSize:13,color:saldo>0?"var(--red)":"var(--green)"}}>{fmt(saldo)}</div><div style={{fontSize:9,color:"var(--muted)"}}>de {fmt(d.total)}</div></div>
        </div>
        {d.total>0&&<div style={{background:"var(--border)",borderRadius:99,height:3,overflow:"hidden",marginBottom:7}}><div style={{height:"100%",width:`${pct}%`,background:"var(--green)",borderRadius:99}}/></div>}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{fontSize:10,color:"var(--green)"}}>Pago: {fmt(d.pago)}</div>
          <div style={{display:"flex",gap:5}}>
            {editId===d.id?(
              <><Inp type="number" value={editVal} onChange={e=>setEditVal(e.target.value)} placeholder="Total pago" style={{width:120,padding:"4px 7px",fontSize:11}}/><Btn sm color="green" onClick={()=>updPago(tipo,d.id)}>OK</Btn><Btn sm color="red" onClick={()=>setEditId(null)}>✕</Btn></>
            ):(
              <><Btn sm color="green" onClick={()=>{setEditId(d.id);setEditVal(d.pago);}}>Atualizar pagamento</Btn><button onClick={()=>delDiv(tipo,d.id)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--muted)",fontSize:13}}>🗑</button></>
            )}
          </div>
        </div>
      </Card>
    );
  };

  return(
    <div className="fi">
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:16}}>
        <Stat label="Urgentes" value={fmt(tU)} color="red"/>
        <Stat label="Antigas" value={fmt(tA)} color="orange"/>
        <Stat label="Total" value={fmt(tU+tA)} color="red"/>
      </div>
      <Card style={{marginBottom:16}}>
        <Sec color="yellow">Adicionar Dívida</Sec>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10}}>
          <div><Lbl>Credor</Lbl><Inp value={novaDiv.credor} onChange={e=>setNovaDiv(f=>({...f,credor:e.target.value}))} placeholder="Nome do credor"/></div>
          <div><Lbl>Tipo</Lbl><Sel value={novaDiv.tipo} options={[{v:"urgentes",l:"Urgente"},{v:"antigas",l:"Antiga / Negociar"}]} onChange={e=>setNovaDiv(f=>({...f,tipo:e.target.value}))}/></div>
          <div><Lbl>Valor Total (R$)</Lbl><Inp type="number" value={novaDiv.total} onChange={e=>setNovaDiv(f=>({...f,total:e.target.value}))} placeholder="0.00"/></div>
          <div><Lbl>Vencimento</Lbl><Inp value={novaDiv.vencimento} onChange={e=>setNovaDiv(f=>({...f,vencimento:e.target.value}))} placeholder="Ex: 10/05"/></div>
        </div>
        <Btn onClick={addDiv} color="yellow" style={{width:"100%"}}>+ ADICIONAR DÍVIDA</Btn>
      </Card>
      <div style={{marginBottom:18}}><Sec color="red">🔴 Urgentes — Pagar Agora</Sec>{data.dividas.urgentes.map(d=><DCard key={d.id} d={d} tipo="urgentes"/>)}</div>
      <div><Sec color="orange">🟡 Antigas — Negociar</Sec>{data.dividas.antigas.map(d=><DCard key={d.id} d={d} tipo="antigas"/>)}</div>
    </div>
  );
}

// ══ HISTÓRICO ═══════════════════════════════════════════════════════
function Historico({data,save}){
  const [form,setForm]=useState({mes:mesAtual(),entradas:"",saidas:"",pagoDividas:"",reserva:"",obs:""});
  const add=()=>{if(!form.mes)return;save({...data,historico:[...data.historico,{...form,id:Date.now(),entradas:+form.entradas,saidas:+form.saidas,pagoDividas:+form.pagoDividas,reserva:+form.reserva}]});setForm({mes:"",entradas:"",saidas:"",pagoDividas:"",reserva:"",obs:""});};
  const del=(id)=>save({...data,historico:data.historico.filter(h=>h.id!==id)});
  const sorted=[...data.historico].sort((a,b)=>b.id-a.id);
  const totalReserva=data.historico.reduce((s,h)=>s+h.reserva,0);
  const totalPagoDividas=data.historico.reduce((s,h)=>s+h.pagoDividas,0);

  return(
    <div className="fi">
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:16}}>
        <Stat label="Total Reservado" value={fmt(totalReserva)} color="green"/>
        <Stat label="Total Pago Dívidas" value={fmt(totalPagoDividas)} color="yellow"/>
      </div>
      <Card style={{marginBottom:16}}>
        <Sec color="yellow">Fechar Mês</Sec>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10}}>
          <div><Lbl>Mês/Ano</Lbl><Inp value={form.mes} onChange={e=>setForm(f=>({...f,mes:e.target.value}))} placeholder="Mai/2026"/></div>
          <div><Lbl>Total Entradas (R$)</Lbl><Inp type="number" value={form.entradas} onChange={e=>setForm(f=>({...f,entradas:e.target.value}))} placeholder="0.00"/></div>
          <div><Lbl>Total Saídas (R$)</Lbl><Inp type="number" value={form.saidas} onChange={e=>setForm(f=>({...f,saidas:e.target.value}))} placeholder="0.00"/></div>
          <div><Lbl>Pago Dívidas (R$)</Lbl><Inp type="number" value={form.pagoDividas} onChange={e=>setForm(f=>({...f,pagoDividas:e.target.value}))} placeholder="0.00"/></div>
          <div><Lbl>Guardado Reserva (R$)</Lbl><Inp type="number" value={form.reserva} onChange={e=>setForm(f=>({...f,reserva:e.target.value}))} placeholder="0.00"/></div>
          <div><Lbl>Observações</Lbl><Inp value={form.obs} onChange={e=>setForm(f=>({...f,obs:e.target.value}))} placeholder="Como foi o mês?"/></div>
        </div>
        <Btn onClick={add} color="yellow" style={{width:"100%"}}>✅ FECHAR MÊS</Btn>
      </Card>
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        {sorted.length===0&&<Card><div style={{textAlign:"center",color:"var(--muted)",padding:20,fontSize:12}}>Nenhum mês fechado ainda.</div></Card>}
        {sorted.map(h=>{const s=h.entradas-h.saidas;return(
          <Card key={h.id}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              <span style={{fontWeight:800,fontSize:14,color:"var(--yellow)"}}>{h.mes}</span>
              <div style={{display:"flex",gap:8,alignItems:"center"}}>
                <Badge color={s>=0?"green":"red"}>{s>=0?"+":""}{fmt(s)}</Badge>
                <button onClick={()=>del(h.id)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--muted)",fontSize:13}}>🗑</button>
              </div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:7}}>
              {[{l:"Entradas",v:h.entradas,c:"green"},{l:"Saídas",v:h.saidas,c:"red"},{l:"Dívidas",v:h.pagoDividas,c:"orange"},{l:"Reserva",v:h.reserva,c:"blue"}].map(({l,v,c})=>(
                <div key={l} style={{background:"var(--border)",borderRadius:8,padding:"7px",textAlign:"center"}}>
                  <div style={{fontSize:8,color:"var(--muted)",marginBottom:3,textTransform:"uppercase",letterSpacing:1}}>{l}</div>
                  <div style={{fontFamily:"var(--mono)",fontWeight:700,color:`var(--${c})`,fontSize:11}}>{fmt(v)}</div>
                </div>
              ))}
            </div>
            {h.obs&&<div style={{marginTop:8,fontSize:11,color:"var(--muted)",fontStyle:"italic"}}>💬 {h.obs}</div>}
          </Card>
        );})}
      </div>
    </div>
  );
}

// ══ METAS ═══════════════════════════════════════════════════════════
function Metas({data,save}){
  const [showMeta,setShowMeta]=useState(false);
  const [showFase,setShowFase]=useState(false);
  const [novaMeta,setNovaMeta]=useState({acao:"",valor:"",prazo:"",fase:1,status:"pendente"});
  const [novaFase,setNovaFase]=useState({label:"",sub:"",color:"blue"});
  const [editFaseNum,setEditFaseNum]=useState(null);
  const [editFaseD,setEditFaseD]=useState({});
  const fases=data.config_fases||[];
  const total=data.metas.length;
  const done=data.metas.filter(m=>m.status==="concluido").length;
  const pct=total>0?(done/total)*100:0;
  const sOpts=["pendente","em_andamento","concluido"];
  const sLabel={pendente:"🔴 Pendente",em_andamento:"⏳ Em andamento",concluido:"✅ Concluído"};
  const cOpts=["red","yellow","green","blue","orange","purple"];

  const addM=()=>{if(!novaMeta.acao)return;save({...data,metas:[...data.metas,{...novaMeta,id:Date.now(),fase:+novaMeta.fase,valor:+novaMeta.valor}]});setNovaMeta({acao:"",valor:"",prazo:"",fase:1,status:"pendente"});setShowMeta(false);};
  const delM=(id)=>save({...data,metas:data.metas.filter(m=>m.id!==id)});
  const updS=(id,s)=>save({...data,metas:data.metas.map(m=>m.id===id?{...m,status:s}:m)});
  const addF=()=>{if(!novaFase.label)return;const n=Math.max(0,...fases.map(f=>f.num))+1;save({...data,config_fases:[...fases,{...novaFase,num:n}]});setNovaFase({label:"",sub:"",color:"blue"});setShowFase(false);};
  const delF=(num)=>save({...data,config_fases:fases.filter(f=>f.num!==num),metas:data.metas.filter(m=>m.fase!==num)});
  const saveF=(num)=>{save({...data,config_fases:fases.map(f=>f.num===num?{...f,...editFaseD}:f)});setEditFaseNum(null);};

  return(
    <div className="fi">
      <Card style={{marginBottom:16}}>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:8,alignItems:"flex-end"}}>
          <Sec color="green">Progresso Geral</Sec>
          <span style={{fontFamily:"var(--mono)",fontWeight:700,color:"var(--green)",fontSize:13}}>{done}/{total} — {pct.toFixed(0)}%</span>
        </div>
        <div style={{background:"var(--border)",borderRadius:99,height:9,overflow:"hidden"}}>
          <div style={{height:"100%",width:`${pct}%`,background:"linear-gradient(90deg,var(--red),var(--yellow),var(--green))",borderRadius:99,transition:"width .6s ease"}}/>
        </div>
      </Card>

      <div style={{display:"flex",gap:8,marginBottom:16}}>
        <Btn color="green" sm onClick={()=>setShowMeta(true)}>＋ Nova Meta</Btn>
        <Btn color="purple" sm onClick={()=>setShowFase(true)}>＋ Nova Fase</Btn>
      </div>

      {fases.map(fase=>{
        const metas=data.metas.filter(m=>m.fase===fase.num);
        const d=metas.filter(m=>m.status==="concluido").length;
        return(
          <div key={fase.num} style={{marginBottom:22}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              {editFaseNum===fase.num?(
                <div style={{flex:1,display:"grid",gridTemplateColumns:"2fr 1fr 1fr auto auto",gap:6,alignItems:"center"}}>
                  <Inp value={editFaseD.label||fase.label} onChange={e=>setEditFaseD(f=>({...f,label:e.target.value}))} style={{fontSize:11,padding:"5px 8px"}}/>
                  <Inp value={editFaseD.sub||fase.sub} onChange={e=>setEditFaseD(f=>({...f,sub:e.target.value}))} style={{fontSize:11,padding:"5px 8px"}}/>
                  <Sel value={editFaseD.color||fase.color} options={cOpts} onChange={e=>setEditFaseD(f=>({...f,color:e.target.value}))} style={{fontSize:11,padding:"5px 8px"}}/>
                  <button onClick={()=>saveF(fase.num)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--green)"}}>💾</button>
                  <button onClick={()=>setEditFaseNum(null)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--muted)"}}>✕</button>
                </div>
              ):(
                <>
                  <div><div style={{fontWeight:800,fontSize:13,color:`var(--${fase.color})`}}>{fase.label}</div><div style={{fontSize:10,color:"var(--muted)"}}>{fase.sub}</div></div>
                  <div style={{display:"flex",gap:6,alignItems:"center"}}>
                    <Badge color={fase.color}>{d}/{metas.length}</Badge>
                    <button onClick={()=>{setEditFaseNum(fase.num);setEditFaseD({});}} style={{background:"none",border:"none",cursor:"pointer",color:"var(--muted)"}}>✏️</button>
                    <button onClick={()=>delF(fase.num)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--red)"}}>🗑</button>
                  </div>
                </>
              )}
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:7}}>
              {metas.length===0&&<div style={{fontSize:11,color:"var(--muted)",padding:"6px 0"}}>Nenhuma meta nesta fase.</div>}
              {metas.map(meta=>(
                <Card key={meta.id} style={{padding:"10px 14px",opacity:meta.status==="concluido"?.55:1}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8}}>
                    <div style={{flex:1}}>
                      <div style={{fontSize:13,fontWeight:700,marginBottom:3,textDecoration:meta.status==="concluido"?"line-through":"none"}}>{meta.acao}</div>
                      <div style={{display:"flex",gap:8,alignItems:"center"}}>
                        {meta.valor>0&&<span style={{fontFamily:"var(--mono)",fontSize:11,color:"var(--blue)"}}>{fmt(meta.valor)}</span>}
                        {meta.prazo&&<span style={{fontSize:10,color:"var(--muted)"}}>⏱ {meta.prazo}</span>}
                      </div>
                    </div>
                    <div style={{display:"flex",gap:5,alignItems:"center"}}>
                      <Sel value={meta.status} options={sOpts.map(s=>({v:s,l:sLabel[s]}))} onChange={e=>updS(meta.id,e.target.value)} style={{width:150,fontSize:10,padding:"4px 7px"}}/>
                      <button onClick={()=>delM(meta.id)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--red)"}}>🗑</button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        );
      })}

      {showMeta&&(
        <Modal title="➕ Nova Meta" onClose={()=>setShowMeta(false)} color="green">
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <div><Lbl>Ação / Descrição</Lbl><Inp value={novaMeta.acao} onChange={e=>setNovaMeta(f=>({...f,acao:e.target.value}))} placeholder="Ex: Quitar Nubank"/></div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              <div><Lbl>Valor (R$)</Lbl><Inp type="number" value={novaMeta.valor} onChange={e=>setNovaMeta(f=>({...f,valor:e.target.value}))} placeholder="0.00"/></div>
              <div><Lbl>Prazo</Lbl><Inp value={novaMeta.prazo} onChange={e=>setNovaMeta(f=>({...f,prazo:e.target.value}))} placeholder="Ex: 30 dias"/></div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              <div><Lbl>Fase</Lbl><Sel value={novaMeta.fase} options={fases.map(f=>({v:f.num,l:f.label}))} onChange={e=>setNovaMeta(f=>({...f,fase:+e.target.value}))}/></div>
              <div><Lbl>Status</Lbl><Sel value={novaMeta.status} options={sOpts.map(s=>({v:s,l:sLabel[s]}))} onChange={e=>setNovaMeta(f=>({...f,status:e.target.value}))}/></div>
            </div>
            <Btn onClick={addM} color="green" style={{width:"100%",marginTop:4}}>+ ADICIONAR</Btn>
          </div>
        </Modal>
      )}
      {showFase&&(
        <Modal title="➕ Nova Fase" onClose={()=>setShowFase(false)} color="purple">
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <div><Lbl>Nome da Fase</Lbl><Inp value={novaFase.label} onChange={e=>setNovaFase(f=>({...f,label:e.target.value}))} placeholder="Ex: FASE 4 — Patrimônio"/></div>
            <div><Lbl>Período</Lbl><Inp value={novaFase.sub} onChange={e=>setNovaFase(f=>({...f,sub:e.target.value}))} placeholder="Ex: 1 a 2 anos"/></div>
            <div><Lbl>Cor</Lbl><Sel value={novaFase.color} options={cOpts} onChange={e=>setNovaFase(f=>({...f,color:e.target.value}))}/></div>
            <Btn onClick={addF} color="purple" style={{width:"100%",marginTop:4}}>+ CRIAR FASE</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ══ CONFIG ═══════════════════════════════════════════════════════════
function Config({data,save}){
  const cfg=data.config;
  const [newCE,setNewCE]=useState("");
  const [newCS,setNewCS]=useState("");
  const [loc,setLoc]=useState({metaRenda:cfg.metaRenda,metaReserva:cfg.metaReserva});
  const [saved,setSaved]=useState(false);

  const saveMetas=()=>{save({...data,config:{...cfg,...loc}});setSaved(true);setTimeout(()=>setSaved(false),2000);};
  const addCE=()=>{if(!newCE||cfg.catsEntrada.includes(newCE))return;save({...data,config:{...cfg,catsEntrada:[...cfg.catsEntrada,newCE]}});setNewCE("");};
  const delCE=(c)=>save({...data,config:{...cfg,catsEntrada:cfg.catsEntrada.filter(x=>x!==c)}});
  const addCS=()=>{if(!newCS||cfg.catsSaida.includes(newCS))return;save({...data,config:{...cfg,catsSaida:[...cfg.catsSaida,newCS]}});setNewCS("");};
  const delCS=(c)=>save({...data,config:{...cfg,catsSaida:cfg.catsSaida.filter(x=>x!==c)}});

  const exportData=()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`luciano-pessoal-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(url);};

  return(
    <div className="fi">
      <Card style={{marginBottom:16}}>
        <Sec color="yellow">Metas Pessoais</Sec>
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          {[{label:"Meta de Renda Mensal (R$)",key:"metaRenda",color:"yellow"},{label:"Meta Reserva de Emergência (R$)",key:"metaReserva",color:"green"}].map(({label,key,color})=>(
            <div key={key}><Lbl>{label}</Lbl>
              <div style={{display:"flex",gap:8,alignItems:"center"}}>
                <Inp type="number" value={loc[key]} onChange={e=>setLoc(f=>({...f,[key]:+e.target.value}))} style={{color:`var(--${color})`}}/>
                <span style={{fontFamily:"var(--mono)",fontSize:12,color:`var(--${color})`,fontWeight:700,minWidth:110}}>{fmt(loc[key])}</span>
              </div>
            </div>
          ))}
          <Btn onClick={saveMetas} color={saved?"green":"yellow"}>{saved?"✅ Salvo!":"💾 Salvar"}</Btn>
        </div>
      </Card>

      <Card style={{marginBottom:16}}>
        <Sec color="green">Categorias de Entrada</Sec>
        <div style={{display:"flex",flexDirection:"column",gap:6,marginBottom:10}}>
          {cfg.catsEntrada.map(cat=>(
            <div key={cat} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 10px",background:"var(--green-dim)",border:"1px solid var(--green)20",borderRadius:8}}>
              <span style={{fontSize:12,color:"var(--green)"}}>{cat}</span>
              <button onClick={()=>delCE(cat)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--red)",fontSize:13}}>🗑</button>
            </div>
          ))}
        </div>
        <div style={{display:"flex",gap:7}}><Inp value={newCE} onChange={e=>setNewCE(e.target.value)} placeholder="Nova categoria" onKeyDown={e=>e.key==="Enter"&&addCE()}/><Btn color="green" sm onClick={addCE} style={{whiteSpace:"nowrap"}}>+ Add</Btn></div>
      </Card>

      <Card style={{marginBottom:16}}>
        <Sec color="red">Categorias de Saída</Sec>
        <div style={{display:"flex",flexDirection:"column",gap:6,marginBottom:10}}>
          {cfg.catsSaida.map(cat=>(
            <div key={cat} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 10px",background:"var(--red-dim)",border:"1px solid var(--red)20",borderRadius:8}}>
              <span style={{fontSize:12,color:"var(--red)"}}>{cat}</span>
              <button onClick={()=>delCS(cat)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--red)",fontSize:13}}>🗑</button>
            </div>
          ))}
        </div>
        <div style={{display:"flex",gap:7}}><Inp value={newCS} onChange={e=>setNewCS(e.target.value)} placeholder="Nova categoria" onKeyDown={e=>e.key==="Enter"&&addCS()}/><Btn color="red" sm onClick={addCS} style={{whiteSpace:"nowrap"}}>+ Add</Btn></div>
      </Card>

      <Card>
        <Sec color="blue">Backup dos Dados</Sec>
        <div style={{fontSize:12,color:"var(--muted)",marginBottom:14,lineHeight:1.7}}>
          Exporte seus dados como arquivo JSON. Para restaurar, use o botão <strong style={{color:"var(--orange)"}}>Import</strong> no topo. Faça backup regularmente.
        </div>
        <Btn color="blue" onClick={exportData} style={{display:"flex",alignItems:"center",gap:6}}>⬇️ Exportar Dados</Btn>
        <div style={{marginTop:10,padding:"9px 12px",background:"var(--border)",borderRadius:8,fontSize:11,color:"var(--muted)"}}>
          ⚠️ Os dados ficam salvos neste navegador. Se limpar o cache sem exportar, perde tudo.
        </div>
      </Card>
    </div>
  );
}
