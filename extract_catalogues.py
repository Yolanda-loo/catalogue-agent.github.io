import json
from pathlib import Path
import pdfplumber

CATALOGUES_DIR = Path("catalogues")
OUTPUT_FILE = Path("extracted_pages.json")


def extract_all_pdfs(catalogues_dir: Path) -> dict:
    if not catalogues_dir.exists():
        raise FileNotFoundError(f"Folder not found: {catalogues_dir.resolve()}")

    pdf_files = sorted(catalogues_dir.glob("*.pdf"))
    if not pdf_files:
        raise FileNotFoundError(f"No PDF files found in: {catalogues_dir.resolve()}")

    extracted_data = {
        "total_pdfs": len(pdf_files),
        "total_pages": 0,
        "files": [],
    }

    for pdf_path in pdf_files:
        pages_output = []

        with pdfplumber.open(pdf_path) as pdf:
            for page_number, page in enumerate(pdf.pages, start=1):
                raw_text = page.extract_text() or ""
                tables = page.extract_tables() or []

                formatted_tables = []
                for table in tables:
                    clean_rows = [
                        " | ".join(
                            cell.strip().replace("\n", " ") if cell else ""
                            for cell in row
                        )
                        for row in table
                        if any(cell and cell.strip() for cell in row)
                    ]
                    if clean_rows:
                        formatted_tables.append("\n".join(clean_rows))

                pages_output.append({
                    "page": page_number,
                    "text": raw_text.strip(),
                    "tables": formatted_tables,
                })

        extracted_data["total_pages"] += len(pages_output)
        extracted_data["files"].append({
            "file_name": pdf_path.name,
            "page_count": len(pages_output),
            "pages": pages_output,
        })

    return extracted_data


if __name__ == "__main__":
    data = extract_all_pdfs(CATALOGUES_DIR)
    OUTPUT_FILE.write_text(
        json.dumps(data, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    print(
        f"Extracted {data['total_pages']} pages across {data['total_pdfs']} PDFs into {OUTPUT_FILE}."
    )
