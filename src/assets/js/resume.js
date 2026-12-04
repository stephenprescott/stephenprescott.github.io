/* /resume/: the starfield behind the page (the landing page's, with no black hole to lens round). */
(function () {
  var sky = document.getElementById('rs-sky');
  if (sky && window.Universe && Universe.mountSky) {
    try { Universe.mountSky(sky, { lens: false }); } catch (e) { sky.hidden = true; }
  }
})();
