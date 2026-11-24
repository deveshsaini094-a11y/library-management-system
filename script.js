/* ===== Library Management System ===== */
const KEYS = { books: "lms_books", issues: "lms_issues", settings: "lms_settings" };

const DEFAULT_SETTINGS = { loanDays: 14, finePerDay: 5 };

const SAMPLE_BOOKS = [
  { id: 1, title: "Wings of Fire", author: "A.P.J. Abdul Kalam", isbn: "9788173711466", category: "Biography", copies: 3, available: 3 },
  { id: 2, title: "The Guide", author: "R.K. Narayan", isbn: "9788185986173", category: "Fiction", copies: 2, available: 2 },
  { id: 3, title: "Introduction to Algorithms", author: "Cormen, Leiserson, Rivest, Stein", isbn: "9780262033848", category: "Technology", copies: 2, available: 2 },
  { id: 4, title: "A Brief History of Time", author: "Stephen Hawking", isbn: "9780553380163", category: "Science", copies: 1, available: 1 }
];

/* ---------- Storage helpers ---------- */
function load(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v === null || v === undefined ? fallback : v;
  } catch (e) { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { toast("Could not save data", "error"); }
}

let books = load(KEYS.books, null);
if (!books) { books = SAMPLE_BOOKS; save(KEYS.books, books); }
let issues = load(KEYS.issues, []);
let settings = Object.assign({}, DEFAULT_SETTINGS, load(KEYS.settings, {}));

/* ---------- Utilities ---------- */
const $ = (id) => document.getElementById(id);

function esc(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function parseDate(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addDays(dateStr, n) {
  const d = parseDate(dateStr);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function daysBetween(fromStr, toStr) {
  return Math.round((parseDate(toStr) - parseDate(fromStr)) / 86400000);
}

function fmt(dateStr) {
  if (!dateStr) return "—";
  return parseDate(dateStr).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

/* Module 4 core: late fine calculation */
function calcFine(dueDate, returnDate) {
  const late = daysBetween(dueDate, returnDate);
  return late > 0 ? { daysLate: late, fine: late * settings.finePerDay } : { daysLate: 0, fine: 0 };
}

function bookById(id) { return books.find((b) => b.id === id); }
function bookTitle(id) { const b = bookById(id); return b ? b.title : "(deleted book)"; }
function nextId(list) { return list.length ? Math.max(...list.map((x) => x.id)) + 1 : 1; }

let toastTimer;
function toast(msg, type = "") {
  const t = $("toast");
  t.textContent = msg;
  t.className = "toast show " + type;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = "toast"), 2800);
}

/* ---------- Tabs ---------- */
$("tabs").addEventListener("click", (e) => {
  const btn = e.target.closest(".tab");
  if (!btn) return;
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t === btn));
  document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("active", p.id === btn.dataset.tab));
  renderAll();
});

/* ======================================================
   MODULE 1: Add, update and delete books
   ====================================================== */
function issuedCount(book) { return book.copies - book.available; }

$("bookForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = $("bookId").value;
  const data = {
    title: $("title").value.trim(),
    author: $("author").value.trim(),
    isbn: $("isbn").value.trim(),
    category: $("category").value,
    copies: parseInt($("copies").value, 10)
  };
  if (!data.title || !data.author || !data.isbn || !(data.copies >= 1)) {
    return toast("Please fill all required fields correctly", "error");
  }
  const dup = books.find((b) => b.isbn.toLowerCase() === data.isbn.toLowerCase() && String(b.id) !== id);
  if (dup) return toast("A book with this ISBN already exists", "error");

  if (id) {
    const book = bookById(Number(id));
    const out = issuedCount(book);
    if (data.copies < out) return toast(`Cannot set copies below ${out} (currently issued)`, "error");
    Object.assign(book, data, { available: data.copies - out });
    toast("Book updated", "success");
  } else {
    books.push({ id: nextId(books), ...data, available: data.copies });
    toast("Book added", "success");
  }
  save(KEYS.books, books);
  resetBookForm();
  renderAll();
});

