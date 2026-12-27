import {safeLink, validEmail} from "./application-fields.mjs";
import {encryptCSV, decryptCSV, toCSV, toExcel, maxFileSize} from "./export-tools.mjs";
import {initializeApp} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {getFirestore,collection,onSnapshot,doc,updateDoc,serverTimestamp} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import {initializeAuth,browserSessionPersistence,browserPopupRedirectResolver,GoogleAuthProvider,signInWithPopup,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
const firebaseConfig={apiKey:"AIzaSyD3rHEGsWneMRHmxSXuWtr8m9wI9zqWS_o",authDomain:"nexwith.firebaseapp.com",projectId:"nexwith",storageBucket:"nexwith.firebasestorage.app",messagingSenderId:"1005475953246",appId:"1:1005475953246:web:72297b71a5f4c1e83e92cf",measurementId:"G-DZHN68V657"};
const app=initializeApp(firebaseConfig),db=getFirestore(app),auth=initializeAuth(app, {persistence: browserSessionPersistence, popupRedirectResolver: browserPopupRedirectResolver}),provider=new GoogleAuthProvider();
provider.setCustomParameters({prompt:"select_account"});
const $=s=>document.querySelector(s),loginView=$("#login-view"),workspace=$("#admin-shell"),dashboard=$("#dashboard-view");
let applications=[],selected=null,unsubscribe=null;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateValue = value => {
 if (typeof value?.toDate === 'function') return value.toDate();
 if (Number.isFinite(value?.seconds)) return new Date(value.seconds * 1000);
 return typeof value === 'string' || Number.isFinite(value) ? new Date(value) : null;
};
const timeValue=v=>{const d=dateValue(v);return d instanceof Date&&!Number.isNaN(d.getTime())?d.getTime():0};
const fmt=v=>{const d=dateValue(v);return d instanceof Date&&!Number.isNaN(d.getTime())?d.toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"—"};
function showLogin(message=""){loginView.hidden=false;workspace.hidden=true;$("#login-error").textContent=message;}
function showWorkspace(){
 const opening=workspace.hidden;
 loginView.hidden=true;workspace.hidden=false;dashboard.hidden=false;$("#signout-top").hidden=false;
 if(opening) restoreWorkspaceSection();
}
function emailLink(a,status){
 if(!validEmail(a.email)) return alert("This application has no valid email address.");
 const subject=status==="accepted"?"Nexwith application — Accepted":status==="rejected"?"Update on your Nexwith application":"Your Nexwith application";
 let body="Hello "+(a.name||"there")+",\n\nThank you for your application to Nexwith.\n\nRegards,\nNexwith Team";
 if(status==="accepted")body="Hello "+(a.name||"there")+",\n\nThank you for applying to Nexwith. We are pleased to inform you that your application has been accepted. We will contact you with the next steps shortly.\n\nRegards,\nNexwith Team";
 if(status==="rejected")body="Hello "+(a.name||"there")+",\n\nThank you for your interest in Nexwith. After reviewing your application, we will not be moving forward at this stage. We appreciate your effort and wish you the best.\n\nRegards,\nNexwith Team";
 window.location.href="mailto:"+encodeURIComponent(a.email||"")+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);
}
function render(){
 const counts={pending:0,accepted:0,rejected:0,shortlisted:0};
 applications.forEach(a=>{const s=a.status||"pending";counts[s]=(counts[s]||0)+1;});
 $("#total-count").textContent=applications.length;$("#pending-count").textContent=counts.pending;$("#accepted-count").textContent=counts.accepted;$("#rejected-count").textContent=counts.rejected;
 const roleSelect=$("#role-filter"),oldRole=roleSelect.value,roles=[...new Set(applications.map(a=>a.role).filter(Boolean))].sort();
 roleSelect.innerHTML='<option value="all">All opportunities</option>'+roles.map(r=>'<option value="'+esc(r)+'">'+esc(r)+'</option>').join("");
 if(roles.includes(oldRole))roleSelect.value=oldRole;
 const search=$("#search-input").value.toLowerCase(),status=$("#status-filter").value,role=roleSelect.value,sort=$("#sort-filter").value;
 let list=applications.filter(a=>(status==="all"||(a.status||"pending")===status)&&(role==="all"||a.role===role)&&[a.name,a.email,a.city,a.role,a.phone].some(v=>String(v||"").toLowerCase().includes(search)));
 list.sort((a,b)=>sort==="name"?String(a.name||"").localeCompare(String(b.name||"")):sort==="oldest"?timeValue(a.createdAt)-timeValue(b.createdAt):timeValue(b.createdAt)-timeValue(a.createdAt));
 $("#results-count").textContent=list.length+" applications";
 $("#applications-body").innerHTML=list.length?list.map(a=>'<tr><td><strong>'+esc(a.name)+'</strong><small>'+esc(a.email)+'</small></td><td>'+esc(a.city||"—")+'</td><td>'+esc(a.role||"—")+'</td><td>'+fmt(a.createdAt)+'</td><td><span class="status '+esc(a.status||"pending")+'">'+esc(a.status||"pending")+'</span></td><td><div class="row-actions"><button class="tiny-btn" data-view="'+esc(a.id)+'">Review</button><button class="tiny-btn" data-email="'+esc(a.id)+'">Email ↗</button></div></td></tr>').join(""):'<tr><td colspan="6" class="empty-cell">No applications match these filters.</td></tr>';
 $("#applications-body").querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>openReview(b.dataset.view)));
 $("#applications-body").querySelectorAll("[data-email]").forEach(b=>b.addEventListener("click",()=>{const a=applications.find(x=>x.id===b.dataset.email);if(a)emailLink(a,a.status||"pending");}));
}
function openReview(id){
 selected=applications.find(a=>a.id===id);if(!selected)return;
 $("#detail-name").textContent=selected.name||"Applicant";$("#detail-meta").textContent=[selected.city,selected.role,fmt(selected.createdAt)].filter(Boolean).join(" · ");
 const resume=safeLink(selected.resumeLink,true),portfolio=safeLink(selected.links);
 const rows=[["Email",selected.email],["Phone",selected.phone],["City",selected.city],["Education",selected.education],["Opportunity",selected.role],["Availability",selected.availability],["Resume",resume?'<a href="'+esc(resume)+'" target="_blank" rel="noopener noreferrer">Open resume ↗</a>':"Not provided or invalid link"],["Portfolio / LinkedIn",portfolio?'<a href="'+esc(portfolio)+'" target="_blank" rel="noopener noreferrer">'+esc(new URL(portfolio).hostname)+' ↗</a>':"Not provided or invalid link"],["About applicant",selected.about||"—"]];
 $("#detail-content").innerHTML=rows.map(([k,v])=>'<div class="detail-item '+(k==="About applicant"?"full":"")+'"><label>'+esc(k)+'</label><div>'+(["Resume","Portfolio / LinkedIn"].includes(k)?v:esc(v))+'</div></div>').join("");
 $("#review-status").value=selected.status||"pending";$("#review-notes").value=selected.reviewNotes||"";$("#review-feedback").textContent="";$("#review-dialog").showModal();
}
$("#save-review").addEventListener("click",async()=>{
 if(!selected || workspace.hidden)return; const target=selected;const button=$("#save-review"),status=$("#review-status").value,reviewNotes=$("#review-notes").value.trim();button.disabled=true;
 try{await updateDoc(doc(db,"applications",selected.id),{status,reviewNotes,updatedAt:serverTimestamp()});if(selected===target)$("#review-feedback").textContent="Review saved.";}
 catch{if(selected===target)$("#review-feedback").textContent="Could not save. Check Firestore security rules.";}
 finally{button.disabled=false;}
});
$("#email-applicant").addEventListener("click",()=>{if(selected)emailLink(selected,$("#review-status").value);});
function exportRows(){return applications.map(a=>({"Name":a.name||"","Email":a.email||"","Phone":a.phone||"","City":a.city||"","Education":a.education||"","Opportunity":a.role||"","Availability":a.availability||"","About":a.about||"","Resume link":a.resumeLink||"","Portfolio / LinkedIn":a.links||"","Status":a.status||"pending","Review notes":a.reviewNotes||"","Submitted":fmt(a.createdAt)}));}
const exportDialog = $('#export-dialog');
const exportForm = $('#export-form');
const format = $('#export-format');
const password = $('#export-password');
const repeat = $('#export-repeat');
const fileInput = $('#export-file');
const download = $('#run-export');
let unlocking = false, task = 0;

