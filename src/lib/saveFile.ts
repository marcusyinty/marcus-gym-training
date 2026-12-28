// A normal browser download: Downloads on Android, Files > Downloads on iPhone
export const saveFile = (fileName: string, content: Blob) => {
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Some phones start the download a moment later, so the file's address is freed only after a while
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};
