// The header Better Auth reads the visitor's address from, for its rate limits and the sessions list.
export const CLIENT_IP_HEADER = 'x-hirengo-client-ip'

/**
 * Hands the sign-in service the visitor's address as Express works it out: behind a hosting
 * proxy that takes TRUST_PROXY into account, like the API's own rate limit. Whatever a client
 * sent in this header is replaced, so it cannot be faked.
 */
export default function forwardClientIp(req, res, next) {
  if (req.ip) req.headers[CLIENT_IP_HEADER] = req.ip
  else delete req.headers[CLIENT_IP_HEADER]
  next()
}
