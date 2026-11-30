(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const KEY = "libra_library_data_v1";
  const todayISO = () => new Date().toISOString().slice(0,10);
  const plusDays = (date, days) => { const d = new Date(date + "T12:00:00"); d.setDate(d.getDate()+days); return d.toISOString().slice(0,10); };
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "id-" + Date.now() + "-" + Math.random().toString(16).slice(2);
  const seed = {
    books:[
      {id:uid(),title:"The Alchemist",author:"Paulo Coelho",isbn:"9780061122415",quantity:5},
      {id:uid(),title:"Wings of Fire",author:"A. P. J. Abdul Kalam",isbn:"9788173711466",quantity:4},
      {id:uid(),title:"Clean Code",author:"Robert C. Martin",isbn:"9780132350884",quantity:3},
      {id:uid(),title:"Atomic Habits",author:"James Clear",isbn:"9780735211292",quantity:2}
    ],
    members:[
      {id:uid(),memberCode:"MEM001",name:"Aarav Sharma",email:"aarav@example.com",phone:"9876543210"},
      {id:uid(),memberCode:"MEM002",name:"Diya Verma",email:"diya@example.com",phone:"9876501234"}
    ],
    transactions:[]
  };
  let data;
  try {
    const saved = localStorage.getItem(KEY);
    data = saved ? JSON.parse(saved) : seed;
    if (!data || !Array.isArray(data.books) || !Array.isArray(data.members) || !Array.isArray(data.transactions)) throw new Error("Invalid saved data");
  } catch (error) { data = seed; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { toast("Could not save data. Browser storage may be full."); } };
  const toast = message => { const el=$("toast"); el.textContent=message; el.classList.add("show"); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove("show"),2600); };
  const bookById = id => data.books.find(b=>b.id===id);
  const memberById = id => data.members.find(m=>m.id===id);
  const activeForBook = id => data.transactions.filter(t=>t.bookId===id && !t.returnedAt).length;
  const activeForMember = id => data.transactions.filter(t=>t.memberId===id && !t.returnedAt).length;
  const available = book => Math.max(0, Number(book.quantity)-activeForBook(book.id));
  const fmt = date => date ? new Date(date+"T12:00:00").toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}) : "—";
  const emptyRow = (cols,msg) => `<tr><td class="empty" colspan="${cols}">${msg}</td></tr>`;

  function showPage(page) {
    document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===page));
    document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
    const titles={dashboard:"Dashboard",books:"Books",members:"Members",circulation:"Issue / Return",history:"History"};
    $("page-title").textContent=titles[page]||"Dashboard";
    render();
  }
  function renderDashboard(){
    const issued=data.transactions.filter(t=>!t.returnedAt).length;
    $("stat-books").textContent=data.books.reduce((n,b)=>n+Number(b.quantity),0);
    $("stat-issued").textContent=issued;
    $("stat-available").textContent=data.books.reduce((n,b)=>n+available(b),0);
    $("stat-members").textContent=data.members.length;
    const recent=[...data.transactions].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,5);
    $("recent-activity").innerHTML=recent.length?recent.map(t=>{
      const b=bookById(t.bookId),m=memberById(t.memberId);
      return `<div class="issued-row"><div><b>${escapeHTML(b?.title||"Deleted book")}</b><small>${escapeHTML(m?.name||"Deleted member")} · ${fmt(t.createdAt)}</small></div><span class="pill ${t.returnedAt?"returned":"issued"}">${t.returnedAt?"Returned":"Issued"}</span></div>`;
    }).join(""):emptyRow(1,"No activity yet. Issue a book to get started.");
  }
  function renderBooks(){
    const q=$("book-search").value.trim().toLowerCase(), filter=$("book-filter").value;
    const list=data.books.filter(b=>([b.title,b.author,b.isbn].join(" ").toLowerCase().includes(q))&&(filter==="all"||(filter==="available"?available(b)>0:activeForBook(b.id)>0)));
    $("books-table").innerHTML=list.length?list.map(b=>`<tr><td>${escapeHTML(b.title)}</td><td>${escapeHTML(b.author)}</td><td>${escapeHTML(b.isbn)}</td><td>${b.quantity}</td><td>${available(b)}</td><td><button class="action-btn" data-edit-book="${b.id}">Edit</button><button class="action-btn danger" data-delete-book="${b.id}">Delete</button></td></tr>`).join(""):emptyRow(6,"No books match your search.");
  }
  function renderMembers(){
    const q=$("member-search").value.trim().toLowerCase();
    const list=data.members.filter(m=>[m.name,m.memberCode,m.email,m.phone].join(" ").toLowerCase().includes(q));
    $("members-table").innerHTML=list.length?list.map(m=>`<tr><td>${escapeHTML(m.name)}</td><td>${escapeHTML(m.memberCode)}</td><td>${escapeHTML(m.email)}</td><td>${escapeHTML(m.phone)}</td><td>${activeForMember(m.id)}</td><td><button class="action-btn danger" data-delete-member="${m.id}">Delete</button></td></tr>`).join(""):emptyRow(6,"No members found.");
  }
  function renderCirculation(){
    const active=data.transactions.filter(t=>!t.returnedAt);
    $("issue-member").innerHTML='<option value="">Choose a member</option>'+data.members.map(m=>`<option value="${m.id}">${escapeHTML(m.name)} (${escapeHTML(m.memberCode)})</option>`).join("");
    $("issue-book").innerHTML='<option value="">Choose an available book</option>'+data.books.filter(b=>available(b)>0).map(b=>`<option value="${b.id}">${escapeHTML(b.title)} — ${available(b)} available</option>`).join("");
    $("issued-list").innerHTML=active.length?active.map(t=>{const b=bookById(t.bookId),m=memberById(t.memberId);return `<div class="issued-row"><div><b>${escapeHTML(b?.title||"Deleted book")}</b><small>${escapeHTML(m?.name||"Deleted member")} · Due ${fmt(t.dueDate)}</small></div><button class="action-btn" data-return="${t.id}">Return</button></div>`;}).join(""):'<p class="empty">No books are currently issued.</p>';
  }
  function renderHistory(){
    const list=[...data.transactions].sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    $("history-table").innerHTML=list.length?list.map(t=>`<tr><td>${fmt(t.createdAt)}</td><td>${escapeHTML(bookById(t.bookId)?.title||"Deleted book")}</td><td>${escapeHTML(memberById(t.memberId)?.name||"Deleted member")}</td><td>${fmt(t.issueDate)}</td><td>${fmt(t.dueDate)}</td><td>${fmt(t.returnedAt)}</td><td>${t.fine?`₹${t.fine}`:"—"}</td><td><span class="pill ${t.returnedAt?"returned":"issued"}">${t.returnedAt?"Returned":"Issued"}</span></td></tr>`).join(""):emptyRow(8,"No transactions recorded yet.");
  }
  function render(){renderDashboard();renderBooks();renderMembers();renderCirculation();renderHistory();}
  function openBook(book){
    $("book-form").reset();$("edit-book-id").value=book?.id||"";
    $("book-dialog-title").textContent=book?"Edit book":"Add a book";
    $("book-title").value=book?.title||"";$("book-author").value=book?.author||"";
    $("book-isbn").value=book?.isbn||"";$("book-quantity").value=book?.quantity||1;
    $("book-dialog").showModal();
  }
  document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
  document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.go)));
  $("today").textContent=new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
  $("add-book-btn").addEventListener("click",()=>openBook());
  $("add-member-btn").addEventListener("click",()=>{$("member-form").reset();$("member-dialog").showModal();});
  document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>$(b.dataset.close).close()));
  $("book-form").addEventListener("submit",e=>{
    e.preventDefault();
    const id=$("edit-book-id").value, isbn=$("book-isbn").value.trim();
    if(data.books.some(b=>b.isbn.toLowerCase()===isbn.toLowerCase()&&b.id!==id)){toast("A book with this ISBN already exists.");return;}
    const quantity=Number($("book-quantity").value), old=id?bookById(id):null;
    if(old && quantity<activeForBook(id)){toast("Quantity cannot be less than books currently issued.");return;}
    const item={id:id||uid(),title:$("book-title").value.trim(),author:$("book-author").value.trim(),isbn,quantity};
    if(old)Object.assign(old,item);else data.books.push(item);
    save();$("book-dialog").close();render();toast(old?"Book updated successfully.":"Book added successfully.");
  });
  $("member-form").addEventListener("submit",e=>{
    e.preventDefault();const email=$("member-email").value.trim();
    if(data.members.some(m=>m.email.toLowerCase()===email.toLowerCase())){toast("This email is already registered.");return;}
    const next=data.members.length+1;
    data.members.push({id:uid(),memberCode:"MEM"+String(Date.now()).slice(-6),name:$("member-name").value.trim(),email,phone:$("member-phone").value.trim()});
    save();$("member-dialog").close();render();toast("Member added successfully.");
  });
  $("issue-date").value=todayISO();$("due-date").value=plusDays(todayISO(),14);
  $("issue-date").addEventListener("change",()=>{if($("issue-date").value)$("due-date").min=$("issue-date").value;});
  $("issue-form").addEventListener("submit",e=>{
    e.preventDefault();const memberId=$("issue-member").value,bookId=$("issue-book").value,issueDate=$("issue-date").value,dueDate=$("due-date").value;
    const book=bookById(bookId);
    if(!memberById(memberId)||!book){toast("Please select a valid member and book.");return;}
    if(available(book)<1){toast("This book is not available.");return;}
    if(!issueDate||!dueDate||dueDate<issueDate){toast("Due date must be on or after issue date.");return;}
    data.transactions.push({id:uid(),bookId,memberId,issueDate,dueDate,createdAt:todayISO(),returnedAt:null,fine:0});
    save();$("issue-form").reset();$("issue-date").value=todayISO();$("due-date").value=plusDays(todayISO(),14);render();toast("Book issued successfully.");
  });
  document.addEventListener("click",e=>{
    const edit=e.target.closest("[data-edit-book]"),del=e.target.closest("[data-delete-book]"),memberDel=e.target.closest("[data-delete-member]"),ret=e.target.closest("[data-return]");
    if(edit){const b=bookById(edit.dataset.editBook);if(b)openBook(b);}
    if(del){const id=del.dataset.deleteBook;if(activeForBook(id)){toast("Return all issued copies before deleting this book.");return;}if(confirm("Delete this book?")){data.books=data.books.filter(b=>b.id!==id);save();render();toast("Book deleted.");}}
    if(memberDel){const id=memberDel.dataset.deleteMember;if(activeForMember(id)){toast("This member has an active book issue.");return;}if(confirm("Delete this member?")){data.members=data.members.filter(m=>m.id!==id);save();render();toast("Member deleted.");}}
    if(ret){const t=data.transactions.find(x=>x.id===ret.dataset.return);if(t&&!t.returnedAt){const returnDate=todayISO();const lateDays=Math.max(0,Math.floor((new Date(returnDate+"T12:00:00")-new Date(t.dueDate+"T12:00:00"))/86400000));t.returnedAt=returnDate;t.fine=lateDays*5;save();render();toast(t.fine?`Book returned. Late fine: ₹${t.fine}`:"Book returned successfully.");}}
  });
  $("book-search").addEventListener("input",renderBooks);$("book-filter").addEventListener("change",renderBooks);$("member-search").addEventListener("input",renderMembers);
  render();
})();