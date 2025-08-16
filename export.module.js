// export.module.js - independent export module (no globals)
(function(global){
  function createExportModule({ getBgCanvas, getOverlaySvg, getOriginalImage, getTheme, getOutlineColor }){
    let _clickHandler = null;
    
    function exportPNG(filename = 'export.png'){
      const bgCanvas = getBgCanvas(); // On-screen canvas for reference size
      const overlay = getOverlaySvg();
      const bgImg = getOriginalImage();
      const theme = getTheme();
      const outline = getOutlineColor();

      if (!bgImg) {
        alert('請先匯入底圖再匯出。');
        return;
      }

      // 1. Create a new high-resolution canvas
      const out = document.createElement('canvas');
      out.width = bgImg.naturalWidth;
      out.height = bgImg.naturalHeight;
      const octx = out.getContext('2d');
      
      // 2. Draw the high-resolution background image
      octx.drawImage(bgImg, 0, 0, out.width, out.height);

      // 3. Prepare the SVG overlay for rendering
      const ov = overlay.cloneNode(true);
      ov.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      ov.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
      
      // Set viewbox to match on-screen canvas to keep coordinates consistent
      ov.setAttribute('viewBox', `0 0 ${bgCanvas.width} ${bgCanvas.height}`);
      // Set width/height to the high resolution for rendering
      ov.setAttribute('width', String(out.width));
      ov.setAttribute('height', String(out.height));

      // 4. Inject all necessary styles directly into the SVG
      const isDark = theme === 'dark';
      const textColor = isDark ? '#ffffff' : '#202431';
      const strokeText = isDark ? '#1d2129' : '#f2f4f8';
      const accent = isDark ? '#6ea8fe' : '#2456d6';
      const muted = isDark ? '#cbd2df' : '#5d6472';
      const pinkStroke = '#ff4fa3';
      const pinkFill = 'rgba(255,79,163,.18)';
      const blueFill = 'rgba(102,163,255,0.12)';

      const style = document.createElementNS('http://www.w3.org/2000/svg','style');
      style.textContent = `
        text.dim{ font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
          font-size:12px; fill:${textColor}; paint-order:stroke; stroke:${strokeText}; stroke-width:3px; }
        .line-guide{ stroke:${accent}; stroke-width:2; stroke-dasharray:5 6; fill:none; }
        .handle{ fill:${accent}; stroke:${strokeText}; stroke-width:2; }
        .handle.center{ fill: ${muted}; }
        .handle.center[data-selected="true"]{ stroke-width:3; }
        .square{ fill: ${blueFill}; stroke: ${accent}; stroke-width:2; }
        .rect{ fill: ${blueFill}; stroke: ${accent}; stroke-width:2; }
        .square[data-selected="true"], .rect[data-selected="true"]{ stroke:${pinkStroke}; fill: ${pinkFill}; }
      `;
      ov.insertBefore(style, ov.firstChild);

      // 5. Convert SVG to an image and draw it on the high-res canvas
      const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(ov);
      const svgBlob = new Blob([xml], {type:'image/svg+xml;charset=utf-8'});
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();

      img.onload = () => {
        // The SVG image is now scaled to the high resolution, draw it on top
        octx.drawImage(img, 0, 0);
        
        // (Optional) border
        octx.save();
        octx.strokeStyle = outline;
        octx.lineWidth = 2; // Thicker border for high-res
        octx.strokeRect(1, 1, out.width-2, out.height-2);
        octx.restore();

        URL.revokeObjectURL(url);
        
        // 6. Trigger download
        const a = document.createElement('a');
        a.download = filename;
        a.href = out.toDataURL('image/png'); // PNG is lossless by default
        a.click();
      };
      img.onerror = (err) => {
        console.error("SVG to Image conversion failed.", err);
        alert('匯出失敗：瀏覽器無法轉換 SVG 圖層。');
        URL.revokeObjectURL(url);
      };
      img.src = url;
    }

    function bindUI({ exportBtn, filename = 'export.png' }) {
      if (exportBtn){
        _clickHandler = () => exportPNG(filename);
        exportBtn.addEventListener('click', _clickHandler);
      }
      return () => {
        if (exportBtn && _clickHandler){
          exportBtn.removeEventListener('click', _clickHandler);
          _clickHandler = null;
        }
      };
    }

    return { exportPNG, bindUI };
  }

  global.CreateExportModule = createExportModule;
})(window);
