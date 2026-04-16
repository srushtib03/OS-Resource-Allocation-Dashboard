// js/memory.js

function initializeBlocks(sizes) {
    return sizes.map((size, index) => ({
        originalId: index + 1,
        originalSize: size,
        currentSize: size,
        allocations: [] 
    }));
}

function runFirstFit(blockSizes, processSizes) {
    let blocks = initializeBlocks(blockSizes);
    let results = [];

    processSizes.forEach((pSize, pIndex) => {
        let allocated = false;
        for (let i = 0; i < blocks.length; i++) {
            if (blocks[i].currentSize >= pSize) {
                blocks[i].currentSize -= pSize;
                blocks[i].allocations.push(`P${pIndex + 1}`);
                results.push({ pid: pIndex + 1, pSize: pSize, blockId: blocks[i].originalId, remaining: blocks[i].currentSize });
                allocated = true;
                break; 
            }
        }
        if (!allocated) results.push({ pid: pIndex + 1, pSize: pSize, blockId: 'Not Allocated', remaining: '-' });
    });
    return { results, blocks };
}

function runBestFit(blockSizes, processSizes) {
    let blocks = initializeBlocks(blockSizes);
    let results = [];

    processSizes.forEach((pSize, pIndex) => {
        let bestIdx = -1;
        let minDiff = Infinity;
        for (let i = 0; i < blocks.length; i++) {
            if (blocks[i].currentSize >= pSize) {
                let diff = blocks[i].currentSize - pSize;
                if (diff < minDiff) { minDiff = diff; bestIdx = i; }
            }
        }
        if (bestIdx !== -1) {
            blocks[bestIdx].currentSize -= pSize;
            blocks[bestIdx].allocations.push(`P${pIndex + 1}`);
            results.push({ pid: pIndex + 1, pSize: pSize, blockId: blocks[bestIdx].originalId, remaining: blocks[bestIdx].currentSize });
        } else {
            results.push({ pid: pIndex + 1, pSize: pSize, blockId: 'Not Allocated', remaining: '-' });
        }
    });
    return { results, blocks };
}

function runWorstFit(blockSizes, processSizes) {
    let blocks = initializeBlocks(blockSizes);
    let results = [];

    processSizes.forEach((pSize, pIndex) => {
        let worstIdx = -1;
        let maxDiff = -1;
        for (let i = 0; i < blocks.length; i++) {
            if (blocks[i].currentSize >= pSize) {
                let diff = blocks[i].currentSize - pSize;
                if (diff > maxDiff) { maxDiff = diff; worstIdx = i; }
            }
        }
        if (worstIdx !== -1) {
            blocks[worstIdx].currentSize -= pSize;
            blocks[worstIdx].allocations.push(`P${pIndex + 1}`);
            results.push({ pid: pIndex + 1, pSize: pSize, blockId: blocks[worstIdx].originalId, remaining: blocks[worstIdx].currentSize });
        } else {
            results.push({ pid: pIndex + 1, pSize: pSize, blockId: 'Not Allocated', remaining: '-' });
        }
    });
    return { results, blocks };
}

function runNextFit(blockSizes, processSizes) {
    let blocks = initializeBlocks(blockSizes);
    let results = [];
    let lastIndex = 0;

    processSizes.forEach((pSize, pIndex) => {
        let allocated = false;
        let startIdx = lastIndex;
        do {
            if (blocks[lastIndex].currentSize >= pSize) {
                blocks[lastIndex].currentSize -= pSize;
                blocks[lastIndex].allocations.push(`P${pIndex + 1}`);
                results.push({ pid: pIndex + 1, pSize: pSize, blockId: blocks[lastIndex].originalId, remaining: blocks[lastIndex].currentSize });
                allocated = true;
                break;
            }
            lastIndex = (lastIndex + 1) % blocks.length;
        } while (lastIndex !== startIdx);

        if (!allocated) results.push({ pid: pIndex + 1, pSize: pSize, blockId: 'Not Allocated', remaining: '-' });
    });
    return { results, blocks };
}