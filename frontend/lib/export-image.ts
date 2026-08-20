import html2canvas from 'html2canvas';

/** Exporta um elemento do DOM como imagem PNG ou JPEG, ignorando nós marcados com a classe "no-export". */
export async function exportElementAsImage(el: HTMLElement, filename: string, format: 'png' | 'jpeg') {
  const canvas = await html2canvas(el, {
    backgroundColor: null,
    scale: 2,
    ignoreElements: (element) => element.classList.contains('no-export'),
  });
  const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
  const dataUrl = canvas.toDataURL(mime, format === 'jpeg' ? 0.92 : undefined);

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `${filename}.${format === 'jpeg' ? 'jpg' : 'png'}`;
  link.click();
}
