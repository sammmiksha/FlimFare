import { useEffect, useImperativeHandle, useRef } from 'react';
import * as fabric from 'fabric';
import { STRIP_W, STRIP_H } from './config';

// Interactive Fabric.js layer for one strip. The rendered strip (photos, frame,
// text) is the canvas background; decorations are draggable Fabric objects in
// strip design units (the viewport zoom maps them to screen pixels).

const DEFAULT_SIZE = 56;

const serialize = (canvas) =>
  canvas
    .getObjects()
    .filter((o) => o.decorType)
    .map((o) => ({
      type: o.decorType,
      x: o.left,
      y: o.top,
      size: o.getScaledWidth(),
      angle: o.angle || 0,
      flipX: !!o.flipX
    }));

const createDecorObject = (img, d) => {
  const obj = new fabric.FabricImage(img, {
    left: d.x,
    top: d.y,
    originX: 'center',
    originY: 'center',
    angle: d.angle || 0,
    flipX: !!d.flipX,
    cornerColor: '#ffcc00',
    cornerStrokeColor: '#7a0c16',
    borderColor: '#ffcc00',
    cornerSize: 12,
    transparentCorners: false,
    padding: 2
  });
  obj.decorType = d.type;
  obj.scale(d.size / img.width);
  // Uniform scaling only, so a single `size` describes the decoration.
  obj.setControlsVisibility({ mt: false, mb: false, ml: false, mr: false });
  return obj;
};

const StripEditor = ({ ref, index, background, scale, initialDecorations, decorImages, active, onActivate, onChange, onSelectionChange }) => {
  const elRef = useRef(null);
  const canvasRef = useRef(null);
  const callbacksRef = useRef({ onChange, onSelectionChange, onActivate });

  useEffect(() => {
    callbacksRef.current = { onChange, onSelectionChange, onActivate };
  });

  // Create the Fabric canvas once; initial decorations come from saved state.
  useEffect(() => {
    const canvas = new fabric.Canvas(elRef.current, {
      width: STRIP_W * scale,
      height: STRIP_H * scale,
      preserveObjectStacking: true,
      selection: false,
      allowTouchScrolling: true
    });
    canvas.setZoom(scale);
    canvasRef.current = canvas;

    initialDecorations.forEach((d) => {
      const img = decorImages.get(d.type);
      if (img) canvas.add(createDecorObject(img, d));
    });

    const emit = () => callbacksRef.current.onChange(index, serialize(canvas));
    const selection = () => callbacksRef.current.onSelectionChange(index, !!canvas.getActiveObject());
    canvas.on('object:modified', emit);
    canvas.on('object:added', emit);
    canvas.on('object:removed', emit);
    canvas.on('selection:created', selection);
    canvas.on('selection:updated', selection);
    canvas.on('selection:cleared', selection);
    canvas.on('mouse:down', () => callbacksRef.current.onActivate(index));
    canvas.requestRenderAll();

    return () => {
      canvasRef.current = null;
      canvas.dispose();
    };
    // Mount-only: later decoration changes flow out of Fabric, not in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setDimensions({ width: STRIP_W * scale, height: STRIP_H * scale });
    canvas.setZoom(scale);
    canvas.requestRenderAll();
  }, [scale]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !background) return;
    canvas.backgroundImage = new fabric.FabricImage(background, {
      left: 0,
      top: 0,
      originX: 'left',
      originY: 'top',
      scaleX: STRIP_W / background.width,
      scaleY: STRIP_H / background.height,
      selectable: false,
      evented: false
    });
    canvas.requestRenderAll();
  }, [background]);

  useImperativeHandle(ref, () => ({
    addDecoration(type) {
      const canvas = canvasRef.current;
      const img = decorImages.get(type);
      if (!canvas || !img) return;
      const count = canvas.getObjects().length;
      const obj = createDecorObject(img, {
        type,
        x: STRIP_W / 2 + ((count % 5) - 2) * 18,
        y: STRIP_H * 0.42 + ((count % 3) - 1) * 30,
        size: DEFAULT_SIZE,
        angle: ((count % 5) - 2) * 8
      });
      canvas.add(obj);
      canvas.setActiveObject(obj);
      canvas.requestRenderAll();
      callbacksRef.current.onSelectionChange(index, true);
    },
    removeSelected() {
      const canvas = canvasRef.current;
      const obj = canvas?.getActiveObject();
      if (!obj) return;
      canvas.remove(obj);
      canvas.discardActiveObject();
      canvas.requestRenderAll();
    },
    flipSelected() {
      const canvas = canvasRef.current;
      const obj = canvas?.getActiveObject();
      if (!obj) return;
      obj.set('flipX', !obj.flipX);
      canvas.requestRenderAll();
      callbacksRef.current.onChange(index, serialize(canvas));
    },
    clear() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.discardActiveObject();
      canvas.remove(...canvas.getObjects());
      canvas.requestRenderAll();
    },
    deselect() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.discardActiveObject();
      canvas.requestRenderAll();
    }
  }), [decorImages, index]);

  return (
    <div
      className={`mt-strip-editor ${active ? 'is-active' : ''}`}
      onPointerDown={() => onActivate(index)}
    >
      <div className="mt-strip-canvas">
        <canvas ref={elRef} />
      </div>
    </div>
  );
};

export default StripEditor;
