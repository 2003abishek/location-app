const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// CSV file path
const CSV_FILE = path.join(__dirname, 'locations.csv');

// Initialize CSV file with headers if it doesn't exist
function initializeCSV() {
    if (!fs.existsSync(CSV_FILE)) {
        const headers = 'ID,Latitude,Longitude,Accuracy,Timestamp,UserAgent,CreatedAt\n';
        fs.writeFileSync(CSV_FILE, headers);
        console.log('📁 Created new CSV file with headers');
    }
}

// Store location in CSV
function saveToCSV(locationData) {
    const csvRow = [
        locationData.id,
        locationData.latitude,
        locationData.longitude,
        locationData.accuracy,
        `"${locationData.timestamp}"`,
        `"${locationData.userAgent.replace(/"/g, '""')}"`,
        `"${locationData.createdAt}"`
    ].join(',') + '\n';
    
    fs.appendFileSync(CSV_FILE, csvRow);
    console.log('💾 Saved to CSV:', locationData.id);
}

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        message: 'Server is running!',
        csvFile: CSV_FILE
    });
});

// Store location endpoint
app.post('/api/locations', (req, res) => {
    try {
        console.log('📍 Received location data:', req.body);
        
        const { latitude, longitude, accuracy, timestamp, userAgent } = req.body;

        // Validate required fields
        if (latitude === undefined || longitude === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Latitude and longitude are required'
            });
        }

        // Create location object
        const locationData = {
            id: 'loc_' + Math.random().toString(36).substr(2, 9),
            latitude: parseFloat(latitude).toFixed(6),
            longitude: parseFloat(longitude).toFixed(6),
            accuracy: accuracy || 0,
            timestamp: timestamp || new Date().toLocaleString(),
            userAgent: userAgent || '',
            createdAt: new Date().toLocaleString()
        };

        // Save to CSV
        saveToCSV(locationData);

        console.log('✅ Location stored in CSV:', locationData.id);

        res.status(201).json({
            success: true,
            message: 'Location stored successfully in CSV',
            data: locationData
        });

    } catch (error) {
        console.error('❌ Error storing location:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to store location data',
            error: error.message
        });
    }
});

// Get all locations from CSV
app.get('/api/locations', (req, res) => {
    try {
        if (!fs.existsSync(CSV_FILE)) {
            return res.json({
                success: true,
                data: [],
                count: 0
            });
        }

        const csvData = fs.readFileSync(CSV_FILE, 'utf8');
        const lines = csvData.trim().split('\n');
        const headers = lines[0].split(',');
        const locations = [];

        // Skip header row and process data
        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',');
            if (values.length === headers.length) {
                const location = {};
                headers.forEach((header, index) => {
                    location[header] = values[index].replace(/^"|"$/g, '');
                });
                locations.push(location);
            }
        }

        res.json({
            success: true,
            data: locations,
            count: locations.length
        });

    } catch (error) {
        console.error('Error reading CSV:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to read locations',
            error: error.message
        });
    }
});

// Download CSV file
app.get('/api/download-csv', (req, res) => {
    if (!fs.existsSync(CSV_FILE)) {
        return res.status(404).json({
            success: false,
            message: 'No location data found'
        });
    }

    res.download(CSV_FILE, 'locations.csv', (err) => {
        if (err) {
            console.error('Error downloading CSV:', err);
            res.status(500).json({
                success: false,
                message: 'Failed to download CSV'
            });
        }
    });
});

// Initialize CSV file when server starts
initializeCSV();

// Start server
app.listen(PORT, () => {
    console.log(`📍 Location Server running on port ${PORT}`);
    console.log(`🌐 Local: http://localhost:${PORT}`);
    console.log(`💾 Storage: CSV file (locations.csv)`);
    console.log(`📥 Download: http://localhost:${PORT}/api/download-csv`);
});