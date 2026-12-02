# Exam Vault

A data-science tool for B.Tech students. Upload previous semester papers and a syllabus, and Exam Vault shows which questions repeat, predicts which topics are likely next, and lists the low priority topics you can cover last.

Runs entirely in the browser. No backend, no API keys, and your papers never leave your device.

## Features

- **Syllabus-aware labelling.** Every question is tagged with its topic and unit.
- **Repeated question detection.** Similar questions are grouped even when the wording changes, with the years each appeared.
- **Topic prediction.** Each topic gets a chance of appearing next, rated High, Medium or Low.
- **Low priority topics.** Topics rarely or never asked, sorted from least likely.
- **Analyst chatbot.** Ask about repeats, units, topics or what to skip. Answers come straight from your analysis.
- **All B.Tech branches.** 21 branches with subject suggestions, plus a first-year common option.
- **PDF and text input.** PDFs are read in the browser with pdf.js. Scanned image PDFs need their text pasted.

## Quick start

```bash
git clone https://github.com/<your-username>/exam-vault.git
cd exam-vault
npm start        # serves the folder, or just open index.html
npm test         # runs the engine tests (Node 18+)
```

Press **Load demo data** to try it with the files in `sample/`.

### Input format

Syllabus: start each unit with `Unit 1`, `Module 2` or `Unit III`, then list one topic per line or separate topics with commas.

```
Unit 1: Introduction
Arrays
Linked List
Unit 2: Trees
Binary Search Tree, AVL Tree
```

Papers: number questions (`1.`, `Q2`, `a)`) or put one question per line. Include the year in the paper label, for example `Nov 2024`, so papers are ordered by time.

## How it works

All logic is in `src/engine.js`, a dependency-free module that also runs under Node for testing.

1. **Parsing.** Regular expressions split the syllabus into units and topics, and papers into questions. Marks and numbering are stripped.
2. **Normalising.** Text is lowercased, stop words are removed and a light stemmer folds word forms together, so "trees" and "tree" match.
3. **Topic labelling.** A question goes to the topic with the highest share of matching topic tokens (at least 50%). Ties go to the topic with more matched tokens.
4. **Repeat detection.** Questions are clustered greedily by Jaccard similarity of their token sets. A pair at 0.6 or above counts as the same question. A cluster spanning two or more papers is a repeat.
5. **Prediction.** For each topic, with papers ordered oldest to newest:

   ```
   weighted_rate = sum(1.4^i * appeared_i) / sum(1.4^i)
   frequency     = papers_with_topic / total_papers
   overdue       = 0.12 if papers since last appearance >= average gap, else 0
   chance        = min(0.97, 0.5 * weighted_rate + 0.4 * frequency + overdue)
   ```

   High is 55% or more, Medium 25 to 54%, Low under 25%.

## Limitations

- This is keyword matching and weighted frequency scoring, not a trained model. Treat chances as study guidance, not a guarantee.
- Predictions are weak with fewer than 3 papers.
- Topics are matched by words, so a syllabus topic needs wording close to how questions are phrased.
- PDF reading needs internet access to load pdf.js from a CDN.

## Project structure

```
index.html            page markup
src/engine.js         parsing, labelling, clustering, prediction
src/app.js            UI, file reading, chatbot
src/style.css         styles with light and dark themes
test/engine.test.js   unit tests (node:test)
sample/               demo syllabus and papers
.github/workflows/    test and deploy to GitHub Pages
```

## Deploy

Push to `main`, then in the repo go to Settings, Pages, and set Source to **GitHub Actions**. The workflow runs the tests and publishes the site.

## Roadmap

- OCR for scanned papers
- Marks-weighted predictions
- Export report as PDF or CSV
- Embedding-based question similarity

## License

MIT
