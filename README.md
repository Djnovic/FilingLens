# FilingLens

Turn one SEC Companyfacts JSON file into a two-sheet Excel review of up to five annual periods. Runs locally with Python 3.10+ and openpyxl. No API key or account required.

**Status** · Early prototype. Automated tests use synthetic data. Real issuer validation is pending.

## Try it on macOS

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
