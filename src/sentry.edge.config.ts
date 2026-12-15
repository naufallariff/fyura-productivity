import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  enabled: Boolean(process.env.SENTRY_DSN),
  tracesSampleRate: 0.1,
  beforeSend(event) {
    // Never send cookies, headers, or query strings. The query string can carry OAuth codes.
    if (event.request) {
      delete event.request.cookies;
      delete event.request.headers;
      delete event.request.query_string;
      delete event.request.data;
      if (event.request.url) {
        try {
          const url = new URL(event.request.url);
          event.request.url = url.origin + url.pathname;
        } catch {
          delete event.request.url;
        }
      }
    }
    if (event.user) {
      event.user = { id: event.user.id };
    }
    return event;
  },
});
