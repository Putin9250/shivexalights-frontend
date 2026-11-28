import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight, FiMinus, FiPlus, FiX } from "react-icons/fi";
import "./ProductPhotoViewer.scss";

const MAX_ZOOM = 3;

export default function ProductPhotoViewer({ images, initialIndex, title, fallback, onClose }) {
  const dialogRef = useRef(null);
  const viewportRef = useRef(null);
  const zoomAnchor = useRef({ x: 0.5, y: 0.5 });
  const drag = useRef(null);
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const { x, y } = zoomAnchor.current;
    viewport.scrollLeft = x * viewport.scrollWidth - viewport.clientWidth / 2;
    viewport.scrollTop = y * viewport.scrollHeight - viewport.clientHeight / 2;
  }, [zoom, index]);

  function changeZoom(value) {
    const viewport = viewportRef.current;
    const nextZoom = Math.max(1, Math.min(MAX_ZOOM, value));
    zoomAnchor.current = nextZoom === 1 ? { x: 0.5, y: 0.5 } : {
      x: (viewport.scrollLeft + viewport.clientWidth / 2) / viewport.scrollWidth,
      y: (viewport.scrollTop + viewport.clientHeight / 2) / viewport.scrollHeight,
    };
    setZoom(nextZoom);
  }

  function changePhoto(nextIndex) {
    zoomAnchor.current = { x: 0.5, y: 0.5 };
    setZoom(1);
    setIndex(nextIndex);
  }

  function startDrag(event) {
    if (zoom === 1 || event.pointerType !== "mouse" || event.button !== 0 ||
      !event.target.closest(".product-photo-stage")) return;

    const viewport = event.currentTarget;
    drag.current = {
      x: event.clientX + viewport.scrollLeft,
      y: event.clientY + viewport.scrollTop,
    };
    viewport.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    if (!drag.current) return;
    event.currentTarget.scrollLeft = drag.current.x - event.clientX;
    event.currentTarget.scrollTop = drag.current.y - event.clientY;
  }

  return (
    <dialog
      className="product-photo-dialog"
      ref={dialogRef}
      aria-labelledby="product-photo-title"
      onClose={onClose}
      onClick={(event) => {
        const dialog = event.currentTarget;
        if (event.target !== dialog) return;
        const { left, top, right, bottom } = dialog.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
          dialog.close();
        }
      }}
    >
      <div className="product-photo-viewer">
        <header className="product-photo-header">
          <h2 id="product-photo-title">{title}</h2>
          <button type="button" aria-label="Close photo viewer" onClick={() => dialogRef.current.close()}>
            <FiX aria-hidden="true" />
          </button>
        </header>

        <div
          className="product-photo-viewport"
          data-zoomed={zoom > 1}
          ref={viewportRef}
          role="region"
          aria-label="Product photo"
          tabIndex={0}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onLostPointerCapture={() => { drag.current = null; }}
        >
          <div className="product-photo-stage" style={{ "--photo-zoom": zoom }}>
            <img
              key={index}
              src={images[index]}
              alt={title + (images.length > 1 ? ", photo " + (index + 1) : "")}
              draggable={false}
              onError={(event) => {
                const image = event.currentTarget;
                if (image.getAttribute("src") !== fallback) image.src = fallback;
              }}
            />
          </div>
        </div>

        <footer className="product-photo-toolbar">
          {images.length > 1 && (
            <div className="product-photo-controls" role="group" aria-label="Choose photo">
              <button type="button" aria-label="Previous photo" disabled={index === 0} onClick={() => changePhoto(index - 1)}>
                <FiChevronLeft aria-hidden="true" />
              </button>
              <span aria-live="polite">{index + 1} / {images.length}</span>
              <button type="button" aria-label="Next photo" disabled={index === images.length - 1} onClick={() => changePhoto(index + 1)}>
                <FiChevronRight aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="product-photo-controls" role="group" aria-label="Photo zoom">
            <button type="button" aria-label="Zoom out" disabled={zoom === 1} onClick={() => changeZoom(zoom - 0.5)}>
              <FiMinus aria-hidden="true" />
            </button>
            <output aria-live="polite">{Math.round(zoom * 100)}%</output>
            <button type="button" aria-label="Zoom in" disabled={zoom === MAX_ZOOM} onClick={() => changeZoom(zoom + 0.5)}>
              <FiPlus aria-hidden="true" />
            </button>
            <button type="button" disabled={zoom === 1} onClick={() => changeZoom(1)}>Reset</button>
          </div>
        </footer>
      </div>
    </dialog>
  );
}
