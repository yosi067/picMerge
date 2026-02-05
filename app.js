// 圖片合併工具 - 主程式

class PicMaker {
    constructor() {
        this.images = [];
        this.layout = 'horizontal';
        this.gap = 10;
        this.bgColor = '#ffffff';
        this.resizeMode = true;
        this.targetSize = 300;
        this.outputFormat = 'png';
        this.quality = 0.9;
        this.gridCols = 2;

        this.initElements();
        this.bindEvents();
    }

    initElements() {
        // 上傳相關
        this.uploadArea = document.getElementById('upload-area');
        this.fileInput = document.getElementById('file-input');
        this.imageList = document.getElementById('image-list');

        // 控制項
        this.layoutBtns = document.querySelectorAll('.layout-btn');
        this.gapInput = document.getElementById('gap');
        this.gapValue = document.getElementById('gap-value');
        this.bgColorInput = document.getElementById('bg-color');
        this.resizeModeInput = document.getElementById('resize-mode');
        this.targetSizeInput = document.getElementById('target-size');
        this.sizeGroup = document.getElementById('size-group');
        this.outputFormatInput = document.getElementById('output-format');
        this.qualityInput = document.getElementById('quality');
        this.qualityValue = document.getElementById('quality-value');
        this.qualityGroup = document.getElementById('quality-group');
        this.gridColsInput = document.getElementById('grid-cols');
        this.gridColsGroup = document.getElementById('grid-cols-group');

        // 按鈕
        this.clearBtn = document.getElementById('clear-btn');
        this.mergeBtn = document.getElementById('merge-btn');
        this.downloadBtn = document.getElementById('download-btn');

        // 預覽
        this.previewCanvas = document.getElementById('preview-canvas');
        this.previewHint = document.getElementById('preview-hint');
        this.downloadSection = document.getElementById('download-section');
        this.fileInfo = document.getElementById('file-info');

        this.ctx = this.previewCanvas.getContext('2d');
    }

