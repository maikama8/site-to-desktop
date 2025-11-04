const { URL } = require('url');

function matchPattern(pattern, url) {
  // Very small glob-like matcher for patterns like *://*.example.com/*
  const placeholder = '__WILDCARD__';
  const withPlaceholders = String(pattern).replace(/\*/g, placeholder);
  const escaped = withPlaceholders.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp('^' + escaped.replace(new RegExp(placeholder, 'g'), '.*') + '$');
  return regex.test(url);
}

function isDenied(url, rules) {
  return (rules?.deny || []).some(p => matchPattern(p, url));
}

function isExplicitlyAllowed(url, rules) {
  return (rules?.allow || []).some(p => matchPattern(p, url));
}

function onNavigationPolicy(targetUrl, config) {
  const rules = config.rules || {};
  if (isDenied(targetUrl, rules) && !isExplicitlyAllowed(targetUrl, rules)) {
    return false;
  }
  return true;
}

function injectForOrigin(webContents, origin, cfg) {
  const inj = (cfg.rules?.inject || {})[origin];
  if (!inj) return;
  if (inj.css) webContents.insertCSS(inj.css).catch(() => {});
  if (inj.js) webContents.executeJavaScript(inj.js).catch(() => {});
}

function applyRules(webContents, config) {
  const targetOrigin = (() => {
    try { return new URL(config.url).origin; } catch { return null; }
  })();

  webContents.setWindowOpenHandler(({ url }) => {
    const allowed = onNavigationPolicy(url, config);
    if (!allowed) return { action: 'deny' };
    // Open external if navigating away from the main origin
    const origin = (() => { try { return new URL(url).origin; } catch { return null; } })();
    if (!targetOrigin || origin !== targetOrigin) return { action: 'deny' };
    return { action: 'allow' };
  });

  webContents.on('will-navigate', (event, url) => {
    const allowed = onNavigationPolicy(url, config);
    if (!allowed) event.preventDefault();
  });

  webContents.on('did-navigate', (_e, url) => {
    try {
      const origin = new URL(url).origin;
      injectForOrigin(webContents, origin, config);
      // Remember forms injection (non-password) if enabled
      if (config.privacy?.rememberForms) {
        webContents.executeJavaScript(`(function(){
          try{
            const KEY='__std_form_'+location.pathname;
            const saved=JSON.parse(localStorage.getItem(KEY)||'{}');
            for(const [id,val] of Object.entries(saved||{})){
              const el=document.querySelector('[name="'+id+'"],#'+id);
              if(el && el.type!=='password') el.value=val;
            }
            document.addEventListener('change',function(e){
              const t=e.target;if(!t||!t.name&&!t.id) return; if(t.type==='password') return;
              const k=t.name||t.id; const obj=JSON.parse(localStorage.getItem(KEY)||'{}'); obj[k]=t.value; localStorage.setItem(KEY,JSON.stringify(obj));
            },true);
          }catch(e){}
        })()`);
      }
    } catch (e) {
      // Ignore parse errors
      return;
    }
  });
}

module.exports = { applyRules, onNavigationPolicy, matchPattern };
