const video = document.getElementById('liveStream');
const photoCanvas = document.getElementById('photoCanvas');
const takePhotoButton = document.getElementById('takePhotoButton');
const capturedPhotosDiv = document.getElementById('capturedPhotos');
const frameButtons = document.querySelectorAll('.frame-btn');
const context = photoCanvas.getContext('2d');
const framePreview = document.getElementById('framePreview');
const cameraSelect = document.getElementById('cameraSelect');
const timerCheckbox = document.getElementById('timerCheckbox');
const timerCountdown = document.getElementById('timerCountdown');
const stripModeCheckbox = document.getElementById('stripModeCheckbox');
const stripProgressDiv = document.getElementById('stripProgress');
const stripPreviewDiv = document.getElementById('stripPreview');

let selectedFrameURL = ""; 
let currentStream = null;
let isStripMode = false;
let stripPhotos = []; // Array untuk menyimpan 6 foto
let stripPhotoCount = 0;

// --- 1. Logika Pemilihan Frame ---
frameButtons.forEach(button => {
    button.addEventListener('click', function() {
        frameButtons.forEach(btn => btn.classList.remove('active'));
        this.classList.add('active');
        selectedFrameURL = this.getAttribute('data-frame-url');
        console.log("Frame dipilih:", selectedFrameURL || "Tanpa Frame");

        if (selectedFrameURL) {
            framePreview.src = selectedFrameURL;
            framePreview.style.opacity = 1;
        } else {
            framePreview.style.opacity = 0;
            framePreview.src = "";
        }
    });
});

// Pastikan tombol Tanpa Frame aktif saat awal load
document.querySelector('.frame-btn[data-frame-url=""]').classList.add('active');


// --- 4. Fungsi Retake Foto Strip ---
window.retakeStripPhoto = function(index) {
    if (confirm(`Retake foto ke-${index + 1}?`)) {
        stripPhotos.splice(index, 1);
        stripPhotoCount--;
        updateStripProgress();
        takePhotoButton.textContent = `📸 Ambil Foto ${stripPhotoCount + 1}/6`;
        takePhotoButton.disabled = false;
    }
};


// --- 5. Enumerasi Semua Kamera yang Tersedia ---
stripModeCheckbox.addEventListener('change', function() {
    isStripMode = this.checked;
    
    if (isStripMode) {
        // Reset strip photos
        stripPhotos = [];
        stripPhotoCount = 0;
        updateStripProgress();
        takePhotoButton.textContent = '📸 Ambil Foto 1/6';
    } else {
        // Kembali ke mode normal
        takePhotoButton.textContent = '📸 Ambil Foto Sekarang';
        stripProgressDiv.style.display = 'none';
        stripPreviewDiv.innerHTML = '';
    }
});


// --- 3. Update Strip Progress Display ---
function updateStripProgress() {
    if (!isStripMode) {
        stripProgressDiv.style.display = 'none';
        return;
    }
    
    stripProgressDiv.style.display = 'block';
    stripProgressDiv.innerHTML = `
        <p><strong>Progress Photo Strip:</strong> ${stripPhotoCount}/6 foto</p>
        <div style="display: flex; gap: 5px; justify-content: center; margin-top: 10px;">
            ${[1,2,3,4,5,6].map(i => 
                `<div style="width: 30px; height: 30px; border: 2px solid ${i <= stripPhotoCount ? 'var(--accent)' : '#ddd'}; 
                background-color: ${i <= stripPhotoCount ? 'var(--accent)' : 'white'}; 
                border-radius: 5px; display: flex; align-items: center; justify-content: center; color: ${i <= stripPhotoCount ? 'white' : '#ddd'}; font-weight: bold;">
                    ${i}
                </div>`
            ).join('')}
        </div>
    `;
    
    // Update preview thumbnails
    stripPreviewDiv.innerHTML = stripPhotos.map((photo, index) => `
        <div style="position: relative; display: inline-block;">
            <img src="${photo}" style="width: 80px; height: 60px; object-fit: cover; border: 2px solid var(--accent); border-radius: 5px; margin: 5px;">
            <button onclick="retakeStripPhoto(${index})" style="position: absolute; top: 0; right: 0; background: #dc3545; color: white; border: none; border-radius: 50%; width: 20px; height: 20px; cursor: pointer; font-size: 12px;">×</button>
        </div>
    `).join('');
}


// --- 2. Enumerasi Semua Kamera yang Tersedia ---
async function getCameraDevices() {
    try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(device => device.kind === 'videoinput');
        
        // Kosongkan dropdown terlebih dahulu
        cameraSelect.innerHTML = '';
        
        if (videoDevices.length === 0) {
            cameraSelect.innerHTML = '<option>Tidak ada kamera ditemukan</option>';
            cameraSelect.disabled = true;
            return;
        }
        
        // Tambahkan setiap kamera ke dropdown
        videoDevices.forEach((device, index) => {
            const option = document.createElement('option');
            option.value = device.deviceId;
            option.text = device.label || `Kamera ${index + 1}`;
            cameraSelect.appendChild(option);
        });
        
        console.log(`Ditemukan ${videoDevices.length} kamera`);
        
    } catch (error) {
        console.error("Error enumerating devices:", error);
        cameraSelect.innerHTML = '<option>Error: Tidak bisa akses daftar kamera</option>';
        cameraSelect.disabled = true;
    }
}


