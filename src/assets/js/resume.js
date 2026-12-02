/* /resume/: expand/collapse all roles and the jump-nav marker.
   Without this script the page still reads in full: each role's <details> opens natively. */
(function () {
  var root = document.querySelector('[data-rs]');
  if (!root) return;

  /* ---- expand / collapse all ---- */
  var roles = [].slice.call(root.querySelectorAll('details.rs-role'));
  var toggleAll = root.querySelector('[data-rs-toggle-all]');
  function paintToggle() {
    var anyClosed = roles.some(function (d) { return !d.open; });
    toggleAll.textContent = anyClosed ? 'Expand all' : 'Collapse all';
    toggleAll.setAttribute('aria-label', (anyClosed ? 'Expand' : 'Collapse') + ' all roles');
  }
  if (toggleAll && roles.length) {
    toggleAll.hidden = false;
    toggleAll.addEventListener('click', function () {
      var open = roles.some(function (d) { return !d.open; });
      roles.forEach(function (d) { d.open = open; });
      paintToggle();
    });
    roles.forEach(function (d) { d.addEventListener('toggle', paintToggle); });
    paintToggle();
  }

  /* ---- jump nav: mark the section in view ---- */
  var links = [].slice.call(root.querySelectorAll('.rs-jump a'));
  if (!('IntersectionObserver' in window) || !links.length) return;
  var byId = {};
  links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) { a.classList.remove('active'); a.removeAttribute('aria-current'); });
      var a = byId[e.target.id];
      if (a) { a.classList.add('active'); a.setAttribute('aria-current', 'location'); }
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  Object.keys(byId).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
})();
