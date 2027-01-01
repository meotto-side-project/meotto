import { HOME_ROUTES } from "@/components/features/home/constants/routes";
import SendCompleteScreen from "@/components/features/send-stamp/components/SendCompleteScreen/SendCompleteScreen";

interface SendStampCompletePageProps {
  params: Promise<{ id: string }>;
}

export default async function SendStampCompletePage({
  params,
}: SendStampCompletePageProps) {
  const { id } = await params;

  return (
    <SendCompleteScreen
      stampId={id}
      sender="member"
      homePath={HOME_ROUTES.home}
    />
  );
}
