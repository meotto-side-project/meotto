package com.meotto.api.domain.stamp.domain.model.enums;

import java.util.Arrays;
import java.util.List;

public enum StampKeyword {
	FRIENDLY("다정해요"),
	FUNNY("재미있어요"),
	TRUSTWORTHY("믿음직해요"),
	WARM("따뜻해요"),
	EMPATHETIC("공감을 잘해요"),
	SENSIBLE("센스있어요"),
	COOL("멋있어요"),
	CONSISTENT("꾸준해요"),
	THOUGHTFUL("생각이 깊어요"),
	CUTE("귀여워요");

	private final String label;

	StampKeyword(String label) {
		this.label = label;
	}

	public String getLabel() {
		return label;
	}

	public static boolean isValidLabel(String label) {
		return Arrays.stream(values()).anyMatch(keyword -> keyword.label.equals(label));
	}

	public static List<String> labels() {
		return Arrays.stream(values()).map(StampKeyword::getLabel).toList();
	}
}
