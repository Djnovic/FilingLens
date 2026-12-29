# FilingLens

Analyse annual US GAAP figures, trace them to EDGAR and model enterprise value in a browser. The project includes a web app and a separate Python converter.

[Open FilingLens](https://filinglens-djnovic.exoticbrush2048.chatgpt.site) · [Release notes](CHANGELOG.md) · [Contribute](CONTRIBUTING.md) · [Request a feature](https://github.com/Djnovic/FilingLens/issues/new?template=feature.md)

![Annual research dashboard showing Apple FY2021–25 results](docs/Overview.jpg)

## Compare scenarios

Open **DCF valuation**. Select Bear, Base or Bull to edit just that case. The shared equity bridge uses USD millions for cash, investments and claims, millions for shares and dollars for the reference price. Enter missing debt and price inputs for live searches. Check the share count against the security you are analysing.

Equity value equals enterprise value plus cash and investments less debt and other claims. Divide by shares for the per-share estimate. Divide this estimate by the reference quote and subtract one to measure upside or downside. A negative equity result suppresses the per-share comparison.

The Apple example uses the [September 26, 2025 close](https://www.sec.gov/Archives/edgar/data/320193/000130817926000008/aapl_courtesy-pdf.pdf) and FY2025 period-end shares. Prices are manual. These hypothetical scenarios are for learning and sensitivity analysis.

![Illustrative scenarios and shared equity inputs](docs/Scenarios.jpg)

## Run the web app

Use Node.js 22 or newer. No npm dependencies or API key required. From the repository root run

```sh
cd web
npm test
npm run dev
```

Open [localhost:3000](http://localhost:3000). Search for a ticker such as MSFT or enter a CIK. Use **Import JSON** for local SEC Companyfacts files, including the synthetic example.json at the repository root. Imported data stays in your browser. The server only queries SEC endpoints for lookups. Responses are cached in memory for up to an hour. If the feed is unavailable, the existing report remains in view.

- Select a metric to change the chart. Statements cover selected annual items, with up to five periods and a separate ratio table.
- Adjust six inputs in **DCF valuation**. Sales grow at a fixed rate. Unlevered FCF equals after-tax EBIT less net reinvestment. The terminal value uses perpetual growth below WACC. The output is enterprise value, before net debt or per-share adjustments. Inputs are illustrative. This simplified model is unsuitable for many financial institutions or loss-making companies.
- **Export Excel** saves a snapshot of the inputs, results, historic figures and source references. The sensitivity sheet is included for valid valuations. Adjust assumptions in the app and re-export to recalculate.
- **Sources** lists the documents used by metric. The initial AAPL view is a fixed FY2021–25 example transcribed from Apple’s [2021](https://www.sec.gov/Archives/edgar/data/320193/000032019321000105/aapl-20210925.htm), [2023](https://www.sec.gov/Archives/edgar/data/320193/000032019323000106/aapl-20230930.htm) and [2025](https://www.sec.gov/Archives/edgar/data/320193/000032019325000079/aapl-20250927.htm) 10-Ks. Search AAPL to request a fresh extract.

For deployment, run `npm run build` from web. The generated dist/server/index.js exports a Worker-compatible fetch handler. Keep automated requests within the [SEC fair access rules](https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data). Configure your own contact in the server user agent and enforce aggregate rate limits before running a shared instance.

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
