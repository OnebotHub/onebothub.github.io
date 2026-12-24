const { isApkPureUrl, shouldFetchAndroidFromHtml } = require('./htmlSource');

function extractApkPurePackage(href) {
  if (!href || !isApkPureUrl(href)) return null;
  const m = href.match(/apkpure\.com\/[^/]+\/([a-zA-Z][a-zA-Z0-9_.]+)\/download/);
  return m ? m[1] : null;
}

function extractAppStoreId(href) {
  if (!href) return null;
  const m = href.match(/\/id(\d{5,})/i);
  return m ? m[1] : null;
}

function extractAppStoreCountry(href) {
  if (!href) return 'us';
  const m = href.match(/apps\.apple\.com\/([a-z]{2})\//i);
  return m ? m[1].toLowerCase() : 'us';
}

/** Map apps.json entry → descriptors used by sync-versions. */
function appToSyncTargets(app) {
  const apkHref = app.android?.url || null;
  const iosHref = app.ios?.url || null;
  const apkpurePackage = extractApkPurePackage(apkHref);

  return {
    packageName: app.packageName,
    android: {
      href: apkHref,
      apkpurePackage,
      fetchApkPure: Boolean(apkpurePackage),
      fetchHtml: shouldFetchAndroidFromHtml(apkHref),
    },
    ios: {
      href: iosHref,
      appId: extractAppStoreId(iosHref),
      country: extractAppStoreCountry(iosHref),
      fetch: Boolean(extractAppStoreId(iosHref)),
    },
  };
}

module.exports = { appToSyncTargets, extractApkPurePackage, extractAppStoreId };