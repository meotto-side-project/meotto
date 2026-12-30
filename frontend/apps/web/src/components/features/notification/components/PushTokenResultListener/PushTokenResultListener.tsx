"use client";

import { useEffect } from "react";

import { listenPushTokenResult } from "../../utils/pushTokenStore";

const PushTokenResultListener = () => {
  useEffect(() => listenPushTokenResult(), []);

  return null;
};

export default PushTokenResultListener;
