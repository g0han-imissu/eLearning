import { useEffect, useRef, useState } from 'react';
import * as pdfjs from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { renderAsync as renderDocx } from 'docx-preview';
import { getClassDocumentPreview } from '../../api/student.api';

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function PdfPreview({ classId, contentId, onReady }) {
  const containerRef = useRef(null);
  const [pdf, setPdf] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);
  const [error, setError] = useState('');
  const onReadyRef = useRef(onReady);
  useEffect(() => { onReadyRef.current = onReady; }, [onReady]);

  useEffect(() => {
    let cancelled = false;
    let task;
    getClassDocumentPreview(classId, contentId).then(({ data }) => {
      if (cancelled) return null;
      task = pdfjs.getDocument({ data: new Uint8Array(data) });
      return task.promise;
    }).then((document) => {
      if (!cancelled && document) {
        setPdf(document);
        setPageCount(document.numPages);
      }
    }).catch(() => {
      if (!cancelled) setError('Không tải được PDF. Hãy kiểm tra quyền truy cập file hoặc tải tài liệu về máy.');
    });
    return () => {
      cancelled = true;
      task?.destroy();
    };
  }, [classId, contentId]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(([entry]) => setContainerWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!pdf || !containerWidth) return undefined;
    let cancelled = false;
    const renderTasks = [];
    const renderPages = async () => {
      for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);
        if (cancelled) return;
        const canvas = containerRef.current?.querySelector(`[data-page="${pageNumber}"]`);
        if (!canvas) continue;
        const baseViewport = page.getViewport({ scale: 1 });
        const scale = Math.min((containerWidth - 32) / baseViewport.width, 1.5);
        const viewport = page.getViewport({ scale: Math.max(scale, 0.5) });
        const outputScale = window.devicePixelRatio || 1;
        canvas.width = Math.ceil(viewport.width * outputScale);
        canvas.height = Math.ceil(viewport.height * outputScale);
        canvas.style.width = `${Math.ceil(viewport.width)}px`;
        canvas.style.height = `${Math.ceil(viewport.height)}px`;
        const context = canvas.getContext('2d');
        const task = page.render({
          canvas,
          canvasContext: context,
          viewport,
          transform: outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : null,
        });
        renderTasks.push(task);
        await task.promise;
      }
      if (!cancelled) onReadyRef.current?.();
    };
    renderPages().catch(() => {
      if (!cancelled) setError('Không thể hiển thị một số trang PDF. Hãy thử tải file về máy.');
    });
    return () => {
      cancelled = true;
      renderTasks.forEach((task) => task.cancel());
    };
  }, [pdf, pageCount, containerWidth]);

  return (
    <div ref={containerRef} className="max-h-[70vh] overflow-auto rounded-xl bg-slate-800/70 p-4">
      {error ? <p role="alert" className="py-12 text-center text-sm text-amber-300">{error}</p> : null}
      {Array.from({ length: pageCount }, (_, index) => (
        <canvas key={index + 1} data-page={index + 1} className="mx-auto mb-4 max-w-full bg-white shadow-lg last:mb-0" />
      ))}
      {!pdf && !error ? <p className="py-12 text-center text-sm text-slate-400">Đang tải PDF...</p> : null}
    </div>
  );
}

function DocxPreview({ classId, contentId, onReady }) {
  const containerRef = useRef(null);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const onReadyRef = useRef(onReady);
  useEffect(() => { onReadyRef.current = onReady; }, [onReady]);

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      try {
        const { data } = await getClassDocumentPreview(classId, contentId);
        if (cancelled || !containerRef.current) return;
        await renderDocx(new Uint8Array(data), containerRef.current, containerRef.current, {
          className: 'docx-preview',
          inWrapper: true,
          breakPages: true,
        });
        if (!cancelled) {
          setLoaded(true);
          onReadyRef.current?.();
        }
      } catch {
        if (!cancelled) setError('Không đọc được tài liệu Word. Hãy tải file về máy để mở.');
      }
    };
    render();
    return () => { cancelled = true; };
  }, [classId, contentId]);

  return (
    <div className="max-h-[70vh] overflow-auto rounded-xl bg-slate-700/50 p-4">
      {error ? <p role="alert" className="py-12 text-center text-sm text-amber-300">{error}</p> : null}
      <div ref={containerRef} className="mx-auto max-w-full overflow-x-auto" />
      {!error && !loaded ? <p className="py-12 text-center text-sm text-slate-400">Đang tải tài liệu Word...</p> : null}
    </div>
  );
}

function LegacyWordPreview({ url, onReady }) {
  const isLocalHost = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
  if (isLocalHost && !/^https:\/\//i.test(url)) {
    return <p className="py-12 text-center text-sm text-slate-400">File Word .doc cũ cần một đường dẫn công khai để xem trước. Bạn vẫn có thể tải file về máy.</p>;
  }
  const publicUrl = new URL(url, window.location.origin).href;
  const viewerUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(publicUrl)}`;
  return <iframe src={viewerUrl} onLoad={onReady} className="h-[70vh] w-full rounded-xl bg-white" title="Bản xem trước Word" />;
}

export default function DocumentPreview({ classId, contentId, url, fileType, onReady }) {
  const isPdf = fileType?.toLowerCase().includes('pdf') || /\.pdf(?:\?|$)/i.test(url || '');
  const isDocx = fileType?.toLowerCase().includes('wordprocessingml') || /\.docx(?:\?|$)/i.test(url || '');
  const isLegacyWord = fileType?.toLowerCase().includes('msword') || /\.doc(?:\?|$)/i.test(url || '');
  if (!url) return <p className="py-12 text-center text-sm text-amber-300">Tài liệu chưa có đường dẫn file.</p>;
  if (isPdf) return <PdfPreview classId={classId} contentId={contentId} onReady={onReady} />;
  if (isDocx) return <DocxPreview classId={classId} contentId={contentId} onReady={onReady} />;
  if (isLegacyWord) return <LegacyWordPreview url={url} onReady={onReady} />;
  return <p className="py-12 text-center text-sm text-slate-400">Định dạng này chưa hỗ trợ xem trước. Hãy tải file về máy để mở.</p>;
}
