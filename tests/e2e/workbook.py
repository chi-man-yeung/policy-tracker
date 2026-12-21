"""Small in-memory fixture. No external libraries or uploaded content."""
import sys
from io import BytesIO
from zipfile import ZipFile, ZIP_DEFLATED
out = BytesIO()
with ZipFile(out, "w", ZIP_DEFLATED) as z:
    z.writestr("xl/workbook.xml", '<workbook><sheets><sheet name="Notes" r:id="r1"/><sheet name="Documents" r:id="r2"/></sheets></workbook>')
    z.writestr("xl/_rels/workbook.xml.rels", '<Relationships><Relationship Id="r2" Target="worksheets/sheet2.xml"/></Relationships>')
    data = [["jurisdiction","title_original","source_url","document_type","status","topics"],["INTL","[SAMPLE] Workbook &#8212; &#x65E5;&#26412; &#8220;政策&#8221; &amp; &#8217; &amp;#8212;","https://example.invalid/book","report","research_only","Other"]]
    rows = ""
    for n,row in enumerate(data,1):
        rows += "<row>"
        for i,value in enumerate(row):
            formula = "<f>1+1</f>" if n == 2 and i == 1 and len(sys.argv)>1 else ""
            rows += f'<c r="{chr(65+i)}{n}" t="inlineStr">{formula}<is><t>{value}</t></is></c>'
        rows += "</row>"
    z.writestr("xl/worksheets/sheet2.xml",f'<worksheet><sheetData>{rows}</sheetData></worksheet>')
sys.stdout.buffer.write(out.getvalue())
