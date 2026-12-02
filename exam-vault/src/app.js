(function(){
"use strict";
var E=window.ExamEngine,tok=E.tok,pct=E.pct,parseSyl=E.parseSyl,extractQs=E.extractQs,analyze=E.analyze,assign=E.assign;
var $=function(s){return document.querySelector(s)};
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
var BR={"Computer Science (CSE)":"Data Structures|Database Management Systems|Operating Systems|Computer Networks|Design and Analysis of Algorithms",
"Information Technology":"Web Technologies|Software Engineering|Data Mining|Information Security",
"AI and Data Science":"Machine Learning|Deep Learning|Statistics for Data Science|Big Data Analytics",
"Electronics and Communication (ECE)":"Digital Electronics|Signals and Systems|Analog Communication|VLSI Design|Microprocessors",
"Electrical and Electronics (EEE)":"Circuit Theory|Power Systems|Electrical Machines|Control Systems",
"Mechanical":"Thermodynamics|Fluid Mechanics|Machine Design|Manufacturing Processes",
"Civil":"Structural Analysis|Surveying|Geotechnical Engineering|Concrete Technology",
"Chemical":"Chemical Reaction Engineering|Mass Transfer|Heat Transfer|Process Control",
"Biotechnology":"Biochemistry|Genetic Engineering|Bioprocess Engineering|Bioinformatics",
"Aerospace":"Aerodynamics|Aircraft Structures|Propulsion|Flight Mechanics",
"Automobile":"Automotive Engines|Vehicle Dynamics|Automotive Electronics",
"Mining":"Mine Surveying|Rock Mechanics|Mine Ventilation",
"Metallurgical":"Physical Metallurgy|Extractive Metallurgy|Materials Characterization",
"Industrial and Production":"Operations Research|Work Study|Production Planning",
"Instrumentation":"Sensors and Transducers|Process Instrumentation|Control Systems",
"Agricultural":"Farm Machinery|Soil and Water Conservation|Irrigation Engineering",
"Textile":"Fibre Science|Yarn Manufacture|Fabric Structure",
"Petroleum":"Reservoir Engineering|Drilling Technology|Petroleum Refining",
"Environmental":"Environmental Chemistry|Water Treatment|Air Pollution Control",
"Mechatronics and Robotics":"Robotics|Sensors and Actuators|Embedded Systems",
"First Year (Common)":"Engineering Mathematics|Engineering Physics|Engineering Chemistry|Programming for Problem Solving|Basic Electrical Engineering"};
var st={papers:[]},A=null;

function msg(t,k){var m=$("#msg");if(!t){m.style.display="none";return}m.textContent=t;m.className="msg "+(k||"");m.style.display="block"}

/* ---------- dashboard ---------- */
function render(){
 var d=$("#v-dash"),S=A.S,rep=A.cl.filter(function(c){return c.n>=2});
 var h='<div class="stats"><div class="stat"><b>'+A.N+'</b><span>Papers</span></div><div class="stat"><b>'+A.qs.length+'</b><span>Questions read</span></div><div class="stat"><b>'+rep.length+'</b><span>Repeated questions</span></div><div class="stat"><b>'+S.topics.filter(function(t){return t.n}).length+"/"+S.topics.length+'</b><span>Topics asked</span></div><div class="stat"><b>'+A.unm.length+'</b><span>Unlabelled</span></div></div>';
 if(A.N<3)h+='<p class="note">Only '+A.N+' paper'+(A.N>1?"s":"")+' loaded. Predictions get more reliable with 3 or more papers.</p>';
 if(A.empty.length)h+='<p class="note">No questions found in: '+esc(A.empty.join(", "))+'.</p>';
 h+='<div class="card"><h2>Chance each topic appears next</h2>';
 A.ranked.forEach(function(t){var p=pct(t.prob);h+='<div class="row"><div>'+esc(t.name)+'<small>'+esc(t.ul)+" · asked in "+t.n+" of "+A.N+' papers</small></div><div class="bar" title="'+t.pr+'"><i class="'+t.pr+'" style="width:'+p+'%"></i></div><b>'+p+'%</b></div>'});
 h+='<p class="hint">High is 55% or more, medium 25–54%, low under 25%. The score blends how often a topic appears, gives recent papers more weight, and adds a boost when a topic is overdue.</p></div>';
 h+='<div class="card"><h2>Low priority topics</h2>';
 h+=A.low.length?'<div class="chips">'+A.low.map(function(t){return '<span class="chip">'+esc(t.name)+" · "+pct(t.prob)+'%</span>'}).join("")+'</div><p class="hint">These were rarely or never asked. Cover them last, after the high and medium topics.</p>':'<p class="hint">Every topic has a medium or high chance. Nothing is safe to skip yet.</p>';
 h+='</div><div class="card"><h2>Units</h2><div class="tw"><table><tr><th>Unit</th><th>Title</th><th>Topics</th><th>Questions</th><th>Avg chance</th><th>Low priority</th></tr>';
 S.units.forEach(function(u){var q=0,s=0,lo=0;u.topics.forEach(function(t){q+=t.q;s+=t.prob;if(t.pr==="Low")lo++});
  h+='<tr><td>'+esc(u.label)+'</td><td>'+esc(u.title||"-")+'</td><td>'+u.topics.length+'</td><td>'+q+'</td><td>'+pct(s/u.topics.length)+'%</td><td>'+lo+'</td></tr>'});
 h+='</table></div></div><div class="card"><h2>Most repeated questions</h2>';
 h+=rep.length?rep.slice(0,10).map(function(c){return '<div class="rq">'+esc(c.rep.text)+'<small>Asked in '+c.n+' papers: '+esc(c.ps.map(function(i){return A.papers[i].label}).join(", "))+" · Topic: "+(c.rep.t?esc(c.rep.t.name+" ("+c.rep.t.ul+")"):"unlabelled")+'</small></div>'}).join(""):'<p class="hint">No question is repeated word for word yet. The topic chart above still shows the pattern.</p>';
 h+='</div>';
 if(A.unm.length)h+='<div class="card"><h2>Questions not matched to a topic ('+A.unm.length+')</h2><details><summary>Show</summary>'+A.unm.slice(0,40).map(function(q){return '<div class="rq">'+esc(q.text)+'<small>'+esc(A.papers[q.p].label)+'</small></div>'}).join("")+'</details><p class="hint">Add these topic names to the syllabus to label them.</p></div>';
 d.innerHTML=h;
 $("[data-tab=dash]").disabled=false;$("[data-tab=chat]").disabled=false;
 if(!$("#chat").children.length){bot("Hi! I have read "+A.N+" papers and "+A.qs.length+" questions. Ask me what repeats, what to skip, or about any unit or topic.");
  $("#sug").innerHTML=["Most repeated questions","Which topics can I skip?","What is most likely next?","Overview","Unit 1"].map(function(s){return '<span class="chip s" tabindex="0" role="button">'+s+'</span>'}).join("")}}

/* ---------- chatbot ---------- */
function bot(t){var m=document.createElement("div");m.className="m";m.textContent=t;$("#chat").appendChild(m);$("#chat").scrollTop=1e9}
function usr(t){var m=document.createElement("div");m.className="m u";m.textContent=t;$("#chat").appendChild(m);$("#chat").scrollTop=1e9}
function tl(t){return "• "+t.name+" ("+t.ul+"): "+pct(t.prob)+"%, asked in "+t.n+"/"+A.N+" papers"}
function reply(q){
 if(!A)return "Run the analysis first.";
 var l=q.toLowerCase(),m;
 if((m=l.match(/(?:unit|module)\s*(\d+|[ivx]+)\b/))){
  var key=m[1].toUpperCase(),rom={I:1,II:2,III:3,IV:4,V:5,VI:6,VII:7,VIII:8},n=/^\d+$/.test(key)?+key:rom[key];
  var u=A.S.units.filter(function(x){return x.n===n})[0];
  if(!u)return "I can’t find that unit. This syllabus has "+A.S.units.length+" units.";
  return u.label+(u.title?": "+u.title:"")+"\n"+u.topics.slice().sort(function(a,b){return b.prob-a.prob}).map(tl).join("\n")}
 if(/\b(low|skip|least|unimportant|ignore|leave)\b/.test(l))
  return A.low.length?"Low priority topics, safest to cover last:\n"+A.low.slice(0,15).map(tl).join("\n"):"No topic is low priority right now. Every topic has at least a 25% chance.";
 if(/unmapped|unlabel|not mapped|unmatched/.test(l))
  return A.unm.length?A.unm.length+" questions did not match a syllabus topic. Examples:\n"+A.unm.slice(0,5).map(function(x){return "• "+x.text}).join("\n"):"Every question was matched to a topic.";
 var t=assign(tok(q),A.S.topics);
 if(t&&!/\b(overview|summary)\b/.test(l)){
  var ex=A.qs.filter(function(x){return x.t===t}).slice(0,3);
  return t.name+" ("+t.ul+")\nChance next time: "+pct(t.prob)+"% ("+t.pr+")\nAsked in "+t.n+" of "+A.N+" papers"+(t.yrs.length?": "+t.yrs.join(", "):"")+"\nQuestions seen: "+t.q+(ex.length?"\nExamples:\n"+ex.map(function(x){return "• "+x.text}).join("\n"):"")}
 if(/repeat|frequent|common|again|twice/.test(l)){
  var r=A.cl.filter(function(c){return c.n>=2}).slice(0,6);
  return r.length?"Most repeated questions:\n"+r.map(function(c){return "• "+c.rep.text+" (in "+c.n+" papers: "+c.ps.map(function(i){return A.papers[i].label}).join(", ")+")"}).join("\n"):"No question has repeated yet. Try asking which topics repeat most."}
 if(/predict|likely|chance|probab|expect|important|high|next|focus|priority/.test(l))
  return "Most likely topics next:\n"+A.ranked.slice(0,8).map(tl).join("\n");
 if(/overview|summary|how many|papers|questions|stats/.test(l))
  return A.N+" papers, "+A.qs.length+" questions, "+A.cl.filter(function(c){return c.n>=2}).length+" repeated questions. "+A.S.topics.filter(function(x){return x.n}).length+" of "+A.S.topics.length+" topics were asked. "+A.low.length+" topics are low priority, "+A.unm.length+" questions are unlabelled.";
 return "I can answer questions like:\n• Most repeated questions\n• Which topics can I skip?\n• What is most likely next?\n• Unit 2\n• Tell me about a topic, for example “binary tree”"}
function send(){var i=$("#ci"),q=i.value.trim();if(!q)return;i.value="";usr(q);try{bot(reply(q))}catch(e){bot("Something went wrong while reading the analysis. Run it again.")}}

/* ---------- files ---------- */
var pdfP;
function ld(u){return new Promise(function(res,rej){var s=document.createElement("script");s.src=u;s.onload=res;s.onerror=function(){rej(new Error("load"))};document.head.appendChild(s)})}
function loadPdf(){if(window.pdfjsLib&&window.pdfjsWorker)return Promise.resolve();if(pdfP)return pdfP;
 var B="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
 pdfP=ld(B+"pdf.min.js").then(function(){return ld(B+"pdf.worker.min.js")}).then(function(){window.pdfjsLib.GlobalWorkerOptions.workerSrc=B+"pdf.worker.min.js"}).catch(function(e){pdfP=null;throw e});return pdfP}
async function pdfText(f){await loadPdf();var d=await window.pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise,out="";
 for(var p=1;p<=d.numPages;p++){var c=await(await d.getPage(p)).getTextContent(),y=null;
  c.items.forEach(function(it){var ny=it.transform[5];if(y!==null)out+=Math.abs(ny-y)>3?"\n":" ";out+=it.str;y=ny});out+="\n"}
 return out}
async function readFile(f){
 if(/\.pdf$/i.test(f.name)||f.type==="application/pdf"){
  try{return await pdfText(f)}catch(e){throw new Error("Could not read "+f.name+" as PDF. Paste its text instead.")}}
 if(/\.(docx?|pptx?|xlsx?|png|jpe?g)$/i.test(f.name))throw new Error(f.name+" is not supported. Use PDF or text, or paste the text.");
 return await f.text()}

/* ---------- state ---------- */
function save(){try{localStorage.setItem("exv1",JSON.stringify({b:$("#br").value,s:$("#sem").value,sub:$("#sub").value,syl:$("#syl").value,papers:st.papers}))}catch(e){}}
function plist(){var u=$("#plist");u.innerHTML=st.papers.map(function(p,i){return '<li><span>'+esc(p.label)+' <small style="color:var(--mut)">('+extractQs(p.text).length+' questions)</small></span><button data-i="'+i+'" aria-label="Remove '+esc(p.label)+'">Remove</button></li>'}).join("")}
function addPaper(label,text){
 if(!text||!text.trim()){msg("That paper has no text to read.","err");return false}
 st.papers.push({label:(label||"").trim()||"Paper "+(st.papers.length+1),text:text});plist();save();return true}
function opts(sel,arr){sel.innerHTML=arr.map(function(x){return '<option>'+esc(x)+'</option>'}).join("")}
function subs(){$("#subs").innerHTML=(BR[$("#br").value]||"").split("|").map(function(x){return '<option value="'+esc(x)+'">'}).join("")}
function tab(n){["setup","dash","chat"].forEach(function(k){$("#v-"+k).classList.toggle("hide",k!==n)});
 document.querySelectorAll("nav button").forEach(function(b){b.classList.toggle("on",b.dataset.tab===n)})}

function run(){
 msg("");
 var S=parseSyl($("#syl").value);
 if(!S.topics.length)return msg("Add a syllabus with at least one topic.","err");
 if(!st.papers.length)return msg("Add at least one previous paper.","err");
 var r;try{r=analyze(S,st.papers)}catch(e){return msg("The analysis failed. Check the syllabus and paper text, then try again.","err")}
 if(r.error)return msg(r.error,"err");
 A=r;$("#chat").innerHTML="";render();tab("dash");msg("Analysis ready for "+($("#sub").value||"your subject")+".","ok")}

var DEMO={syl:"Unit 1: Introduction\nArrays\nLinked List\nStack\nQueue\nUnit 2: Trees\nBinary Tree\nBinary Search Tree\nAVL Tree\nHeap\nUnit 3: Graphs\nGraph Traversal\nShortest Path\nMinimum Spanning Tree\nUnit 4: Sorting and Hashing\nSorting Algorithms\nHashing\nSearching",
 ps:[["Nov 2022",["Explain linked list operations with example.","Write an algorithm for stack push and pop operations.","Explain binary search tree insertion and deletion.","Explain graph traversal using BFS.","Explain quick sort algorithm with example.","Explain hashing and collision resolution."]],
 ["Nov 2023",["Explain linked list operations with an example.","Explain queue implementation and operations.","Explain binary search tree insertion and deletion operations.","Explain Dijkstra shortest path algorithm.","Explain graph traversal using DFS.","Explain quick sort algorithm with example."]],
 ["Nov 2024",["Explain stack push and pop operations algorithm.","Explain AVL tree rotations.","Explain graph traversal using BFS.","Explain binary search tree insertion and deletion.","Explain quick sort with example.","Explain hashing and collision resolution techniques."]]]};

function init(){
 opts($("#br"),Object.keys(BR));opts($("#sem"),[1,2,3,4,5,6,7,8].map(function(n){return "Semester "+n}));
 try{var s=JSON.parse(localStorage.getItem("exv1")||"null");if(s){if(BR[s.b])$("#br").value=s.b;$("#sem").value=s.s||"Semester 1";$("#sub").value=s.sub||"";$("#syl").value=s.syl||"";if(Array.isArray(s.papers))st.papers=s.papers.filter(function(p){return p&&typeof p.text==="string"&&typeof p.label==="string"})}}catch(e){}
 subs();plist();
 $("#br").onchange=function(){subs();save()};$("#sem").onchange=save;$("#sub").oninput=save;$("#syl").oninput=save;
 document.querySelectorAll("nav button").forEach(function(b){b.onclick=function(){if(!b.disabled)tab(b.dataset.tab)}});
 $("#sylf").onchange=async function(e){var f=e.target.files[0];if(!f)return;msg("Reading "+f.name+"…");
  try{$("#syl").value=await readFile(f);save();msg("Syllabus loaded from "+f.name+". Check the units look right.","ok")}catch(x){msg(x.message,"err")}e.target.value=""};
 $("#pf").onchange=async function(e){var fs=Array.prototype.slice.call(e.target.files),ok=0,bad=[];
  for(var i=0;i<fs.length;i++){msg("Reading "+fs[i].name+"…");
   try{var t=await readFile(fs[i]);var lab=$("#plab").value.trim()&&fs.length===1?$("#plab").value:fs[i].name.replace(/\.[^.]+$/,"");
    if(!t.trim())bad.push(fs[i].name+" has no readable text");else{addPaper(lab,t);ok++}}catch(x){bad.push(x.message)}}
  e.target.value="";msg(ok+" paper"+(ok===1?"":"s")+" added."+(bad.length?" Problems: "+bad.join("; "):""),bad.length?"err":"ok")};
 $("#addp").onclick=function(){if(addPaper($("#plab").value,$("#pt").value)){$("#pt").value="";$("#plab").value="";msg("Paper added.","ok")}};
 $("#plist").onclick=function(e){var b=e.target.closest("button[data-i]");if(b){st.papers.splice(+b.dataset.i,1);plist();save()}};
 $("#go").onclick=run;
 $("#demo").onclick=function(){$("#syl").value=DEMO.syl;$("#sub").value="Data Structures";st.papers=DEMO.ps.map(function(p){return {label:p[0],text:p[1].map(function(q,i){return (i+1)+". "+q}).join("\n")}});plist();save();run()};
 $("#reset").onclick=function(){st.papers=[];A=null;$("#syl").value="";$("#sub").value="";$("#pt").value="";$("#plab").value="";plist();save();$("#v-dash").innerHTML="";$("#chat").innerHTML="";$("[data-tab=dash]").disabled=true;$("[data-tab=chat]").disabled=true;tab("setup");msg("Cleared.","ok")};
 $("#cs").onclick=send;$("#ci").onkeydown=function(e){if(e.key==="Enter")send()};
 $("#sug").onclick=function(e){var c=e.target.closest(".chip");if(c){usr(c.textContent);bot(reply(c.textContent))}};
 $("#sug").onkeydown=function(e){if(e.key==="Enter"&&e.target.classList.contains("chip"))e.target.click()}}
init();
})();
