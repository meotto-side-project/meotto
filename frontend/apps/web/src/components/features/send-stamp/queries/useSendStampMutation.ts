import { useMutation } from "@tanstack/react-query";

import { post } from "@/lib/api/client";

import { stampQueryKeys } from "../constants/queryKeys";
import { STAMP_ENDPOINTS } from "../constants/url";
import {
  type SendStampRequest,
  type SendStampResponse,
  sendStampResponseSchema,
} from "../schemas/stamp";

// 성공 후 무효화할 조회 쿼리(홈, 칭찬판)가 아직 없어 캐시는 건드리지 않는다.
// 중복 전송 방지는 호출하는 화면이 isPending으로 버튼을 막는 것으로 한다(Plan).
export const useSendStampMutation = () =>
  useMutation<SendStampResponse, Error, SendStampRequest>({
    mutationKey: stampQueryKeys.send(),
    mutationFn: async (request) =>
      sendStampResponseSchema.parse(
        await post<unknown>(STAMP_ENDPOINTS.send, request),
      ),
  });
