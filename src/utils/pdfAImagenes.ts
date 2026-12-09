    import type jsPDF from "jspdf";

    export async function pdfAImagenes(doc: jsPDF, escala = 2): Promise<Blob[]> {
    const pdfjs = await import("pdfjs-dist");
    const { default: workerUrl } = await import(
        "pdfjs-dist/build/pdf.worker.min.mjs?url"
    );
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

    const data = new Uint8Array(doc.output("arraybuffer"));
    const pdf = await pdfjs.getDocument({ data }).promise;
    const blobs: Blob[] = [];

    for (let n = 1; n <= pdf.numPages; n++) {
        const page = await pdf.getPage(n);
        const viewport = page.getViewport({ scale: escala });

        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({
        canvasContext: canvas.getContext("2d")!,
        canvas,
        viewport,
        }).promise;

        const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error("toBlob falló"))),
            "image/png",
        ),
        );
        blobs.push(blob);
    }
    return blobs;
    }