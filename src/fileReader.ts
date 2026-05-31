export function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (!e.target) {
        reject(new Error("something unexpected happened"));
        return;
      }
      if (!(e.target.result instanceof ArrayBuffer)) {
        reject(new Error("failed to decode the file"));
        return;
      }
      resolve(e.target.result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}
