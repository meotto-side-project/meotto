import Button from "@/components/ui/Button/Button";

import { LOAD_ERROR_MESSAGES } from "../../constants/messages";

interface LoadErrorScreenProps {
  onRetry: () => void;
}

const LoadErrorScreen = ({ onRetry }: LoadErrorScreenProps) => {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-white px-6.75">
      <p role="alert" className="text-body-m text-black">
        {LOAD_ERROR_MESSAGES.loadFailed}
      </p>
      <Button size="m" onClick={onRetry}>
        {LOAD_ERROR_MESSAGES.retry}
      </Button>
    </main>
  );
};

export default LoadErrorScreen;
