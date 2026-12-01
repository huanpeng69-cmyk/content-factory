(function () {
  var W = 1080;
  var H = 1920;

  // NOTE: an unused `grain()` helper used to sit here; it had a syntax error (`alphaRule/pub`)
  // that broke the whole style file, and nothing called it. Removed in the open-source copy.
  // paper fibre noise (long horizontal strands) + foxing spots, both as one encoded SVG each
  function svgLayer(id, freq, oct, seed, r, g, b, a) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '">';
    s += '<filter id="' + id + '">';
    s += '<feTurbulence type="fractalNoise" baseFrequency="' + freq + '" numOctaves="' + oct + '" seed="' + seed + '"/>';
    s += '<feColorMatrix values="0 0 0 0 ' + r + '  0 0 0 0 ' + g + '  0 0 0 0 ' + b + '  0 0 0 ' + a + ' -0.06"/>';
    s += '</filter>';
    s += '<rect width="' + W + '" height="' + H + '" filter="url(#' + id + ')"/>';
    s += '</svg>';
    return 'url("data:image/svg+xml;utf8,' + encodeURIComponent(s) + '")';
  }

  window.STYLE = {
    id: 'print',
    roughScale: 1.55,
    bowScale: 1.35,
    sw: 2.9,
    single: true,
    palette: {
      ink: '#14100C',
      soft: '#2E2721',
      muted: '#6B6157',
      faint: '#B3A894',
      red: '#B32B1F',
      redF: '#EFD9D1',
      orange: '#8A4B22',
      orangeF: '#EBDCCB',
      green: '#3D5738',
      greenF: '#DDE3D7',
      blue: '#24333F',
      blueF: '#DBE0E3',
      purple: '#4A3040',
      purpleF: '#E4DCE0',
      yellow: '#D9A536',
      paper: '#F2E8D5',
      inkF: '#E3D9C5',
      softF: '#E8DDCA',
      mutedF: '#EDE4D2',
      faintF: '#F0E9DA'
    },
    background: function (stage) {
      W = stage.w;
      H = stage.h;
      return [
        svgLayer('pz-fox', '0.014', 3, 23, 0.36, 0.29, 0.19, 0.06),
        svgLayer('pz-fib', '0.004 0.38', 4, 7, 0.42, 0.36, 0.26, 0.30),
        'radial-gradient(' + Math.round(stage.w * 1.02) + 'px ' + Math.round(stage.h * 0.92) + 'px at 47% 44%, #F7EFDE, #F2E8D5 62%, #E8DCC4)'
      ].join(',');
    }
  };
})();
