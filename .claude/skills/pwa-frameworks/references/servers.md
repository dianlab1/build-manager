# Server Frameworks and WordPress

## Laravel, Django, Rails, Express, plain HTML

Use the templates: manifest from `pwa-manifest`, worker from `pwa-service-worker`, registration from `pwa-updates`.

1. Serve the worker from the root address `/sw.js`. Asset pipelines like to move it into a folder such as `/static/`, where it can only look after that folder.
   - Laravel, Rails: put it in `public/`, not into the Vite or asset pipeline.
   - Django: add a small view for `/sw.js` that returns the file as `text/javascript`.
   - Express: add the route before the static middleware, with the header below.
2. Send `Cache-Control: no-cache` for it.
3. Turn off debug bars and Turbo or Livewire caching questions first: test with a normal full page load.
4. Send `Cache-Control: private` for every page that is rendered for a signed-in person.
5. Forms with a CSRF token: a saved page has an old token. Do not save pages with forms that post, or fetch a fresh token when the form is sent.

Rails 7.2 and newer create `app/views/pwa/manifest.json.erb` and `service-worker.js` with commented routes. Turn those on instead of adding a second set.

## WordPress and WooCommerce

- Use **one** maintained PWA plugin. Check its last update and the WordPress version it was tested with. Two plugins replace each other's worker.
- Never save: `/wp-admin/`, `/wp-login.php`, previews, `/wp-json/` with sign-in, cart, checkout, my account, and anything with `add-to-cart=`.
- Never save a page for a signed-in person. It contains the admin bar and personal data.
- Exclude the worker file from page cache plugins, minifying and the CDN.
- Set a 512 x 512 Site Icon. Most plugins make the icons from it.
- Test with two browsers: signed in and signed out.

Guide: [WordPress PWA](https://www.pwa.live/learn/wordpress-pwa/)
