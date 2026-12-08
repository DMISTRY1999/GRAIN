# GRAIN V1.0 — GitHub Upload Guide

This folder contains the complete initial GRAIN V1 website source code.

## Recommended method: GitHub Desktop

1. Download and extract this ZIP on your computer.
2. Install GitHub Desktop: https://desktop.github.com/ and sign in to your GitHub account.
3. In GitHub Desktop, choose **File → Add Local Repository**. If the extracted folder is not already a Git repository, choose **Create a New Repository** and select this folder as the local path. Keep the repository name `grain-v1` (or use `grain`).
4. If GitHub Desktop says the folder is not empty, confirm that you want to create the repository in the existing folder. Do not create an extra nested folder.
5. Add a commit summary such as `Initial GRAIN V1 website source` and click **Commit to main**.
6. Click **Publish repository**. Choose the repository name `grain-v1` (or `grain`), set visibility to **Public** if you want the source to be public, and publish.
7. Open the repository on GitHub and confirm that `app/`, `components/`, `lib/`, `public/`, `package.json`, and the configuration files are visible at the repository root.

## Alternative: upload through github.com

1. Create a new empty repository on GitHub (for example, `grain-v1`). Do not add a README, licence, or .gitignore during creation.
2. Open the new repository and choose **Add file → Upload files**.
3. Extract this ZIP first. Drag the *contents* of the extracted `GRAIN_V1_GITHUB_UPLOAD` folder into the upload area, preserving the folder structure. Do not upload the ZIP itself.
4. Wait for all files to finish uploading, enter commit message `Initial GRAIN V1 website source`, and click **Commit changes**.

## Deploy on Vercel after GitHub upload

1. Sign in to https://vercel.com/ using the same GitHub account.
2. Choose **Add New → Project**, import the `grain-v1` repository, and keep the detected Next.js settings.
3. No environment variables are required for the current starter site.
4. Click **Deploy**. After deployment, open the generated URL and verify the homepage and all navigation routes on desktop and mobile.

## Important status and limitations

- This is the initial website source package, not a verified production build. Dependency installation and `next build` could not be run in the development environment because DNS resolution to the npm registry failed.
- GitHub publication and Vercel deployment have not been performed by this package creator. A live URL must not be claimed until Vercel reports a successful deployment and the URL is opened and checked.
- Replace the clearly marked contact placeholders in `lib/pages.ts` before treating the website as final/public-facing.
- QUEST, LUMEN and CRAFT pages are introductory placeholders pending approved stream handoffs. The liquefaction pages are informational starter content, not an operational animation or engineering calculator.
- The current homepage geometric illustration is an SVG approximation; the original approved mockup asset was not present in the source materials.
- Do not upload secrets, API keys, passwords, or private credentials. The `.gitignore` excludes `.env*` files except `.env.example`.

## Local run (optional)

Install Node.js 20 or later, open a terminal in this folder, then run:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. For a production build, run `npm run build` and then `npm start`.
