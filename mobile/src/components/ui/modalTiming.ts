export function runAfterModalClose(action: () => void) {
  setTimeout(action, 450);
}
