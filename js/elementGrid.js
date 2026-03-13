// 元素格子管理器
class ElementGrid {
    constructor(game) {
        this.game = game;
        this.container = document.getElementById('element-grid');
        this.rows = [];
        this.maxRows = 3; // 固定 3 排
        this.cellsPerRow = 8;
        this.elements = []; // 存储所有元素
        this.totalCells = 0; // 当前总格子数
        
        // 特殊格子（5 个，在普通格子上方）
        this.specialCells = [];
        this.specialCellsContainer = null;
        
        // 拖拽状态
        this.draggedElement = null;
        this.draggedCell = null;
        this.dragStartPos = { x: 0, y: 0 };
        this.isDragging = false;
        this.dragPreview = null; // 拖拽预览元素
        this.isMovingToSpecial = false; // 是否正在移动到特殊格子
        
        // 初始化：创建第一行后逐个添加 8 个格子
        this.initializeGrid();
        
        // 绑定事件
        this.bindEvents();
    }
    
    // 初始化网格（固定 3 排×8 列）
    initializeGrid() {
        console.log('开始初始化元素格子...');
        console.log(`配置：maxRows=${this.maxRows}, cellsPerRow=${this.cellsPerRow}`);
            
        // 创建 3 行容器
        for (let i = 0; i < this.maxRows; i++) {
            const row = document.createElement('div');
            row.className = 'grid-row';
            this.container.appendChild(row);
            this.rows.push([]);
                
            console.log(`创建第 ${i + 1} 行`);
                
            // 每行添加 8 个格子
            for (let j = 0; j < this.cellsPerRow; j++) {
                const cell = document.createElement('div');
                cell.className = 'grid-cell empty';
                cell.dataset.row = i;
                cell.dataset.col = j;
                    
                row.appendChild(cell);
                this.rows[i].push(cell);
                this.totalCells++;
            }
        }
            
        console.log(`初始化完成：${this.maxRows}排 × ${this.cellsPerRow}列 = ${this.totalCells}个格子`);
        console.log('rows 数组长度:', this.rows.length);
        console.log('DOM 中的行数:', this.container.children.length);
    }
    
    // 初始化特殊格子（5 个）
    initializeSpecialCells() {
        console.log('开始初始化特殊格子...');
        
        // 创建特殊格子容器 - 插入到 container 内部的最前面
        const specialContainer = document.createElement('div');
        specialContainer.className = 'special-grid';
        this.container.insertBefore(specialContainer, this.container.firstChild);
        this.specialCellsContainer = specialContainer;
        
        // 创建 5 个特殊格子
        for (let i = 0; i < 5; i++) {
            const cell = document.createElement('div');
            cell.className = 'grid-cell empty special-cell';
            cell.dataset.specialIndex = i;
            specialContainer.appendChild(cell);
            this.specialCells.push(cell);
        }
        
        console.log(`特殊格子初始化完成：5 个格子`);
        console.log('特殊格子容器父节点:', this.specialCellsContainer.parentNode);
        console.log('container 子节点数量:', this.container.children.length);
    }
    
    // 添加一个新格子（已禁用，格子数量固定）
    addCell() {
        // 固定 3 排，不再增加格子
        console.log('格子数量已固定，无法添加更多格子');
        return;
    }
    bindEvents() {
        // 鼠标事件
        this.container.addEventListener('mousedown', (e) => this.onPointerDown(e));
        document.addEventListener('mousemove', (e) => this.onPointerMove(e));
        document.addEventListener('mouseup', (e) => this.onPointerUp(e));
        
        // 触摸事件
        this.container.addEventListener('touchstart', (e) => this.onPointerDown(e.touches[0]), { passive: false });
        document.addEventListener('touchmove', (e) => this.onPointerMove(e.touches[0]), { passive: false });
        document.addEventListener('touchend', (e) => this.onPointerUp(e.changedTouches[0]));
    }
    
    // 指针按下
    onPointerDown(e) {
        const cell = e.target.closest('.grid-cell');
        if (!cell) return;
        
        console.log('[onPointerDown] 点击格子:', cell.classList.contains('special-cell') ? '特殊格子' : '普通格子', '是否 empty:', cell.classList.contains('empty'));
        
        // 如果是空柱子，不处理
        if (cell.classList.contains('empty')) return;
        
        const element = this.getElementAtCell(cell);
        if (!element) {
            console.error('[onPointerDown] getElementAtCell 返回 null');
            return;
        }
        
        console.log('[onPointerDown] 开始拖动元素:', element.type, element.star, '星');
        this.draggedElement = element;
        this.draggedCell = cell;
        this.dragStartPos = { x: e.clientX, y: e.clientY };
        this.isDragging = false;
        
        e.preventDefault();
    }
    
