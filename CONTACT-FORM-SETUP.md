# Contact form setup (about 5 minutes, free)

The form on the site sends each request to a Google Sheet in your account and
emails you. GitHub Pages can't send email itself, so a small Google Apps Script
does that part. Until it's connected, the site hides the form and shows the
copyable inquiry template instead.

## 1. Create the sheet and paste the script
1. Go to <https://sheets.new> (signed in to the Google account that should get the emails).
2. Name it, for example **Portfolio inquiries**.
3. Open **Extensions → Apps Script**.
4. Delete what's in `Code.gs`, paste everything from [`apps-script/Code.gs`](apps-script/Code.gs), and press **Save**.

## 2. Allow it once
1. In the function dropdown at the top, pick **setup** and press **Run**.
2. Google asks for permission (to edit this sheet and send email as you). Choose your account → **Advanced → Go to project (unsafe) → Allow**.
   The "unsafe" warning appears for every personal script that Google hasn't reviewed; this one only touches this sheet and sends mail to you.
3. Back in the sheet you'll see a new **Inquiries** tab with headers and a Status dropdown.

## 3. Publish it as a web app
1. **Deploy → New deployment →** gear icon **→ Web app**.
2. **Execute as:** Me. **Who has access:** Anyone.
3. **Deploy**, then copy the **Web app URL** (it ends in `/exec`).

## 4. Put the URL on the site
Open `src/js/site.config.js` and paste it:

```js
formEndpoint: "https://script.google.com/macros/s/XXXXXXXX/exec"
```

Rebuild (`python build.py`) and push. The form appears in the Contact section.

## Using it
- Each request becomes a row: date, reference (REQ-yymmdd-nnn), **Status**
  (New → Replied → In discussion → Won / Closed), contact details, the message,
  and a free **Notes** column for you.
- The email's Reply-To is the person who wrote in, so you just press Reply.
- To get an Excel file: **File → Download → Microsoft Excel (.xlsx)**.
- Limits: Gmail lets a script send about 100 emails a day, which is plenty.
- Spam: a hidden field and a minimum fill-in time drop most bots; repeat
  submissions from the same address within two minutes are ignored.

## Changing the script later
Edit it in Apps Script, then **Deploy → Manage deployments → Edit (pencil) →
Version: New version → Deploy**. The URL stays the same.

**If Extensions → Apps Script doesn't open:** create a standalone project at
<https://script.new> instead, paste the same code, and set `SHEET_ID` at the top
to the long ID in your sheet's URL (`docs.google.com/spreadsheets/d/<ID>/edit`).
