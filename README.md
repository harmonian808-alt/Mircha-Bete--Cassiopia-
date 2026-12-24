# Mircha Bete

Responsive React, Vite and Tailwind CSS frontend based on the four exported Stitch screens.

## Run locally

Install Node.js 20 or later, then run

~~~sh
npm install
npm run dev
~~~

Open the local address printed in the terminal.

## Production build

~~~sh
npm run build
npm run preview
~~~

## Screens

- Fair Rent Checker with structured and pasted-advert inputs, ETB results, comparisons, trends and sample listings
- Market Dashboard
- Areas & Trends
- Data & Sources
- English and Amharic language controls

The screens use illustrative local data. No live market API or database is connected. Replace the sample data in the screen scripts with calls to the team's backend before presenting results as real market estimates.

The sample property photos were recovered from the Stitch screen export because separate original photo files were unavailable. They may have lower resolution and minor reconstruction artifacts.

## Project files

- \`src/App.jsx\` handles screen navigation and language selection.
- \`src/stitch-pages.json\` contains the exported screen markup and interactions.
- \`src/stitch.css\` contains the screen-specific icon styles.
- \`src/styles.css\` contains responsive adjustments.
- \`tailwind.config.cjs\` contains the Stitch design tokens.
- \`public/fonts\` and \`public/images\` contain local assets.