// --- 6. Inisialisasi Kamera (dengan deviceId) ---
async function startCamera(deviceId = null) {
    // Hentikan stream sebelumnya jika ada
    if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
    }
    
    const constraints = {
        video: {
            width: { ideal: 640 },
            height: { ideal: 480 }
        }
    };
    
    // Jika deviceId dipilih, gunakan kamera spesifik
    if (deviceId) {
        constraints.video.deviceId = { exact: deviceId };
    }
    
    try {
        currentStream = await navigator.mediaDevices.getUserMedia(constraints);
        video.srcObject = currentStream;
        video.play();
        takePhotoButton.disabled = false;
        console.log("Kamera berhasil diaktifkan:", deviceId || "default");
    } catch (error) {
        console.error("Error mengakses kamera:", error);
        alert("Gagal mengakses kamera. Pastikan izin kamera sudah diberikan.");
        takePhotoButton.disabled = true;
    }
}


// --- 7. Event Listener untuk Ganti Kamera ---
cameraSelect.addEventListener('change', function() {
    const selectedDeviceId = this.value;
    console.log("Mengganti ke kamera:", this.options[this.selectedIndex].text);
    startCamera(selectedDeviceId);
});


// --- 8. Inisialisasi Awal ---
async function init() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert("Browser Anda tidak mendukung akses kamera.");
        return;
    }
    
    // Minta izin kamera dulu agar enumerateDevices bisa dapat label
    try {
        await navigator.mediaDevices.getUserMedia({ video: true });
    } catch (error) {
        console.error("Izin kamera ditolak:", error);
        alert("Akses kamera ditolak. Silakan berikan izin untuk melanjutkan.");
        return;
    }
    
    // Dapatkan daftar kamera
    await getCameraDevices();
    
    // Start kamera default (yang pertama di list)
    if (cameraSelect.options.length > 0 && cameraSelect.options[0].value) {
        startCamera(cameraSelect.options[0].value);
    }
}

// Jalankan inisialisasi saat halaman dimuat
init();


// --- 6. Fungsi Take Picture (Termasuk Frame) ---
takePhotoButton.addEventListener('click', async function() {
    if (video.readyState !== video.HAVE_ENOUGH_DATA) {
        alert("Video belum siap.");
        return;
    }
    
    // Cek jika timer diaktifkan
    if (timerCheckbox.checked) {
        await startCountdown();
    }
    
    // Ambil foto
    capturePhoto();
});

// Fungsi Countdown Timer
function startCountdown() {
    return new Promise((resolve) => {
        let count = 3;
        timerCountdown.style.display = 'flex';
        timerCountdown.textContent = count;
        takePhotoButton.disabled = true;
        
        const countInterval = setInterval(() => {
            count--;
            if (count > 0) {
                timerCountdown.textContent = count;
            } else {
                timerCountdown.textContent = '📸';
                clearInterval(countInterval);
                setTimeout(() => {
                    timerCountdown.style.display = 'none';
                    takePhotoButton.disabled = false;
                    resolve();
                }, 500);
            }
        }, 1000);
    });
}

// Fungsi Capture Foto
function capturePhoto() {
    photoCanvas.width = video.videoWidth;
    photoCanvas.height = video.videoHeight;
    context.drawImage(video, 0, 0, photoCanvas.width, photoCanvas.height);

    // Mode Strip: foto TANPA frame individual (frame nanti ditambah di hasil akhir)
    if (isStripMode) {
        // Langsung simpan foto tanpa frame
        processPhoto(photoCanvas.toDataURL('image/png'));
    } else {
        // Mode Normal: foto DENGAN frame individual
        if (selectedFrameURL) {
            const frameImage = new Image();
            
            frameImage.onload = function() {
                context.drawImage(frameImage, 0, 0, photoCanvas.width, photoCanvas.height);
                processPhoto(photoCanvas.toDataURL('image/png'));
            };
            frameImage.onerror = function() {
                console.error("Gagal memuat frame.");
                processPhoto(photoCanvas.toDataURL('image/png')); 
            };
            frameImage.src = selectedFrameURL;
        } else {
            processPhoto(photoCanvas.toDataURL('image/png'));
        }
    }
}

// Fungsi Process Photo (Normal atau Strip Mode)
function processPhoto(imageDataURL) {
    if (isStripMode) {
        // Mode Strip: Kumpulkan 6 foto
        stripPhotos.push(imageDataURL);
        stripPhotoCount++;
        updateStripProgress();
        
        if (stripPhotoCount < 6) {
            takePhotoButton.textContent = `📸 Ambil Foto ${stripPhotoCount + 1}/6`;
        } else {
            // Sudah 6 foto, buat strip
            createPhotoStrip();
        }
    } else {
        // Mode Normal: Langsung simpan
        finalizePhoto(imageDataURL);
    }
}

