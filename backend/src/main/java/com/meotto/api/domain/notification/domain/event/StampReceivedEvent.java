package com.meotto.api.domain.notification.domain.event;

public record StampReceivedEvent(Long receiverId, String senderDisplayName, Long stampId) {
}
