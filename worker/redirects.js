// TrueLine Finishes Worker: Brandon's static site (./dist, served by Workers static assets) plus the
// permanent redirects for retired URLs. Assets that exist are served without running this script
// (run_worker_first is off); it only sees requests that match no file, so it never slows a page.
//  - /home-2/ and /home-3/: the temporary homepage variants (5 Nov 2026). Vince picked Home 3 and the
//    regular homepage was rebuilt in its design (19 Nov 2026), so both 301 to the homepage.
//  - /complaints/: the short name for the Complaints Procedure (STD-PAGES round, 5 Nov 2026).
//  - nine interior and exterior painting town pages (29 Dec 2026, prune stage one, Kieran's yes): each joined
//    into the painting and decorating page for the same town, so one page per town answers the search.
// Everything else goes to the assets binding, which answers 404 with the site's own 404 page.
const RULES = [
  [/^\/home-[23](?:\/(?:index\.html)?)?$/i, '/'],
  [/^\/complaints(?:\/(?:index\.html)?)?$/i, '/complaints-procedure/'],
  [/^\/resources\/interior-painting-ilkley(?:\/(?:index\.html)?)?$/i, '/resources/painting-and-decorating-ilkley/'],
  [/^\/resources\/interior-painting-baildon(?:\/(?:index\.html)?)?$/i, '/resources/painting-and-decorating-baildon/'],
  [/^\/resources\/exterior-painting-baildon(?:\/(?:index\.html)?)?$/i, '/resources/painting-and-decorating-baildon/'],
  [/^\/resources\/interior-painting-menston(?:\/(?:index\.html)?)?$/i, '/resources/painting-and-decorating-menston/'],
  [/^\/resources\/interior-painting-guiseley(?:\/(?:index\.html)?)?$/i, '/resources/painting-and-decorating-guiseley/'],
  [/^\/resources\/exterior-painting-guiseley(?:\/(?:index\.html)?)?$/i, '/resources/painting-and-decorating-guiseley/'],
  [/^\/resources\/interior-painting-shipley(?:\/(?:index\.html)?)?$/i, '/interior-painting/'],
  [/^\/resources\/exterior-painting-ilkley(?:\/(?:index\.html)?)?$/i, '/resources/painting-and-decorating-ilkley/'],
  [/^\/resources\/exterior-painting-menston(?:\/(?:index\.html)?)?$/i, '/resources/painting-and-decorating-menston/'],
];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    for (const [re, to] of RULES) {
      if (re.test(url.pathname)) return Response.redirect(`${url.origin}${to}${url.search}`, 301);
    }
    return env.ASSETS.fetch(request);
  },
};
