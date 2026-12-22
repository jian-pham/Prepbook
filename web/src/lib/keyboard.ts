/** The key went to a text field: single-key shortcuts (/, ?, J, K, digits) leave it alone */
export const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
