# Library Management System

A browser-based Library Management System built with **HTML, CSS and JavaScript**. All data is stored in the browser's localStorage, so no server or database is needed.

## How to Run

1. Keep `index.html`, `style.css` and `script.js` in the same folder.
2. Open `index.html` in any modern browser.

## Features (Modules)

| Module | Description |
|---|---|
| Module 1 | Add, update and delete books |
| Module 2 | Display and search books |
| Module 3 | Issue and return books |
| Module 4 | Calculate late fines and generate reports |

## Team and Module Distribution

| # | Member | Module | What they own | Key functions in `script.js` |
|---|---|---|---|---|
| 1 | Devesh Saini | Module 1: Add, update and delete books | "Manage Books" tab: form and table | `bookForm` submit, `editBook`, `deleteBook`, `renderManage` |
| 2 | Dhanraj Mehra | Module 2: Display and search books | "Display & Search" tab: search box, filters, book cards | `renderSearch`, `renderCategoryFilter`, filter listeners |
| 3 | Mahendra kumar Saini | Module 3: Issue and return books | "Issue & Return" tab: issue form, return table | `issueForm` submit, `returnBook`, `renderActive`, `renderIssueSelect` |
| 4 | Gaurav Kumawat | Module 4: Calculate late fines and generate reports | "Fines & Reports" tab: fine settings, stats, overdue list, history | `calcFine`, `settingsForm` submit, `renderReports`, CSV export, print |

### Shared by everyone

- Storage helpers at the top of `script.js` (`load`, `save`, `toast`, date functions)
- `renderAll()` at the bottom of `script.js`
- `style.css` (each member styles their own tab's classes)

### Dependencies between modules

- **Module 3 → Module 1:** issuing a book reduces the `available` copies stored in the books data.
- **Module 3 → Module 4:** returning a book calls `calcFine()` to calculate the late fine.
- **Module 4 → Module 3:** reports read the issue records created by Module 3.

## Module Details

### Module 1: Add, update and delete books
- Add a book with title, author, ISBN, category and number of copies.
- Duplicate ISBNs are rejected.
- Edit any book. Total copies cannot be set below the number currently issued.
- A book cannot be deleted while any of its copies are issued.

### Module 2: Display and search books
- Live search by title, author, ISBN or ID.
- Filter by category and availability.
- Books are shown as cards with an available / all issued badge.

### Module 3: Issue and return books
- Issue a book to a member with an issue date. The due date is set from the loan period (14 days by default).
- A member cannot be issued the same book twice at the same time.
- Return a book with a chosen return date. The fine is shown before you confirm.

### Module 4: Calculate late fines and generate reports
- Late fine = days late × fine per day (₹5 per day by default).
- Loan period and fine per day can be changed in Fine Settings.
- Summary report, overdue books list and full transaction history.
- Export the history as CSV, print the report, or reset all data to the sample books.

## Files

| File | Purpose |
|---|---|
| `index.html` | Page structure and the four module tabs |
| `style.css` | Styling and print layout |
| `script.js` | All logic for the four modules |
