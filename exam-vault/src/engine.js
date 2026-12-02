(function(root){
"use strict";
var SW=new Set("explain write define describe discuss briefly brief short note give state with example examples using the and for are what how why is of in on to a an its their by from between about any difference differences etc also draw show or be that this which these those can you your".split(" "));
function stem(w){if(w.length>5&&w.slice(-3)==="ing")w=w.slice(0,-3);else if(w.length>4&&w.slice(-2)==="ed")w=w.slice(0,-2);if(w.length>3&&w.slice(-1)==="s"&&w.slice(-2)!=="ss")w=w.slice(0,-1);return w}
function tok(t){var s=new Set();String(t).toLowerCase().replace(/[^\p{L}\p{N}+#\s]/gu," ").split(/\s+/).forEach(function(w){if(w&&!SW.has(w))s.add(stem(w))});return s}
function jac(a,b){if(!a.size||!b.size)return 0;var i=0;a.forEach(function(w){if(b.has(w))i++});return i/(a.size+b.size-i)}
function pct(p){return Math.round(p*100)}
/* ---------- parsing ---------- */
function addTopics(u,line,all){
 var l=line.replace(/^\s*(?:[•·*\-–]|\d+[.)])\s*/,"");
 l.split(/[,;•·]|\s[-–—]\s/).forEach(function(x){
  x=x.trim().replace(/\s+/g," ");if(x.length<2||x.length>90)return;
  if(u.topics.some(function(t){return t.name.toLowerCase()===x.toLowerCase()}))return;
  var tk=tok(x);var t={name:x,u:u.n,ul:u.label,tk:tk};u.topics.push(t);all.push(t)})}
function parseSyl(text){
 var units=[],all=[],cur=null;
 var hdr=/^\s*(?:unit|module|chapter)\s*[-:.–—]*\s*(\d+|[ivx]+)\b\s*[-:.–—)]*\s*(.*)$/i;
 text.split(/\r?\n/).forEach(function(raw){
  var l=raw.trim();if(!l)return;var m=l.match(hdr);
  if(m){cur={n:units.length+1,label:"Unit "+m[1].toUpperCase(),title:m[2].trim(),topics:[],lines:0};units.push(cur);return}
  if(!cur){cur={n:1,label:"Unit 1",title:"General",topics:[],lines:0};units.push(cur)}
  cur.lines++;addTopics(cur,l,all)});
 units.forEach(function(u){if(!u.topics.length&&u.title)addTopics(u,u.title,all)});
 return {units:units.filter(function(u){return u.topics.length}),topics:all}}
var NOISE=/^(section|part|note|time|max|instruction|answer|total|attempt|course|subject|roll|hall|reg|code|marks?|or$|page|\*+$)/i;
var QSTART=/^(?:q(?:uestion)?\.?\s*)?\(?\d{1,2}\s*[.):\-]\s*|^\(?[a-z]\)\s+|^\(?(?:i{1,3}|iv|vi{0,3}|ix|x)\)\s+/i;
function clean(s){return s.replace(/[\[(]\s*\d+\s*(?:marks?|m)?\s*[\])]/gi," ").replace(/\b\d+\s*marks?\b/gi," ").replace(/\s+/g," ").trim()}
function extractQs(text){
 var lines=text.split(/\r?\n/).map(function(s){return s.trim()}).filter(Boolean),out=[];
 var numbered=lines.filter(function(l){return QSTART.test(l)}).length>=2;
 if(numbered){lines.forEach(function(l){
   if(NOISE.test(l))return;
   if(QSTART.test(l))out.push(l.replace(QSTART,""));
   else if(out.length)out[out.length-1]+=" "+l})}
 else lines.forEach(function(l){if(l.length>=15&&!NOISE.test(l))out.push(l)});
 return out.map(clean).filter(function(q){return q.length>=12})}

/* ---------- analysis ---------- */
function assign(toks,topics){
 var best=null,bs=0,bm=0;
 topics.forEach(function(t){if(!t.tk.size)return;var m=0;t.tk.forEach(function(w){if(toks.has(w))m++});
  var s=m/t.tk.size;if(s>bs+1e-9||(Math.abs(s-bs)<1e-9&&m>bm)){best=t;bs=s;bm=m}});
 return bs>=0.5?best:null}
function sortPapers(ps){
 return ps.map(function(p,i){var y=p.label.match(/(?:19|20)\d{2}/);return {p:p,k:(y?+y[0]:9999)+i/1000}}).sort(function(a,b){return a.k-b.k}).map(function(x){return x.p})}
function analyze(S,ps){
 var papers=sortPapers(ps),N=papers.length,qs=[],empty=[];
 papers.forEach(function(p,i){var q=extractQs(p.text);if(!q.length)empty.push(p.label);
  q.forEach(function(x){var tk=tok(x);qs.push({p:i,text:x,tk:tk,t:assign(tk,S.topics)})})});
 if(!qs.length)return {error:"No questions could be read from the papers. Number each question (1., 2., Q3) or put one per line."};
 var cl=[];
 qs.forEach(function(q){var f=null,bj=0;cl.forEach(function(c){var j=jac(q.tk,c.rep.tk);if(j>=0.6&&j>bj){f=c;bj=j}});
  if(f)f.items.push(q);else cl.push({rep:q,items:[q]})});
 cl.forEach(function(c){var s={};c.items.forEach(function(q){s[q.p]=1});c.ps=Object.keys(s).map(Number).sort(function(a,b){return a-b});c.n=c.ps.length});
 var T=S.topics;
 T.forEach(function(t){t.pres=new Array(N).fill(0);t.q=0});
 qs.forEach(function(q){if(q.t){q.t.pres[q.p]=1;q.t.q++}});
 T.forEach(function(t){var sw=0,sp=0,n=0,idx=[];
  for(var i=0;i<N;i++){var w=Math.pow(1.4,i);sw+=w;sp+=w*t.pres[i];n+=t.pres[i];if(t.pres[i])idx.push(i)}
  var b=0;if(idx.length>=2){var g=Math.max(1,Math.round((idx[idx.length-1]-idx[0])/(idx.length-1)));if(N-1-idx[idx.length-1]>=g)b=0.12}
  t.n=n;t.prob=Math.min(0.97,0.5*sp/sw+0.4*n/N+b);
  t.pr=t.prob>=0.55?"High":t.prob>=0.25?"Medium":"Low";
  t.yrs=papers.filter(function(_,i){return t.pres[i]}).map(function(p){return p.label})});
 return {S:S,papers:papers,N:N,qs:qs,cl:cl.sort(function(a,b){return b.n-a.n||b.items.length-a.items.length}),
  unm:qs.filter(function(q){return !q.t}),empty:empty,
  ranked:T.slice().sort(function(a,b){return b.prob-a.prob||b.q-a.q}),
  low:T.filter(function(t){return t.pr==="Low"}).sort(function(a,b){return a.prob-b.prob})}}


var api={tok:tok,stem:stem,jac:jac,pct:pct,parseSyl:parseSyl,extractQs:extractQs,assign:assign,analyze:analyze,sortPapers:sortPapers};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.ExamEngine=api;
})(typeof window!=="undefined"?window:globalThis);