function resetBookForm() {
  $("bookForm").reset();
  $("bookId").value = "";
  $("copies").value = 1;
  $("saveBtn").textContent = "Add Book";
  $("cancelEdit").hidden = true;
}
$("cancelEdit").addEventListener("click", resetBookForm);

function editBook(id) {
  const b = bookById(id);
  if (!b) return;
  $("bookId").value = b.id;
  $("title").value = b.title;
  $("author").value = b.author;
  $("isbn").value = b.isbn;
  $("category").value = b.category;
  $("copies").value = b.copies;
  $("saveBtn").textContent = "Update Book";
  $("cancelEdit").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteBook(id) {
  const b = bookById(id);
  if (!b) return;
  if (issuedCount(b) > 0) return toast("Cannot delete: copies of this book are currently issued", "error");
  if (!confirm(`Delete "${b.title}"?`)) return;
  books = books.filter((x) => x.id !== id);
  save(KEYS.books, books);
  toast("Book deleted", "success");
  renderAll();
}

function renderManage() {
  const body = $("manageBody");
  if (!books.length) { body.innerHTML = `<tr><td class="empty" colspan="8">No books yet. Add one above.</td></tr>`; return; }
  body.innerHTML = books.map((b) => `
    <tr>
      <td>${b.id}</td><td>${esc(b.title)}</td><td>${esc(b.author)}</td><td>${esc(b.isbn)}</td>
      <td>${esc(b.category)}</td><td>${b.copies}</td><td>${b.available}</td>
      <td>
        <button class="btn small" data-edit="${b.id}">Edit</button>
        <button class="btn small danger" data-del="${b.id}">Delete</button>
      </td>
    </tr>`).join("");
}
$("manageBody").addEventListener("click", (e) => {
  const ed = e.target.closest("[data-edit]");
  const del = e.target.closest("[data-del]");
  if (ed) editBook(Number(ed.dataset.edit));
  if (del) deleteBook(Number(del.dataset.del));
});

/* ======================================================
   MODULE 2: Display and search books
   ====================================================== */
["searchInput", "searchField", "filterCategory", "filterAvail"].forEach((id) =>
  $(id).addEventListener("input", renderSearch)
);

function renderCategoryFilter() {
  const sel = $("filterCategory");
  const current = sel.value;
  const cats = [...new Set(books.map((b) => b.category))].sort();
  sel.innerHTML = `<option value="">All categories</option>` + cats.map((c) => `<option>${esc(c)}</option>`).join("");
  sel.value = cats.includes(current) ? current : "";
}

function renderSearch() {
  const q = $("searchInput").value.trim().toLowerCase();
  const field = $("searchField").value;
  const cat = $("filterCategory").value;
  const avail = $("filterAvail").value;

  const result = books.filter((b) => {
    if (cat && b.category !== cat) return false;
    if (avail === "available" && b.available <= 0) return false;
    if (avail === "out" && b.available > 0) return false;
    if (!q) return true;
    const hay = field === "all" ? `${b.id} ${b.title} ${b.author} ${b.isbn}` : String(b[field]);
    return hay.toLowerCase().includes(q);
  });

  $("resultCount").textContent = `${result.length} of ${books.length} book(s) shown`;
  $("bookCards").innerHTML = result.length
    ? result.map((b) => `
      <div class="card">
        <h3>${esc(b.title)}</h3>
        <p>by ${esc(b.author)}</p>
        <p>ISBN: ${esc(b.isbn)} &bull; ${esc(b.category)}</p>
        <p>Copies: ${b.available} available of ${b.copies}</p>
        <span class="badge ${b.available > 0 ? "ok" : "out"}">${b.available > 0 ? "Available" : "All issued"}</span>
      </div>`).join("")
    : `<p class="muted">No books match your search.</p>`;
}

/* ======================================================
   MODULE 3: Issue and return books
   ====================================================== */
function renderIssueSelect() {
  const sel = $("issueBook");
  const avail = books.filter((b) => b.available > 0);
  sel.innerHTML = avail.length
    ? avail.map((b) => `<option value="${b.id}">${esc(b.title)} (${b.available} left)</option>`).join("")
    : `<option value="">No books available</option>`;
}

$("issueForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const bookId = Number($("issueBook").value);
  const book = bookById(bookId);
  const name = $("memberName").value.trim();
  const memberId = $("memberId").value.trim();
  const issueDate = $("issueDate").value;

  if (!book || book.available <= 0) return toast("Selected book is not available", "error");
  if (!name || !memberId || !issueDate) return toast("Please fill all fields", "error");
  if (issues.some((i) => !i.returnDate && i.bookId === bookId && i.memberId.toLowerCase() === memberId.toLowerCase()))
    return toast("This member already has this book issued", "error");

  issues.push({
    id: nextId(issues),
    bookId, member: name, memberId, issueDate,
    dueDate: addDays(issueDate, settings.loanDays),
    returnDate: null, fine: 0
  });
  book.available -= 1;
  save(KEYS.issues, issues);
  save(KEYS.books, books);
  $("memberName").value = "";
  $("memberId").value = "";
  toast(`Issued. Due on ${fmt(addDays(issueDate, settings.loanDays))}`, "success");
  renderAll();
});

