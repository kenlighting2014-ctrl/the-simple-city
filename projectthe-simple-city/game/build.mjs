import fs from 'fs';
const d = 'game/', r = f => fs.readFileSync(d + f, 'utf8');
const js = ['core-fixed.js', 'ext_a.js', 'ext_b.js', 'ext_c.js', 'ext_d.js', 'ext_e.js', 'ext_f.js', 'ext_g.js', 'ext_h.js', 'ext_i.js', 'ext_j.js', 'ext_k.js', 'ext_l.js', 'ext_m.js', 'ext_n.js', 'ext_o.js', 'ext_p.js', 'z_boot.js'].filter(f => fs.existsSync(d + f)).map(f => r(f).trim()).join('\n\n');
let h = r('shell.html').replace('/*CSS*/', () => r('style.css').trim().replace('%JERSEY%', r('jersey.b64')).replace('%PIXELIFY%', r('pixelify.b64')).replace('%VT_LATIN%', r('vt-latin.b64')).replace('%VT_VI%', r('vt-vi.b64'))).replace('/*JS*/', () => js);
fs.writeFileSync('public/simple-city.html', h); console.log('simple-city.html', (h.length / 1024).toFixed(0), 'KB');
