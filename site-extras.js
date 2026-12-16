// GPU GOD download page: screenshot lightbox, and newer "Is it safe?" details from safety/safety.json when there are any.
(function () {
  // ---- lightbox
  var links = Array.prototype.slice.call(document.querySelectorAll('.gallery .grid figure a'));
  var box = document.getElementById('lightbox');
  if (box && links.length) {
    var img = document.getElementById('lb-img');
    var cap = document.getElementById('lb-caption');
    var count = document.getElementById('lb-count');
    var idx = 0;
    var lastFocus = null;
    var show = function (i) {
      idx = (i + links.length) % links.length;
      var a = links[idx];
      var fig = a.closest('figure');
      var thumb = a.querySelector('img');
      var caption = fig && fig.querySelector('figcaption') ? fig.querySelector('figcaption').textContent : '';
      img.src = a.getAttribute('href');
      img.alt = thumb ? thumb.getAttribute('alt') || caption : caption;
      cap.textContent = caption;
      count.textContent = idx + 1 + ' / ' + links.length;
    };
    var open = function (i) {
      lastFocus = document.activeElement;
      show(i);
      box.hidden = false;
      document.body.classList.add('lb-open');
      box.querySelector('.lb-close').focus();
    };
    var close = function () {
      box.hidden = true;
      document.body.classList.remove('lb-open');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };
    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        open(i);
      });
    });
    box.querySelector('.lb-close').addEventListener('click', close);
    box.querySelector('.lb-prev').addEventListener('click', function (e) { e.stopPropagation(); show(idx - 1); });
    box.querySelector('.lb-next').addEventListener('click', function (e) { e.stopPropagation(); show(idx + 1); });
    box.addEventListener('click', function (e) {
      if (e.target === box || e.target.classList.contains('lb-figure')) close();
    });
    document.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(idx - 1);
      else if (e.key === 'ArrowRight') show(idx + 1);
      else if (e.key === 'Tab') {
        // keep keyboard focus inside the viewer
        var f = Array.prototype.slice.call(box.querySelectorAll('button'));
        var at = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    // swipe left / right on touch screens
    var x0 = null, y0 = null;
    box.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
    }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var t = e.changedTouches[0];
      var dx = t.clientX - x0, dy = t.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(idx + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  // ---- "Is it safe?": if safety/safety.json lists a newer file for a download kind, show that instead of the built-in details
  var list = document.getElementById('safe-list');
  if (list && window.fetch) {
    fetch('safety/safety.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || !Array.isArray(j.downloads)) return;
        var titles = { 'mac-dmg': 'Mac disk image (.dmg)', 'mac-zip': 'Mac update file (.zip)', 'win-setup': 'Windows installer (.exe)', 'win-app': 'Windows program files (.zip, downloaded by the installer and by updates)' };
        Array.prototype.slice.call(list.querySelectorAll('.safe-card')).forEach(function (card) {
          var kind = card.dataset.kind || (/\.dmg$/.test(card.dataset.file) ? 'mac-dmg' : /\.zip$/.test(card.dataset.file) ? 'mac-zip' : 'win-setup');
          var cmp = function (x, y) {
            var a = String(x || '0').split('.').map(Number), b = String(y || '0').split('.').map(Number);
            for (var i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) - (b[i] || 0);
            return 0;
          };
          var same = j.downloads.filter(function (d) { return d.kind === kind; }).sort(function (x, y) { return cmp(x.version, y.version); });
          var d = same[same.length - 1];
          if (!d || d.name === card.dataset.file || !/^[a-f0-9]{64}$/.test(d.sha256)) return;
          card.dataset.file = d.name;
          card.querySelector('h3').textContent = titles[kind];
          card.querySelector('.meta').textContent = d.name + ' · ' + Number(d.size).toLocaleString('en-GB') + ' bytes';
          card.querySelector('.hash').textContent = d.sha256;
          var links = card.querySelector('.links');
          links.textContent = '';
          var add = function (href, text, ext) {
            var a = document.createElement('a');
            a.href = href;
            a.textContent = text;
            if (ext) { a.target = '_blank'; a.rel = 'noopener'; }
            links.appendChild(a);
          };
          add('safety/SHA256SUMS-' + d.name + '.txt', 'Checksum file');
          links.appendChild(document.createTextNode(' · '));
          add('https://www.virustotal.com/gui/file/' + d.sha256, 'VirusTotal report', true);
          links.appendChild(document.createTextNode(' · '));
          add('safety/' + d.fileList, 'Full file list (' + Number(d.files).toLocaleString('en-GB') + ' files)');
        });
      })
      .catch(function () {});
  }
})();
