/* SPDX-License-Identifier: GPL-3.0-or-later */
(function () {
  'use strict';
  const MAIN = 'https://app.justonecx.com/sdk/justonecx-sdk.v0.6.1.global.js';
  const BOARDS = 'https://app.justonecx.com/sdk/justonecx-boards.v0.6.1.global.js';
  const API = 'https://api.justonecx.com';
  const INTEGRITY = 'sha384-++z6rRUV6l0cIsuy0dYPKHW2wp0dS3lMeQnG4p7c+SqONbMqp15iHiD+gFFpIDj0';
  let config; try { config = JSON.parse(document.currentScript.dataset.jcxConfig); } catch { return; }
  if (!config || !/^pk_[A-Za-z0-9_-]{32}$/.test(config.publicKey) ||
      !Array.isArray(config.paths) || !['manual','cmp'].includes(config.mode) ||
      location.protocol !== 'https:' || location.hostname !== config.host || location.port ||
      location.href !== 'https://' + config.host + location.pathname ||
      !config.paths.includes(location.pathname) || window.JustOneCXOpenCart) return;
  const initialUrl = location.href;
  function referrerSafe() {
    const ref = document.referrer;
    if (!ref) return true;
    if (ref.includes('?') || ref.includes('#')) return false;
    try {
      const url = new URL(ref);
      if (url.protocol !== 'https:' || url.username || url.password || url.port) return false;
      return ref === url.origin + '/' || (url.hostname === config.host && config.paths.some(path => ref === 'https://' + config.host + path));
    } catch { return false; }
  }
  function owned(node) {
    return node instanceof Element && Boolean(node.closest('[class*="jocx-"],[data-justonecx-overlay],[data-jocx-root],.jcx-opencart-control,.jcx-opencart-dialog'));
  }
  function sensitiveContent() {
    return Array.from(document.querySelectorAll('input[type=password],input[type=email],input[type=tel],input[type=file],textarea,input[name=password],input[name=passwd],input[name=pass],input[name=email],input[name=firstname],input[name=lastname],input[name=address],input[name=name],input[autocomplete=current-password],input[autocomplete=new-password],input[autocomplete^=cc-],input[name^="option["]:not([type=radio]):not([type=checkbox]),button[id^=button-upload],[data-oc-toggle=upload],[data-jcx-private],form[action*="account/login"],form[action*="checkout/payment"],form[action*="checkout/checkout"]')).some(node => !owned(node));
  }
  if (!referrerSafe() || sensitiveContent()) return;
  // Never take over an existing SDK or pending script from another install.
  function otherSdk() {
    return window.JustOneCX !== undefined || window.JustOneCXBoards !== undefined ||
      Array.from(document.scripts).some(script => /^https:\/\/app\.justonecx\.com\/sdk\/justonecx-(?:sdk|boards)(?:\.|-)/.test(script.src));
  }
  if (otherSdk()) return;
  let phase = 'idle';
  let granted = false;
  let owns = false;
  let script = null;
  let status = null;
  let allowButton = null;
  let denyButton = null;
  function renderStatus() {
    if (!status) return;
    const messages = {
      idle:'Off. No JustOneCX data is sent unless you choose Allow.',
      loading:'Starting JustOneCX… You can withdraw now.',
      active:'Allowed on this page. You can withdraw at any time.',
      revoked:'Consent withdrawn. Reload this page if you want to make a new choice.',
      failed:'JustOneCX could not start. It is off; reload if you want to retry.'
    };
    status.textContent = messages[phase];
    allowButton.disabled = phase !== 'idle';
    denyButton.textContent = phase === 'active' || phase === 'loading' ? 'Withdraw consent' : 'Keep off';
  }
  function stop() {
    granted = false;
    if (phase !== 'loading' && phase !== 'active') { renderStatus(); return; }
    phase = 'revoked';
    // No same-document regrant; already dispatched requests cannot be recalled.
    if (owns && typeof window.JustOneCX?.revokeConsent === 'function') window.JustOneCX.revokeConsent();
    renderStatus();
  }
  function beforeNavigation() {
    if (phase === 'revoked' || phase === 'failed') return;
    if (phase === 'idle') { phase = 'revoked'; granted = false; renderStatus(); return; }
    stop();
  }
  function permitted() {
    return granted === true && location.href === initialUrl && referrerSafe() && !sensitiveContent() && phase !== 'revoked' && phase !== 'failed';
  }
  function grant() {
    if (phase !== 'idle' || location.href !== initialUrl || !referrerSafe() || sensitiveContent() || otherSdk()) return;
    if (window.JustOneCXOpenCartOwner !== undefined) return;
    // Claim exact document before loading; no overwrite or competing workspace.
    window.JustOneCXOpenCartOwner = '0.6.1';
    owns = true;
    granted = true;
    phase = 'loading';
    if (!permitted()) { stop(); return; }
    renderStatus();
    script = document.createElement('script');
    script.src = MAIN;
    script.async = true;
    script.integrity = INTEGRITY;
    script.crossOrigin = 'anonymous';
    script.onload = () => {
      const sdk = window.JustOneCX;
      if (typeof sdk?.startConsentSession !== 'function' || typeof sdk?.revokeConsent !== 'function') {
        phase = 'failed'; renderStatus(); return;
      }
      if (!permitted() || phase !== 'loading') {
        phase = 'revoked'; sdk.revokeConsent(); renderStatus(); return;
      }
      phase = 'active';
      try {
        sdk.startConsentSession({publicKey:config.publicKey,apiUrl:API,boardsUrl:BOARDS,trackRouteChanges:false,frictionSignals:false});
      } catch {
        phase = 'failed'; sdk.revokeConsent();
      }
      renderStatus();
    };
    script.onerror = () => {
      if (phase !== 'revoked') phase = 'failed';
      renderStatus();
    };
    document.head.append(script);
  }
  function update(allowed) {
    if (allowed === true) grant(); else stop();
  }
  window.JustOneCXOpenCart = Object.freeze({beforeNavigation});
  // Hosts must use full document navigation, not SPA or private content
  // swaps. This is fallback after browser navigation; pre-hook is required
  // before URL or view changes if they can happen in an existing document.
  window.addEventListener('popstate', beforeNavigation);
  window.addEventListener('hashchange', beforeNavigation);
  // Stop synchronously BEFORE the SDK document-level capture listeners and
  // native cart/checkout/account/form handlers. Do not block shopping actions.
  function hostInteraction(event) {
    const node = event.target instanceof Element ? event.target : null;
    if (!node || owned(node)) return;
    // OpenCart 3 applies the grid/list preference via synthetic click on load.
    // Its native view toggle is presentation-only. Ignore only this idle,
    // untrusted initialization event, never a real visitor/cart interaction.
    if (phase === 'idle' && event.type === 'click' && !event.isTrusted && node.closest('button#grid-view,button#list-view')) return;
    if (event.type === 'submit' || node.closest('button,[role=button],input,select,textarea,[contenteditable],form')) { beforeNavigation(); return; }
    const link = node.closest('a[href]');
    if (link && !config.paths.some(path => link.href === 'https://' + config.host + path)) beforeNavigation();
  }
  for (const event of ['click','focusin','submit']) window.addEventListener(event,hostInteraction,true);
  // Defense in depth for password/checkout UI injected asynchronously.
  // Hosts must still call the pre-hook BEFORE any private view is rendered.
  const privateObserver = new MutationObserver(() => { if (sensitiveContent()) { privateObserver.disconnect(); beforeNavigation(); } });
  privateObserver.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['type','name','autocomplete','action','data-jcx-private','class','id','data-oc-toggle']});
  // If a document is restored from back/forward cache, treat it as a new
  // privacy boundary and keep the previous session stopped.
  window.addEventListener('pageshow', event => { if (event.persisted) beforeNavigation(); });
  if (config.mode === 'cmp') {
    // Real merchant CMP must supply synchronous current choice + change callback.
    // Missing, false, malformed or throwing bridge leaves the SDK disabled.
    const cmp = window.JustOneCXOpenCartConsent;
    if (!cmp || typeof cmp.get !== 'function' || typeof cmp.subscribe !== 'function') return;
    try {
      let ready = false;
      const subscribed = cmp.subscribe(allowed => {
        if (allowed !== true) stop();
        else if (ready) {
          try { if (cmp.get() === true) grant(); else stop(); } catch { stop(); }
        }
      });
      if (subscribed !== true) return;
      ready = true;
      if (cmp.get() === true) grant();
    } catch { stop(); }
    return;
  }
  // Visitor choice mode, only for owners with no other CMP. Nothing persisted.
  const control = document.createElement('button');
  control.type = 'button'; control.className = 'jcx-opencart-control';
  control.textContent = 'JustOneCX privacy settings';
  control.setAttribute('aria-haspopup','dialog');
  const dialog = document.createElement('dialog');
  dialog.className = 'jcx-opencart-dialog';
  dialog.setAttribute('aria-labelledby','jcx-opencart-title');
  dialog.setAttribute('aria-describedby','jcx-opencart-description');
  const heading = document.createElement('h2'); heading.id = 'jcx-opencart-title'; heading.textContent = 'Help improve your experience';
  const description = document.createElement('p'); description.id = 'jcx-opencart-description';
  description.textContent = 'This site offers optional JustOneCX live chat (including AI support if enabled), analytics, tours, surveys and feedback. If you allow them, site activity and support data may be processed by JustOneCX and relevant service providers. You can keep them off and still use this site. Your choice applies to this page only.';
  status = document.createElement('p'); status.className='jcx-opencart-status'; status.setAttribute('role','status');
  const buttons = document.createElement('div'); buttons.className='jcx-opencart-actions';
  allowButton = document.createElement('button'); allowButton.type='button'; allowButton.className='jcx-opencart-allow'; allowButton.textContent='Allow live chat and analytics';
  denyButton = document.createElement('button'); denyButton.type='button'; denyButton.className='jcx-opencart-deny';
  const close = document.createElement('button'); close.type='button'; close.className='jcx-opencart-close'; close.textContent='Close'; close.setAttribute('aria-label','Close privacy settings');
  buttons.append(denyButton,allowButton); dialog.append(close,heading,description,status,buttons);
  document.body.append(control,dialog);
  control.addEventListener('click', () => { renderStatus(); if (!dialog.open) dialog.showModal(); denyButton.focus(); });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => control.focus());
  allowButton.addEventListener('click', () => { update(true); dialog.close(); });
  denyButton.addEventListener('click', () => { update(false); dialog.close(); });
  renderStatus();
}());
