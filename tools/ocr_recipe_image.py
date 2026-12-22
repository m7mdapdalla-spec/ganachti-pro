#!/usr/bin/env python3
# -*- coding: utf-8 -*-
r"""
OCR a recipe/production image into a verified Excel sheet.
Uses local Tesseract (Arabic+English). Names may need review; numbers are extracted.

Usage:
  python tools/ocr_recipe_image.py "C:\path\photo.jpg" --date 2026-12-21 --name "اسبريد دارك قهوة تركي" --out out.xlsx
"""
import argparse, os, re, sys, subprocess, shutil
from datetime import date
try:
    from PIL import Image, ImageEnhance, ImageOps, ImageFilter
except Exception as e:
    print("Missing Pillow:", e); sys.exit(2)
try:
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter
except Exception as e:
    print("Missing openpyxl:", e); sys.exit(2)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TESS = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
TESSDATA = os.path.join(ROOT, "tools", "tessdata")

def find_tesseract():
    if os.path.exists(TESS): return TESS
    w = shutil.which("tesseract")
    return w

def preprocess(src, tmpdir):
    im = Image.open(src).convert("RGB")
    variants = []
    # upscale for small photos
    scale = 4 if max(im.size) < 1200 else 2
    up = im.resize((im.width*scale, im.height*scale), Image.LANCZOS)
    variants.append(("up", up))
    variants.append(("sharp", ImageEnhance.Contrast(up).enhance(1.6).filter(ImageFilter.UnsharpMask(radius=2, percent=180, threshold=2))))
    gray = ImageOps.autocontrast(ImageOps.grayscale(up))
    variants.append(("gray", gray.convert("RGB")))
    bw = gray.point(lambda x: 255 if x > 160 else 0).convert("RGB")
    variants.append(("bw", bw))
    paths = []
    for name, pim in variants:
        p = os.path.join(tmpdir, f"ocr_{name}.png")
        pim.save(p); paths.append((name,p))
    return paths, im.size

def run_tesseract(img_path, lang="ara+eng", psm="6"):
    tess = find_tesseract()
    if not tess:
        raise SystemExit("tesseract not found. Install it or set path.")
    cmd = [tess, img_path, "stdout", "-l", lang, "--psm", psm]
    env = os.environ.copy()
    if os.path.isdir(TESSDATA):
        cmd += ["--tessdata-dir", TESSDATA]
    r = subprocess.run(cmd, capture_output=True, env=env)
    out = (r.stdout or b"").decode("utf-8", errors="replace")
    if not out.strip():
        out = (r.stderr or b"").decode("utf-8", errors="replace")
    return out

def extract_numbers(text):
    # normalize arabic-indic digits
    trans = str.maketrans("٠١٢٣٤٥٦٧٨٩٫،", "0123456789..")
    t = text.translate(trans)
    nums = []
    for m in re.finditer(r"(?<!\d)(\d+(?:\.\d+)?)(?!\d)", t):
        v = float(m.group(1))
        nums.append(v)
    return nums

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("image")
    ap.add_argument("--date", default=date.today().isoformat())
    ap.add_argument("--name", default="تركيبة من صورة")
    ap.add_argument("--out", default="")
    ap.add_argument("--lang", default="ara+eng")
    args = ap.parse_args()
    src = args.image
    if not os.path.exists(src):
        print("Image not found:", src); sys.exit(1)
    import tempfile
    with tempfile.TemporaryDirectory() as td:
        variants, size = preprocess(src, td)
        all_text = []
        best_nums = []
        for name, p in variants:
            for psm in ("6","4","11"):
                try:
                    txt = run_tesseract(p, lang=args.lang, psm=psm)
                except Exception as e:
                    txt = f"[error {e}]"
                all_text.append(f"===== {name} psm{psm} =====\n{txt}")
                nums = extract_numbers(txt)
                if len(nums) > len(best_nums):
                    best_nums = nums
        combined = "\n".join(all_text)
    # build workbook
    wb = openpyxl.Workbook(); ws = wb.active; ws.title = "OCR"
    HDR=PatternFill("solid",fgColor="1F4E78"); HF=Font(color="FFFFFF",bold=True)
    WARN=PatternFill("solid",fgColor="FEF3C7"); TOT=PatternFill("solid",fgColor="FFE3E9")
    thin=Side(style="thin",color="BDC3C7"); BORD=Border(left=thin,right=thin,top=thin,bottom=thin)
    ws.append([f"تركيبة من صورة — {args.name}"])
    ws.append([f"التاريخ: {args.date}", "", f"المصدر: {os.path.basename(src)}"])
    ws.append(["تنبيه: أسماء المكونات محتاجة مراجعة بشرية. الأرقام مستخرجة آليًا من OCR."])
    ws.append(["#","المكوّن (راجع وعدّل)","الكمية/نسبة (من OCR)","ملاحظة"])
    # heuristic: keep plausible recipe numbers (0 < v <= 10000), unique in order
    filtered = [v for v in best_nums if 0 < v <= 10000]
    # remove obvious duplicates adjacent
    cleaned=[]
    for v in filtered:
        if not cleaned or abs(cleaned[-1]-v) > 1e-9: cleaned.append(v)
    total = sum(cleaned)
    for i,v in enumerate(cleaned,1):
        ws.append([i, "", v, "راجع الاسم المقابل لهذا الرقم"])
    ws.append(["","الإجمالي (جمع آلي)", total, "تحقق يدويًا"])
    ws.merge_cells(start_row=1,start_column=1,end_row=1,end_column=4)
    ws.merge_cells(start_row=2,start_column=3,end_row=2,end_column=4)
    ws.merge_cells(start_row=3,start_column=1,end_row=3,end_column=4)
    for row in ws.iter_rows():
        for cell in row:
            cell.border=BORD; cell.alignment=Alignment(vertical="top",wrap_text=True)
    for c in range(1,5): ws.cell(1,c).font=Font(bold=True,size=13)
    for c in range(1,5): ws.cell(4,c).fill=HDR; ws.cell(4,c).font=HF
    ws.cell(3,1).fill=WARN
    for c in range(1,5): ws.cell(ws.max_row,c).fill=TOT; ws.cell(ws.max_row,c).font=Font(bold=True)
    widths=[6,42,18,40]
    for i,w in enumerate(widths,1): ws.column_dimensions[get_column_letter(i)].width=w
    ws.freeze_panes="A5"; ws.sheet_view.rightToLeft=True
    # raw text sheet
    ws2 = wb.create_sheet("OCR_RAW")
    ws2.sheet_view.rightToLeft=True
    ws2["A1"]="النص الخام من Tesseract (للمراجعة)"
    ws2["A1"].font=Font(bold=True)
    for i,line in enumerate(combined.splitlines(),2):
        ws2.cell(i,1).value=line
    ws2.column_dimensions["A"].width=120
    out = args.out or os.path.join(ROOT, f"OCR_{re.sub(r'[^0-9A-Za-z_-]+','_',args.name)[:40]}_{args.date}.xlsx")
    wb.save(out)
    print(out)
    print("numbers", cleaned)
    print("total", total)

if __name__ == "__main__":
    main()
