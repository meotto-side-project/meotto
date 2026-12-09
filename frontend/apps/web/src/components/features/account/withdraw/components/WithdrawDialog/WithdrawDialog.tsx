"use client";

import { type ComponentProps, useRef } from "react";

import Modal from "@/components/ui/Modal/Modal";
import { useModalBehavior } from "@/lib/hooks/useModalBehavior";

interface WithdrawDialogProps extends ComponentProps<typeof Modal> {
  onEscape?: () => void;
}

const WithdrawDialog = ({ onEscape, ...props }: WithdrawDialogProps) => {
  const dialogRef = useRef<HTMLDivElement>(null);

  useModalBehavior(dialogRef, { onEscape });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-5">
      <div aria-hidden="true" className="absolute inset-0 bg-black/30" />
      <Modal
        ref={dialogRef}
        tabIndex={-1}
        className="relative outline-none"
        {...props}
      />
    </div>
  );
};

export default WithdrawDialog;
