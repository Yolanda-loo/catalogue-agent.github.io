### `README.md`

# Product Catalogue Assistant

A customer-facing product search and Q&A assistant grounded in your product catalogue PDFs, published on GitHub Pages with a serverless AI relay for safe API key handling.

## Live Site & Repository Structure

- **Live GitHub Pages Site:** `https://yolanda-loo.github.io/catalogue-agent.github.io/`
- **Repository:** `https://github.com/Yolanda-loo/catalogue-agent.github.io`

catalogue-agent.github.io/
├── catalogues/           # Source product catalogue PDFs (e.g., 8-page and 5-page PDFs)
├── extract_catalogues.py # Extracts page text and table rows into extracted_pages.json
├── build_catalogue.py    # Converts extracted_pages.json into a draft catalogue.json
├── catalogue.json        # Structured product list loaded by index.html (created locally)
├── index.html            # GitHub Pages storefront search and Q&A interface
├── worker.js             # Serverless relay (e.g., Cloudflare Worker) holding API secrets
└── README.md             # Project setup and usage guide


## Step-by-Step Workflow

### 1. Add PDFs to `catalogues/`

Place your product catalogue PDF files inside the `catalogues/` folder in this repository.

### 2. Extract Text and Tables (`extract_catalogues.py`)

Run `extract_catalogues.py` locally in your terminal or Command Prompt (`cmd`) to read all PDFs in `catalogues/` and save raw text and tables to `extracted_pages.json`:

pip install pdfplumber
python extract_catalogues.py

### 3. Build and Clean `catalogue.json` (`build_catalogue.py`)

Convert `extracted_pages.json` into a structured `catalogue.json` file:

python build_catalogue.py


Open `catalogue.json` and review the generated items (`id`, `name`, `category`, `price`, `description`, `variants`, `source`) so product names, categories, prices, and options are accurate before committing `catalogue.json` to `main`.

### 4. Deploy the Frontend on GitHub Pages (`index.html`)

1. Ensure `index.html` and `catalogue.json` are pushed to the `main` branch.
2. In GitHub, go to **Settings** → **Pages**, set **Source** to **Deploy from a branch**, select branch `main` and folder `/ (root)`, and save.
3. Open `https://yolanda-loo.github.io/catalogue-agent.github.io/` to test keyword search, category filtering, and customer Q&A.

### 5. Connect the Serverless AI Relay Safely (`worker.js`)

Because GitHub Pages serves public static files, never put secret API keys inside `index.html` or commit them to Git.

1. Deploy `worker.js` to a serverless platform such as **Cloudflare Workers**.
2. Add your API key (such as `GEMINI_API_KEY`) as an encrypted secret/environment variable in your Worker settings.
3. Copy your deployed Worker URL into `WORKER_URL` in `index.html` and commit `index.html`.


<ElicitationsGroup message="What would you like to tackle next?">
  <Elicitation label="Refine catalogue.json with sample PDF text" query="Here is a sample from my extracted_pages.json—convert it into clean catalogue.json entries."/>
  <Elicitation label="Set up Cloudflare Worker secrets" query="Walk me through deploying worker.js to Cloudflare Workers and adding GEMINI_API_KEY as a secret."/>
</ElicitationsGroup>
