class WebsiteCanvas {
  constructor() {
    this.isExtensionActive = false;
    this.isDrawingMode = true;
    this.isDrawing = false;
    this.canvas = null;
    this.ctx = null;
    this.previewCanvas = null;
    this.previewCtx = null;
    this.toolsPanel = null;
    this.currentTool = 'pen';
    this.currentColor = '#000000';
    this.brushSize = 3;
    this.eraserSize = 15;
    this.lastX = 0;
    this.lastY = 0;
    this.drawings = [];
    
    this.init();
  }

  init() {
    this.createCanvas();
    this.createPreviewCanvas();
    this.createToolsPanel();
    this.createInteractionBlocker();
    this.loadDrawings();
    this.setupEventListeners();
  }

  createCanvas() {
    const overlay = document.createElement('div');
    overlay.id = 'website-canvas-overlay';
    
    this.canvas = document.createElement('canvas');
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.ctx = this.canvas.getContext('2d');
    
    overlay.appendChild(this.canvas);
    document.body.appendChild(overlay);

    // Handle window resize
    window.addEventListener('resize', () => {
      const newWidth = window.innerWidth;
      const newHeight = window.innerHeight;
      
      // Save current canvas content
      const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
      
      // Resize canvas
      this.canvas.width = newWidth;
      this.canvas.height = newHeight;
      
      // Restore canvas content
      this.ctx.putImageData(imageData, 0, 0);
    });
  }

