'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const KEY = 'ministrymotion_funnel_session_id';
const TRACK_URL = 'https://lovecode-spine-uazjbt2grq-ue.a.run.app/leads/track';

function sid(): string {
  try {
    return sessionStorage.getItem(KEY) || (sessionStorage.setItem(KEY, crypto.randomUUID()), sessionStorage.getItem(KEY) || '');
  } catch { return ''; }
}

export function trackFunnelEvent(eventType: 'page_view' | 'cta_click', pagePath?: string): void {
  if (typeof window === 'undefined') return;
  const p = new URLSearchParams(window.location.search);
  let refHost = '';
  try { if (document.referrer) refHost = new URL(document.referrer).hostname; } catch {}
  const body = JSON.stringify({
    siteKey: 'ministrymotion', eventType, pagePath: pagePath || window.location.pathname || '/',
    sessionId: sid(), utmSource: p.get('utm_source') ?? '', utmMedium: p.get('utm_medium') ?? '',
    utmCampaign: p.get('utm_campaign') ?? '', referrerHost: refHost,
  });
  if (navigator.sendBeacon?.(TRACK_URL, new Blob([body], { type: 'application/json' }))) return;
  void fetch(TRACK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
}

export function FunnelTracker() {
  const pathname = usePathname() || '/';
  const last = useRef<string | null>(null);
  useEffect(() => { if (last.current !== pathname) { last.current = pathname; trackFunnelEvent('page_view', pathname); } }, [pathname]);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = e.target instanceof Element ? e.target.closest('[data-track],a[href*="signup"],a[href*="early-access"],a[href*="waitlist"],a[href*="login"],button[type="submit"]') : null;
      if (el) trackFunnelEvent('cta_click');
    };
    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true });
  }, []);
  return null;
}
