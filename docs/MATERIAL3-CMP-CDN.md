# Material 3, device filters, CMP and multi-domain CDN

## Existing runtime
The production application remains PHP 8.4 + Apache, Neon PostgreSQL and the configured S3-compatible Object Storage adapter. The optional Next.js storefront and Cloudflare Worker targets are source code only until their own deployment is completed. No ASP.NET rewrite or replacement database is required.

## Device-aware catalogue
- Public links accept \`?device=windows|android|ios|macos|linux|web\`.
- PHP filters the catalogue using the product's existing \`platform\` metadata with parameterized SQL.
- The default Windows filter recognizes tags such as \`Windows\`, \`MSIX\`, \`AppX\` and \`Google Play Games PC\`.
- Admins must verify compatibility before adding a platform tag. The examples in the design request are not inserted as demo products and are not automatically claimed as compatible.
- The optional Next.js source supports the same \`device\` parameter.

## Library & devices
The additive \`user_devices\` table records a pseudonymous browser/device key, display name, platform and last-seen time per signed-in account. The key is generated locally and is not a hardware identifier. Removing a row from Library only removes the device from this inventory; it does not revoke all PHP/Neon Auth sessions or remotely sign out the device.

## Consent Management Platform
The CMP offers Accept All and Only Necessary Cookies with separate analytics/advertising preferences. The app currently does not inject a programmatic ad network or analytics tracker. Future integrations must subscribe to \`hendy:consent-changed\` and remain disabled until their relevant consent flag is true. Necessary session/CSRF cookies remain enabled.

## Homepage layout editor
Admin-only route: \`/siteadmin/layoutDesign/\`. It stores approved copy, hero/banner media references and visibility switches in the existing \`app_meta\` table. It does not add a new layout table and does not change user, product or download rows.

## Static asset and image CDN
Optional Render environment:
- \`STATIC_ASSET_BASE_URL=https://static.example.com\`
- \`IMAGE_CDN_BASE_URL=https://images.example.com\`

Leave both blank to use the primary site domain. Configure actual hostnames, DNS and Cloudflare Worker routes before entering them. Do not use third-party domains copied from reference sites unless you own/control those domains.

Image URLs accept \`w\`, \`h\`, \`fit\` and \`format\`. PHP GD provides a bounded fallback resize (maximum 1600px per edge and 30 megapixels source image). The Worker can use Cloudflare Image Resizing for public media only when \`IMAGE_RESIZE_ENABLED=true\`; the Wrangler default is false. Cloudflare zone/hostname support and the Image Resizing feature must be verified first.

The Worker is the optional multi-host reverse proxy. It replaces client forwarding headers with the actual incoming hostname, proxies the full PHP storefront to Render, caches only static assets and tokenized public media, and never caches HTML, authentication, Admin, private API data or package downloads. To serve a custom host, attach it to the Cloudflare Worker/zone and add the site hostname to Render's \`APP_ALLOWED_HOSTS\` allowlist. Without a configured allowlist, production PHP trusts only Render's managed \`RENDER_EXTERNAL_URL\` hostname.

## SEO and social crawlers
PHP product detail pages are already server-rendered and include canonical, Open Graph, Twitter and SoftwareApplication JSON-LD metadata. The same HTML is returned to humans and crawlers. We deliberately do not introduce user-agent cloaking or a Puppeteer/Rendertron service that is not present in the repository. The optional Nginx sample identifies common crawlers for logging/routing but proxies both bots and humans to the same application response.

\`deploy/nginx/hendystore.conf.example\` is for a separate Ubuntu/VPS Nginx deployment. The Render Docker image runs Apache; the Nginx file is not used by Render.
