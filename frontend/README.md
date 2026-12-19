# OpsMemory AI frontend

The checked-in solo/dashboard.bundle runs directly inside the Python-generated report. From solo, run python3 refresh.py and open cloud.html to regenerate the saved cloud snapshot. No server, npm installation or API key is needed for viewing. Restart any older Python process before generating more reports. Run python3 dashboard.py --cloud from solo for interactive incident entry.

For development, run npm install followed by npm run dev from frontend. Click Load report and select solo/cloud.json or solo/offline.json. Importing reads the file locally. Keep all generated reports and JSON private.

The project uses React, TypeScript, Tailwind CSS v4 and the shadcn directory convention. components.json points to styles.css and components/ui, where the reusable animated-shader-hero.tsx lives. Keeping it there lets the @/components/ui alias and future shadcn additions resolve consistently. The configuration is already present, so skip shadcn init. To add a component later, use npx shadcn@latest add button.

Run npm run build after edits. This checks TypeScript and builds dist/index.html and ../solo/dashboard.bundle, embedding CSS and JS for file-based viewing. Run refresh.py again to apply the changes. WebGL2 drives the supplied shader by Matthias Hurrle (@atzedent). Without WebGL2 the hero uses a CSS gradient.
