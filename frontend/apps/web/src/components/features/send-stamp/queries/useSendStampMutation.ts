import { useMutation } from "@tanstack/react-query";

import { post } from "@/lib/api/client";

import { stampQueryKeys } from "../constants/queryKeys";
import { STAMP_ENDPOINTS } from "../constants/url";
import {
  type SendStampRequest,
  type SendStampResponse,
  sendStampResponseSchema,
} from "../schemas/stamp";

// 보낸 내용을 완료 화면 캐시에 넣는 일은 받는 사람 이름을 아는 작성 화면이 한다.
// 중복 전송 방지는 호출하는 화면이 isPending으로 버튼을 막는 것으로 한다(Plan).
export const useSendStampMutation = () =>
  useMutation<SendStampResponse, Error, SendStampRequest>({
    mutationKey: stampQueryKeys.send(),
    mutationFn: async (request) =>
      sendStampResponseSchema.parse(
        await post<unknown>(STAMP_ENDPOINTS.send, request),
      ),
  });
