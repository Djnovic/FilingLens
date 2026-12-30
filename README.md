# FilingLens by Djnovic

[FilingLens by Djnovic](https://filinglens-xi.vercel.app/) is an independent open-source equity research tool created by [Djnovic](https://github.com/Djnovic). This repository and the Vercel site are separate from filinglens.io.

Free stock research without an account. [About FilingLens](https://filinglens-xi.vercel.app/about.html) · [US screener](https://filinglens-xi.vercel.app/?market=us)

Explore Indian equities and annual US GAAP and IFRS figures, trace them to EDGAR and model enterprise value in a browser. The project includes a web app and a separate Python converter.

[Open FilingLens](https://filinglens-xi.vercel.app) · [Release notes](CHANGELOG.md) · [Contribute](CONTRIBUTING.md) · [Request a feature](https://github.com/Djnovic/FilingLens/issues/new?template=feature.md)

## [Filing reader](https://filinglens-xi.vercel.app/?view=reader)

Review one report or compare two in your own browser. Import text-based PDFs, TXT or Markdown, or paste plain text. Try the fictional example to see numeric changes. Select a source to review its PDF page or text section. Export filtered excerpts to Excel.

The reader uses self-hosted PDF.js, English keyword filters and sentence similarity. Uploaded documents stay in memory in your tab. Exact repeated passages are shown once. Similarity is approximate and an unmatched passage does not prove a disclosure was added or removed. Columns and tables can be extracted in the wrong order. Image-only pages require external OCR.

## Research tools

[Compare US reports](https://filinglens-xi.vercel.app/?view=compare) · [Open Infosys](https://filinglens-xi.vercel.app/?ticker=INFY) · [Microsoft filings](https://filinglens-xi.vercel.app/?ticker=MSFT)

- **Compare** ranks reports in the same currency. Check the fiscal year and source before drawing comparisons across businesses. Save a report in the current tab to compare your imports. Export Excel includes a Peers sheet.
- **Reverse DCF** solves for constant five-year sales growth at the selected reference price. It retains the selected operating assumptions and equity bridge. Results outside −90% to +100% are suppressed.
- **India** can collapse duplicate ISINs after filtering, preferring NSE. Export matches saves all pages. Built-in reports cover three companies. Directory membership alone provides no fundamentals.
- **US stocks** includes the full [SEC exchange ticker file](https://www.sec.gov/files/company_tickers_exchange.json) used for this release. 10,304 symbols map to 7,930 registrants, including share classes and foreign issuers. Use One per CIK to deduplicate. Filter by sales, margin and positive free cash flow or export the matches.
- **Coverage** includes selected annual figures for 5,837 registrants across two packs. The pack uses 2025 Q3 through 2026 Q3 [SEC financial statement datasets](https://www.sec.gov/data-research/sec-markets-data/financial-statement-data-sets). It retains up to three years from the latest eligible annual filing, using non-segment figures. The primary pack covers 5,273 US GAAP filers in USD. The supplement adds 564 IFRS filers in 28 reporting currencies. No FX conversion is applied. Monetary sorts group rows by currency. Filter by currency to compare absolute values. Check ADR ratios and price units before modelling. No quarterly estimates. Some companies report different tags or accounting standards. Productive asset purchases can be broader than PP&E. Check the date and the linked filing for every figure.
- **What changed** compares the last two available annual periods and links to the underlying filings. Twelve individual Companyfacts archives can override the bulk pack for the same or a newer fiscal year. Use Sources to request live EDGAR figures. The optional Apple FY2025 example includes a historical reference price.
- **Rebuild US data** with `python web/pack_us.py /path/to/input` then `python web/pack_ifrs.py /path/to/input` at the repository root. Supply company_tickers_exchange.json and the quarterly ZIPs named YYYYqN.zip. Check counts and dates before publishing. This is a versioned snapshot, not a scheduled refresh.
- **Maintainers** can regenerate the archive from a local folder of SEC Companyfacts files named TICKER.json with `node web/pack.mjs /path/to/folder`. Check ticker identities, source links, annual periods and totals before publishing. Run `npm test` at the root.

![Annual research dashboard showing Apple FY2022–26 results](docs/Dark.png)

## [Open the Indian stock screener](https://filinglens-xi.vercel.app/?market=india)

Search across NSE and BSE by name, ticker, exchange code or ISIN. Use the SME filter or star a security to save it on this device. Choose the Indian market before entering a six-digit BSE code. You can also enter NSE:INFY, INFY.NS or INFY.BO directly in the top search box.

The instrument directory uses [Upstox instrument files](https://upstox.com/developer/api-documentation/instruments/). Counts cover selected equity series and can include multiple listings per company. They do not imply full financial statement coverage. Source files can change, and inactive or suspended securities can be absent.

- [Screener CSV](https://support.screener.in/article/28-export-screen-results) imports preserve all columns locally. Include NSE Code, BSE Code or ISIN for accurate matching. Click a header to sort, then combine numeric thresholds with **Add filter**. CSV prices are marked undated unless an ISO date is provided.
- For a listing without data, copy the annual table from the company page with its month/year headers. Paste tab-separated rows in INR crore. Add annual balance sheet and cash flow tables in the same reporting basis. Quarterly and TTM values are excluded. Check the resulting line items. Missing fields stay blank.
- Infosys, TCS and Reliance have two-year FY2025–26 snapshots from company publications. See Sources for assumptions. The model converts crore to INR millions and uses shares in millions. Check the treatment of deposits, leases, exceptional expenses and minority interests.
- [Twelve Data](https://support.twelvedata.com/en/articles/5335783-trial) trial quotes are available for selected tickers. Quotes can be requested via Data settings, and may be delayed. Other symbols and annual fundamentals need a suitable provider plan. The optional key stays in tab memory and goes directly to the provider. Never commit API keys. Mixed currencies are rejected.
- Imported data stays in the tab. With an active key, selecting a matched listing may request a quote from Twelve Data. US searches use local snapshots first. Live checks use the server. Export before closing the page.

## Compare scenarios

Open **DCF valuation**. Select Bear, Base or Bull to edit just that case. The shared equity bridge uses USD millions for cash, investments and claims, millions for shares and dollars for the reference price. Enter missing debt and price inputs for live searches. Check the share count against the security you are analysing.

Equity value equals enterprise value plus cash and investments less debt and other claims. Divide by shares for the per-share estimate. Divide this estimate by the reference quote and subtract one to measure upside or downside. A negative equity result suppresses the per-share comparison.

The Apple example uses the [September 26, 2025 close](https://www.sec.gov/Archives/edgar/data/320193/000130817926000008/aapl_courtesy-pdf.pdf) and FY2025 period-end shares. You can override automatic quotes. These hypothetical scenarios are for learning and sensitivity analysis.

![Illustrative scenarios and shared equity inputs](docs/Scenarios.jpg)

## Deploy on Vercel

Import Djnovic/FilingLens at the repository root. Use the Other framework preset and leave build and output settings at their repository defaults. No environment variables are needed for the demo. Run `npm ci` and `npm test` at the root to test the Vercel build and the web model. The static dashboard calls /api/filings for SEC data and /api/directory for the Indian exchange directory. Test both endpoints after deployment because data providers can limit requests by region or host.

## Run the web app

Use Node.js 22. Install dependencies at the repository root with `npm ci`. No API key is required. From the repository root run

```sh
cd web
npm test
npm run dev
```

Open [localhost:3000](http://localhost:3000). Search for a ticker such as MSFT or enter a CIK. Use **Import JSON** for local SEC Companyfacts files, including the synthetic example.json at the repository root. Imported data stays in your browser. The server fetches SEC reports and Indian listing directories. Responses are cached in memory for up to an hour. If the feed is unavailable, the existing report remains in view.

- Select a metric to change the chart. Statements cover selected annual items, with up to five periods and a separate ratio table.
- Adjust six inputs in **DCF valuation**. Sales grow at a fixed rate. Unlevered FCF equals after-tax EBIT less net reinvestment. The terminal value uses perpetual growth below WACC. The output is enterprise value, before net debt or per-share adjustments. Inputs are illustrative. This simplified model is unsuitable for many financial institutions or loss-making companies.
- **Export Excel** saves a snapshot of the inputs, results, historic figures and source references. The sensitivity sheet is included for valid valuations. Adjust assumptions in the app and re-export to recalculate.
- **Sources** lists the documents used by metric. The optional FY2025 AAPL view is a fixed FY2021–25 example transcribed from Apple’s [2021](https://www.sec.gov/Archives/edgar/data/320193/000032019321000105/aapl-20210925.htm), [2023](https://www.sec.gov/Archives/edgar/data/320193/000032019323000106/aapl-20230930.htm) and [2025](https://www.sec.gov/Archives/edgar/data/320193/000032019325000079/aapl-20250927.htm) 10-Ks. Search AAPL to request a fresh extract.

Run `node snapshot.js` from web to bundle a directory fallback before building. For deployment, run `npm run build` from web. The generated dist/server/index.js exports a Worker-compatible fetch handler. Keep automated requests within the [SEC fair access rules](https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data). Configure your own contact in the server user agent and enforce aggregate rate limits before running a shared instance.

## Python converter on macOS

This separate Python 3.10+ tool creates a two-sheet workbook from local JSON. Its tests use synthetic figures. Start in the repository root.


Unzip the project. In Terminal, type `cd ` followed by a space, drag the extracted FilingLens folder into the window and press Return. Then run

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python filinglens.py example.json review.xlsx
open review.xlsx
python -m unittest discover -s tests -v
```

Use a new output filename on every run. The included example.xlsx is a preview with fictional figures.

## Try a filing

From the [SEC Companyfacts endpoint](https://www.sec.gov/search-filings/edgar-application-programming-interfaces), save a company JSON file such as [Apple](https://data.sec.gov/api/xbrl/companyfacts/CIK0000320193.json) as issuer.json in this directory. Run `python filinglens.py issuer.json issuer.xlsx`. This tool does not parse PDF reports.

## Read the output

- Annual shows selected income, balance sheet and cash flow lines in USD millions. The calculated figures are snapshots. Free cash flow subtracts PP&E purchases from cash from operations. Margins divide operating or net income by revenue. Current ratio divides current assets by current liabilities.
- Sources lists original USD values, tags, reporting periods, filing dates, forms and accessions. Filter by date and metric to trace a number.
- Blank cells indicate unavailable or undefined figures. Zero is retained. Cross-check with the underlying 10-K before use.

## Selection rules and limits

Only supported US GAAP tags reported in USD on 10-K and 10-K/A forms qualify. Duration facts span 350–380 inclusive days. Instant facts use the same end dates. For each metric and end date the latest filing wins, with tag order in METRICS breaking ties and then the first record encountered. This can combine comparative figures from different filings, or periods with different starts. It is unsuitable for point-in-time backtests. Revenue definitions can differ and the equity fallback excludes noncontrolling interests. Custom tags, transition periods, foreign issuers and sector-specific metrics may be missed. These are selected figures, not complete statements.

## Contributing

A useful first contribution is a reconciliation with a public 10-K. Include issuer, period, filing accession, original tag, expected amount, actual amount and a small regression test. Keep private data out of issues. Run the tests before opening a pull request.

Released under the MIT licence. See LICENSE.
