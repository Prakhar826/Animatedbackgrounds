import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve(process.argv[2] || path.join(process.cwd(), 'dist'));
const site = 'https://animatedbackgrounds.me';
const today = new Date().toISOString().slice(0, 10);
const homeFile = path.join(dist, 'index.html');
const privacyFile = path.join(dist, 'privacy-policy', 'index.html');

function requiredFile(file, label) {
  if (!fs.existsSync(file)) throw new Error('Required ' + label + ' is missing: ' + path.relative(dist, file));
  return fs.readFileSync(file, 'utf8');
}
function write(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, value);
}
function walk(dir) {
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...walk(full));
    else if (entry.isFile() && entry.name.endsWith('.html')) found.push(full);
  }
  return found;
}
function setMeta(html, attribute, name, value) {
  const escaped = value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const re = new RegExp('<meta\\b(?=[^>]*\\b' + attribute + '\\s*=\\s*["\']' + name + '["\'])[^>]*>', 'i');
  if (!re.test(html)) return html;
  return html.replace(re, tag => {
    const content = /\bcontent\s*=\s*(["'])[^"']*\1/i;
    return content.test(tag) ? tag.replace(content, 'content="' + escaped + '"') : tag.replace(/\s*\/?>$/, ' content="' + escaped + '">');
  });
}
function setCanonical(html, url) {
  return html.replace(/<link\b(?=[^>]*\brel\s*=\s*["']canonical["'])[^>]*>/i, '<link rel="canonical" href="' + url + '">');
}

let home = requiredFile(homeFile, 'homepage');
const homeTitle = '650+ Free Animated Backgrounds | Animated Backgrounds';
if (homeTitle.length < 50 || homeTitle.length > 60) throw new Error('Homepage SEO title must remain 50–60 characters.');
home = home.replace(/<title>[\s\S]*?<\/title>/i, '<title>' + homeTitle + '</title>');
home = setMeta(home, 'property', 'og:title', homeTitle);
home = home.replace(/<p class="discover-count">Discover\s+\d+\s+Backgrounds<\/p>/i,
  '<h1 class="discover-count">Discover 650+ Free Animated Backgrounds</h1>');
home = home.replace(/<section class="section" id="trending">/i,
  '<section class="section" id="trending"><h2 class="sr-only">Trending animated backgrounds</h2>');
home = home.replace(/<h4 class="side-title">([\s\S]*?)<\/h4>/gi, '<p class="side-title">$1</p>');

home = home.replace('<nav class="side-nav" id="side-nav">', '<nav class="side-nav" id="side-nav" aria-label="Explore backgrounds">');
if (!home.includes('class="home-intro"')) {
  home = home.replace(/(<h1 class="discover-count">[\s\S]*?<\/h1>)/i,
    '$1\n        <p class="home-intro">Explore a hand-picked library of free animated backgrounds built with CSS, Canvas, and WebGL. Preview each effect, save favourites, and copy the code for your next project.</p>');
}
let seoIntroFound = false;
home = home.replace(/(<section class="section seo-intro" id="about-backgrounds">)([\s\S]*?)(<\/section>)/i,
  (match, open, body, close) => {
    seoIntroFound = true;
    body = body.replace('copy a single line of code — no signup', 'copy a single line of code. No signup');
    body = body.replace('collections — they are pure', 'collections. They are pure');
    if (!body.includes('class="source-note"')) {
      body += '\n        <p class="source-note"><strong>Source and reuse notes:</strong> Many entries link to their original CodePen projects and creator profiles. Each creator sets their own license and reuse terms, so check the original project before using an effect.</p>';
    }
    return open + body + close;
  });
if (!seoIntroFound) throw new Error('Could not locate the homepage SEO introduction for the source note.');
home = home.replace('CodePen authors — always check', 'CodePen authors. Always check');
const firstThumb = home.indexOf('class="bg-thumb"');
if (firstThumb >= 0) {
  const imgStart = home.indexOf('<img', firstThumb);
  const imgEnd = imgStart >= 0 ? home.indexOf('>', imgStart) : -1;
  if (imgStart >= 0 && imgEnd >= 0) {
    let tag = home.slice(imgStart, imgEnd + 1);
    tag = tag.replace(/\sloading\s*=\s*["'][^"']*["']/i, '');
    tag = tag.replace(/\sfetchpriority\s*=\s*["'][^"']*["']/i, '');
    tag = tag.replace(/>$/, ' fetchpriority="high">');
    home = home.slice(0, imgStart) + tag + home.slice(imgEnd + 1);
    const src = tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
    if (src && !/rel=["']preload["'][^>]+as=["']image["']/i.test(home)) {
      home = home.replace(/<\/head>/i,
        '  <link rel="preload" as="image" href="' + src.replace(/&/g, '&amp;') + '" fetchpriority="high">\n</head>');
    }
  }
}
// Keep partner badges in the generated homepage HTML so directory verifiers
// can read the actual href and image URL without executing JavaScript.
if (!home.includes('data-partner-badges')) {
  const footerStart = home.indexOf('<footer class="app-footer">');
  const footerEnd = home.indexOf('</footer>', footerStart);
  const navEnd = home.indexOf('</nav>', footerStart);
  if (footerStart < 0 || footerEnd < 0 || navEnd < 0 || navEnd > footerEnd) {
    throw new Error('Could not locate the existing homepage footer and navigation for partner badges.');
  }
  const badgeRow = `
          <div class="footer-badges" data-partner-badges>
            <div class="footer-badges__viewport" aria-label="Project listings and featured badges">
              <div class="footer-badges__track">
                <div class="footer-badges__group">
                  <a href="https://getusers.app" target="_blank" rel="noopener">Listed on GetUsers</a>
                  <a href="https://programmerneeds.com/tools/animated-backgrounds?utm_source=maker-site&amp;utm_medium=badge&amp;utm_campaign=animated-backgrounds" target="_blank" rel="noopener"><img src="https://programmerneeds.com/api/badge/animated-backgrounds?v=10" alt="Find Animated Backgrounds on ProgrammerNeeds" width="220" height="54"></a>
                  <a href="https://publishyoursaas.com/listing/animatedbackgrounds-me" target="_blank" rel="noopener" data-publishyoursaas-badge="animatedbackgrounds-me"><img src="https://publishyoursaas.com/publishyoursaas-badge.svg" alt="Animated Backgrounds is listed on publishyoursaas" width="240" height="60"></a>
                  <a href="https://dealmyapp.com/listings/animated-backgrounds"><img src="https://dealmyapp.com/badges/listed-on-dealmyapp-light.svg" alt="Listed on DealMyApp" width="200" height="40"></a>
                  <a href="https://dropyoururl.app/p/animatedbackgrounds?ref=piSrI5vBDluA0qO0" target="_blank" rel="noopener" title="Dropped on dropyoururl"><img src="https://dropyoururl.app/badge/piSrI5vBDluA0qO0.svg" alt="Dropped on dropyoururl" width="168" height="48" style="display:inline-block"></a>
                  <a href="https://lemonlaunch.dev/dev-tools/animated-backgrounds" target="_blank" rel="noopener"><img src="https://lemonlaunch.dev/badge/lemonlaunch-badge-light.svg" alt="Featured on LemonLaunch" width="188" height="56"></a>
                  <a href="https://neeed.directory/products/your-product?utm_source=your-product" target="_blank"><img src="https://neeed.directory/badges/neeed-badge-light.svg" alt="Featured&#0032;on&#0032;neeed.directory" width="139" height="20"></a>
                  <a href="https://macpip.com/apps/animated-bg?ref=badge"><img src="https://macpip.com/badge/animated-bg.svg" height="58" alt="Listed on MacPip"></a>
                  <a href="https://ailaun.ch/projects/animated-backgrounds?utm_source=badge" target="_blank" rel="noopener noreferrer"><img src="https://ailaun.ch/ailaunch/images/badges/featured-on-light.svg" alt="Featured on AI Launch" style="height:44px;width:auto"/></a>
                  <a href="https://saasgrow.app?ref=animatedbackgrounds.me" target="_blank" rel="noopener"><img src="https://saasgrow.app/api/badge?type=featured&style=light" alt="Animated Backgrounds on SaaSGrow" width="240" height="54" /></a>
                </div>
              </div>
            </div>
          </div>`;
  home = home.slice(0, navEnd + '</nav>'.length) + '\n' + badgeRow + home.slice(navEnd + '</nav>'.length);
}
// Add SaaSGrow to an already-generated badge row too. The seed archive may
// contain the row, so do not rely only on the row-creation branch above.
if (!home.includes('href="https://saasgrow.app?ref=animatedbackgrounds.me"')) {
  const badgeGroupOpen = '<div class="footer-badges__group">';
  if (!home.includes(badgeGroupOpen)) {
    throw new Error('Could not locate the existing homepage partner badge group for SaaSGrow.');
  }
  const saasGrowBadge = '<a href="https://saasgrow.app?ref=animatedbackgrounds.me" target="_blank" rel="noopener"><img src="https://saasgrow.app/api/badge?type=featured&style=light" alt="Animated Backgrounds on SaaSGrow" width="240" height="54" /></a>';
  home = home.replace(badgeGroupOpen, badgeGroupOpen + ' ' + saasGrowBadge);
}
// Keep DevHub in the generated static homepage badge rail as well.
if (!home.includes('href="https://devhub.best/projects/animatedbackgrounds?utm_source=badge"')) {
  const badgeGroupOpen = '<div class="footer-badges__group">';
  if (!home.includes(badgeGroupOpen)) {
    throw new Error('Could not locate the existing homepage partner badge group for DevHub.');
  }
  const devHubBadge = '<a href="https://devhub.best/projects/animatedbackgrounds?utm_source=badge" target="_blank" rel="noopener noreferrer"><img src="https://r2.direasy-multi-tenant.focusapps.app/uploads/616d0b1a-3979-4b8c-94d1-b4f1fedd3ead/1783239702078/53yqmim54zv/featured-on-light.svg" alt="Featured on DevHub" style="height:44px;width:auto"/></a>';
  home = home.replace(badgeGroupOpen, badgeGroupOpen + ' ' + devHubBadge);
}
// Keep Startup Fame in the generated static homepage badge rail too.
if (!home.includes('href="https://startupfa.me/s/animatedbackgrounds?utm_source=animatedbackgrounds.me"')) {
  const badgeGroupOpen = '<div class="footer-badges__group">';
  if (!home.includes(badgeGroupOpen)) {
    throw new Error('Could not locate the existing homepage partner badge group for Startup Fame.');
  }
  const startupFameBadge = '<a href="https://startupfa.me/s/animatedbackgrounds?utm_source=animatedbackgrounds.me" target="_blank"><img src="https://startupfa.me/badge?t=classic&theme=default" alt="AnimatedBackgrounds - Featured on Startup Fame" width="171" height="54" /></a>';
  home = home.replace(badgeGroupOpen, badgeGroupOpen + ' ' + startupFameBadge);
}
// Keep Findly.tools in the generated static homepage badge rail too.
if (!home.includes('href="https://findly.tools/animated-backgrounds?utm_source=animated-backgrounds&utm_medium=badge"')) {
  const badgeGroupOpen = '<div class="footer-badges__group">';
  if (!home.includes(badgeGroupOpen)) {
    throw new Error('Could not locate the existing homepage partner badge group for Findly.tools.');
  }
  const findlyBadge = '<a href="https://findly.tools/animated-backgrounds?utm_source=animated-backgrounds&utm_medium=badge" target="_blank" rel="noopener noreferrer"><img src="https://findly.tools/badges/findly-tools-badge-light.svg" alt="Featured on Findly.tools" width="175" height="55" /></a>';
  home = home.replace(badgeGroupOpen, badgeGroupOpen + ' ' + findlyBadge);
}
// Keep Nick Launches in the generated static homepage badge rail too.
if (!home.includes('href="https://nicklaunches.com/products/animated-backgrounds/"')) {
  const badgeGroupOpen = '<div class="footer-badges__group">';
  if (!home.includes(badgeGroupOpen)) {
    throw new Error('Could not locate the existing homepage partner badge group for Nick Launches.');
  }
  const nickLaunchesBadge = '<a href="https://nicklaunches.com/products/animated-backgrounds/" target="_blank" rel="noopener"><img src="https://nicklaunches.com/badges/featured.png" alt="Animated Backgrounds on Nick Launches" width="244" height="56" /></a>';
  home = home.replace(badgeGroupOpen, badgeGroupOpen + ' ' + nickLaunchesBadge);
}
// Keep EasyDoFollow in the generated static homepage badge rail too.
if (!home.includes('href="https://easydofollow.dev/dev-tools/animated-backgrounds"')) {
  const badgeGroupOpen = '<div class="footer-badges__group">';
  if (!home.includes(badgeGroupOpen)) {
    throw new Error('Could not locate the existing homepage partner badge group for EasyDoFollow.');
  }
  const easyDoFollowBadge = '<a href="https://easydofollow.dev/dev-tools/animated-backgrounds" target="_blank" rel="noopener"><img src="https://easydofollow.dev/badge/easydofollow-badge-light.svg" alt="Featured on EasyDoFollow" width="188" height="56" /></a>';
  home = home.replace(badgeGroupOpen, badgeGroupOpen + ' ' + easyDoFollowBadge);
}
// Keep SaaSCity in the generated static homepage badge rail too.
if (!home.includes('href="https://saascity.io"')) {
  const badgeGroupOpen = '<div class="footer-badges__group">';
  if (!home.includes(badgeGroupOpen)) {
    throw new Error('Could not locate the existing homepage partner badge group for SaaSCity.');
  }
  const saaSCityBadge = '<a href="https://saascity.io" target="_blank" rel="noopener"><img src="https://saascity.io/badges/featured-dark.svg" alt="Featured on SaaSCity" width="150" height="54" /></a>';
  home = home.replace(badgeGroupOpen, badgeGroupOpen + ' ' + saaSCityBadge);
}
// Keep StartupBase in the generated static homepage badge rail too.
if (!home.includes('href="https://startupbase.io/products/animated-backgrounds?utm_source=startupbase&utm_medium=badge&utm_campaign=launch-badge-dark"')) {
  const badgeGroupOpen = '<div class="footer-badges__group">';
  if (!home.includes(badgeGroupOpen)) {
    throw new Error('Could not locate the existing homepage partner badge group for StartupBase.');
  }
  const startupBaseBadge = '<a href="https://startupbase.io/products/animated-backgrounds?utm_source=startupbase&utm_medium=badge&utm_campaign=launch-badge-dark" target="_blank" rel="noopener noreferrer"><img src="https://statics.startupbase.io/site/badges/launched-on-sb-dark.svg" alt="Launched on StartupBase" height="55" style="height:55px;width:auto;" /></a>';
  home = home.replace(badgeGroupOpen, badgeGroupOpen + ' ' + startupBaseBadge);
}
// The wrapper intentionally preserves two separate linked destinations: Launch Llama and MCP Shelf.
// Keep the Launch Llama / MCP Shelf badge block in the generated homepage rail.
if (!home.includes('href="https://tools.launchllama.co/products/animated-backgrounds"')) {
  const badgeGroupOpen = '<div class="footer-badges__group">';
  if (!home.includes(badgeGroupOpen)) {
    throw new Error('Could not locate the existing homepage partner badge group for Launch Llama.');
  }
  const launchLlamaBadge = `<span style="display:inline-block;text-align:center;font-family:system-ui,sans-serif;line-height:1;"><a href="https://tools.launchllama.co/products/animated-backgrounds" target="_blank" rel="noopener noreferrer" style="display:block;line-height:0;"> <img src="https://tools.launchllama.co/featured-badge.png?v=2" alt="Launch Llama Tools" width="200" height="52" style="display:block;border:0;" /> </a><a href="https://mcpshelf.co/?utm_source=badge&utm_medium=referral" target="_blank" rel="noopener noreferrer" style="display:block;margin-top:-2px;padding-top:0;font-size:7px;font-weight:600;color:#888;text-decoration:none;line-height:1;letter-spacing:0.02em;">Launch MCP</a></span>`;
  home = home.replace(badgeGroupOpen, badgeGroupOpen + ' ' + launchLlamaBadge);
}
// Keep the VerifiedDR score badge in the generated static homepage rail.
if (!home.includes('href="https://verifieddr.com/website/animatedbackgrounds-me"')) {
  const badgeGroupOpen = '<div class="footer-badges__group">';
  if (!home.includes(badgeGroupOpen)) {
    throw new Error('Could not locate the existing homepage partner badge group for VerifiedDR.');
  }
  const verifiedDrBadge = '<a href="https://verifieddr.com/website/animatedbackgrounds-me" target="_blank"><img src="https://verifieddr.com/badge/animatedbackgrounds-me.svg?metric=truedr" alt="animatedbackgrounds.me · Website score" width="220" height="68" /></a>';
  home = home.replace(badgeGroupOpen, badgeGroupOpen + ' ' + verifiedDrBadge);
}
// Keep Launchpadly's listed-on badge in the generated static homepage rail.
if (!home.includes('href="https://launchpadly.co/startup/animated-backgrounds?ref=badge"')) {
  const badgeGroupOpen = '<div class="footer-badges__group">';
  if (!home.includes(badgeGroupOpen)) {
    throw new Error('Could not locate the existing homepage partner badge group for Launchpadly.');
  }
  const launchpadlyBadge = '<a href="https://launchpadly.co/startup/animated-backgrounds?ref=badge" target="_blank" rel="noopener noreferrer" data-launchpadly-badge="animated-backgrounds" data-launchpadly-badge-variant="listed-on"><img src="https://launchpadly.co/embed/badges/startup/animated-backgrounds.svg?variant=listed-on" alt="Launchpadly Startup Directory" width="260" height="48" style="display:block;border:0;" /></a>';
  home = home.replace(badgeGroupOpen, badgeGroupOpen + ' ' + launchpadlyBadge);
}
// Keep Launch Streak in the generated static homepage badge rail.
if (!home.includes('href="https://launchstreak.dev/dev-tools/animated-backgrounds"')) {
  const badgeGroupOpen = '<div class="footer-badges__group">';
  if (!home.includes(badgeGroupOpen)) {
    throw new Error('Could not locate the existing homepage partner badge group for Launch Streak.');
  }
  const launchStreakBadge = '<a href="https://launchstreak.dev/dev-tools/animated-backgrounds" target="_blank" rel="noopener"><img src="https://launchstreak.dev/badge/launch-streak-badge-dark.svg" alt="Launched on Launch Streak" width="248" height="68" /></a>';
  home = home.replace(badgeGroupOpen, badgeGroupOpen + ' ' + launchStreakBadge);
}
// Keep VibeCodingList in the generated static homepage badge rail.
if (!home.includes('href="https://vibecodinglist.com/projects/animated-backgrounds?utm_source=vcl_badge&utm_medium=builder_site&utm_campaign=listed_badge&utm_content=animated-backgrounds"')) {
  const badgeGroupOpen = '<div class="footer-badges__group">';
  if (!home.includes(badgeGroupOpen)) {
    throw new Error('Could not locate the existing homepage partner badge group for VibeCodingList.');
  }
  const vibeCodingListBadge = '<a href="https://vibecodinglist.com/projects/animated-backgrounds?utm_source=vcl_badge&utm_medium=builder_site&utm_campaign=listed_badge&utm_content=animated-backgrounds" target="_blank" rel="noopener"><img src="https://vibecodinglist.com/assets/embed-widget/featured-on-badge-dark.png" alt="Featured on VibeCodingList" width="200" height="51" /></a>';
  home = home.replace(badgeGroupOpen, badgeGroupOpen + ' ' + vibeCodingListBadge);
}

if (!home.includes('href="https://dealmyapp.com/listings/animated-backgrounds"') || !home.includes('src="https://dealmyapp.com/badges/listed-on-dealmyapp-light.svg"')) {
  throw new Error('DealMyApp badge is missing from generated homepage HTML.');
}
if (!home.includes('href="https://saasgrow.app?ref=animatedbackgrounds.me"') || !home.includes('src="https://saasgrow.app/api/badge?type=featured')) {
  throw new Error('SaaSGrow badge is missing from generated homepage HTML.');
}
if (!home.includes('href="https://devhub.best/projects/animatedbackgrounds?utm_source=badge"') || !home.includes('src="https://r2.direasy-multi-tenant.focusapps.app/uploads/616d0b1a-3979-4b8c-94d1-b4f1fedd3ead/1783239702078/53yqmim54zv/featured-on-light.svg"')) {
  throw new Error('DevHub badge is missing from generated homepage HTML.');
}
if (!home.includes('href="https://startupfa.me/s/animatedbackgrounds?utm_source=animatedbackgrounds.me"') || !home.includes('src="https://startupfa.me/badge?t=classic&theme=default"')) {
  throw new Error('Startup Fame badge is missing from generated homepage HTML.');
}
if (!home.includes('href="https://findly.tools/animated-backgrounds?utm_source=animated-backgrounds&utm_medium=badge"') || !home.includes('src="https://findly.tools/badges/findly-tools-badge-light.svg"')) {
  throw new Error('Findly.tools badge is missing from generated homepage HTML.');
}
if (!home.includes('href="https://nicklaunches.com/products/animated-backgrounds/"') || !home.includes('src="https://nicklaunches.com/badges/featured.png"')) {
  throw new Error('Nick Launches badge is missing from generated homepage HTML.');
}
if (!home.includes('href="https://easydofollow.dev/dev-tools/animated-backgrounds"') || !home.includes('src="https://easydofollow.dev/badge/easydofollow-badge-light.svg"')) {
  throw new Error('EasyDoFollow badge is missing from generated homepage HTML.');
}
if (!home.includes('href="https://saascity.io"') || !home.includes('src="https://saascity.io/badges/featured-dark.svg"')) {
  throw new Error('SaaSCity badge is missing from generated homepage HTML.');
}
if (!home.includes('href="https://startupbase.io/products/animated-backgrounds?utm_source=startupbase&utm_medium=badge&utm_campaign=launch-badge-dark"') || !home.includes('src="https://statics.startupbase.io/site/badges/launched-on-sb-dark.svg"')) {
  throw new Error('StartupBase badge is missing from generated homepage HTML.');
}
if (!home.includes('href="https://tools.launchllama.co/products/animated-backgrounds"') || !home.includes('src="https://tools.launchllama.co/featured-badge.png?v=2"') || !home.includes('href="https://mcpshelf.co/?utm_source=badge&utm_medium=referral"') || !home.includes('Launch MCP')) {
  throw new Error('Launch Llama / MCP Shelf badge block is missing from generated homepage HTML.');
}
if (!home.includes('href="https://verifieddr.com/website/animatedbackgrounds-me"') || !home.includes('src="https://verifieddr.com/badge/animatedbackgrounds-me.svg?metric=truedr"')) {
  throw new Error('VerifiedDR badge is missing from generated homepage HTML.');
}
if (!home.includes('href="https://launchpadly.co/startup/animated-backgrounds?ref=badge"') || !home.includes('src="https://launchpadly.co/embed/badges/startup/animated-backgrounds.svg?variant=listed-on"') || !home.includes('data-launchpadly-badge="animated-backgrounds"') || !home.includes('data-launchpadly-badge-variant="listed-on"')) {
  throw new Error('Launchpadly badge is missing from generated homepage HTML.');
}
if (!home.includes('href="https://launchstreak.dev/dev-tools/animated-backgrounds"') || !home.includes('src="https://launchstreak.dev/badge/launch-streak-badge-dark.svg"')) {
  throw new Error('Launch Streak badge is missing from generated homepage HTML.');
}
if (!home.includes('href="https://vibecodinglist.com/projects/animated-backgrounds?utm_source=vcl_badge&utm_medium=builder_site&utm_campaign=listed_badge&utm_content=animated-backgrounds"') || !home.includes('src="https://vibecodinglist.com/assets/embed-widget/featured-on-badge-dark.png"')) {
  throw new Error('VibeCodingList badge is missing from generated homepage HTML.');
}
home = home.replace(/<img\b[^>]*\bsrc=["']https?:\/\/[^"']+["'][^>]*>/gi, tag => {
  if (!/\bloading\s*=/.test(tag)) tag = tag.replace(/\/?>$/, ' loading="lazy"$&');
  if (!/\bdecoding\s*=/.test(tag)) tag = tag.replace(/\/?>$/, ' decoding="async"$&');
  return tag;
});
home = home.replace(/<img\b[^>]*\bsrc=["']https?:\/\/[^"']+["'][^>]*>/gi, tag => {
  if (!/\bloading\s*=/.test(tag)) tag = tag.replace(/\/?>$/, ' loading="lazy"$&');
  if (!/\bdecoding\s*=/.test(tag)) tag = tag.replace(/\/?>$/, ' decoding="async"$&');
  return tag;
});
write(homeFile, home);

const htmlFiles = walk(dist);
let labelledHoneypots = 0;
for (const file of htmlFiles) {
  let html = fs.readFileSync(file, 'utf8');
  const before = html;
  html = html.replace(/<input\b(?=[^>]*\bname=["']website["'])[^>]*>/gi, tag => {
    if (/\baria-label\s*=/.test(tag) || /\btitle\s*=/.test(tag)) return tag;
    labelledHoneypots++;
    return tag.replace(/>$/, ' aria-label="Spam-prevention field; leave this field empty">');
  });
  if (html !== before) write(file, html);
}

let privacy = requiredFile(privacyFile, 'privacy policy');
privacy = privacy.replace(
  /<h2>View &amp; like counters<\/h2><p>[\s\S]*?<\/p>/i,
  '<h2>View &amp; like counters</h2><p>To show how many times a background was viewed or liked, the site sends a counter request to the Abacus counter service. The public number shown on the site is an aggregate total and is not linked to a visitor account. As with other web requests, the counter provider may receive technical request metadata such as an IP address and user-agent to route, rate-limit and protect the request. No email address is sent with a counter request.</p>'
);
const privacyExtra = [
  "<h2>Controller and contact details</h2><p>The data controller for this website is Prakhar Tripathi, operator of AnimatedBackgrounds.me. For privacy questions or requests, contact <a href='mailto:owner@animatedbackgrounds.me'>owner@animatedbackgrounds.me</a>. No DPO contact details are currently published. Where a data protection officer is legally required, the applicable contact details should be confirmed and published here.</p>",
  "<h2>Purposes and legal bases</h2><p>We use information to operate and secure the site, provide previews and requested features, maintain aggregate popularity counts, respond to messages and deliver the newsletter. Where the GDPR applies, our bases are our legitimate interests in operating, securing and improving the site; your consent when you choose to subscribe or where consent is required for optional cookies or similar technologies; and steps taken at your request when you send a submission or support request. We do not require an email address to browse the background library. Newsletter subscriptions are optional.</p>",
  "<h2>Recipients and categories of service providers</h2><p>Depending on the feature you use, information may be handled by our website hosting and content-delivery providers; the public counter service used for aggregate views and likes; Google Analytics and Google AdSense; Carbon Ads; CodePen for embedded previews; and the blog/newsletter platform used to process subscriptions. These providers receive only the information needed for their service and may act under their own privacy terms. We do not sell email addresses.</p>",
  "<h2>International transfers</h2><p>Some service providers may process information in countries outside the country where you live, including the United States. Where GDPR or UK GDPR transfer rules apply, a transfer must rely on a valid mechanism for the provider and destination, such as an adequacy decision or Standard Contractual Clauses, together with any required supplementary measures. Transfer mechanisms and processing locations are provider- and account-specific; contact us for information about a particular service. This notice does not certify a provider's current self-certification or contract status.</p>",
  "<h2>How long information is kept</h2><p>Browser preferences and favorites remain in your browser until you clear them. Aggregate background counters are kept while they are needed to show popularity information and are not intended to identify individual visitors. Newsletter details are kept by the newsletter provider until you unsubscribe; a minimal suppression record may remain so that an opted-out address is not added again. We retain collection suggestions and support/privacy correspondence only for as long as reasonably needed to review the request, maintain necessary records and resolve related issues, then delete or anonymise them unless a legal obligation or dispute requires longer retention. The exact period depends on the record type; no single fixed period is represented here. Analytics, advertising and technical-log retention periods are controlled by the relevant provider settings and published policies and can differ by service.</p>",
  "<h2>Your privacy rights and withdrawing consent</h2><p>Where applicable law grants these rights, you may request access to, correction of or deletion of personal information, restriction of or objection to processing, and a copy of information you provided. You may withdraw consent at any time: use the unsubscribe link in any newsletter, or email us for help with a privacy request. Withdrawal does not affect processing that took place before withdrawal. You may also complain to the data protection supervisory authority in your country of residence, place of work or the place of an alleged infringement.</p>",
  "<h2>Providing information and statutory requirements</h2><p>You do not have to provide personal information to browse the public background library. An email address is required only when you choose to subscribe or contact us, and is not a statutory or contractual requirement for ordinary browsing. If you choose not to provide it, we cannot send the newsletter or reply by email.</p>",
  "<h2>Privacy requests</h2><p>Send requests to <a href='mailto:owner@animatedbackgrounds.me?subject=Privacy%20request'>owner@animatedbackgrounds.me</a> with the subject “Privacy request”. Where GDPR response deadlines apply, we will respond without undue delay and normally within one month; where the law permits an extension for complex or numerous requests, we will explain the extension within the initial period.</p>"
].join('\n');
if (!privacy.includes('Controller and contact details')) {
  const articleEnd = privacy.lastIndexOf('</article>');
  if (articleEnd < 0) throw new Error('Could not locate the privacy policy article end.');
  privacy = privacy.slice(0, articleEnd) + privacyExtra + privacy.slice(articleEnd);
}
write(privacyFile, privacy);

function makePage(template, title, description, route, body) {
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, '<title>' + title + '</title>');
  html = setMeta(html, 'name', 'description', description);
  html = setMeta(html, 'property', 'og:title', title);
  html = setMeta(html, 'property', 'og:description', description);
  html = setMeta(html, 'property', 'og:url', site + route);
  html = setCanonical(html, site + route);
  const main = '<main id="view" class="view" tabindex="-1"><article class="page prose">' + body + '</article></main>';
  if (!/<main id="view" class="view" tabindex="-1">[\s\S]*?<\/main>/i.test(html)) throw new Error('Page template is missing its main region.');
  return html.replace(/<main id="view" class="view" tabindex="-1">[\s\S]*?<\/main>/i, main);
}
const template = privacy;
const termsBody = [
  '<h1>Terms of Use</h1><p><i>Last updated: ' + today + '</i></p>',
  '<p>These terms explain the basic rules for using AnimatedBackgrounds.me. By using the site, you agree to follow them. If you do not agree, please stop using the site.</p>',
  '<h2>The background library</h2><p>AnimatedBackgrounds.me is a discovery and preview library. Many backgrounds are created and hosted by third-party authors, including CodePen creators. The author retains any rights they have in their work. A preview or link on this site does not grant you a licence to copy, download, modify, publish or use that work. Before using a background, open its original source and read the creator’s current licence and any platform terms.</p>',
  '<h2>Acceptable use</h2><p>Use the site lawfully. Do not attempt to disrupt the service, bypass access controls, introduce malicious code, abuse submission or counter endpoints, or use automated requests in a way that harms availability or other visitors.</p>',
  '<h2>Submissions and suggestions</h2><p>When you submit a link, screenshot or collection suggestion, you confirm that the information is accurate and that you have permission to provide it. Submissions may be reviewed, edited for presentation, declined or removed. You keep ownership of material you own; you grant us permission to display the material you submit only as needed to review and operate the site.</p>',
  '<h2>Third-party services</h2><p>The site may link to or embed third-party services, including CodePen, advertising providers and the newsletter platform. Their services are governed by their own terms and privacy notices. We do not control their availability or content.</p>',
  '<h2>Availability and changes</h2><p>We aim to keep the site available and accurate, but features, background links and counts can change or be temporarily unavailable. We may update or discontinue parts of the site to maintain, secure or improve it.</p>',
  '<h2>Disclaimers and liability</h2><p>The site is provided on an “as is” and “as available” basis. To the extent permitted by applicable law, we disclaim implied warranties and are not responsible for losses caused by third-party content or services, interruptions, or use of backgrounds without checking the creator’s licence. Nothing in these terms excludes a right or liability that applicable law does not allow us to exclude.</p>',
  '<h2>Contact</h2><p><a href="mailto:owner@animatedbackgrounds.me">owner@animatedbackgrounds.me</a></p>'
].join('\n');
const accessibilityBody = [
  '<h1>Accessibility Statement</h1><p><i>Last reviewed: ' + today + '</i></p>',
  '<p>AnimatedBackgrounds.me aims to make its background library and tools usable by as many people as possible, including people using keyboards, screen readers, zoom and mobile devices. We use the Web Content Accessibility Guidelines (WCAG) 2.2 Level AA as a design and improvement target. We are not claiming that every page or third-party embed currently conforms.</p>',
  '<h2>Current status</h2><p>We are improving semantic headings, form labels, keyboard access, focus visibility and responsive layouts. Some previews are embedded from CodePen and some advertising or other third-party content is supplied by external providers; we cannot guarantee that those embedded experiences meet the same standard.</p>',
  '<h2>Report an accessibility issue</h2><p>If you encounter a barrier, email <a href="mailto:owner@animatedbackgrounds.me?subject=Accessibility%20feedback">owner@animatedbackgrounds.me</a>. Please include the page URL, what you were trying to do, your browser/device, and any assistive technology involved. We will review the report and work on a practical improvement or alternative where possible.</p>',
  '<h2>Enforcement and scope</h2><p>This statement describes our current efforts; it is not an independent accessibility audit or a certification of legal compliance. The accessibility obligations that apply depend on the service, jurisdiction and any statutory exemptions.</p>'
].join('\n');
write(path.join(dist, 'terms', 'index.html'),
  makePage(template, 'Terms of Use | Animated Backgrounds', 'Terms for using AnimatedBackgrounds.me, including third-party backgrounds, creator licences, submissions and site availability.', '/terms/', termsBody));
write(path.join(dist, 'accessibility', 'index.html'),
  makePage(template, 'Accessibility Statement | Animated Backgrounds', 'Accessibility goals, current limitations and how to report an accessibility barrier on AnimatedBackgrounds.me.', '/accessibility/', accessibilityBody));

for (const file of walk(dist)) {
  let html = fs.readFileSync(file, 'utf8');
  html = html.replace(/(<a href="\/contact\/">Contact<\/a>)(?!\s*<a href="\/terms\/")/g,
    '$1<a href="/terms/">Terms</a><a href="/accessibility/">Accessibility</a>');
  write(file, html);
}

write(path.join(dist, '.well-known', 'security.txt'),
  'Contact: mailto:owner@animatedbackgrounds.me\n' +
  'Expires: 2027-12-24T00:00:00Z\n' +
  'Preferred-Languages: en\n' +
  'Canonical: https://animatedbackgrounds.me/.well-known/security.txt\n');

const llmsTxt = [
  '# Animated Backgrounds',
  '> A curated library of 650+ free animated backgrounds and browser-based CSS animation tools.',
  '',
  'AnimatedBackgrounds.me helps visitors discover and preview animated backgrounds made with CSS, Canvas, SVG and WebGL. Many previews link to work by independent creators; users should check each creator’s original licence before reusing a background.',
  '',
  '## Main pages',
  '- ' + site + '/ — homepage and featured animated backgrounds',
  '- ' + site + '/all/ — browse the background library',
  '- ' + site + '/popular/ — popular backgrounds',
  '- ' + site + '/collection/waves/ — an example themed background collection',
  '- ' + site + '/create/ — browser-based background studio',
  '- ' + site + '/gif/ — GIF background tool',
  '- ' + site + '/free-tools/ — free CSS and colour tools',
  '- ' + site + '/guide/ — usage guide',
  '- ' + site + '/privacy-policy/ — privacy information',
  '- ' + site + '/terms/ — terms of use',
  '- ' + site + '/accessibility/ — accessibility statement',
  '- https://blog.animatedbackgrounds.me/ — articles and guides',
  '',
  '## Attribution and reuse',
  'Backgrounds may be authored by third parties. The presence of a preview does not grant reuse rights. Follow the original creator’s licence and the source platform’s terms.',
  '',
  '## Site contact',
  '- owner@animatedbackgrounds.me',
  ''
].join('\n');
write(path.join(dist, 'llms.txt'), llmsTxt);

const sitemapFile = path.join(dist, 'sitemap.xml');
let sitemap = requiredFile(sitemapFile, 'sitemap');
function updateSitemap(url, priority) {
  const loc = '<loc>' + url + '</loc>';
  const start = sitemap.indexOf(loc);
  if (start >= 0) {
    const blockStart = sitemap.lastIndexOf('<url>', start);
    const blockEnd = sitemap.indexOf('</url>', start);
    if (blockStart >= 0 && blockEnd >= 0) {
      let block = sitemap.slice(blockStart, blockEnd + 6);
      if (/<lastmod>[^<]*<\/lastmod>/.test(block)) block = block.replace(/<lastmod>[^<]*<\/lastmod>/, '<lastmod>' + today + '</lastmod>');
      else block = block.replace(loc, loc + '<lastmod>' + today + '</lastmod>');
      sitemap = sitemap.slice(0, blockStart) + block + sitemap.slice(blockEnd + 6);
      return;
    }
  }
  sitemap = sitemap.replace('</urlset>', '<url>' + loc + '<lastmod>' + today + '</lastmod><priority>' + priority + '</priority></url>\n</urlset>');
}
updateSitemap(site + '/', '1.0');
updateSitemap(site + '/privacy-policy/', '0.3');
updateSitemap(site + '/terms/', '0.3');
updateSitemap(site + '/accessibility/', '0.3');
write(sitemapFile, sitemap);

// Keep the ShowMySites reciprocal backlink in the raw homepage HTML so backlink
// verifiers can detect it without executing client-side JavaScript.
let homepageHtml = requiredFile(homeFile, 'patched homepage');
const showMySitesHref = 'https://www.showmysites.com';
if (!homepageHtml.includes(showMySitesHref)) {
  const showMySitesBadge = '<a href="https://www.showmysites.com" target="_blank" rel="noopener"><img src="https://www.showmysites.com/static/backlink/logo.webp" alt="ShowMySites Badge" width="40" height="40" loading="lazy" decoding="async"></a>';
  const badgeGroupPattern = /(<div class="footer-badges__group">[\s\S]*?)(<\/div>)/;
  if (!badgeGroupPattern.test(homepageHtml)) {
    throw new Error('Could not find the homepage footer badge group for the ShowMySites backlink.');
  }
  homepageHtml = homepageHtml.replace(badgeGroupPattern, (_, group, closingTag) => group + showMySitesBadge + closingTag);
  write(homeFile, homepageHtml);
}

// Keep the aat.ee light/dark featured badge in the generated static homepage rail.
const aatHref = 'https://www.aat.ee/?ref=badge';
if (!homepageHtml.includes(aatHref)) {
  const aatBadge = `<a href="https://www.aat.ee/?ref=badge" target="_blank" rel="noopener" title="Featured on aat.ee">
  <img src="https://www.aat.ee/images/badges/featured-badge-light.svg" alt="Featured on aat.ee" width="200" height="54" class="block dark:hidden" />
  <img src="https://www.aat.ee/images/badges/featured-badge-dark.svg" alt="Featured on aat.ee" width="200" height="54" class="hidden dark:block" />
</a>`;
  const badgeGroupPattern = /(<div class="footer-badges__group">[\s\S]*?)(<\/div>)/;
  if (!badgeGroupPattern.test(homepageHtml)) {
    throw new Error('Could not find the homepage footer badge group for aat.ee.');
  }
  homepageHtml = homepageHtml.replace(badgeGroupPattern, (_, group, closingTag) => group + aatBadge + closingTag);
  write(homeFile, homepageHtml);
}
if (!homepageHtml.includes('href="https://www.aat.ee/?ref=badge"') ||
    !homepageHtml.includes('src="https://www.aat.ee/images/badges/featured-badge-light.svg"') ||
    !homepageHtml.includes('src="https://www.aat.ee/images/badges/featured-badge-dark.svg"')) {
  throw new Error('aat.ee badge is missing from generated homepage HTML.');
}

// Keep the ConfettiSaaS badge in the generated static homepage rail.
const confettiSaaSHref = 'https://confettisaas.com/saas/animatedbackgrounds-me?ref=badge';
if (!homepageHtml.includes(confettiSaaSHref)) {
  const confettiSaaSBadge = '<a href="https://confettisaas.com/saas/animatedbackgrounds-me?ref=badge" target="_blank" rel="noopener" aria-label="View Animated Backgrounds on ConfettiSaaS"><img src="https://confettisaas.com/badge-dark.svg" width="250" height="54" alt="Animated Backgrounds on ConfettiSaaS" loading="lazy" style="display:block" /></a>';
  const badgeGroupPattern = /(<div class="footer-badges__group">[\s\S]*?)(<\/div>)/;
  if (!badgeGroupPattern.test(homepageHtml)) {
    throw new Error('Could not find the homepage footer badge group for ConfettiSaaS.');
  }
  homepageHtml = homepageHtml.replace(badgeGroupPattern, (_, group, closingTag) => group + confettiSaaSBadge + closingTag);
  write(homeFile, homepageHtml);
}
if (!homepageHtml.includes('href="https://confettisaas.com/saas/animatedbackgrounds-me?ref=badge"') ||
    !homepageHtml.includes('src="https://confettisaas.com/badge-dark.svg"')) {
  throw new Error('ConfettiSaaS badge is missing from generated homepage HTML.');
}

// Keep the Startups Lab launch badge in the generated static homepage rail.
const startupsLabHref = 'https://startupslab.site/product/animated-backgrounds';
if (!homepageHtml.includes(startupsLabHref)) {
  const startupsLabBadge = '<a href="https://startupslab.site/product/animated-backgrounds" target="_blank"><img src="https://cdn.startupslab.site/site-images/logos/badges/badge-light.png" alt="Launched on Startups Lab" width="220" height="54" /></a>';
  const badgeGroupPattern = /(<div class="footer-badges__group">[\s\S]*?)(<\/div>)/;
  if (!badgeGroupPattern.test(homepageHtml)) {
    throw new Error('Could not find the homepage footer badge group for Startups Lab.');
  }
  homepageHtml = homepageHtml.replace(badgeGroupPattern, (_, group, closingTag) => group + startupsLabBadge + closingTag);
  write(homeFile, homepageHtml);
}
if (!homepageHtml.includes('href="https://startupslab.site/product/animated-backgrounds"') ||
    !homepageHtml.includes('src="https://cdn.startupslab.site/site-images/logos/badges/badge-light.png"')) {
  throw new Error('Startups Lab badge is missing from generated homepage HTML.');
}

// Restore every badge submitted in the recent directory-listing sessions.
// This is additive only: existing footer badges are never replaced or rewritten.
const requestedFooterBadges = [["https://www.divvlaunches.com/product/animated-backgrounds","<a href=\"https://www.divvlaunches.com/product/animated-backgrounds\" target=\"_blank\" rel=\"noopener\"><img src=\"https://www.divvlaunches.com/badges/divvlaunches-featured-light.svg\" alt=\"Featured on DivvLaunches\" loading=\"lazy\" decoding=\"async\" style=\"display:block;max-height:60px;width:auto\" /></a>"],["https://www.productlaunchify.com/projects/animated-backgrounds","<a href=\"https://www.productlaunchify.com/projects/animated-backgrounds\" target=\"_blank\" rel=\"noopener\"><img src=\"https://www.productlaunchify.com/images/badges/powered-by-light.svg\" alt=\"Powered by Product Launchify\" loading=\"lazy\" decoding=\"async\" style=\"display:block;max-height:60px;width:auto\" /></a>"],["https://skylaun.ch/dev-tools/animated-backgrounds","<a href=\"https://skylaun.ch/dev-tools/animated-backgrounds\" target=\"_blank\" rel=\"noopener\"><img src=\"https://skylaun.ch/badge/skylaunch-badge-light.svg\" alt=\"Featured on Sky Launch\" loading=\"lazy\" decoding=\"async\" style=\"display:block;max-height:60px;width:auto\" /></a>"],["https://wallof.tools/dev-tools/animated-backgrounds","<a href=\"https://wallof.tools/dev-tools/animated-backgrounds\" target=\"_blank\" rel=\"noopener\"><img src=\"https://wallof.tools/badge/toolwall-badge-light.svg\" alt=\"Featured on Wall of Tools\" loading=\"lazy\" decoding=\"async\" style=\"display:block;max-height:60px;width:auto\" /></a>"],["https://launchit.fast","<a href=\"https://launchit.fast\" target=\"_blank\" rel=\"noopener\"><img src=\"https://launchit.fast/img/launching.svg\" alt=\"Featured on LaunchIt\" loading=\"lazy\" decoding=\"async\" style=\"display:block;max-height:60px;width:auto\" /></a>"],["https://postyourstartup.com/startup/animated-backgrounds?ref=badge","<a href=\"https://postyourstartup.com/startup/animated-backgrounds?ref=badge\" target=\"_blank\" rel=\"noopener\"><img src=\"https://postyourstartup.com/api/badge/animated-backgrounds?theme=dark\" alt=\"Animated Backgrounds on PostYourStartup\" loading=\"lazy\" decoding=\"async\" style=\"display:block;max-height:60px;width:auto\" /></a>"],["https://boostdomainrating.com/item/animatedbackgrounds.me?utm_source=badge","<a href=\"https://boostdomainrating.com/item/animatedbackgrounds.me?utm_source=badge\" target=\"_blank\" rel=\"noopener noreferrer\"><img src=\"https://boostdomainrating.com/api/badge/animatedbackgrounds.me\" alt=\"Animated Backgrounds - Domain Rating\" loading=\"lazy\" decoding=\"async\" style=\"display:block;max-height:60px;width:auto\" /></a>"],["https://smollist.com/projects/animated-backgrounds?utm_source=badge","<a href=\"https://smollist.com/projects/animated-backgrounds?utm_source=badge\" target=\"_blank\" rel=\"noopener\"><img src=\"https://smollist.com/smollist/images/badges/featured-on-light.svg\" alt=\"Featured on Smol List\" loading=\"lazy\" decoding=\"async\" style=\"display:block;max-height:60px;width:auto\" /></a>"],["https://findtop.tools/projects/animatedbackgrounds?utm_source=badge","<a href=\"https://findtop.tools/projects/animatedbackgrounds?utm_source=badge\" target=\"_blank\" rel=\"noopener\"><img src=\"https://findtop.tools/findtoptools/images/badges/featured-on-dark.svg\" alt=\"Featured on Find Top Tools\" loading=\"lazy\" decoding=\"async\" style=\"display:block;max-height:60px;width:auto\" /></a>"],["https://theresatoolfor.com/projects/animatedbackgrounds?utm_source=badge","<a href=\"https://theresatoolfor.com/projects/animatedbackgrounds?utm_source=badge\" target=\"_blank\" rel=\"noopener\"><img src=\"https://theresatoolfor.com/theresatoolfor/images/badges/featured-on-light.svg\" alt=\"Featured on There’s A Tool For\" loading=\"lazy\" decoding=\"async\" style=\"display:block;max-height:60px;width:auto\" /></a>"],["https://supalaun.ch/projects/animatedbackgrounds?utm_source=badge","<a href=\"https://supalaun.ch/projects/animatedbackgrounds?utm_source=badge\" target=\"_blank\" rel=\"noopener\"><img src=\"https://supalaun.ch/supalaunch/images/badges/featured-on-light.svg\" alt=\"Featured on Supa Launch\" loading=\"lazy\" decoding=\"async\" style=\"display:block;max-height:60px;width:auto\" /></a>"],["https://lookingfortools.com/projects/animatedbackgrounds?utm_source=badge","<a href=\"https://lookingfortools.com/projects/animatedbackgrounds?utm_source=badge\" target=\"_blank\" rel=\"noopener\"><img src=\"https://lookingfortools.com/lookingfortools/images/badges/featured-on-light.svg\" alt=\"Featured on Looking For Tools\" loading=\"lazy\" decoding=\"async\" style=\"display:block;max-height:60px;width:auto\" /></a>"],["https://indiepocket.com/projects/animatedbackgrounds-me?utm_source=badge","<a href=\"https://indiepocket.com/projects/animatedbackgrounds-me?utm_source=badge\" target=\"_blank\" rel=\"noopener\"><img src=\"https://indiepocket.com/indiepocket/images/badges/featured-on-light.svg\" alt=\"Featured on Indie Pocket\" loading=\"lazy\" decoding=\"async\" style=\"display:block;max-height:60px;width:auto\" /></a>"],["https://auraplusplus.com/projects/animated-backgrounds-library","<a href=\"https://auraplusplus.com/projects/animated-backgrounds-library\" target=\"_blank\" rel=\"noopener\"><img src=\"https://auraplusplus.com/images/badges/featured-on-light.svg\" alt=\"Featured on Aura++\" loading=\"lazy\" decoding=\"async\" style=\"display:block;max-height:60px;width:auto\" /></a>"],["https://earlyhunt.com/project/animated-backgrounds","<a href=\"https://earlyhunt.com/project/animated-backgrounds\" target=\"_blank\" rel=\"noopener\"><img src=\"https://earlyhunt.com/badges/earlyhunt-badge-dark.svg\" alt=\"Featured on EarlyHunt\" width=\"190\" height=\"58\" loading=\"lazy\" decoding=\"async\" /></a>"],["https://makerhunt.io/project/animated-backgrounds","<a href=\"https://makerhunt.io/project/animated-backgrounds\" target=\"_blank\" rel=\"noopener\" title=\"Featured on MakerHunt\"><img src=\"https://makerhunt.io/badges/makerhunt-badge-dark.svg\" alt=\"Featured on MakerHunt\" width=\"200\" height=\"60\" loading=\"lazy\" decoding=\"async\" /></a>"],["https://sidehunt.io/project/animated-backgrounds","<a href=\"https://sidehunt.io/project/animated-backgrounds\" target=\"_blank\" rel=\"noopener\"><img src=\"https://sidehunt.io/badges/sidehunt-badge-dark.svg\" alt=\"Featured on SideHunt\" loading=\"lazy\" decoding=\"async\" style=\"display:block;max-height:60px;width:auto\" /></a>"],["https://uno.directory","<a href=\"https://uno.directory\" target=\"_blank\" rel=\"noopener\"><img src=\"https://uno.directory/uno-directory.svg\" alt=\"Listed on Uno Directory\" loading=\"lazy\" decoding=\"async\" style=\"display:block;max-height:60px;width:auto\" /></a>"],["https://dailypings.com/p/650-free-animated-backgrounds","<a href=\"https://dailypings.com/p/650-free-animated-backgrounds\" target=\"_blank\" rel=\"noopener\"><img src=\"https://dailypings.com/badge.svg\" alt=\"Featured on DailyPings\" loading=\"lazy\" decoding=\"async\" style=\"display:block;max-height:60px;width:auto\" /></a>"],["https://whatisnew.today/p/animated-backgrounds?ref=badge","<a href=\"https://whatisnew.today/p/animated-backgrounds?ref=badge\" target=\"_blank\" rel=\"noopener\"><img src=\"https://whatisnew.today/badge/animated-backgrounds.svg?theme=dark\" alt=\"Animated Backgrounds on What’s New Today\" width=\"172\" height=\"40\" loading=\"lazy\" decoding=\"async\" /></a>"],["https://ideakiln.com/ideas/animated-backgrounds","<a href=\"https://ideakiln.com/ideas/animated-backgrounds\" target=\"_blank\" rel=\"noopener\">Animated Backgrounds on IdeaKiln</a>"]];
const missingFooterBadges = requestedFooterBadges.filter(([href]) => !homepageHtml.includes(href));
if (missingFooterBadges.length) {
  const groupStart = homepageHtml.indexOf('<div class="footer-badges__group">');
  const groupEnd = groupStart >= 0 ? homepageHtml.indexOf('</div>', groupStart) : -1;
  if (groupStart < 0 || groupEnd < 0) {
    throw new Error('Could not locate the homepage footer badge group for additive badge restoration.');
  }
  const restoredMarkup = missingFooterBadges.map(([, markup]) => markup).join('\\n');
  homepageHtml = homepageHtml.slice(0, groupEnd) + restoredMarkup + homepageHtml.slice(groupEnd);
  write(homeFile, homepageHtml);
}
for (const [href, markup] of requestedFooterBadges) {
  if (!homepageHtml.includes(href)) throw new Error('A requested footer badge link is missing: ' + href);
  const imageMatch = markup.match(/src="([^"]+)"/);
  if (imageMatch && !homepageHtml.includes(imageMatch[1])) throw new Error('A requested footer badge image is missing: ' + imageMatch[1]);
}

const finalHome = requiredFile(homeFile, 'patched homepage');
if (!/<h1\b/.test(finalHome)) throw new Error('Homepage must contain an H1 after audit patching.');
if (!finalHome.includes('fetchpriority="high"')) throw new Error('Homepage LCP image did not receive high fetch priority.');
if (!finalHome.includes('650+ Free Animated Backgrounds | Animated Backgrounds')) throw new Error('Homepage title patch failed.');
for (const route of ['terms/index.html', 'accessibility/index.html', '.well-known/security.txt', 'llms.txt']) {
  if (!fs.existsSync(path.join(dist, route))) throw new Error('Audit support file missing: ' + route);
}
console.log('Applied audit improvements: homepage title/H1, accessible form honeypots, eager LCP image, expanded privacy notice, terms, accessibility statement, security.txt, llms.txt and lastmod for changed sitemap entries. Labelled honeypots: ' + labelledHoneypots + '.');
