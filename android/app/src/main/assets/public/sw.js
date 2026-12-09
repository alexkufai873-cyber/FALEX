/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "d6dc512857269e75b7ede8e69be8c171"
  }, {
    "url": "pwa-512x512.png",
    "revision": "31a2e110727a8d4c1152db9255831b92"
  }, {
    "url": "pwa-192x192.png",
    "revision": "3e246f2698a6c055bec06c8ff2b149e7"
  }, {
    "url": "index.html",
    "revision": "4702aeb29d2b45058557b80db05c4d79"
  }, {
    "url": "icon.svg",
    "revision": "712e652fa19aa37a39d74aba8a2631af"
  }, {
    "url": "icon.png",
    "revision": "3e246f2698a6c055bec06c8ff2b149e7"
  }, {
    "url": "falex-logo.png",
    "revision": "3e246f2698a6c055bec06c8ff2b149e7"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "9330e25d601f719fcdc948c6d66248a3"
  }, {
    "url": "src/assets/images/onboarding_share_moments_1796850850648.jpg",
    "revision": "36d7c10bb30cee8995aab6ae97fca7db"
  }, {
    "url": "src/assets/images/onboarding_private_world_1796850850682.jpg",
    "revision": "445da528a737f6fab8494872757d5fce"
  }, {
    "url": "src/assets/images/onboarding_discover_each_other_1796850849736.jpg",
    "revision": "18031c54b8c85a85e06030726963a879"
  }, {
    "url": "src/assets/images/dashboard_couple_hero_1796850850863.jpg",
    "revision": "ddf6e250336715bb3363aee52ec39980"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/web-4iY5Kax7.js",
    "revision": null
  }, {
    "url": "assets/index-DgZKq1WV.js",
    "revision": null
  }, {
    "url": "assets/index-DHRAbMDD.css",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_20261210_011645_3d877c32.jpg",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_20261210_004016_e71594eb.jpg",
    "revision": null
  }, {
    "url": "assets/aistudio/IMG_20261210_012242_8d858ea6.jpg",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "9330e25d601f719fcdc948c6d66248a3"
  }, {
    "url": "icon.svg",
    "revision": "712e652fa19aa37a39d74aba8a2631af"
  }, {
    "url": "pwa-192x192.png",
    "revision": "3e246f2698a6c055bec06c8ff2b149e7"
  }, {
    "url": "pwa-512x512.png",
    "revision": "31a2e110727a8d4c1152db9255831b92"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "d6dc512857269e75b7ede8e69be8c171"
  }, {
    "url": "manifest.webmanifest",
    "revision": "825fda51ee361a9720560540fac5a36d"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