// Fungsi Membuat Photo Strip (6 foto: 3 kiri, 3 kanan)
function createPhotoStrip() {
    takePhotoButton.disabled = true;
    takePhotoButton.textContent = '⏳ Membuat Photo Strip...';
    
    const stripCanvas = document.createElement('canvas');
    const stripContext = stripCanvas.getContext('2d');
    
    // Ukuran strip: 2 kolom (kiri-kanan), 3 baris
    const photoWidth = 640;
    const photoHeight = 480;
    stripCanvas.width = photoWidth * 2; // 2 kolom = 1280px
    stripCanvas.height = photoHeight * 3; // 3 baris = 1440px
    
    // Background putih
    stripContext.fillStyle = '#ffffff';
    stripContext.fillRect(0, 0, stripCanvas.width, stripCanvas.height);
    
    let loadedCount = 0;
    const images = [];
    
    // Load semua gambar
    stripPhotos.forEach((photoURL, index) => {
        const img = new Image();
        img.onload = function() {
            images[index] = img;
            loadedCount++;
            
            // Jika semua gambar sudah loaded, gambar ke canvas
            if (loadedCount === 6) {
                // Layout: 
                // [0] [1]
                // [2] [3]
                // [4] [5]
                images.forEach((image, idx) => {
                    const col = idx % 2; // 0 = kiri, 1 = kanan
                    const row = Math.floor(idx / 2); // 0, 1, 2
                    const x = col * photoWidth;
                    const y = row * photoHeight;
                    
                    // Gambar foto tanpa frame individual
                    // Buat canvas temporary untuk foto tanpa frame
                    const tempCanvas = document.createElement('canvas');
                    tempCanvas.width = photoWidth;
                    tempCanvas.height = photoHeight;
                    const tempContext = tempCanvas.getContext('2d');
                    tempContext.drawImage(image, 0, 0);
                    
                    stripContext.drawImage(tempCanvas, x, y, photoWidth, photoHeight);
                });
                
                // TAMBAHKAN FRAME BESAR DI ATAS SEMUA FOTO (jika ada)
                if (selectedFrameURL) {
                    const stripFrameImage = new Image();
                    stripFrameImage.onload = function() {
                        // Gambar frame menutupi seluruh strip (1280x1440)
                        stripContext.drawImage(stripFrameImage, 0, 0, stripCanvas.width, stripCanvas.height);
                        
                        // Simpan hasil strip dengan frame
                        const stripDataURL = stripCanvas.toDataURL('image/png');
                        finalizePhoto(stripDataURL);
                        resetStripMode();
                    };
                    stripFrameImage.onerror = function() {
                        console.error("Gagal memuat frame untuk strip.");
                        // Simpan tanpa frame jika error
                        const stripDataURL = stripCanvas.toDataURL('image/png');
                        finalizePhoto(stripDataURL);
                        resetStripMode();
                    };
                    stripFrameImage.src = selectedFrameURL;
                } else {
                    // Simpan tanpa frame
                    const stripDataURL = stripCanvas.toDataURL('image/png');
                    finalizePhoto(stripDataURL);
                    resetStripMode();
                }
            }
        };
        img.src = photoURL;
    });
}

// Fungsi Reset Strip Mode
function resetStripMode() {
    stripPhotos = [];
    stripPhotoCount = 0;
    updateStripProgress();
    takePhotoButton.textContent = '📸 Ambil Foto 1/6';
    takePhotoButton.disabled = false;
}


// --- 9. Fungsi Finalisasi Foto dan Retake/Delete ---
function finalizePhoto(imageDataURL) {
    const photoItem = document.createElement('div');
    photoItem.className = 'captured-photo-item';
    
    const img = document.createElement('img');
    img.src = imageDataURL;
    img.alt = 'Captured Photo';
    photoItem.appendChild(img);

    const downloadLink = document.createElement('a');
    downloadLink.href = imageDataURL;
    downloadLink.download = `photobooth_${new Date().getTime()}.png`;
    downloadLink.textContent = 'Unduh';
    downloadLink.className = 'download-btn';
    photoItem.appendChild(downloadLink);
    
    const deleteButton = document.createElement('button');
    deleteButton.className = 'delete-btn';
    deleteButton.innerHTML = '&#10006;';
    deleteButton.title = 'Hapus Foto / Retake';
    
    deleteButton.addEventListener('click', function() {
        if (confirm("Yakin ingin menghapus foto ini? Anda bisa mengambil ulang (Retake).")) {
            photoItem.remove(); 
            console.log("Foto dihapus.");
        }
    });
    
    photoItem.appendChild(deleteButton);
    capturedPhotosDiv.prepend(photoItem);
}