// createdAt은 오프셋 없는 LocalDateTime이라 날짜 부분만 잘라 시간대 변환을 피한다.
const formatLetterDate = (createdAt: string) =>
  createdAt.slice(0, 10).replaceAll("-", ". ");

export default formatLetterDate;