function resetExport() {
  ++task;
  exportForm.reset();
  password.value = repeat.value = fileInput.value = '';
  $('#export-error').textContent = '';
  fileInput.disabled = format.disabled = password.disabled = repeat.disabled = download.disabled = false;
}

function configureExport() {
  const encrypted = !unlocking && format.value === 'encrypted';
  $('#export-heading').textContent = unlocking ? 'Unlock a file' : 'Export applications';
  $('#format-field').hidden = format.disabled = unlocking;
  $('#file-field').hidden = fileInput.disabled = !unlocking;
  $('#confirmation-field').hidden = repeat.disabled = !encrypted;
  $('#password-field').hidden = password.disabled = !encrypted && !unlocking;
  password.value = repeat.value = '';
  $('#export-error').textContent = '';
  $('#export-help').textContent = unlocking
    ? 'This browser will save a readable CSV. Keep the downloaded copy private.'
    : encrypted
      ? 'Use a unique passphrase and store it safely. Use “Unlock file” here to open your CSV. A lost passphrase cannot be recovered.'
      : 'Anyone with this file can read all applicant details and internal notes. Only save it on a trusted device.';
  download.textContent = unlocking ? 'Unlock and download CSV' :
    encrypted ? 'Download encrypted CSV' : 'Download unencrypted ' + format.value.toUpperCase();
}

