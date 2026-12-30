import { type ComponentProps, type ReactNode } from "react";

import BottomTabBar from "@/components/ui/BottomTabBar/BottomTabBar";
import MoreIcon from "@/components/ui/Icon/MoreIcon";
import Logo from "@/components/ui/Logo/Logo";
import cn from "@/lib/helpers/cn";

import { BOARD_MESSAGES } from "../../constants/messages";

interface BoardShellProps extends ComponentProps<"main"> {
  notice?: ReactNode;
  onMenuClick: () => void;
  onTabSelect: ComponentProps<typeof BottomTabBar>["onSelect"];
}

const BoardShell = ({
  notice,
  onMenuClick,
  onTabSelect,
  children,
  className,
  ...props
}: BoardShellProps) => {
  return (
    <main
      className={cn(
        "flex min-h-dvh flex-col bg-gray-50 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+var(--spacing)*30)]",
        className,
      )}
      {...props}
    >
      <h1 className="sr-only">{BOARD_MESSAGES.title}</h1>
      <header className="flex items-center justify-between px-6.75">
        <Logo className="w-28 text-gray-800" />
        <button
          type="button"
          aria-label={BOARD_MESSAGES.menu}
          onClick={onMenuClick}
          className="flex size-9.5 items-center justify-center rounded-full text-black"
        >
          <MoreIcon />
        </button>
      </header>
      <div data-testid="board-notice-slot">{notice}</div>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+var(--spacing)*6)] z-30 mx-auto flex w-[calc(100%-3rem)] max-w-87.5 items-center justify-center">
        <BottomTabBar
          activeTab="my"
          onSelect={onTabSelect}
          className="pointer-events-auto min-w-0"
        />
      </div>
    </main>
  );
};

export default BoardShell;