function returnBook(issueId) {
  const issue = issues.find((i) => i.id === issueId);
  if (!issue || issue.returnDate) return;
  const returnDate = $("returnDate").value || todayStr();
  if (returnDate < issue.issueDate) return toast("Return date cannot be before the issue date", "error");

  const { daysLate, fine } = calcFine(issue.dueDate, returnDate);
  const msg = daysLate > 0
    ? `Returned ${daysLate} day(s) late. Fine: ₹${fine.toFixed(2)}. Confirm return?`
    : "Returned on time. No fine. Confirm return?";
  if (!confirm(msg)) return;

  issue.returnDate = returnDate;
  issue.fine = fine;
  const book = bookById(issue.bookId);
  if (book) book.available = Math.min(book.copies, book.available + 1);
  save(KEYS.issues, issues);
  save(KEYS.books, books);
  toast(daysLate > 0 ? `Book returned. Fine ₹${fine.toFixed(2)}` : "Book returned on time", daysLate > 0 ? "" : "success");
  renderAll();
}

function renderActive() {
  const ref = $("returnDate").value || todayStr();
  const active = issues.filter((i) => !i.returnDate);
  $("activeBody").innerHTML = active.length
    ? active.map((i) => {
        const { daysLate, fine } = calcFine(i.dueDate, ref);
        const status = daysLate > 0
          ? `<span class="badge out">${daysLate}d late (₹${fine})</span>`
          : `<span class="badge ok">On time</span>`;
        return `<tr>
          <td>${i.id}</td><td>${esc(bookTitle(i.bookId))}</td>
          <td>${esc(i.member)} (${esc(i.memberId)})</td>
          <td>${fmt(i.issueDate)}</td><td>${fmt(i.dueDate)}</td><td>${status}</td>
          <td><button class="btn small primary" data-return="${i.id}">Return</button></td>
        </tr>`;
      }).join("")
    : `<tr><td class="empty" colspan="7">No books are currently issued.</td></tr>`;
}
$("activeBody").addEventListener("click", (e) => {
  const r = e.target.closest("[data-return]");
  if (r) returnBook(Number(r.dataset.return));
});
$("returnDate").addEventListener("input", renderActive);

/* ======================================================
   MODULE 4: Late fines and reports
   ====================================================== */
