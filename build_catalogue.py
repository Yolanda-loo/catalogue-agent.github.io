import json
import re
from pathlib import Path

INPUT_FILE = Path("extracted_pages.json")
OUTPUT_FILE = Path("catalogue.json")

PRICE_PATTERN = re.compile(r"(?:R|\$|€|£)\s?\d[\d,]*(?:\.\d{1,2})?")


def extract_price(text: str) -> str:
    match = PRICE_PATTERN.search(text)
    return match.group(0).strip() if match else ""


def clean_category_name(file_name: str) -> str:
    stem = Path(file_name).stem.replace("-", " ").replace("_", " ").strip()
    return stem.title() if stem else "Uncategorized"


def build_draft_catalogue(data: dict) -> list[dict]:
    items = []
    counter = 1

    for file_entry in data.get("files", []):
        file_name = file_entry.get("file_name", "unknown.pdf")
        default_category = clean_category_name(file_name)

        for page_entry in file_entry.get("pages", []):
            page_num = page_entry.get("page", "?")
            source_label = f"{file_name} - Page {page_num}"

            # 1. Extract structured rows from tables first
            for table_block in page_entry.get("tables", []):
                for row_line in table_block.splitlines():
                    parts = [p.strip() for p in row_line.split("|") if p.strip()]
                    if len(parts) < 2:
                        continue
                    row_text = " - ".join(parts)
                    items.append({
                        "id": f"prod-{counter:03d}",
                        "name": parts[0],
                        "category": default_category,
                        "price": extract_price(row_text),
                        "description": " | ".join(parts[1:]),
                        "variants": [],
                        "source": source_label,
                    })
                    counter += 1

            # 2. Extract paragraph/line blocks from page text
            raw_text = page_entry.get("text", "")
            blocks = [b.strip() for b in re.split(r"\n\s*\n", raw_text) if b.strip()]
            for block in blocks:
                lines = [line.strip() for line in block.splitlines() if line.strip()]
                if not lines:
                    continue
                name = lines[0]
                description = " ".join(lines[1:]) if len(lines) > 1 else name
                items.append({
                    "id": f"prod-{counter:03d}",
                    "name": name,
                    "category": default_category,
                    "price": extract_price(block),
                    "description": description,
                    "variants": [],
                    "source": source_label,
                })
                counter += 1

    return items


if __name__ == "__main__":
    if not INPUT_FILE.exists():
        raise FileNotFoundError(f"Missing {INPUT_FILE}. Run extract_catalogues.py first.")

    raw_data = json.loads(INPUT_FILE.read_text(encoding="utf-8"))
    draft_items = build_draft_catalogue(raw_data)
    OUTPUT_FILE.write_text(
        json.dumps(draft_items, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    print(f"Created {OUTPUT_FILE} with {len(draft_items)} draft items.")