  createToolsPanel() {
    const panel = document.createElement('div');
    panel.id = 'canvas-tools-panel';
    panel.innerHTML = `
      <div class="mode-toggle">
        <div class="mode-buttons">
          <button class="mode-btn active" data-mode="drawing">描画</button>
          <button class="mode-btn" data-mode="interaction">画面操作</button>
        </div>
      </div>
      <div class="tool-group">
        <label>ツール</label>
        <div class="tool-buttons">
          <button class="tool-btn active" data-tool="pen" title="ペン">✏️</button>
          <button class="tool-btn" data-tool="line" title="直線">📏</button>
          <button class="tool-btn" data-tool="rectangle" title="四角形">⬜</button>
          <button class="tool-btn" data-tool="circle" title="円">⭕</button>
          <button class="tool-btn" data-tool="eraser" title="消しゴム">🧽</button>
        </div>
      </div>
      <div class="tool-group">
        <label>色</label>
        <input type="color" id="color-picker" value="#000000">
      </div>
      <div class="tool-group">
        <label>ペンサイズ</label>
        <input type="range" id="brush-size" min="1" max="20" value="3">
        <div class="size-display">3px</div>
      </div>
      <div class="tool-group">
        <label>消しゴムサイズ</label>
        <input type="range" id="eraser-size" min="5" max="80" value="15">
        <div class="eraser-size-display">15px</div>
      </div>
      <div class="tool-group">
        <button id="reset-canvas" class="reset-btn">描画をリセット</button>
      </div>
    `;
    
    document.body.appendChild(panel);
    this.toolsPanel = panel;
    
    // Mode toggle
    panel.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        panel.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.isDrawingMode = btn.dataset.mode === 'drawing';
        this.updateDrawingMode();
      });
    });
    
    // Tool selection
    panel.querySelectorAll('.tool-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        panel.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.currentTool = btn.dataset.tool;
      });
    });
    
    // Color picker
    const colorPicker = panel.querySelector('#color-picker');
    colorPicker.addEventListener('change', (e) => {
      this.currentColor = e.target.value;
    });
    
    // Brush size
    const brushSize = panel.querySelector('#brush-size');
    const sizeDisplay = panel.querySelector('.size-display');
    brushSize.addEventListener('input', (e) => {
      this.brushSize = parseInt(e.target.value);
      sizeDisplay.textContent = `${this.brushSize}px`;
    });
    
    // Eraser size
    const eraserSize = panel.querySelector('#eraser-size');
    const eraserSizeDisplay = panel.querySelector('.eraser-size-display');
    eraserSize.addEventListener('input', (e) => {
      this.eraserSize = parseInt(e.target.value);
      eraserSizeDisplay.textContent = `${this.eraserSize}px`;
    });
    
    // Reset canvas button
    const resetButton = panel.querySelector('#reset-canvas');
    resetButton.addEventListener('click', () => {
      this.clearCanvas();
    });
  }

  createInteractionBlocker() {
    const blocker = document.createElement('div');
    blocker.id = 'site-interaction-blocker';
    document.body.appendChild(blocker);
  }

  setupEventListeners() {
    // Canvas drawing events
    this.canvas.addEventListener('mousedown', this.startDrawing.bind(this));
    this.canvas.addEventListener('mousemove', this.draw.bind(this));
    this.canvas.addEventListener('mouseup', this.stopDrawing.bind(this));
    this.canvas.addEventListener('mouseout', this.stopDrawing.bind(this));

    // Touch events for mobile
    this.canvas.addEventListener('touchstart', this.handleTouch.bind(this));
    this.canvas.addEventListener('touchmove', this.handleTouch.bind(this));
    this.canvas.addEventListener('touchend', this.stopDrawing.bind(this));
    
    // Eraser preview on hover
    this.canvas.addEventListener('mousemove', this.showEraserPreview.bind(this));
    this.canvas.addEventListener('mouseleave', this.hideEraserPreview.bind(this));
  }

  handleTouch(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent(e.type === 'touchstart' ? 'mousedown' : 
                                     e.type === 'touchmove' ? 'mousemove' : 'mouseup', {
      clientX: touch.clientX,
      clientY: touch.clientY
    });
    this.canvas.dispatchEvent(mouseEvent);
  }

  startDrawing(e) {
    if (!this.isExtensionActive || !this.isDrawingMode) return;
    
    this.isDrawing = true;
    const rect = this.canvas.getBoundingClientRect();
    this.lastX = e.clientX - rect.left;
    this.lastY = e.clientY - rect.top;
    
    if (this.currentTool === 'pen') {
      this.ctx.beginPath();
      this.ctx.moveTo(this.lastX, this.lastY);
    } else if (this.currentTool === 'eraser') {
      // 消しゴムの開始点を記録
      this.ctx.globalCompositeOperation = 'destination-out';
      this.ctx.beginPath();
      this.ctx.arc(this.lastX, this.lastY, this.eraserSize, 0, Math.PI * 2);
      this.ctx.fill();
    } else if (['line', 'rectangle', 'circle'].includes(this.currentTool)) {
      this.previewCtx.clearRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);
    }
  }

  draw(e) {
    if (!this.isDrawing || !this.isExtensionActive || !this.isDrawingMode) return;
    
    const rect = this.canvas.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;
    
    if (this.currentTool === 'pen') {
      this.ctx.lineWidth = this.brushSize;
      this.ctx.lineCap = 'round';
      this.ctx.lineJoin = 'round';
      this.ctx.globalCompositeOperation = 'source-over';
      this.ctx.strokeStyle = this.currentColor;
      this.ctx.lineTo(currentX, currentY);
      this.ctx.stroke();
      this.ctx.beginPath();
      this.ctx.moveTo(currentX, currentY);
    } else if (this.currentTool === 'eraser') {
      this.ctx.globalCompositeOperation = 'destination-out';
      this.ctx.lineWidth = this.eraserSize * 2;
      this.ctx.lineCap = 'round';
      this.ctx.lineJoin = 'round';
      this.ctx.beginPath();
      this.ctx.moveTo(this.lastX, this.lastY);
      this.ctx.lineTo(currentX, currentY);
      this.ctx.stroke();
      this.lastX = currentX;
      this.lastY = currentY;
      
      // Show eraser preview even while drawing
      this.previewCtx.clearRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);
      this.previewCtx.strokeStyle = '#ff0000';
      this.previewCtx.lineWidth = 2;
      this.previewCtx.globalAlpha = 0.5;
      this.previewCtx.beginPath();
      this.previewCtx.arc(currentX, currentY, this.eraserSize, 0, Math.PI * 2);
      this.previewCtx.stroke();
      this.previewCtx.globalAlpha = 1.0;
    } else if (['line', 'rectangle', 'circle'].includes(this.currentTool)) {
      this.updatePreview(currentX, currentY);
    }
  }

  stopDrawing(e) {
    if (!this.isDrawing) return;
    
    this.isDrawing = false;
    
    if (this.currentTool === 'line' || this.currentTool === 'rectangle' || this.currentTool === 'circle') {
      const rect = this.canvas.getBoundingClientRect();
      const currentX = e.clientX - rect.left;
      const currentY = e.clientY - rect.top;
      
      this.ctx.globalCompositeOperation = 'source-over';
      this.ctx.strokeStyle = this.currentColor;
      this.ctx.lineWidth = this.brushSize;
      this.ctx.lineCap = 'round';
      this.ctx.lineJoin = 'round';
      
      if (this.currentTool === 'line') {
        this.ctx.beginPath();
        this.ctx.moveTo(this.lastX, this.lastY);
        this.ctx.lineTo(currentX, currentY);
        this.ctx.stroke();
      } else if (this.currentTool === 'rectangle') {
        this.ctx.beginPath();
        this.ctx.rect(this.lastX, this.lastY, currentX - this.lastX, currentY - this.lastY);
        this.ctx.stroke();
      } else if (this.currentTool === 'circle') {
        const radius = Math.sqrt(Math.pow(currentX - this.lastX, 2) + Math.pow(currentY - this.lastY, 2));
        this.ctx.beginPath();
        this.ctx.arc(this.lastX, this.lastY, radius, 0, Math.PI * 2);
        this.ctx.stroke();
      }
      
      // Clear preview
      this.previewCtx.clearRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);
    }
    
    this.saveDrawings();
  }

  toggleExtension() {
    this.isExtensionActive = !this.isExtensionActive;
    
    const overlay = document.getElementById('website-canvas-overlay');
    const blocker = document.getElementById('site-interaction-blocker');
    const previewOverlay = document.getElementById('canvas-preview-overlay');
    
    if (this.isExtensionActive) {
      overlay.classList.add('drawing-mode');
      this.toolsPanel.classList.add('active');
      previewOverlay.style.display = 'block';
      this.updateDrawingMode();
    } else {
      overlay.classList.remove('drawing-mode');
      blocker.classList.remove('active');
      this.toolsPanel.classList.remove('active');
      previewOverlay.style.display = 'none';
      // Clear all drawings when extension is stopped
      this.clearCanvas();
    }
    
    return { isExtensionActive: this.isExtensionActive };
  }

  clearCanvas() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.saveDrawings();
  }

  saveDrawings() {
    const dataURL = this.canvas.toDataURL();
    const url = window.location.href;
    
    chrome.storage.local.get(['canvasDrawings'], (result) => {
      const drawings = result.canvasDrawings || {};
      drawings[url] = dataURL;
      chrome.storage.local.set({ canvasDrawings: drawings });
    });
  }

  loadDrawings() {
    // リロード時は描画をリセット（ロードしない）
    this.clearStoredDrawings();
  }

  clearStoredDrawings() {
    const url = window.location.href;
    
    chrome.storage.local.get(['canvasDrawings'], (result) => {
      const drawings = result.canvasDrawings || {};
      delete drawings[url];
      chrome.storage.local.set({ canvasDrawings: drawings });
    });
  }

  getExtensionState() {
    return { isExtensionActive: this.isExtensionActive };
  }
  
  updateDrawingMode() {
    const blocker = document.getElementById('site-interaction-blocker');
    const overlay = document.getElementById('website-canvas-overlay');
    
    if (this.isExtensionActive && this.isDrawingMode) {
      blocker.classList.add('active');
      overlay.classList.add('drawing-mode');
    } else {
      blocker.classList.remove('active');
      overlay.classList.remove('drawing-mode');
    }
  }
  
  createPreviewCanvas() {
    const overlay = document.createElement('div');
    overlay.id = 'canvas-preview-overlay';
    overlay.style.display = 'none';
    
    this.previewCanvas = document.createElement('canvas');
    this.previewCanvas.width = window.innerWidth;
    this.previewCanvas.height = window.innerHeight;
    this.previewCtx = this.previewCanvas.getContext('2d');
    
    overlay.appendChild(this.previewCanvas);
    document.body.appendChild(overlay);

    // Handle window resize for preview canvas
    window.addEventListener('resize', () => {
      this.previewCanvas.width = window.innerWidth;
      this.previewCanvas.height = window.innerHeight;
    });
  }
  
  updatePreview(currentX, currentY) {
    // Clear previous preview
    this.previewCtx.clearRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);
    
    this.previewCtx.strokeStyle = this.currentColor;
    this.previewCtx.lineWidth = this.brushSize;
    this.previewCtx.lineCap = 'round';
    this.previewCtx.lineJoin = 'round';
    this.previewCtx.globalAlpha = 0.7;
    
    if (this.currentTool === 'line') {
      this.previewCtx.beginPath();
      this.previewCtx.moveTo(this.lastX, this.lastY);
      this.previewCtx.lineTo(currentX, currentY);
      this.previewCtx.stroke();
    } else if (this.currentTool === 'rectangle') {
      this.previewCtx.beginPath();
      this.previewCtx.rect(this.lastX, this.lastY, currentX - this.lastX, currentY - this.lastY);
      this.previewCtx.stroke();
    } else if (this.currentTool === 'circle') {
      const radius = Math.sqrt(Math.pow(currentX - this.lastX, 2) + Math.pow(currentY - this.lastY, 2));
      this.previewCtx.beginPath();
      this.previewCtx.arc(this.lastX, this.lastY, radius, 0, Math.PI * 2);
      this.previewCtx.stroke();
    }
    
    this.previewCtx.globalAlpha = 1.0;
  }
  
  showEraserPreview(e) {
    if (!this.isExtensionActive || !this.isDrawingMode || this.currentTool !== 'eraser') {
      return;
    }
    
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Clear previous preview
    this.previewCtx.clearRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);
    
    // Draw eraser preview circle
    this.previewCtx.strokeStyle = '#ff0000';
    this.previewCtx.lineWidth = 2;
    this.previewCtx.globalAlpha = 0.5;
    this.previewCtx.beginPath();
    this.previewCtx.arc(x, y, this.eraserSize, 0, Math.PI * 2);
    this.previewCtx.stroke();
    this.previewCtx.globalAlpha = 1.0;
  }
  
  hideEraserPreview() {
    if (this.currentTool === 'eraser' && !this.isDrawing) {
      this.previewCtx.clearRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);
    }
  }
}

// Initialize canvas when page loads
let websiteCanvas = new WebsiteCanvas();

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'toggleExtension':
      const result = websiteCanvas.toggleExtension();
      sendResponse(result);
      break;
    case 'clearCanvas':
      websiteCanvas.clearCanvas();
      sendResponse({ success: true });
      break;
    case 'getExtensionState':
      sendResponse(websiteCanvas.getExtensionState());
      break;
  }
  return true;
});