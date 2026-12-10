import { type RefObject, useEffect, useRef } from "react";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const openModals: symbol[] = [];
let overflowBeforeModals = "";

const isTopmost = (id: symbol) => openModals[openModals.length - 1] === id;

// 시트 위에 팝업이 겹쳐 열렸다가 함께 닫힐 때 정리 순서와 상관없이 원래 값으로 돌아가도록 첫 모달이 열릴 때만 저장한다.
const pushModal = (id: symbol) => {
  if (openModals.length === 0) {
    overflowBeforeModals = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  openModals.push(id);
};

const removeModal = (id: symbol) => {
  const index = openModals.indexOf(id);
  if (index !== -1) openModals.splice(index, 1);
  if (openModals.length === 0) {
    document.body.style.overflow = overflowBeforeModals;
  }
};

const trapFocus = (container: HTMLElement, event: KeyboardEvent) => {
  const focusables = Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  );
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement;

  if (!first || !last) {
    event.preventDefault();
    container.focus();
    return;
  }
  if (!(active instanceof Node) || !container.contains(active)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return;
  }
  if (event.shiftKey && (active === first || active === container)) {
    event.preventDefault();
    last.focus();
    return;
  }
  if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
};

interface UseModalBehaviorOptions {
  enabled?: boolean;
  onEscape?: () => void;
}

export const useModalBehavior = (
  ref: RefObject<HTMLElement | null>,
  { enabled = true, onEscape }: UseModalBehaviorOptions = {},
) => {
  const onEscapeRef = useRef(onEscape);

  useEffect(() => {
    onEscapeRef.current = onEscape;
  }, [onEscape]);

  useEffect(() => {
    if (!enabled) return;

    const id = Symbol("modal");
    const previousFocus = document.activeElement;
    pushModal(id);
    ref.current?.focus();

    // 겹친 모달에서는 맨 위 모달만 키를 처리한다. 캡처 단계에서 받아 바깥 document 리스너로 Escape가 퍼지지 않게 막는다.
    const handleKeyDown = (event: KeyboardEvent) => {
      const container = ref.current;
      if (!container || !isTopmost(id)) return;
      if (event.key === "Tab") {
        trapFocus(container, event);
        return;
      }
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onEscapeRef.current?.();
    };
    document.addEventListener("keydown", handleKeyDown, true);

    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      removeModal(id);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [enabled, ref]);
};
