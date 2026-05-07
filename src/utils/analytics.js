export function trackEvent(category, action, label) {
  if (typeof window !== 'undefined') {
    if (typeof window.gtag === 'function') {
      window.gtag('event', action, { event_category: category, event_label: label });
    } else {
      console.log('[Analytics] Event:', category, action, label);
    }
  }
}

export function trackPageView(page) {
  if (typeof window !== 'undefined') {
    const id = typeof window.GA_MEASUREMENT_ID !== 'undefined' ? window.GA_MEASUREMENT_ID : null;
    if (typeof window.gtag === 'function' && id) {
      window.gtag('config', id, { page_path: page });
    } else {
      console.log('[Analytics] Page view:', page);
    }
  }
}
