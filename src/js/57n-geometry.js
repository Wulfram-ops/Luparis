// ---- WEB-029: the tactical geometry of the map on screen (walls, doors, lights), for the GM only. All the work is in the
// pure module modules/geometry.js; this file only hands it the open map. Nothing is drawn yet: the GM's preview and editor,
// the exchange with other programs (modules/uvtt.js) and the heroes' sight will start from here.
function geoMap() {
  return { N, H, F, objs: OBJS, bio, deco: (B[bio] || B.gen).deco, assets: ASSETS };
}
function geoNow() {
  return geoAll(geoMap(), GEO);
}
