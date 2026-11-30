// Launch values the production build needs (alongside the placeholder guard).
// chat.json can opt out with `"enabled": false`. (No page renders a form, so there is no form key to check.)

/** The chat endpoint the site renders with: CHAT_ENDPOINT wins; `"enabled": false` means no chat. */
export function chatEndpointFor(chat, env = {}) {
  if (chat && chat.enabled === false) return '';
  return env.CHAT_ENDPOINT || (chat && chat.endpoint) || '';
}

/** Throw unless the chat endpoint is https (or the chat is disabled). */
export function assertProductionConfig({ chat } = {}, env = {}) {
  const problems = [];
  if (!(chat && chat.enabled === false) && !/^https:\/\/\S+$/.test(chatEndpointFor(chat, env))) {
    problems.push('chat.json endpoint must be an https URL (or set "enabled": false)');
  }
  if (problems.length) throw new Error(`launch config missing in production: ${problems.join('; ')}`);
}
