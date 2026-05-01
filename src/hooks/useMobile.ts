export function isNative(): boolean { return false; }
export function haptic(): void {
  if ('vibrate' in navigator) navigator.vibrate(20);
}
export function useMobileDetect() {
  return { isMobile: window.innerWidth < 768, isNative: false, haptic };
}
export async function registerPushNotifications(): Promise<void> {}
