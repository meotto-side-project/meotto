export const notificationQueryKeys = {
  all: ["notification"] as const,
  registerFcmToken: () =>
    [...notificationQueryKeys.all, "registerFcmToken"] as const,
  unregisterFcmToken: () =>
    [...notificationQueryKeys.all, "unregisterFcmToken"] as const,
};
