import type { StampSender } from "../schemas/sentStamp";

export const stampQueryKeys = {
  all: ["stamps"] as const,
  send: () => [...stampQueryKeys.all, "send"] as const,
  sent: (sender: StampSender, id: number | null) =>
    [...stampQueryKeys.all, "sent", sender, id] as const,
};
