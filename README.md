# Statistical Report Workspace

**Created by Jan Armel Java Ajeno.**

Turn Excel, CSV, JSON, and PDF files into corrected, interactive statistical reports. There is no login and no server. Files are processed in the browser and never leave the device.

## What it does

| Area | Features |
|---|---|
| **Import** | One drop zone for `.xlsx`, `.xls`, `.xlsb`, `.ods`, `.csv`, `.json`, `.pdf`, and tables inside Word (`.docx`), PowerPoint (`.pptx`), and saved web pages (`.html`). PDF table detection and OCR for scanned PDFs. Files with the same headers are combined automatically. |
| **Video studio** | Turns a report into an MP4 with scenes, a written script, captions, music, animated presenter, transitions, recorded voice, and landscape, portrait, or square formats. |
| **Presenters** | Choose who presents videos and narrated presentations: 8 characters in a 3D cartoon style and 8 in a 2D cartoon style, each with its own voice style (pitch and pace), or a realistic presenter from your own photo. Characters are drawn on the device, blink and move, and their mouths follow the voice: a recorded voice in videos, or each spoken word in Present mode. Photos are never altered to look like they speak; a ring follows the voice instead. |
| **Analyst** | Opens on every report, including the MSWD performance report: key numbers that count up (latest period, same period last year, best and lowest, forecast), an executive summary, a Mann-Kendall trend test, a three-period forecast with a 95% range and backtest error, performance and growth by segment, drivers (ANOVA), seasonality after removing the trend, correlations with Benjamini-Hochberg q-values, distribution and outliers, mix changes (chi-square), risks, recommended actions, a confidence level, and the methods used. Added to Excel (Analyst Summary sheet with charts) and PowerPoint. Worked out on the device; no data leaves it. |
| **Animated presentations** | Present mode opens with story slides (title, summary, key figures that count up, forecast chart that draws itself, findings), then the report pages, then the recommended actions, with autoplay, a slide timer, and a progress bar. Turn on the voice and autoplay reads every slide and page aloud, moving on when it finishes. |
| **Play over time** | A Play button on charts: groups race as their totals build up period by period, or a trend line draws itself, with a slider and speed control. Present mode adds an Over time slide automatically. |
| **Charts that point out the story** | Trend charts label the peak, the low, and the biggest drop or rise (10% or more), and mark where a forecast starts. Turn callouts off per chart. |
| **Presenter tools** | Presenter view in a second window (speaker notes, next slide, clocks, live what-if, and a question box), a rehearsal coach that times each slide and sums up the talk when you exit, captions (C), and live questions (Q) answered on their own slide with a chart. In recent desktop Chrome, captions and narration can be translated on the device into languages such as Filipino, where the browser offers them. |
| **What-if** | Raise or lower one number column by up to 50% and every chart, figure, and slide follows. Never saved; downloads always use the real numbers. |
| **Hear the trend** | Plays a trend as rising and falling notes, for accessibility. |
| **Brand kit** | Use logo colors takes the main colors from an uploaded logo for the report color and the charts, adjusted to stay readable. |
| **Interactive presentation file** | Downloads the report as one web page (.html) that works offline in any browser: animated slides, charts with tooltips, one filter, autoplay, voice, captions, and full screen. |
| **One-page infographic** | A poster (.png or A4 .pdf) with the headline, key figures, the main chart, segments, findings, and recommended actions. |
| **MSWD monthly briefing** | Present briefing in the MSWD performance report: a narrated deck of the latest complete month (patients against last month, workload by RSW, type of patient and classification, new and old patients, trend and forecast, and actions). |
| **Animated reports** | Report cards rise in one after another on each page, charts draw themselves, and KPI numbers count up. Switch it off under Design. |
| **Sample data** | Six samples on the home page, from simple to advanced: Monthly budget (Starter), Café daily sales and Service operations (Basic), Retail sales with planted errors and Branch sales in 3 files to combine (Intermediate), and Supply chain with blanks, wrong totals, two dates, and costs (Advanced). Opened samples get a check mark. |
| **Next-step guide** | A guide in the corner of every screen suggests the one thing to click next, in teaching order: the next sample, the data checks, Build report, then the analyst, filters, the assistant, templates, Design, Present, Video, and Download. Show me highlights the button, Do it clicks it, and the guide moves on by itself when you click the button yourself. |
| **Report assistant** | A built-in assistant answers questions, explains changes, creates charts, and suggests improvements. It runs on the device and learns only from the current report. |
| **MSWD performance report** | Turns the NEW and OLD patient form responses, monthly files, or an existing MSWD workbook into the MSWD performance workbook: DASHBOARD, DATA CHECKS, MSWD PERFORMANCE (patients catered per RSW for each month and overall, by type of patient, classification, place-name misspellings, and new or old patient), WORKER REPORT, MASTER DATA, and one sheet per month. Every number is a live Excel formula, saved with its value, and the finished file is reopened and checked before download. |
| **Combine files** | Stacks two or more files, lines up matching headers, keeps columns found in only one file, and checks every value in the finished workbook. |
| **Automatic report** | Turn on the home page switch to skip the review step. Errors are corrected and the finished report opens right after upload, with a summary of what changed. |
| **Computation audit** | Finds and corrects wrong row calculations, spreadsheet errors such as `#DIV/0!`, wrong printed totals, total rows mixed into data, duplicates, numbers stored as text, and inconsistent labels. Every correction can be reviewed and switched off. |
| **Analysis** | Distributions, correlations, outliers, trend tests, seasonality, written findings, and a "how this was calculated" view for each finding. |
| **Workspace** | Bento dashboard, cross-filtering and highlighting, slicers, drill-down, drill-through, hierarchies, a fields pane with Axis, Values, Legend, Tooltips, and Small Multiples, bookmarks, and multiple pages. |
| **Measures** | A DAX-style formula bar with percent of total, running totals, moving averages, year over year, conditional ratios, and what-if parameters. |
| **Statistics** | Descriptive statistics, period growth, segmentation, anomaly detection, regression, A/B tests, t-test, ANOVA, Mann-Whitney, Kruskal-Wallis, chi-square, confidence intervals, and forecasting. |
| **Data control** | Outlier cleaning, validation rules, count and amount classification, and a full audit trail. |
| **Protected reports** | Encrypted report files with separate owner and viewer passcodes. The viewer copy has personal columns removed. |
| **Downloads** | Excel, Google Sheets, PDF, animated PowerPoint with speaker notes, MP4 video, PNG, CSV, and a project file. Workbooks are re-opened and checked before they are offered for download. |