    bindEvents() {
        // 上傳事件
        this.uploadArea.addEventListener('click', () => this.fileInput.click());
        this.fileInput.addEventListener('change', (e) => this.handleFiles(e.target.files));

        // 拖放事件
        this.uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.uploadArea.classList.add('dragover');
        });
        this.uploadArea.addEventListener('dragleave', () => {
            this.uploadArea.classList.remove('dragover');
        });
        this.uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            this.uploadArea.classList.remove('dragover');
            this.handleFiles(e.dataTransfer.files);
        });

        // 控制項事件
        this.layoutBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.layoutBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.layout = btn.dataset.layout;
                this.gridColsGroup.style.display = this.layout === 'grid' ? 'block' : 'none';
                this.updatePreview();
            });
        });

        this.gapInput.addEventListener('input', () => {
            this.gap = parseInt(this.gapInput.value);
            this.gapValue.textContent = this.gap;
            this.updatePreview();
        });

        this.bgColorInput.addEventListener('input', () => {
            this.bgColor = this.bgColorInput.value;
            this.updatePreview();
        });

        this.resizeModeInput.addEventListener('change', () => {
            this.resizeMode = this.resizeModeInput.checked;
            this.sizeGroup.style.display = this.resizeMode ? 'block' : 'none';
            this.updatePreview();
        });

        this.targetSizeInput.addEventListener('input', () => {
            this.targetSize = parseInt(this.targetSizeInput.value);
            this.updatePreview();
        });

        this.outputFormatInput.addEventListener('change', () => {
            this.outputFormat = this.outputFormatInput.value;
            this.qualityGroup.style.display = 
                this.outputFormat !== 'png' ? 'block' : 'none';
            this.updateFileInfo();
        });

        this.qualityInput.addEventListener('input', () => {
            this.quality = parseFloat(this.qualityInput.value);
            this.qualityValue.textContent = Math.round(this.quality * 100) + '%';
            this.updateFileInfo();
        });

        this.gridColsInput.addEventListener('input', () => {
            this.gridCols = parseInt(this.gridColsInput.value);
            this.updatePreview();
        });

        // 按鈕事件
        this.clearBtn.addEventListener('click', () => this.clearAll());
        this.mergeBtn.addEventListener('click', () => this.updatePreview());
        this.downloadBtn.addEventListener('click', () => this.download());
    }

    async handleFiles(files) {
        const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
        
        for (const file of imageFiles) {
            try {
                const img = await this.loadImage(file);
                this.images.push({
                    id: Date.now() + Math.random(),
                    file: file,
                    img: img,
                    name: file.name,
                    width: img.naturalWidth,
                    height: img.naturalHeight
                });
            } catch (err) {
                console.error('載入圖片失敗:', file.name, err);
            }
        }

        this.renderImageList();
        this.updateButtons();
        this.updatePreview();
    }

    loadImage(file) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = URL.createObjectURL(file);
        });
    }

    renderImageList() {
        if (this.images.length === 0) {
            this.imageList.innerHTML = '<p class="empty-hint">尚未上傳圖片</p>';
            return;
        }

        this.imageList.innerHTML = this.images.map((item, index) => `
            <div class="image-item" draggable="true" data-id="${item.id}">
                <span class="drag-handle">⋮⋮</span>
                <img src="${item.img.src}" alt="${item.name}">
                <div class="image-info">
                    <div class="image-name">${item.name}</div>
                    <div class="image-size">${item.width} × ${item.height} px</div>
                </div>
                <button class="image-remove" data-id="${item.id}">×</button>
            </div>
        `).join('');

        // 綁定刪除事件
        this.imageList.querySelectorAll('.image-remove').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.removeImage(btn.dataset.id);
            });
        });

        // 綁定拖曳排序
        this.initDragSort();
    }

    initDragSort() {
        const items = this.imageList.querySelectorAll('.image-item');
        let draggedItem = null;

        items.forEach(item => {
            item.addEventListener('dragstart', (e) => {
                draggedItem = item;
                setTimeout(() => item.classList.add('dragging'), 0);
            });

            item.addEventListener('dragend', () => {
                item.classList.remove('dragging');
                draggedItem = null;
            });

            item.addEventListener('dragover', (e) => {
                e.preventDefault();
                if (draggedItem && draggedItem !== item) {
                    const rect = item.getBoundingClientRect();
                    const midY = rect.top + rect.height / 2;
                    if (e.clientY < midY) {
                        item.parentNode.insertBefore(draggedItem, item);
                    } else {
                        item.parentNode.insertBefore(draggedItem, item.nextSibling);
                    }
                    this.reorderImages();
                }
            });
        });
    }

    reorderImages() {
        const items = this.imageList.querySelectorAll('.image-item');
        const newOrder = Array.from(items).map(item => item.dataset.id);
        this.images.sort((a, b) => {
            return newOrder.indexOf(String(a.id)) - newOrder.indexOf(String(b.id));
        });
        this.updatePreview();
    }

    removeImage(id) {
        this.images = this.images.filter(img => String(img.id) !== String(id));
        this.renderImageList();
        this.updateButtons();
        this.updatePreview();
    }

    clearAll() {
        this.images = [];
        this.renderImageList();
        this.updateButtons();
        this.previewCanvas.style.display = 'none';
        this.previewHint.style.display = 'block';
        this.downloadSection.style.display = 'none';
    }

    updateButtons() {
        const hasImages = this.images.length > 0;
        this.clearBtn.disabled = !hasImages;
        this.mergeBtn.disabled = !hasImages;
    }

    updatePreview() {
        if (this.images.length === 0) {
            this.previewCanvas.style.display = 'none';
            this.previewHint.style.display = 'block';
            this.downloadSection.style.display = 'none';
            return;
        }

        // 計算每張圖片的繪製尺寸
        const drawImages = this.images.map(item => {
            let width = item.width;
            let height = item.height;

            if (this.resizeMode) {
                const ratio = Math.min(
                    this.targetSize / width,
                    this.targetSize / height
                );
                width = Math.round(width * ratio);
                height = Math.round(height * ratio);
            }

            return { ...item, drawWidth: width, drawHeight: height };
        });

        // 計算畫布尺寸
        let canvasWidth, canvasHeight;
        const positions = [];

        if (this.layout === 'horizontal') {
            canvasWidth = drawImages.reduce((sum, img) => sum + img.drawWidth, 0) + 
                          this.gap * (drawImages.length - 1);
            canvasHeight = Math.max(...drawImages.map(img => img.drawHeight));

            let x = 0;
            drawImages.forEach(img => {
                positions.push({ x, y: (canvasHeight - img.drawHeight) / 2 });
                x += img.drawWidth + this.gap;
            });

        } else if (this.layout === 'vertical') {
            canvasWidth = Math.max(...drawImages.map(img => img.drawWidth));
            canvasHeight = drawImages.reduce((sum, img) => sum + img.drawHeight, 0) + 
                           this.gap * (drawImages.length - 1);

            let y = 0;
            drawImages.forEach(img => {
                positions.push({ x: (canvasWidth - img.drawWidth) / 2, y });
                y += img.drawHeight + this.gap;
            });

        } else if (this.layout === 'grid') {
            const cols = this.gridCols;
            const rows = Math.ceil(drawImages.length / cols);

            const maxWidthPerCol = [];
            const maxHeightPerRow = [];

            for (let i = 0; i < drawImages.length; i++) {
                const col = i % cols;
                const row = Math.floor(i / cols);
                const img = drawImages[i];

                if (!maxWidthPerCol[col] || img.drawWidth > maxWidthPerCol[col]) {
                    maxWidthPerCol[col] = img.drawWidth;
                }
                if (!maxHeightPerRow[row] || img.drawHeight > maxHeightPerRow[row]) {
                    maxHeightPerRow[row] = img.drawHeight;
                }
            }

            canvasWidth = maxWidthPerCol.reduce((a, b) => a + b, 0) + this.gap * (cols - 1);
            canvasHeight = maxHeightPerRow.reduce((a, b) => a + b, 0) + this.gap * (rows - 1);

            for (let i = 0; i < drawImages.length; i++) {
                const col = i % cols;
                const row = Math.floor(i / cols);
                const img = drawImages[i];

                let x = 0;
                for (let c = 0; c < col; c++) {
                    x += maxWidthPerCol[c] + this.gap;
                }
                x += (maxWidthPerCol[col] - img.drawWidth) / 2;

                let y = 0;
                for (let r = 0; r < row; r++) {
                    y += maxHeightPerRow[r] + this.gap;
                }
                y += (maxHeightPerRow[row] - img.drawHeight) / 2;

                positions.push({ x, y });
            }
        }

        // 繪製畫布
        this.previewCanvas.width = canvasWidth;
        this.previewCanvas.height = canvasHeight;

        // 背景
        this.ctx.fillStyle = this.bgColor;
        this.ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        // 繪製圖片
        drawImages.forEach((img, index) => {
            const pos = positions[index];
            this.ctx.drawImage(
                img.img,
                pos.x, pos.y,
                img.drawWidth, img.drawHeight
            );
        });

        this.previewCanvas.style.display = 'block';
        this.previewHint.style.display = 'none';
        this.downloadSection.style.display = 'block';
        this.updateFileInfo();
    }

    updateFileInfo() {
        const width = this.previewCanvas.width;
        const height = this.previewCanvas.height;
        const format = this.outputFormat.toUpperCase();
        this.fileInfo.textContent = `尺寸: ${width} × ${height} px | 格式: ${format}`;
    }

    download() {
        const mimeType = {
            'png': 'image/png',
            'jpeg': 'image/jpeg',
            'webp': 'image/webp'
        }[this.outputFormat];

        const quality = this.outputFormat === 'png' ? undefined : this.quality;
        const dataUrl = this.previewCanvas.toDataURL(mimeType, quality);

        const link = document.createElement('a');
        link.download = `merged_image_${Date.now()}.${this.outputFormat}`;
        link.href = dataUrl;
        link.click();
    }
}

// 啟動應用
document.addEventListener('DOMContentLoaded', () => {
    window.picMaker = new PicMaker();
});