function openExport(unlock) {
  if (workspace.hidden) return;
  resetExport();
  unlocking = unlock;
  configureExport();
  exportDialog.showModal();
}
$('#open-export').addEventListener('click', () => openExport(false));
$('#unlock-export').addEventListener('click', () => openExport(true));
$('#close-export').addEventListener('click', () => exportDialog.close());
exportDialog.addEventListener('close', resetExport);
format.addEventListener('change', configureExport);

function saveFile(blob, extension) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.download = 'nexwith-applications-' + new Date().toISOString().slice(0,10) + '.' + extension;
  a.href = url;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

exportForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (workspace.hidden || !exportDialog.open || download.disabled) return;
  const error = $('#export-error');
  error.textContent = '';
  const secret = password.value;
  if (!password.disabled && secret.trim().length < 14) {
    error.textContent = 'Choose a passphrase of at least 14 characters.';
    return;
  }
  if (!repeat.disabled && secret !== repeat.value) {
    error.textContent = 'The passphrases do not match.';
    return;
  }
  if (!unlocking && !applications.length) {
    error.textContent = 'There are no applications to export.';
    return;
  }
  const job = ++task, current = () => job === task && exportDialog.open && !workspace.hidden;
  const file = fileInput.files[0];
  const choice = format.value;
  const label = download.textContent;
  const controls = [...exportForm.elements].filter(el => !el.disabled);
  controls.forEach(el => el.disabled = true);
  download.textContent = 'Preparing file…';
  password.value = repeat.value = '';
  try {
    let blob, extension = choice;
    if (unlocking) {
      if (!file || file.size > maxFileSize) throw new Error('Invalid export');
      const bytes = await decryptCSV(new Uint8Array(await file.arrayBuffer()), secret);
      blob = new Blob([bytes], {type:'text/csv;charset=utf-8'});
      bytes.fill(0);
      extension = 'csv';
    } else {
      const rows = exportRows();
      const fields = Object.keys(rows[0]);
      const table = [fields, ...rows.map(row => fields.map(key => row[key]))];
      if (choice === 'encrypted') {
        const bytes = await encryptCSV(toCSV(table), secret);
        blob = new Blob([bytes], {type:'application/octet-stream'});
        extension = 'nxcsv';
      } else if (choice === 'csv') {
        blob = new Blob([toCSV(table)], {type:'text/csv;charset=utf-8'});
      } else {
        blob = toExcel(table);
      }
    }
    if (current()) {
      saveFile(blob, extension);
      exportDialog.close();
    }
  } catch {
    if (current()) error.textContent = unlocking
      ? 'Unable to unlock this file. Check the passphrase and use the original .nxcsv file.'
      : 'Export failed. Check that you are using HTTPS and that the encrypted CSV is under 32 MB.';
  } finally {
    if (current()) {
      controls.forEach(el => el.disabled = false);
      download.textContent = label;
    }
  }
});

["#search-input","#status-filter","#role-filter","#sort-filter"].forEach(s=>$(s).addEventListener("input",render));
$("#google-login").addEventListener("click",async()=>{
 const button=$("#google-login");button.disabled=true;button.textContent="Opening Google sign-in…";$("#login-error").textContent="";
 try{await signInWithPopup(auth,provider);}
 catch(e){

  const messages={"auth/unauthorized-domain":"Add nexwith.vercel.app to Firebase Authentication → Settings → Authorized domains.","auth/popup-blocked":"Your browser blocked the Google sign-in popup. Allow pop-ups for nexwith.vercel.app and retry.","auth/popup-closed-by-user":"The Google sign-in window was closed before authentication completed.","auth/operation-not-allowed":"Google sign-in is disabled. Enable the Google provider in Firebase Authentication.","auth/network-request-failed":"Network request failed. Check your connection and retry."};
  $("#login-error").textContent=messages[e.code]||"Google sign-in failed. Please try again.";
 }finally{button.disabled=!!auth.currentUser;button.innerHTML='Continue with Google <span>↗</span>';}
});
let generation = 0, signOutMessage = '';
const loginButton = $('#google-login');

