import { type ComponentProps } from "react";

import BottomTabBar from "@/components/ui/BottomTabBar/BottomTabBar";
import PlusIcon from "@/components/ui/Icon/PlusIcon";
import Logo from "@/components/ui/Logo/Logo";
import cn from "@/lib/helpers/cn";

import { HOME_MESSAGES } from "../../constants/messages";

interface HomeShellProps extends ComponentProps<"main"> {
  tone?: "default" | "sky";
  onTabSelect: ComponentProps<typeof BottomTabBar>["onSelect"];
  onAddClick: () => void;
}

const HomeShell = ({
  tone = "default",
  onTabSelect,
  onAddClick,
  children,
  className,
  ...props
}: HomeShellProps) => {
  const sky = tone === "sky";

  return (
    <main
      className={cn(
        "flex min-h-dvh flex-col px-6.75 pt-[calc(env(safe-area-inset-top)+3.5rem)] pb-[calc(env(safe-area-inset-bottom)+var(--spacing)*36.25)]",
        sky ? "bg-linear-to-t from-sky to-gray-50" : "bg-gray-50",
        className,
      )}
      {...props}
    >
      <h1 className="sr-only">{HOME_MESSAGES.title}</h1>
      <header className="flex flex-col items-center gap-1.75">
        <p className={cn("text-body-m", sky ? "text-black/50" : "text-black")}>
          {HOME_MESSAGES.tagline}
        </p>
        <Logo className="w-52 text-gray-800" />
      </header>
      {children}
      {!sky && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 h-[calc(env(safe-area-inset-bottom)+var(--spacing)*29.5)] bg-linear-to-b from-gray-50/0 to-gray-50" />
      )}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+var(--spacing)*6)] z-30 mx-auto flex w-[calc(100%-3rem)] max-w-87.5 items-center justify-center gap-3.75">
        <BottomTabBar
          activeTab="home"
          compact
          onSelect={onTabSelect}
          className="pointer-events-auto min-w-0"
        />
        <button
          type="button"
          aria-label={HOME_MESSAGES.addStamp}
          onClick={onAddClick}
          className="pointer-events-auto flex size-18.75 shrink-0 items-center justify-center rounded-full bg-gray-800 text-gray-50"
        >
          <PlusIcon className="size-12" />
        </button>
      </div>
    </main>
  );
};

export default HomeShell;
