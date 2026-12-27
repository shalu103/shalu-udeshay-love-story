# Udeshay & Shalu · Our Love Story

A bilingual wedding storybook with the original English and Hindi editions. The reader turns by the page corners or arrow keys on desktop. On a phone, swipe up or down to turn and pinch with two fingers to zoom. Both editions have chapter jumps and separate bookmarks.

## Preview locally

From the repository root, run:

```sh
sh scripts/build.sh
python3 -m http.server 8000 --directory public
```

Open [localhost:8000](http://localhost:8000). The build assembles the supplied page images and copies the site into `public/`. It does not install any dependencies.

## Deploy on Vercel

Import this repository into Vercel and leave the root directory at the repository root. The checked-in `vercel.json` sets the build command and output directory. After deployment, open the production URL on a phone and use that URL for the Instagram bio link.

The book pages are images. The reader controls are labeled for assistive technology, and a text edition would be needed to make the story itself available to screen readers.
