# Mircha Bete frontend

React, TypeScript, Vite and Tailwind CSS rental discovery interface. The entrance, market pages and bilingual preferences are retained. The homepage uses an original architectural illustration and live property-group statistics.

## Run

Start the database and FastAPI service using the instructions in the database folder. From this folder run

    npm ci
    npm run dev

Open the address printed by Vite. The development proxy forwards /api to http://localhost:8000. Set MIRCHA_API_TARGET to change the target. For production, serve the built files with /api routed to FastAPI.

## Features

Home listings show one card per estimated property group. A grouped card shows the number of similar adverts. Open its details to see all original links. The homepage evidence band shows collected records, distinct links, estimated groups and comparable groups. The example expands to show both source links.

Rent checker and area pages open in Live data mode. Example data remains available separately for reviewing the earlier interfaces and is labelled. Rent comparisons display the number of different homes used and keep currencies separate.

## Checks

    npm test
    npm run build

Fourteen component tests passed, including grouped links, search, details, preferences and policy navigation. The production build is checked separately. The source package includes local artwork and the photographs that could be matched to listing IDs in the supplied archive.

Account sign-in and property management require backend services that were not provided. The rental assistant is not connected in this package. Policies should be reviewed by the project owner before public deployment.
