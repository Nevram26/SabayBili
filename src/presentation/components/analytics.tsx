"use client"

import { Analytics } from "@vercel/analytics/next"

/** The buyer token is the only credential and sits in the URL, so it never goes to analytics. */
export const redactBuyerToken = (url: string) => url.replace(/^((?:[a-z][a-z\d+.-]*:\/\/[^/?#]*)?)\/b\/[^/?#]+/i, "$1/b/[token]")

export function AppAnalytics() {
  return <Analytics beforeSend={(event) => ({ ...event, url: redactBuyerToken(event.url) })} />
}
