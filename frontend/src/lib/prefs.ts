const KEY = 'klassroom.desktopNotifications'

export const desktopNotificationsEnabled = (): boolean => {
  try { return localStorage.getItem(KEY) === '1' && 'Notification' in window && Notification.permission === 'granted' } catch { return false }
}
export const setDesktopNotifications = (on: boolean) => { try { localStorage.setItem(KEY, on ? '1' : '0') } catch { /* sin storage */ } }
export const desktopNotificationsPref = (): boolean => { try { return localStorage.getItem(KEY) === '1' } catch { return false } }