## Run it on your computer

Install [Node.js](https://nodejs.org) 22 or newer, then run:

```powershell
npm ci
```

```powershell
npm run dev
```

Open the address shown in the terminal.

## Publish it on GitHub Pages

1. Create a new **public** repository on GitHub.
2. Upload this folder to the repository's `main` branch. Do not upload `node_modules` or `dist`.
3. Open **Settings > Pages**.
4. Under **Build and deployment > Source**, choose **GitHub Actions**.
5. Open the **Actions** tab and wait for **Deploy to GitHub Pages** to finish.
6. Visit `https://<your-username>.github.io/<repository-name>/`.

With Git installed, these commands upload the folder after you replace the address:

```powershell
git init -b main
```

```powershell
git add .
```

```powershell
git commit -m "Initial release"
```

```powershell
git remote add origin https://github.com/<your-username>/<repository-name>.git
```

```powershell
git push -u origin main
```

## Opening a report in Google Sheets

Google Sheets files can only be created inside a Google account, and this app has no login. The **Google Sheets** download creates a compatible workbook. In Google Sheets, choose **File > Import > Upload**, then select the file.

## How calculations are checked

| Command | What it checks |
|---|---|
| `npm test` | Compares statistics, aggregations, and measures with reference answers from NumPy, SciPy, and pandas in `tests/golden/`. Also tests the audit, importers, and workbook builder. |
| `npm run lint` | Type-checks all code and rejects unused code. |

To regenerate the reference answers, install `numpy`, `scipy`, and `pandas`, then run `python tests/golden/make_golden.py`.

## Known limits

- Very large reports depend on the memory available to the browser.
- Excel limits a sheet to 1,048,576 rows and Google Sheets limits a file to 10 million cells. Larger downloads are cut off and say so in the file.
- Complex PDF layouts and poor scans can need manual review. OCR reads English text.
- Charts and pictures inside Word and PowerPoint files cannot be read; only their tables are.
- The analyst and MSWD analyst summary are calculations with stated tests, not a chatbot. Their forecasts need at least 6 complete periods.
- The audit assumes a calculated column's inputs are right when a row disagrees with the formula that the rest of the column follows.
- The interface is available in English.
- Exported videos include captions, music, and voices you record. The read-aloud voice plays only in the preview, because browsers cannot save it into a file.
- The report assistant answers from calculations and rules on the device. It is not a general chatbot.
- MP4 export needs a current version of Chrome or Edge.

## Project layout

```text
src/core/      Calculations, audit, measures, and report queries
src/ingest/    File readers and PDF table detection
src/export/    Excel, Google Sheets, PDF, PowerPoint, PNG, and CSV output
src/state/     App state and browser storage
src/ui/        Home page, data preparation, and report workspace
tests/         Automated tests and independent reference answers
docs/PLAN.md   Original project plan
```

## Security and privacy

- Files are processed in the browser and are never uploaded.
- The site is blocked from connecting to other websites, and it has no analytics or accounts.
- Saved reports are encrypted with AES-256. Private mode keeps them off the device entirely.
- Other websites cannot embed this site.

Downloaded files are ordinary files, so store and share them carefully.

## License

Copyright (c) 2026 Jan Armel Java Ajeno. All rights reserved. See [LICENSE](LICENSE).
