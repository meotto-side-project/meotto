"use client";

import { useEffect, useRef } from "react";

import { useCheckInMutation } from "../../queries/useCheckInMutation";

const AttendanceCheckIn = () => {
  const { mutate } = useCheckInMutation();
  const requested = useRef(false);

  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    mutate();
  }, [mutate]);

  return null;
};

export default AttendanceCheckIn;
