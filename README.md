# DRIFTR-Website
Official website for DRIFTR — One Window. Every World.

## Desktop release metadata

`release.json` is the single source of truth for the public download (version, installer URL,
release notes and SHA-256). When a new DRIFTR release is published, update `release.json` first,
then the download links and texts in `index.html` and `script.js`, and run:

```
node tools/check-release.mjs          # every link, text and hash matches release.json
node tools/check-release.mjs --live   # also: GitHub "latest" and the published .sha256 agree
```

The account portal landing page keeps the same metadata in its own `release.json`, checked by its
test suite.
