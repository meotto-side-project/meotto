package com.meotto.api.domain.home.presentation.request;

import java.util.List;

public record MarkLettersReadRequest(List<Long> ids) {
}