    // 指针移动
    onPointerMove(e) {
        if (!this.draggedElement) return;
        
        const dx = e.clientX - this.dragStartPos.x;
        const dy = e.clientY - this.dragStartPos.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist > 10 && !this.isDragging) {
            this.isDragging = true;
            this.draggedCell.classList.add('dragging');
            
            // 创建拖拽预览
            this.createDragPreview(e.clientX, e.clientY);
        }
        
        if (this.isDragging) {
            // 更新拖拽预览位置
            this.updateDragPreview(e.clientX, e.clientY);
            
            // 检查合成目标
            this.checkMergeTarget(e);
            
            // 检查是否拖到战场
            this.checkBattlefieldDrop(e);
        }
        
        e.preventDefault();
    }
    
    // 指针释放
    onPointerUp(e) {
        if (!this.draggedElement) return;
        
        if (this.isDragging) {
            // 检查是否处于战斗阶段 - 只有暂停时才能移动
            if (this.game.isBattlePhase) {
                console.log('战斗中无法进行移动操作！');
                Utils.createParticle(
                    this.game.canvas.width / 2,
                    this.game.canvas.height - 100,
                    '战斗中无法移动！',
                    '#ff6b6b'
                );
                this.draggedCell.classList.remove('dragging');
                this.clearMergeTargets();
                this.removeDragPreview();
                this.draggedElement = null;
                this.draggedCell = null;
                this.isDragging = false;
                e.preventDefault();
                return;
            }
            
            // 检查是否在另一个格子上（包括特殊格子）
            const targetCell = this.getCellAtPosition(e.clientX, e.clientY);
            
            if (targetCell && targetCell !== this.draggedCell) {
                const targetElement = this.getElementAtCell(targetCell);
                
                // 检查是否是特殊格子
                const isSpecialCell = targetCell.classList.contains('special-cell');
                const isFromSpecial = this.draggedCell.classList.contains('special-cell');
                
                if (targetElement && this.draggedElement.canMergeWith(targetElement)) {
                    // 合成：新元素放在目标位置，消耗 2 金币
                    console.log('[onPointerUp] 检测到二合');
                    this.mergeElements(this.draggedCell, targetCell, true);
                } else if (!targetElement) {
                    // 移动到空格子
                    console.log('[onPointerUp] 目标格子为空，准备移动');
                    console.log(`[onPointerUp] 源格子：${isSpecialCell ? '特殊' : '普通'}, 目标格子：${isSpecialCell ? '特殊' : '普通'}`);
                    
                    if (isSpecialCell && !isFromSpecial) {
                        // 从普通格子移动到特殊格子，消耗 2 金币
                        console.log('[onPointerUp] 普通 -> 特殊，调用 moveToSpecial');
                        this.moveToSpecial(this.draggedCell, targetCell);
                    } else if (!isSpecialCell && isFromSpecial) {
                        // 从特殊格子移动到普通格子，免费
                        console.log('[onPointerUp] 特殊 -> 普通，调用 moveElement（免费）');
                        this.moveElement(this.draggedCell, targetCell);
                    } else if (isSpecialCell && isFromSpecial) {
                        // 特殊格子之间移动，免费
                        console.log('[onPointerUp] 特殊 -> 特殊，调用 moveElement（免费）');
                        this.moveElement(this.draggedCell, targetCell);
                    } else {
                        // 普通格子之间移动，免费
                        console.log('[onPointerUp] 普通 -> 普通，调用 moveElement（免费）');
                        this.moveElement(this.draggedCell, targetCell);
                    }
                }
            } else if (this.isOverBattlefield(e.clientY)) {
                // 拖到战场，使用元素
                this.useElementOnBattlefield(this.draggedElement, this.draggedCell);
            }
            
            // 清除拖拽标记
            this.draggedCell.classList.remove('dragging');
            this.clearMergeTargets();
            this.removeDragPreview();
        }
        
        this.draggedElement = null;
        this.draggedCell = null;
        this.isDragging = false;
        
        e.preventDefault();
    }
    
    // 检查合成目标
    checkMergeTarget(e) {
        this.clearMergeTargets();
        
        const targetCell = this.getCellAtPosition(e.clientX, e.clientY);
        if (!targetCell || targetCell === this.draggedCell) return;
        
        const targetElement = this.getElementAtCell(targetCell);
        if (targetElement && this.draggedElement.canMergeWith(targetElement)) {
            targetCell.classList.add('merge-target');
        }
    }
    
    // 清除合成目标标记
    clearMergeTargets() {
        document.querySelectorAll('.merge-target').forEach(cell => {
            cell.classList.remove('merge-target');
        });
    }
    
    // 清除合成目标标记
    clearMergeTargets() {
        document.querySelectorAll('.merge-target').forEach(cell => {
            cell.classList.remove('merge-target');
        });
    }
    
    // 创建拖拽预览
    createDragPreview(x, y) {
        this.dragPreview = document.createElement('div');
        this.dragPreview.className = 'drag-preview';
        this.dragPreview.style.position = 'fixed';
        this.dragPreview.style.pointerEvents = 'none';
        this.dragPreview.style.zIndex = '1000';
        this.dragPreview.style.transform = 'translate(-50%, -50%) scale(1.2)';
        this.dragPreview.style.transition = 'none';
        
        // 复制元素样式
        const elementDiv = document.createElement('div');
        elementDiv.className = `element ${this.draggedElement.type}`;
        elementDiv.textContent = this.draggedElement.getIcon();
        elementDiv.style.width = '50px';
        elementDiv.style.height = '50px';
        elementDiv.style.fontSize = '32px';
        elementDiv.style.display = 'flex';
        elementDiv.style.alignItems = 'center';
        elementDiv.style.justifyContent = 'center';
        elementDiv.style.borderRadius = '8px';
        elementDiv.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
        
        const starDiv = document.createElement('div');
        starDiv.className = 'element-star';
        starDiv.textContent = this.draggedElement.getStarDisplay();
        
        elementDiv.appendChild(starDiv);
        this.dragPreview.appendChild(elementDiv);
        document.body.appendChild(this.dragPreview);
        
        this.updateDragPreview(x, y);
    }
    
    // 更新拖拽预览位置
    updateDragPreview(x, y) {
        if (!this.dragPreview) return;
        this.dragPreview.style.left = x + 'px';
        this.dragPreview.style.top = y + 'px';
    }
    
    // 移除拖拽预览
    removeDragPreview() {
        if (this.dragPreview) {
            this.dragPreview.remove();
            this.dragPreview = null;
        }
    }
    
    // 检查是否在战场上方
    checkBattlefieldDrop(e) {
        // 这里可以添加视觉反馈
    }
    
    // 是否在战场上
    isOverBattlefield(y) {
        const gridRect = this.container.getBoundingClientRect();
        return y < gridRect.top;
    }
    
    // 获取位置处的格子
    getCellAtPosition(x, y) {
        const elements = document.elementsFromPoint(x, y);
        for (const el of elements) {
            if (el.classList.contains('grid-cell')) {
                return el;
            }
        }
        return null;
    }
    
    // 获取格子中的元素
    getElementAtCell(cell) {
        // 检查是否是特殊格子
        if (cell.classList.contains('special-cell')) {
            const specialIndex = parseInt(cell.dataset.specialIndex);
            const element = this.elements.find(e => 
                e.isSpecial && e.specialIndex === specialIndex
            );
            console.log(`[getElementAtCell] 特殊格子 [${specialIndex}], 找到元素:`, element ? `${element.type} ${element.star}星` : '无');
            return element;
        }
        
        // 普通格子
        const row = parseInt(cell.dataset.row);
        const col = parseInt(cell.dataset.col);
        
        const element = this.elements.find(e => 
            e.gridPos && !e.isSpecial && e.gridPos.row === row && e.gridPos.col === col
        );
        console.log(`[getElementAtCell] 普通格子 [row=${row}, col=${col}], 找到元素:`, element ? `${element.type} ${element.star}星` : '无');
        return element;
    }
    
    // 移动元素到空格子
    moveElement(fromCell, toCell) {
        const element = this.getElementAtCell(fromCell);
        if (!element) {
            console.error('[moveElement] 未找到源格子中的元素');
            return;
        }
        
        console.log(`[moveElement] 从 ${fromCell.classList.contains('special-cell') ? '特殊' : '普通'}格子 -> ${toCell.classList.contains('special-cell') ? '特殊' : '普通'}格子`);
        console.log(`[moveElement] 元素类型：${element.type}, 星级：${element.star}, isSpecial: ${element.isSpecial}`);
            
        // 检查目标是否是特殊格子
        if (toCell.classList.contains('special-cell')) {
            console.error('错误：不能使用 moveElement 移动到特殊格子');
            return;
        }
        
        // 更新元素位置
        const toRow = parseInt(toCell.dataset.row);
        const toCol = parseInt(toCell.dataset.col);
        element.gridPos = { row: toRow, col: toCol };
        element.isSpecial = false; // 清除特殊标记
        element.specialIndex = undefined; // 清除特殊索引
            
        console.log(`[moveElement] 新位置：row=${toRow}, col=${toCol}, isSpecial=${element.isSpecial}`);
            
        // 更新 UI
        this.renderCell(fromCell, null);
        this.renderCell(toCell, element);
        
        Utils.createParticle(
            this.game.canvas.width / 2,
            this.game.canvas.height - 100,
            `✨ 移动成功！`,
            '#4ecdc4'
        );
    }
        
    // 移动到特殊格子（消耗 2 金币）
    moveToSpecial(fromCell, toCell) {
        const game = this.game;
            
        // 检查是否处于战斗阶段 - 只有暂停时才能移动
        if (game.isBattlePhase) {
            console.log('战斗中无法进行移动操作！');
            Utils.createParticle(
                game.canvas.width / 2,
                game.canvas.height - 100,
                '战斗中无法移动！',
                '#ff6b6b'
            );
            return;
        }
            
        // 检查是否有足够的金币
        if (game.gold < game.moveToSpecialCost) {
            console.log(`金币不足，需要${game.moveToSpecialCost}金币`);
            Utils.createParticle(
                game.canvas.width / 2,
                game.canvas.height - 100,
                `金币不足！需要${game.moveToSpecialCost}金币`,
                '#ff6b6b'
            );
            return;
        }
            
        // 消耗金币
        game.gold -= game.moveToSpecialCost;
        game.updateResourceUI();
            
        const element = this.getElementAtCell(fromCell);
        if (!element) return;
        
        // 更新元素位置到特殊格子
        const specialIndex = parseInt(toCell.dataset.specialIndex);
        
        console.log(`[moveToSpecial] 准备移动到特殊格子 [${specialIndex}]`);
        console.log(`[moveToSpecial] 元素当前状态：`, element);
            
        element.gridPos = { special: true, index: specialIndex };
            
        // 标记为特殊元素（不从数组移除）
        element.isSpecial = true;
        element.specialIndex = specialIndex;
        
        console.log(`[moveToSpecial] 元素新状态：isSpecial=${element.isSpecial}, specialIndex=${element.specialIndex}`);
        console.log(`[moveToSpecial] this.elements 数组中的所有特殊元素:`, this.elements.filter(e => e.isSpecial));
            
        // 更新 UI
        this.renderCell(fromCell, null);
        this.renderCell(toCell, element);
            
        console.log(`消耗${game.moveToSpecialCost}金币，将元素移动到特殊格子`);
    }
    
    // 合成元素
    mergeElements(cell1, cell2, placeAtTarget = true) {
        const element1 = this.getElementAtCell(cell1);
        const element2 = this.getElementAtCell(cell2);
        
        if (!element1 || !element2) return;
        
        // 检查是否是特殊格子中的元素进行二合 - 禁止特殊格子二合
        const isSpecialMerge = cell1.classList.contains('special-cell') || cell2.classList.contains('special-cell');
        
        if (isSpecialMerge) {
            console.log('特殊格子不允许进行二合操作！');
            Utils.createParticle(
                this.game.canvas.width / 2,
                this.game.canvas.height - 100,
                '特殊格子不能二合！',
                '#ff6b6b'
            );
            return;
        }
        
        // 检查是否处于战斗阶段 - 只有暂停时才能二合
        if (this.game.isBattlePhase) {
            console.log('战斗中无法进行二合操作！');
            Utils.createParticle(
                this.game.canvas.width / 2,
                this.game.canvas.height - 100,
                '战斗中无法二合！',
                '#ff6b6b'
            );
            return;
        }
        
        // 普通格子二合需要消耗 2 金币
        const game = this.game;
        if (game.gold < game.mergeCost) {
            console.log(`金币不足，需要${game.mergeCost}金币`);
            Utils.createParticle(
                game.canvas.width / 2,
                game.canvas.height - 100,
                `金币不足！需要${game.mergeCost}金币`,
                '#ff6b6b'
            );
            return;
        }
        
        // 消耗金币
        game.gold -= game.mergeCost;
        game.updateResourceUI();
        console.log(`消耗${game.mergeCost}金币进行二合`);
        
        const merged = element1.merge(element2);
        if (!merged) return;
        
        // 移除旧元素
        this.removeElement(element1);
        this.removeElement(element2);
        
        // 清空两个格子
        this.renderCell(cell1, null);
        this.renderCell(cell2, null);
        
        // 检查是否是特殊格子中的元素
        const isSpecialCell = cell1.classList.contains('special-cell') || cell2.classList.contains('special-cell');
                
        if (isSpecialCell) {
            // 特殊格子中的元素：无论星级都召唤英雄
            console.log(`特殊格子召唤英雄！星级：${merged.star}`);
            this.game.summonHeroFromSpecial(merged);
        } else {
            // 普通格子中的元素：直接放置到目标位置（包括 4 星）
            const targetCell = placeAtTarget ? cell2 : cell1;
            const row = parseInt(targetCell.dataset.row);
            const col = parseInt(targetCell.dataset.col);
            merged.gridPos = { row, col };
            this.elements.push(merged);
                    
            // 更新 UI
            this.renderCell(targetCell, merged);
            
            console.log(`合成成功：${merged.type} ${merged.star}星`);
        }
    }
    
    // 在战场上使用元素
    useElementOnBattlefield(element, cell) {
        // 移除元素
        this.removeElement(element);
        this.renderCell(cell, null);
        
        // 触发游戏逻辑
        this.game.onElementUsed(element);
    }
    
    // 移除元素
    removeElement(element) {
        const index = this.elements.indexOf(element);
        if (index > -1) {
            this.elements.splice(index, 1);
        }
    }
    
    // 渲染格子
    renderCell(cell, element) {
        cell.innerHTML = '';
        
        console.log(`[renderCell] 渲染格子，元素:`, element ? `${element.type} ${element.star}星` : 'null');
        
        if (element) {
            cell.classList.remove('empty');
            
            const elementDiv = document.createElement('div');
            elementDiv.className = `element ${element.type}`;
            elementDiv.textContent = element.getIcon();
            
            const starDiv = document.createElement('div');
            starDiv.className = 'element-star';
            starDiv.textContent = element.getStarDisplay();
            
            elementDiv.appendChild(starDiv);
            cell.appendChild(elementDiv);
        } else {
            cell.classList.add('empty');
        }
    }
    
    // 添加随机元素（只生成1星）
    addRandomElement() {
        // 找到空格子
        const emptyCells = [];
        this.rows.forEach((row, rowIndex) => {
            row.forEach((cell, colIndex) => {
                if (cell.classList.contains('empty')) {
                    emptyCells.push({ cell, row: rowIndex, col: colIndex });
                }
            });
        });
        
        if (emptyCells.length === 0) {
            console.warn('没有空格子，无法生成新元素');
            return;
        }
        
        // 随机选择一个空格子
        const { cell, row, col } = Utils.randomChoice(emptyCells);
        
        // 创建随机元素（只生成1星）
        const types = [ElementType.WALL, ElementType.ARCHER, ElementType.MAGIC, ElementType.KNIGHT];
        const type = Utils.randomChoice(types);
        const star = 1; // 只生成1星元素
        
        const element = new Element(type, star);
        element.gridPos = { row, col };
        this.elements.push(element);
        
        // 渲染
        this.renderCell(cell, element);
    }
    
    
    // 获取空格子数量
    getEmptyCellCount() {
        let count = 0;
        this.rows.forEach(row => {
            row.forEach(cell => {
                if (cell.classList.contains('empty')) count++;
            });
        });
        return count;
    }
    
    // 获取一个空格子
    getEmptyCell() {
        const emptyCells = [];
        this.rows.forEach((row, rowIndex) => {
            row.forEach((cell, colIndex) => {
                if (cell.classList.contains('empty')) {
                    emptyCells.push({ cell, row: rowIndex, col: colIndex });
                }
            });
        });
        
        if (emptyCells.length === 0) {
            return null; // 没有空格子
        }
        
        // 返回第一个空格子
        return emptyCells[0];
    }
}
