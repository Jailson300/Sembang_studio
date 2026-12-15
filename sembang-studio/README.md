# Sembang Studio website

Responsive Svelte 5 + Vite studio website with a separate customer order tracker and order request form. Google Sheets is the order database; Google Apps Script handles request intake, private lookups, approval and Order ID generation.

## Run locally

1. Install Node.js LTS.
2. Open this folder in VS Code.
3. Run `npm install`.
4. Run `npm run dev` and open the local URL Vite prints.
5. Run `npm run build` for production output in `dist/`.

## Google Sheets setup

1. Open the Google Spreadsheet you want to use and choose **Extensions → Apps Script**.
2. Replace the script with `google-apps-script/Code.gs`.
3. Save, select `setupOrdersSheet` in the function dropdown, and click **Run** once. Authorize it. This creates/sets the `Orders` tab and its headers. If you already have order data, make a backup first; setup writes the header row.
4. Deploy **Deploy → New deployment → Web app**, Execute as **Me**, Who has access **Anyone**. Authorize and copy the `/exec` URL.
5. Paste the URL into `src/lib/config.js` as `GOOGLE_SHEET_API_URL`.
6. Re-deploy the web app as a new version whenever you change Apps Script code.

## Manual approval and WhatsApp flow

- Customer uses **Start an order** on the website. Their request is saved to the `Orders` tab with Approval = `Pending`. No Order ID is issued yet.
- You review the request and discuss pricing/details with the customer.
- In the sheet, change that row's **Approval** cell to exactly `Confirmed`.
- The spreadsheet edit trigger generates a unique yearly ID such as `SS-2026-0001`, sets the initial status to `Order received`, and creates a **Send WhatsApp confirmation** link in the last column.
- Click that link and press Send in WhatsApp. This is intentionally click-to-send: WhatsApp requires an approved WhatsApp Business Platform/API integration for fully automatic outbound messages. Do not place API tokens in frontend code.
- Update **Status**, **Updated At**, **Expected Delivery**, and **Note** in the sheet as work progresses. Customer tracking returns data only when Approval is `Confirmed` and both Order ID and phone match.

Use statuses such as `Order received`, `Design & approval`, `In production`, `Quality check`, and `Ready / dispatched`.

## Expected columns

`Order ID | Customer | Phone | Item | Details | Approval | Status | Order Date | Updated At | Expected Delivery | Note | WhatsApp Link`

Keep phone numbers as text. Use a 10-digit Indian mobile number or include the country code (e.g. +91). The WhatsApp link adds +91 automatically when a 10-digit number is supplied.

## Website configuration

Edit `src/lib/config.js`:

```js
export const GOOGLE_SHEET_API_URL = 'PASTE_YOUR_WEB_APP_URL_HERE';
```

Without the URL, the tracking page retains its demo preview and the order request form explains that it is not connected.

## Publish

Run `npm run build`, then deploy the generated `dist/` folder to Netlify, Vercel, or GitHub Pages. For a GitHub Pages repository subpath, set the correct `base` in `vite.config.js` before building.

## Main files

- `src/App.svelte` — homepage, request form, order tracking UI and navigation.
- `src/style.css` — responsive visual styles.
- `src/lib/config.js` — Apps Script endpoint.
- `google-apps-script/Code.gs` — request submission, manual approval trigger, Order ID generation, WhatsApp link and private order lookup.

## Security notes

- Do not publish the spreadsheet or give customers edit access.
- The Apps Script endpoint is public, but the lookup only returns a single confirmed order when both Order ID and phone match.
- Only expose customer-safe fields in the lookup response. Do not add payment credentials, full addresses or private internal notes.
- Anyone with a valid Order ID and matching phone number can see the customer-facing fields returned by the script.
