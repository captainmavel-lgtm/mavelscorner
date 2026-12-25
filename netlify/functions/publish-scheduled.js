/**
 * MAVEL'S CORNER — SCHEDULED PUBLISHING
 * Runs every 5 minutes (schedule in netlify.toml). The site publishes /scheduled.json, which lists
 * the dates of posts still waiting. When the earliest date has passed, this function asks Netlify
 * to rebuild the site, and the post goes live. Otherwise it does nothing and costs no build.
 *
 * Environment variable required (Netlify, Site configuration, Environment variables):
 *   BUILD_HOOK_URL — the address of a Netlify build hook (Build and deploy, Build hooks).
 */
exports.handler = async () => {
  const site = process.env.URL || "https://mavelscorner.blog";
  const hook = process.env.BUILD_HOOK_URL;
  try {
    const res = await fetch(site + "/scheduled.json", { headers: { "Cache-Control": "no-cache" } });
    if (!res.ok) return { statusCode: 200, body: "scheduled.json not available: " + res.status };
    const dates = await res.json();
    const due = dates.filter((d) => new Date(d).getTime() <= Date.now());
    if (!due.length) return { statusCode: 200, body: "Nothing due. Waiting: " + dates.length };
    if (!hook) return { statusCode: 500, body: "BUILD_HOOK_URL is not set" };
    const r = await fetch(hook, { method: "POST" });
    return { statusCode: 200, body: "Rebuild requested for " + due.length + " post(s): " + r.status };
  } catch (e) {
    return { statusCode: 500, body: String(e) };
  }
};
