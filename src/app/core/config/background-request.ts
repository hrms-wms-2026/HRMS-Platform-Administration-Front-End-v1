/**
 * Header that marks a request the app makes on its own, such as the support bell poll. The API still checks the
 * session (an ended session gets 401) but does not extend it, so an untouched tab reaches the admin idle timeout
 * (DEC-060, security finding F-03). The API reads the same name (its `BackgroundRequest.HeaderName`); change both
 * together. Never send it from a user action.
 */
export const BACKGROUND_REQUEST_HEADER = 'X-Background-Request';
