let uploadedImages = [];

const imageInput = document.getElementById('imageInput');
const imagePreviewContainer = document.getElementById('imagePreviewContainer');
const actionButtons = document.getElementById('actionButtons');

imageInput.addEventListener('change', handleImageUpload);

// Handle paste events anywhere on the page
document.addEventListener('paste', handlePaste);

// Visual feedback for paste area
const pasteArea = document.getElementById('pasteArea');
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
        pasteArea.style.borderColor = '#38ef7d';
        pasteArea.style.background = '#e8fff5';
    }
});

document.addEventListener('keyup', (e) => {
    if (e.key === 'Control' || e.key === 'Meta' || e.key === 'v') {
        setTimeout(() => {
            pasteArea.style.borderColor = '';
            pasteArea.style.background = '';
        }, 300);
    }
});

function handlePaste(event) {
    const items = event.clipboardData?.items;
    if (!items) return;
    
    let imageFound = false;
    
    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        
        if (item.type.startsWith('image/')) {
            imageFound = true;
            const file = item.getAsFile();
            
            if (file) {
                const reader = new FileReader();
                
                reader.onload = function(e) {
                    const timestamp = new Date().toISOString().slice(11, 19).replace(/:/g, '-');
                    uploadedImages.push({
                        id: Date.now() + Math.random(),
                        dataUrl: e.target.result,
                        name: `pasted-image-${timestamp}.png`
                    });
                    renderImages();
                };
                
                reader.readAsDataURL(file);
            }
        }
    }
    
    if (imageFound) {
        event.preventDefault();
        // Show visual feedback
        showNotification('Image pasted successfully!');
    }
}

function handleImageUpload(event) {
    const files = Array.from(event.target.files);
    
    files.forEach(file => {
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            
            reader.onload = function(e) {
                uploadedImages.push({
                    id: Date.now() + Math.random(),
                    dataUrl: e.target.result,
                    name: file.name
                });
                renderImages();
            };
            
            reader.readAsDataURL(file);
        }
    });
    
    // Reset input
    event.target.value = '';
}

function renderImages() {
    imagePreviewContainer.innerHTML = '';
    
    if (uploadedImages.length === 0) {
        actionButtons.style.display = 'none';
        return;
    }
    
    actionButtons.style.display = 'flex';
    
    uploadedImages.forEach((image, index) => {
        const imageCard = document.createElement('div');
        imageCard.className = 'image-card';
        
        imageCard.innerHTML = `
            <img src="${image.dataUrl}" alt="${image.name}">
            <button class="delete-btn" onclick="deleteImage(${index})" title="Delete image">×</button>
        `;
        
        imagePreviewContainer.appendChild(imageCard);
    });
}

function deleteImage(index) {
    uploadedImages.splice(index, 1);
    renderImages();
}

function clearAll() {
    if (confirm('Are you sure you want to clear all images?')) {
        uploadedImages = [];
        renderImages();
    }
}

async function generatePDF() {
    if (uploadedImages.length === 0) {
        alert('Please upload at least one image first.');
        return;
    }
    
    const generateBtn = document.querySelector('.generate-btn');
    const originalText = generateBtn.textContent;
    generateBtn.textContent = 'Generating...';
    generateBtn.disabled = true;
    
    try {
        // Get selected orientation
        const orientation = document.querySelector('input[name="orientation"]:checked').value;
        
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({
            orientation: orientation,
            unit: 'mm',
            format: 'a4'
        });
        
        for (let i = 0; i < uploadedImages.length; i++) {
            const image = uploadedImages[i];
            
            // Create a temporary image to get dimensions
            const img = new Image();
            img.src = image.dataUrl;
            
            await new Promise((resolve) => {
                img.onload = resolve;
            });
            
            // Calculate dimensions to fit the page
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const margin = 10;
            const maxWidth = pdfWidth - (margin * 2);
            const maxHeight = pdfHeight - (margin * 2);
            
            let imgWidth = img.width;
            let imgHeight = img.height;
            
            // Scale image to fit page while maintaining aspect ratio
            const ratio = Math.min(maxWidth / imgWidth, maxHeight / imgHeight);
            imgWidth = imgWidth * ratio;
            imgHeight = imgHeight * ratio;
            
            // Center the image
            const x = (pdfWidth - imgWidth) / 2;
            const y = (pdfHeight - imgHeight) / 2;
            
            // Add new page for each image after the first
            if (i > 0) {
                pdf.addPage();
            }
            
            pdf.addImage(image.dataUrl, 'JPEG', x, y, imgWidth, imgHeight);
        }
        
        // Open PDF in a new tab for preview
        const pdfBlob = pdf.output('blob');
        const pdfUrl = URL.createObjectURL(pdfBlob);
        window.open(pdfUrl, '_blank');
        
        generateBtn.textContent = '✓ PDF Preview Opened!';
        setTimeout(() => {
            generateBtn.textContent = originalText;
            generateBtn.disabled = false;
        }, 2000);
        
    } catch (error) {
        console.error('Error generating PDF:', error);
        alert('An error occurred while generating the PDF. Please try again.');
        generateBtn.textContent = originalText;
        generateBtn.disabled = false;
    }
}

function showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 2000);
}
