# Maintenance guide

## Featured and recommended articles
CMS, "Homepage selections": **Featured message** is the large article at the top of the homepage (empty means the newest). **Messages worth returning to** is the numbered list, in order.

## Scripture of the moment
Same place. **Articles to draw from** lists the articles whose verse rotates weekly (empty means all articles). To show one verse of your own, fill **choose your own verse** and its **reference**; empty both to go back to the weekly rotation.

## New articles
CMS, "Blog posts", New post. Give each post a Featured image (landscape, at least 1600 pixels wide, no words in it). Every article automatically becomes a podcast episode and shows its image on the website only. Never change the date of a published article.

## Podcast links
Edit `src/_data/platforms.json` (name, address, logo, order). The podcast feed address (`/.netlify/functions/podcast-feed`) must not change.

## Images
Upload through the CMS. The site resizes them automatically. Do not delete files in `src/images/uploads` that an article or ebook uses.

## Rollback
Each phase is a merged pull request on GitHub. To undo one, open it on GitHub and press Revert, then merge the revert.
