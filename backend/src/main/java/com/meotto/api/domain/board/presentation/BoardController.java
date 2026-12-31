package com.meotto.api.domain.board.presentation;

import java.util.List;

import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.meotto.api.domain.board.application.service.BoardService;
import com.meotto.api.domain.board.domain.model.BoardStampDetail;
import com.meotto.api.domain.board.domain.model.BoardStampItem;
import com.meotto.api.domain.board.presentation.response.BoardStampDetailResponse;
import com.meotto.api.domain.board.presentation.response.BoardStampResponse;
import com.meotto.api.domain.board.presentation.response.FriendExchangeResponse;
import com.meotto.api.domain.board.presentation.response.TopKeywordResponse;
import com.meotto.api.global.common.response.PageResponse;

import io.swagger.v3.oas.annotations.Operation;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/boards/me")
@RequiredArgsConstructor
@Validated
public class BoardController {

	private final BoardService boardService;

	@Operation(summary = "칭찬판 상자 목록 조회")
	@GetMapping("/stamps")
	public PageResponse<BoardStampResponse> getMyStamps(
		@RequestParam(defaultValue = "0")
		int page,
		@RequestParam(defaultValue = "20")
		int size) {
		PageResponse<BoardStampItem> result = boardService.getMyStamps(page, size);
		return new PageResponse<>(
			result.getContent().stream().map(BoardStampResponse::from).toList(),
			result.getTotalCount(),
			result.getPage(),
			result.getSize());
	}

	@Operation(summary = "많이 받은 칭찬 키워드 목록 조회")
	@GetMapping("/top-keywords")
	public List<TopKeywordResponse> getTopKeywords(
		@RequestParam(defaultValue = "5")
		int limit) {
		return boardService.getTopKeywords(limit).stream().map(TopKeywordResponse::from).toList();
	}

	@Operation(summary = "도장 상세 조회")
	@GetMapping("/stamps/{stampId}")
	public BoardStampDetailResponse getStampDetail(
		@PathVariable
		Long stampId) {
		BoardStampDetail result = boardService.getStampDetail(stampId);
		return BoardStampDetailResponse.from(result);
	}

	@Operation(summary = "친구별 주고받은 토마토 개수 조회")
	@GetMapping("/friends")
	public List<FriendExchangeResponse> getMyFriendExchanges() {
		return boardService.getMyFriendExchanges().stream().map(FriendExchangeResponse::from).toList();
	}
}
