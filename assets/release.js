// The newest minor or major version, shown on download.html. scripts/release.cjs rewrites this file at each of them, never at a patch.
// A script rather than JSON because browsers refuse fetch() of a JSON file opened from disk.
// allSystems: where the macOS and Linux files are - the patches after it are Windows only.
window.OCT_RELEASE = { version: "5.4.0", date: "2026-12-23", allSystems: "5.4.0" };
