# JustOneCX for OpenCart

Free, GPL-3.0-or-later connector for the separately hosted JustOneCX service. It can expose configured live chat, AI support, analytics, surveys/NPS, banners, tours, feedback, roadmap and changelog on carefully approved storefront pages after consent. Hosted service account, configuration and plan limits apply. The connector is free, not a promise of unlimited hosted AI or premium features; Cloudflare AI allowance is finite if used. No secret keys, customer identifiers, order or payment data are required. This app does not instrument purchasing or conversion events.

## Install

Choose the package for your **exact core version** (see compatibility in HANDOFF). Keep the filename `justonecx.ocmod.zip`.
- OpenCart 4: Extensions > Installer > Upload, select the 4.x ZIP, click Install for JustOneCX. Extensions > Extensions > Modules > JustOneCX > Install, then Edit.
- OpenCart 3: Extensions > Installer > Upload the 3.x ZIP. Then Extensions > Extensions > Modules > JustOneCX > Install and Edit.
- Disabled by default. Enter a public workspace key `pk_...` only (never a private or secret token), exact HTTPS hostname without protocol/port (actual PHP TLS server port 443; reverse-proxy-only TLS is not supported), and one exact public SEO path per line (e.g. `/`, `/about-us`). Enable SEO URLs, use full page loads, and configure matching authorized domains in JustOneCX. Only default store, guest empty cart, public/home/info/category/product routes are eligible. No special/query/hash/encoded/private paths. Review each public page to ensure its title, URL and content are suitable for analytics and no personal data is included. Products with review text fields, personalization, upload, contact/address/login fields and other sensitive forms are blocked. No custom themes or extensions have been verified.
- Do not enable if page HTML is cached across sessions. Eligible responses send no-store headers but third-party caches must be disabled/purged.
- Use manual visitor choice only if no CMP governs consent; otherwise configure authoritative CMP mode with the bridge below. Disable duplicate SDK installs. The manual consent choice is current-document only and not stored.
- Save; open a fresh guest private window and verify the consent control, grant and withdrawal. Keep checkout/account pages excluded. Disable or uninstall from the module list before removing the package from Installer; active browser tabs need a reload.

## Privacy

The storefront adapter is same-origin, and no JustOneCX requests/storage start before explicit grant. Configured public workspace key, approved URL, title, referrer, activity/click labels on approved public links, optional support/feedback entered in the widget, and other enabled features can flow to JustOneCX and relevant service providers. Merchant is responsible for disclosure and lawful CMP categories. Friction/error collection and SPA analytics disabled. Any interaction with host controls, form fields, shopping buttons or nonapproved links synchronously terminates the SDK without cancelling native shopping. A nonempty cart/authenticated session does not load the adapter on subsequent page loads. This is not a checkout/account tracker. Never allow private fields, personalization, private referrers or customer-specific page text. No cross-session caching or dynamic private views without pre-navigation hook. Custom scripts that change cart/session/private views without native DOM interaction must call the hook preemptively. Custom themes and unsupported layouts are not certified. A request already dispatched before withdrawal cannot be recalled. Withdrawal is terminal per document; reload for a new choice.

### Existing CMP

Before the local adapter runs, provide the synchronous documented application bridge from your actual CMP (not an automatic grant). Strict boolean true means consent for all enabled JustOneCX features and providers; subscription must return true only on success.

```js
window.JustOneCXOpenCartConsent = {
  get: () => yourCmpCurrentJustOneCXConsent() === true,
  subscribe(callback) {
    return yourCmpSubscribeToJustOneCXConsent(callback) === true;
  }
};
```

Call listener synchronously on changes. Missing/false/malformed bridge fails closed. The hook `window.JustOneCXOpenCart?.beforeNavigation()` must be called *before* programmatic cart/account/session/private view changes, private form rendering, history/state mutation, or any SPA navigation. Reload after withdrawal; no same-page regrant. A safe public link requires exact allowlisting, no query/hash. Do not enable tracking for an authenticated or personalized storefront.

Uses immutable hosted SDK/boards v0.6.1. Main Subresource Integrity; lazy boards pinned by exact URL. Hosted SDK not bundled in GPL adapter. Service terms, privacy and current plans: https://justonecx.com/ . This is independent software; not affiliated with or endorsed by OpenCart.

License: GNU GPL version 3 or later for connector source; see LICENSE. Copyright JustOneCX. No hosted SaaS ownership is transferred. Source artifacts are the actual PHP, JS and Twig files; build generator for reproducibility is in this repository.
