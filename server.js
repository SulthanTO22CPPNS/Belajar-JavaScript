// 1. IMPORT LIBRARY
const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

// 2. INISIALISASI SERVER
const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = 3000;

// -----------------------------------------------------------
// 3. KONFIGURASI FILE STATIS (PENTING!)
// -----------------------------------------------------------

// A. Izinkan browser mengakses folder "Assets" (tempat file .glb berada)
// Jika browser minta "http://localhost:3000/Assets/plc.glb", server akan memberikannya.
app.use('/Assets', express.static(path.join(__dirname, 'Assets')));

// B. Izinkan browser mengakses file statis lain di root (seperti simulasi.html)
app.use(express.static(__dirname));

// C. Route Utama: Saat buka "localhost:3000", kirim file simulasi.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'simulasi.html'));
});

// -----------------------------------------------------------
// 4. LOGIKA WEBSOCKET (SIMULASI PLC)
// -----------------------------------------------------------

// Variabel simulasi (pura-pura jadi memori PLC)
let plcData = {
    status: false,  // false = OFF, true = ON
    rpm: 0,         // Kecepatan motor
    temperature: 30 // Suhu awal
};

wss.on('connection', (ws) => {
    console.log('[Info] Klien baru terhubung!');

    // A. MENGIRIM DATA KE BROWSER (Simulasi Data PLC)
    // Kita kirim data setiap 100ms (10Hz) agar terlihat real-time
    const intervalId = setInterval(() => {
        
        // Logika Simulasi: Jika Status ON, naikkan RPM
        if (plcData.status) {
            if (plcData.rpm < 1450) plcData.rpm += 10; // Akselerasi
            plcData.temperature = 30 + (plcData.rpm / 100) + (Math.random()); // Suhu naik
        } else {
            if (plcData.rpm > 0) plcData.rpm -= 10; // Deselerasi
            if (plcData.temperature > 30) plcData.temperature -= 0.1; // Suhu turun
        }

        // Kirim paket data JSON ke Browser
        const jsonPacket = JSON.stringify(plcData);
        ws.send(jsonPacket);

    }, 100); // 100 milidetik

    // B. MENERIMA PERINTAH DARI BROWSER (Kendali Jarak Jauh)
    ws.on('message', (message) => {
        try {
            const command = JSON.parse(message);
            console.log('[Perintah Masuk]:', command);

            // Contoh: Jika tombol "START" di web ditekan
            if (command.action === 'START') {
                plcData.status = true;
                console.log('-> Mesin Dihidupkan');
            }
            // Contoh: Jika tombol "STOP" di web ditekan
            if (command.action === 'STOP') {
                plcData.status = false;
                console.log('-> Mesin Dimatikan');
            }

        } catch (e) {
            console.error('Pesan bukan JSON:', message);
        }
    });

    // C. Saat koneksi putus (Browser ditutup)
    ws.on('close', () => {
        console.log('[Info] Klien terputus.');
        clearInterval(intervalId); // Hentikan pengiriman data agar tidak error
    });
});

// 5. JALANKAN SERVER
server.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(`Server Berjalan di: http://localhost:${PORT}`);
    console.log(`Folder Aset: ${path.join(__dirname, 'Assets')}`);
    console.log(`Tekan Ctrl + C untuk berhenti.`);
    console.log(`=========================================`);
});