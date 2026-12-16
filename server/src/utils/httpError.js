/** An Error with an HTTP status, which errorHandler.js sends back as that status. */
export default function httpError(status, message) {
  const error = new Error(message)
  error.status = status
  return error
}
