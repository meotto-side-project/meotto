// 웹뷰에서는 다운로드가 막힐 수 있어 실패를 호출한 쪽에 알린다.
export const saveImage = async (
  src: string,
  filename: string,
): Promise<boolean> => {
  try {
    const response = await fetch(src);
    if (!response.ok) return false;
    const objectUrl = URL.createObjectURL(await response.blob());
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
    return true;
  } catch {
    return false;
  }
};
