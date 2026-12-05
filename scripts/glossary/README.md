# Glossary extractor

Turns the *Netzwerk neu* A1 glossary PDF (German–English, Klett) into rows for Wortfluss's syllabus. The PDF and the output stay on the owner's computer (`local/`, not committed).

    python3 -I scripts/glossary/extract.py <glossary.pdf> local/glossary-raw.json
    python3 -I scripts/glossary/structure.py local/glossary-raw.json local/glossary-a1.json

Needs PyMuPDF (`pip install pymupdf`); never `pdftotext`, which drops characters on this font. Stress marks in the PDF are drawn as spaces that do not advance; the extractor drops them. A1 only: the A2 pages use a different layout that this extractor does not read yet.