function clearWorkspace() {
  ++generation;
  unsubscribe?.();
  unsubscribe = null;
  applications = [];
  selected = null;
  workspace.hidden = dashboard.hidden = $('#signout-top').hidden = true;
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
  resetExport();
  for (const id of ['applications-body','detail-name','detail-meta','detail-content','review-feedback','sync-state','results-count']) {
    $('#' + id).replaceChildren();
  }
  for (const status of ['total', 'accepted', 'rejected', 'pending']) $('#' + status + '-count').textContent = '0';
  $('#search-input').value = $('#review-notes').value = '';
  $('#role-filter').replaceChildren(new Option('All opportunities', 'all'));
  for (const id of ['review-status','status-filter','sort-filter']) $('#' + id).selectedIndex = 0;
}

async function leave(message = '') {
  clearWorkspace();
  signOutMessage = message;
  showLogin(message);
  loginButton.disabled = true;
  try {
    await signOut(auth);
  } catch {
    showLogin('Sign-out failed. Close this tab before leaving the device.');
  }
}

$('#signout-top').addEventListener('click', () => leave());
window.addEventListener('pagehide', clearWorkspace);
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });

onAuthStateChanged(auth, async user => {
  clearWorkspace();
  const session = generation;
  if (!user) {
    showLogin(signOutMessage);
    signOutMessage = '';
    loginButton.disabled = false;
    return;
  }
  loginButton.disabled = true;
  showLogin('Checking administrator access…');
  const denied = 'This account cannot access Nexwith recruitment.';
  try {
    const token = await user.getIdTokenResult();
    if (session !== generation) return;
    if (!user.emailVerified || token.signInProvider !== 'google.com') return leave(denied);
    // Firestore authorises the query. A cached response cannot open the workspace.
    unsubscribe = onSnapshot(collection(db, 'applications'), {includeMetadataChanges: true}, snap => {
      if (generation !== session || auth.currentUser?.uid !== user.uid) return;
      if (snap.metadata.fromCache) {
        if (!workspace.hidden) $('#sync-state').textContent = 'Offline · awaiting sync';
        else showLogin('Waiting for a secure connection…');
        return;
      }
      applications = snap.docs.map(item => {
        const record = item.data();
        const values = {};
        for (const key of ['name','email','phone','city','education','role','availability','about','resumeLink','links','reviewNotes']) {
          values[key] = typeof record[key] === 'string' ? record[key] : '';
        }
        values.status = ['accepted','rejected','shortlisted'].includes(record.status) ? record.status : 'pending';
        return {...values, createdAt: record.createdAt, id: item.id};
      });
      if (selected && !applications.some(a => a.id === selected.id)) {
        selected = null;
        $('#review-dialog').close();
      }
      render();
      $('#sync-state').textContent = snap.metadata.hasPendingWrites ? 'Saving…' : '● Live · synced';
      showWorkspace();
    }, error => {
      if (generation === session) leave(error.code === 'permission-denied' ? denied : 'Connection failed. Sign in again.');
    });
  } catch {
    if (generation === session) leave('Could not verify your sign-in. Please retry.');
  }
});

/* Keep the workspace navigation state in sync with the selected section. */
const workspaceLinks=[...document.querySelectorAll(".sidebar .side-link")];
function setActiveWorkspaceLink(id){
 workspaceLinks.forEach(link=>{
  const active=link.dataset.section===id;
  link.classList.toggle("active",active);
  if(active)link.setAttribute("aria-current","location");
  else link.removeAttribute("aria-current");
 });
}
// Keep private dashboard views on the same /admin URL and preserve the signed-in session.
function restoreWorkspaceSection(){
 const id=location.hash.slice(1) || history.state?.section;
 if(!workspaceLinks.some(link=>link.dataset.section===id))return;
 if(location.hash)history.replaceState({section:id},"",location.pathname+location.search);
 if(workspace.hidden)return;
 setActiveWorkspaceLink(id);
 document.getElementById(id).scrollIntoView();
}
window.addEventListener("hashchange",restoreWorkspaceSection);
restoreWorkspaceSection();
workspaceLinks.forEach(link=>link.addEventListener("click",event=>{
 if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
 event.preventDefault();
 history.replaceState({section:link.dataset.section},"",location.pathname+location.search);
 restoreWorkspaceSection();
}));
const workspaceSections=["#overview","#applications"].map(id=>document.querySelector(id)).filter(Boolean);
if("IntersectionObserver" in window){
 const sectionObserver=new IntersectionObserver(entries=>{
  const visible=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
  if(visible)setActiveWorkspaceLink(visible.target.id);
 },{rootMargin:"-18% 0px -62% 0px",threshold:[0,.1,.25,.5]});
 workspaceSections.forEach(section=>sectionObserver.observe(section));
}
