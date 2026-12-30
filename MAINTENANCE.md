# Maintenance guide

## Featured and recommended articles
CMS, "Homepage selections": **Featured message** is the large article at the top of the homepage (empty means the newest). **Messages worth returning to** is the numbered list, in order.

## Scripture of the moment
Same place. **Articles to draw from** lists the articles whose verse rotates weekly (empty means all articles). To show one verse of your own, fill **choose your own verse** and its **reference**; empty both to go back to the weekly rotation.

## New articles
CMS, "Blog posts", New post. Give each post a Featured image (landscape, at least 1600 pixels wide, no words in it). Every article automatically becomes a podcast episode and shows its image on the website only. Never change the date of a published article.

## Scheduling a post
In the post, set **Publication date and time** to the moment it should go live (your local time), then move the post to Ready and publish it in the CMS as usual. The site holds it back and puts it live automatically within about 5 minutes of that time. It does not appear on the homepage, blog list, podcast feed or sitemap before then. A date and time that has already passed publishes it right away. One-time setup: in Netlify, create a build hook (Site configuration, Build and deploy, Build hooks) and save its address as the environment variable `BUILD_HOOK_URL`.

## Podcast links
Edit `src/_data/platforms.json` (name, address, logo, order). The podcast feed address (`/.netlify/functions/podcast-feed`) must not change.

## Images
Upload through the CMS. The site resizes them automatically. Do not delete files in `src/images/uploads` that an article or ebook uses.

## Rollback
Each phase is a merged pull request on GitHub. To undo one, open it on GitHub and press Revert, then merge the revert.

## Support page switch
The Support page (/donate/), its footer link, About block and sitemap entry all follow `"live"` in `src/_data/support.json`. `false` hides everything (/donate/ shows the 404 page); `true` shows it. `/support-status.json` reports the same value for the mobile app.

## Audio functions and who may call them

- `generate-audio` is public on purpose (the article player calls it from every visitor's browser, so it cannot hold a password). It only accepts a real article, the voice en-CA-ClaraNeural, and text that matches that article's body. Anything else is refused before Azure is called. If the player's text changes (see `articleText` in `src/assets/js/mc-player.js`), check the match rules in `validateRequest`.
- `auto-generate-audio` is called by the Netlify deploy notification and needs `AUTO_GENERATE_SECRET`. The notification address must end in `?key=<the secret>`. With no secret set, it refuses every request. To run it by hand: `curl -X POST "https://mavelscorner.blog/.netlify/functions/auto-generate-audio?key=<the secret>"`.
