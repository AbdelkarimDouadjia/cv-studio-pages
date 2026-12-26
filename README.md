# CV Studio

CV and cover letter editor hosted on GitHub Pages. Edit the HTML, CSS, and JavaScript in this repository. GitHub Pages publishes the root of `main`.

Drafts and API keys are saved in this browser for this site. To use them on every device, open **Connect GitHub** in the document library and paste a fine-grained token limited to your private drafts repository with **Contents: Read and write**. CVs and letters then load and save by themselves. With a passphrase, AI keys are encrypted in the browser (AES-GCM, `ai-keys.enc`) and follow you too. Chat, checkpoints and long job postings stay on the device.

In the drafts repository each document is one small file, `cv/<name>.<fr|en>.json` or `letter/<name>.<fr|en>.json`, that lists only what differs from `base/`. Images are stored once in `images/`. This lets an AI change a CV by reading a few hundred words, and open pages show the change within about 20 seconds. If the same field was changed on both sides, GitHub wins and your version is kept in **Saved checkpoints**. A file with a mistake is reported and left alone. See `src/text-files.js` and `src/github-sync.js`.

Use **Download** and select **Save as PDF** in your browser's print dialog.

For AI edits, open **Assistant**, select **BBdevL FREE Ai**, enter your own key, and select **Test connection**. The browser sends the request directly to the selected provider. Other providers must allow browser requests from this site's origin.
