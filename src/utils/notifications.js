export async function requestNotificationPermission() {
  if (!('Notification' in globalThis)) return 'denied';
  const perm = Notification.permission;
  if (perm === 'granted') return 'granted';
  if (perm === 'denied') return 'denied';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function notifyUser(title, body) {
  try {
    if ('Notification' in globalThis && Notification.permission === 'granted') {
      new Notification(title, { body });
    }
  } catch (e) {
    // swallow notification errors
  }
}