$("settingsForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const loanDays = parseInt($("loanDays").value, 10);
  const finePerDay = parseFloat($("finePerDay").value);
  if (!(loanDays >= 1) || !(finePerDay >= 0)) return toast("Enter valid settings", "error");
  settings = { loanDays, finePerDay };
  save(KEYS.settings, settings);
  toast("Settings saved (applies to new issues / fines)", "success");
  renderAll();
});

function renderReports() {
  $("loanDays").value = settings.loanDays;
  $("finePerDay").value = settings.finePerDay;

  const today = todayStr();
  const active = issues.filter((i) => !i.returnDate);
  const overdue = active.filter((i) => i.dueDate < today);
  const collected = issues.filter((i) => i.returnDate).reduce((s, i) => s + i.fine, 0);
  const pending = overdue.reduce((s, i) => s + calcFine(i.dueDate, today).fine, 0);
  const totalCopies = books.reduce((s, b) => s + b.copies, 0);

  const stats = [
    [books.length, "Book titles"],
    [totalCopies, "Total copies"],
    [active.length, "Currently issued"],
    [overdue.length, "Overdue"],
    [issues.length, "Total transactions"],
    ["₹" + collected.toFixed(2), "Fines collected"],
    ["₹" + pending.toFixed(2), "Fines pending today"]
  ];
  $("stats").innerHTML = stats.map(([n, l]) => `<div class="stat"><div class="num">${n}</div><div class="lbl">${l}</div></div>`).join("");

  $("overdueBody").innerHTML = overdue.length
    ? overdue.map((i) => {
        const { daysLate, fine } = calcFine(i.dueDate, today);
        return `<tr><td>${esc(bookTitle(i.bookId))}</td><td>${esc(i.member)} (${esc(i.memberId)})</td>
          <td>${fmt(i.dueDate)}</td><td>${daysLate}</td><td>${fine.toFixed(2)}</td></tr>`;
      }).join("")
    : `<tr><td class="empty" colspan="5">No overdue books. 🎉</td></tr>`;

  $("historyBody").innerHTML = issues.length
    ? [...issues].reverse().map((i) => `<tr>
        <td>${i.id}</td><td>${esc(bookTitle(i.bookId))}</td><td>${esc(i.member)} (${esc(i.memberId)})</td>
        <td>${fmt(i.issueDate)}</td><td>${fmt(i.dueDate)}</td>
        <td>${i.returnDate ? fmt(i.returnDate) : '<span class="badge warn">Issued</span>'}</td>
        <td>${i.returnDate ? i.fine.toFixed(2) : "—"}</td></tr>`).join("")
    : `<tr><td class="empty" colspan="7">No transactions yet.</td></tr>`;
}

$("exportCsv").addEventListener("click", () => {
  if (!issues.length) return toast("No transactions to export", "error");
  const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [["Issue ID", "Book", "Member", "Member ID", "Issue Date", "Due Date", "Return Date", "Fine (INR)"]];
  issues.forEach((i) => rows.push([i.id, bookTitle(i.bookId), i.member, i.memberId, i.issueDate, i.dueDate, i.returnDate || "", i.fine]));
  const csv = rows.map((r) => r.map(cell).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "library_report.csv";
  a.click();
  URL.revokeObjectURL(a.href);
});

$("printReport").addEventListener("click", () => window.print());

$("resetData").addEventListener("click", () => {
  if (!confirm("This will erase all books and transactions and restore sample data. Continue?")) return;
  books = JSON.parse(JSON.stringify(SAMPLE_BOOKS));
  issues = [];
  settings = { ...DEFAULT_SETTINGS };
  save(KEYS.books, books); save(KEYS.issues, issues); save(KEYS.settings, settings);
  toast("Data reset", "success");
  renderAll();
});

/* ---------- Render all ---------- */
function renderAll() {
  $("loanInfo").textContent = settings.loanDays;
  renderManage();
  renderCategoryFilter();
  renderSearch();
  renderIssueSelect();
  renderActive();
  renderReports();
}

$("issueDate").value = todayStr();
$("returnDate").value = todayStr();
renderAll();
