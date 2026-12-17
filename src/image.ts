// 휴대폰 사진은 용량이 커서, 긴 변을 1568px 이하 JPEG로 줄여서 보냅니다.
// (AI가 읽기에 충분하고, 전송이 빠르고, 비용도 줄어요.)
export async function resizeImage(
  file: File,
  maxSide = 1568,
  quality = 0.85,
): Promise<{ base64: string; dataUrl: string }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas not supported");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  return { dataUrl, base64: dataUrl.split(",")[1] };
}

// "마신 술" 기록용 작은 사진 (저장 공간 절약)
export async function makeThumbnail(file: File): Promise<string> {
  return (await resizeImage(file, 480, 0.7)).dataUrl;
}

// 이미 있는 data URL(판별에 쓴 사진)을 작은 사진으로 줄이기
export async function thumbnailFromDataUrl(dataUrl: string): Promise<string> {
  const blob = await (await fetch(dataUrl)).blob();
  return makeThumbnail(new File([blob], "photo.jpg", { type: blob.type }));
}
