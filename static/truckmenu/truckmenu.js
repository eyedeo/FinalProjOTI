(function () {
  'use strict';

  var PALETTE = {
    K: '#14152b',
    G: '#3fae5a',
    g: '#2f8a47',
    W: '#a8e6ff',
    Y: '#ffe14d',
    T: '#23243a',
    S: '#b4bccb',
    B: '#383d63',
    b: '#6f78ad'
  };

  var TRUCK = [
    '....KKKK...KKKK',
    '...KbBBBBKKbBBBBK',
    '..KbBBBBBBBBBBBBK',
    '.KKKKKKKKKKKKKKKKK.KKKKKK..',
    '.KGGGGGGGGGGGGGGGKKGGGGGGK',
    '.KGGGGGGGGGGGGGGGKKWWWWWGK',
    '.KGGGGGGGGGGGGGGGKKWWWWWGK',
    '.KGGGGGGGGGGGGGGGKKGGGGGGK',
    '.KGgGgGgGgGgGgGGGKKGGGGGYK',
    '.KGGGGGGGGGGGGGGGKKGGGGGGK',
    '.KKKKKKKKKKKKKKKKKKKKKKKKK',
    '..KKKKKK..........KKKKKK..',
    '.KTTTTTTK........KTTTTTTK.',
    '.KTTSSTTK........KTTSSTTK.',
    '.KTTSSTTK........KTTSSTTK.',
    '.KTTTTTTK........KTTTTTTK.',
    '..KKKKKK..........KKKKKK..'
  ];

  var BAG = [
    '.......KK..KK.......',
    '........KKKK........',
    '.......KbbbbK.......',
    '....KKKbbbbbbKKK....',
    '...KbbbbBBBBBBbbbK..',
    '..KbbBBBBBBBBBBBBbK.',
    '.KbBBBBBBBBBBBBBBBBK',
    '.KbBBBBBBBBBBBBBBBBK',
    '.KbBBBBBBBBBBBBBBBBK',
    '.KbBBBBBBBBBBBBBBBBK',
    '.KBBBBBBBBBBBBBBBBBK',
    '..KBBBBBBBBBBBBBBBK.',
    '...KBBBBBBBBBBBBBK..',
    '....KKBBBBBBBBKK....',
    '......KKKKKKKK......'
  ];

  var SPRITES = { truck: TRUCK, bag: BAG };

  function toSvg(rows) {
    var w = 0, h = rows.length, rects = '';
    rows.forEach(function (r) { if (r.length > w) w = r.length; });
    rows.forEach(function (row, y) {
      var x = 0;
      while (x < w) {
        var c = row.charAt(x) || '.';
        if (c === '.') { x++; continue; }
        var start = x;
        while (x < w && (row.charAt(x) || '.') === c) x++;
        rects += '<rect x="' + start + '" y="' + y + '" width="' + (x - start) +
                 '" height="1" fill="' + PALETTE[c] + '"/>';
      }
    });
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h +
           '" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">' +
           rects + '</svg>';
  }

  function paintSprites(root) {
    var nodes = root.querySelectorAll('[data-sprite]');
    for (var i = 0; i < nodes.length; i++) {
      var rows = SPRITES[nodes[i].getAttribute('data-sprite')];
      if (rows) nodes[i].innerHTML = toSvg(rows);
    }
  }

  function init(root) {
    var truck = root.querySelector('.tm-truck');
    var truckArt = root.querySelector('.tm-truck-art');
    var bags = Array.prototype.slice.call(root.querySelectorAll('.tm-bag'));
    var n = bags.length;
    var reduce = root.hasAttribute('data-respect-reduced-motion') &&
                 window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var DRIVE = 650, DROP = 600, DROP_GAP = 140, COLLECT = 420, COLLECT_GAP = 110;

    var timers = [];
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

    root.style.setProperty('--n', n);
    paintSprites(root);

    function setState(s) {
      root.setAttribute('data-state', s);
      truck.setAttribute('aria-expanded', s === 'open' || s === 'opening' ? 'true' : 'false');
    }

    function aimBags() {
      var t = truckArt.getBoundingClientRect();
      var tx = t.left + t.width * 0.32;
      var ty = t.top + t.height * 0.25;
      bags.forEach(function (bag) {
        var r = bag.getBoundingClientRect();
        bag.style.setProperty('--dx', Math.round(tx - (r.left + r.width / 2)) + 'px');
        bag.style.setProperty('--dy', Math.round(ty - (r.top + r.height / 2)) + 'px');
      });
    }

    function open() {
      if (reduce) {
        root.classList.add('is-out');
        setState('open');
        return;
      }
      setState('driving');
      root.classList.add('is-out');
      later(function () {
        aimBags();
        setState('opening');
        later(function () { setState('open'); }, DROP + (n - 1) * DROP_GAP + 30);
      }, DRIVE);
    }

    function close() {
      if (reduce) {
        root.classList.remove('is-out');
        setState('closed');
        return;
      }
      aimBags();
      setState('closing');
      later(function () {
        setState('returning');
        root.classList.remove('is-out');
        later(function () { setState('closed'); }, DRIVE);
      }, COLLECT + (n - 1) * COLLECT_GAP + 30);
    }

    truck.addEventListener('click', function () {
      var s = root.getAttribute('data-state');
      if (s === 'closed') open();
      else if (s === 'open') close();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && root.getAttribute('data-state') === 'open') {
        close();
        truck.focus();
      }
    });

    setState('closed');
  }

  function boot() {
    var roots = document.querySelectorAll('.tm');
    for (var i = 0; i < roots.length; i++) init(roots[i]);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();