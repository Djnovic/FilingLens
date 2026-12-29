"""Local SEC Companyfacts to Excel converter. Python 3.10+."""
import argparse
import json
from datetime import date
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter

METRICS = {
    'Revenue': ['RevenueFromContractWithCustomerExcludingAssessedTax', 'Revenues', 'SalesRevenueNet'],
    'Operating income': ['OperatingIncomeLoss'],
    'Net income': ['NetIncomeLoss'],
    'Assets': ['Assets'],
    'Liabilities': ['Liabilities'],
    'Equity': ['StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest','StockholdersEquity'],
    'Current assets': ['AssetsCurrent'],
    'Current liabilities': ['LiabilitiesCurrent'],
    'Operating cash flow': ['NetCashProvidedByUsedInOperatingActivities'],
    'Capital expenditure': ['PaymentsToAcquirePropertyPlantAndEquipment']
}
INSTANT = set(list(METRICS)[3:8])


def extract(data):
    gaap = data['facts']['us-gaap']
    years, result = set(), {}
    for metric, tags in METRICS.items():
        for tag in tags:
            for fact in gaap.get(tag, {}).get('units', {}).get('USD', []):
                if fact.get('form') not in ('10-K', '10-K/A') or type(fact.get('val')) not in (float, int):
                    continue
                end = date.fromisoformat(fact['end'])
                filed = date.fromisoformat(fact['filed'])
                if filed < end:
                    continue
                if metric in INSTANT:
                    if fact.get('start'):
                        continue
                else:
                    if not fact.get('start'):
                        continue
                    days = (end - date.fromisoformat(fact['start'])).days + 1
                    if not 350 <= days <= 380:
                        continue
                    years.add(end)
                key = (metric, end)
                if key not in result or filed > result[key][0]:
                    result[key] = (filed, tag, fact)
    if not years:
        raise ValueError('No supported annual USD duration facts')
    return sorted(years)[-5:], result


def build(data):
    years, facts = extract(data)
    book = Workbook()
    model = book.active
    model.title = 'Annual'
    audit = book.create_sheet('Sources')
    audit.append(['Metric','Period end','Start','USD','US GAAP tag','Form','Filed','Accession'])
    model.append(['FILINGLENS   /   ANNUAL REVIEW'])
    model.append([str(data.get('entityName','Unnamed issuer'))])
    model.append(['USD millions  /  year ending', *map(str, years)])
    missing = 0
    for i, metric in enumerate(METRICS):
        if i in (0, 3, 8):
            model.append([{0:'01    INCOME STATEMENT',3:'02    BALANCE SHEET',8:'03    CASH FLOW'}[i]])
        row = [metric]
        for end in years:
            entry = facts.get((metric, end))
            if entry is None:
                row.append(None)
                missing += 1
                continue
            filed, tag, fact = entry
            row.append(fact['val']/1e6)
            audit.append([metric, str(end), fact.get('start'), fact['val'], tag,
                          fact['form'], str(filed), str(fact.get('accn',''))])
        model.append(row)
    model.append(['04    DERIVED METRICS'])
    for label, a, b, op in [('Free cash flow',15,16,'-'),('Operating margin',6,5,'/'),
                            ('Net margin',7,5,'/'),('Current ratio',12,13,'/')]:
        row = [label]
        for col in range(2, len(years)+2):
            x, y = model.cell(a,col).value, model.cell(b,col).value
            row.append(None if x is None or y is None or (op=='/' and y==0)
                       else x-y if op=='-' else x/y)
        model.append(row)
    model.append(['05    COVERAGE'])
    model.append([f'{missing} missing inputs. Blanks indicate unavailable or undefined values.'])
    model.append(['Latest reported values by metric. Check Sources for mixed filings.'])
    model.append(['Free cash flow equals operating cash flow less PP&E purchases.'])
    model.append(['Calculated values are snapshots. Re-run after updating the JSON.'])
    for sheet in book:
        sheet.sheet_view.showGridLines = False
        sheet.freeze_panes = 'B4' if sheet == model else 'B2'
        widths = [36]+[19]*len(years) if sheet == model else [26,16,16,23,70,14,16,28]
        for n, width in enumerate(widths,1):
            sheet.column_dimensions[get_column_letter(n)].width = width
        for r, cells in enumerate(sheet.rows,1):
            head = r==1 or (sheet==model and r==3)
            band = sheet==model and r in (4,8,14,17,22)
            sheet.row_dimensions[r].height = 31 if head else 24
            for cell in cells:
                if isinstance(cell.value, str):
                    cell.data_type = 's'
                cell.fill = PatternFill('solid', fgColor='123638' if head else 'D9ECE3' if band else 'F3F6F5' if r%2 else 'FFFFFF')
                cell.font = Font(name='Calibri', size=11, bold=head or band or r==2,
                                 color='FFFFFF' if head else '126556' if band else '183637')
                cell.alignment = Alignment(vertical='center', indent=1)
                if cell.data_type == 'n':
                    cell.number_format = ('0.0%' if sheet==model and r in (19,20) else
                                          '0.00"x"' if sheet==model and r==21 else
                                          '#,##0.00;[Red](#,##0.00);0.00')
        if sheet==model:
            for r in [1,2,4,8,14,17,22,23,24,25,26]:
                sheet.merge_cells(start_row=r,end_row=r,start_column=1,end_column=len(widths))
            for r in [2,23,24,25,26]:
                sheet.cell(r,1).alignment=Alignment(wrap_text=True,vertical='center',indent=1)
                sheet.row_dimensions[r].height=44
    audit.auto_filter.ref = audit.dimensions
    return book


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('output',type=Path)
    args = parser.parse_args()
    if args.output.exists() or args.output.suffix.lower() != '.xlsx':
        parser.error('Choose a new .xlsx file path')
    try:
        build(json.loads(args.source.read_text(encoding='utf8'))).save(args.output)
    except (OSError,ValueError,KeyError,TypeError,AttributeError,OverflowError) as exc:
        parser.error(f'Check the Companyfacts JSON and output path. {exc}')
