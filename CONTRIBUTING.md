# Contributing to FilingLens

Start with an [open issue](https://github.com/Djnovic/FilingLens/issues) or describe a reproducible problem. Contributions can include a test, a filing reconciliation, an accessibility improvement or a documentation correction.

## Verify a number

1. Pick a public US GAAP issuer and a fiscal year. Open the document in the Sources tab.
2. Compare the relevant consolidated statement to the displayed figure. Record the accession, fiscal dates, currency, unit scale and statement page.
3. Explain any differences in scope or restated comparatives. Include the smallest public example needed to reproduce the result. Remove credentials, local paths and private information.

## Propose a change

Fork the repository, branch from main and keep the change focused. Follow the existing code style. Include a regression test for changes to data selection or calculations. State the expected result, the source and how to check it. Use synthetic fixtures when possible.

Run the browser suite from web with Node.js 22 or newer.

```sh
npm test
npm run build
npm run dev
```

Run the Python suite from the repository root in a virtual environment.

```sh
python -m pip install -r requirements.txt
python -m unittest discover -s tests -v
```

For UI changes, test a narrow viewport and keyboard operation. Check that an unavailable figure remains blank and that a zero remains zero. For Excel changes, open a fresh export and compare values with the selected case. Include relevant screenshots in your pull request. Only submit material you have permission to share under the MIT licence.
