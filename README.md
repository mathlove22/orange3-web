# Orange3 Web

**Orange3 Web** is a browser-native visual data mining, visualization, and machine learning environment faithfully modeled after desktop **Orange3** — built for high school & university Informatics / Data Science / AI classrooms with zero installation required.

## Highlights

- **Authentic Desktop Orange3 UX/UI**
  - Desktop menu bar (`File`, `Edit`, `View`, `Widget`, `Window`, `Options`, `Help`)
  - Instant language switcher: **English (교과서 원문) / 한국어 / 영문·한글 병기**
  - Color-coded accordion toolbox, circular vector widget nodes with crescent ports, channel-labeled Bézier wires, **Edit Links** modal, **Quick Menu** (right-click / Space / drop wire on blank canvas), `F2` inline rename, and multi-window floating MDI dialogs
  - `.owweb.json` save/load + desktop Orange3 `.ows` XML import
- **Built-in Datasets & Corpora (Zero Setup)**
  - Classic Orange3 documentation datasets: `iris.tab`, `titanic.tab`, `housing.tab`, `zoo.tab`, `heart_disease.tab`, `wine.tab`
  - Built-in text corpora: Korean reflective poetry sample, `book-excerpts.tab`, `fables-selected.tab`
  - Classroom lab datasets: Solar power cleaning, Calories & Exercise merge/regression, Korea Schools Geo+Time Slice, AIS Vessels k-Means, PM2.5 prediction, and procedural Galaxy images
  - Supports uploading local **CSV, TSV, Excel (`.xlsx`), Orange (`.tab`), Google Sheets URLs, and local image folders**
- **39 Widgets across 10 Categories (Core + Add-ons)**
  - **Data:** `File`, `CSV File Import`, `Datasets`, `Data Table`, `Feature Statistics`, `Data Info`, `Paint Data`, `Rank`, `Save Data`
  - **Transform:** `Data Sampler`, `Select Columns`, `Select Rows`, `Merge Data`, `Impute`, `Formula`, `Discretize`, `Preprocess`, `Concatenate`
  - **Visualize:** `Scatter Plot` (live brushing + regression line), `Box Plot` (stats + t-test), `Distributions` (Normal fit + bar selection), `Tree Viewer`, `Bar Plot`
  - **Model:** `Linear Regression`, `Logistic Regression`, `kNN`, `Tree`, `Random Forest`, `Naive Bayes`
  - **Evaluate:** `Predictions`, `Confusion Matrix` (cell selection → `Selected Data`), `Test and Score`, `ROC Analysis`
  - **Unsupervised:** `k-Means`, `PCA`, `Distances`, `Hierarchical Clustering`
  - **Geo Add-on:** `Geo Map` (Leaflet + CARTO / OpenStreetMap)
  - **Image Analytics Add-on:** `Import Images`, `Image Viewer`, `Image Embedding` (in-browser 24-dim visual embedder)
  - **Text Mining Add-on:** `Corpus`, `Corpus Viewer`, `Preprocess Text` (full `stopwords-iso` 6-language dictionaries: 679 Korean, 1,298 English, Japanese, German, French, Spanish + custom `.txt` upload & Korean particle stripping), `Bag of Words` (**TF / TF-IDF**), `Word Cloud` (TF & TF-IDF weights)
  - **Time Series Add-on:** `Time Slice` (animated timeline playback)

## Local Development

```bash
npm install
cp .env.example .env
# (Optional) Add your VITE_CARTO_API_KEY to .env for CARTO raster basemaps
npm run dev
```

## Production Build

```bash
npm run build
```

Deploy the static `dist/` output to **Vercel**, **Cloudflare Pages**, **Netlify**, or **GitHub Pages** (set `VITE_CARTO_API_KEY` in your hosting environment variables if using CARTO raster basemaps).
