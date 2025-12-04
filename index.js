import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import { GoogleGenAI } from '@google/genai';

const app = express();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const model = "gemini-2.5-flash";
const PORT = 3000;

// Middleware
app.use(express.json());

// Multer configuration - simpan di memory
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Helper function - convert buffer ke base64
function bufferToBase64(buffer) {
    return buffer.toString('base64');
}

// --- Route 1: GET / ---
app.get('/', (req, res) => {
    res.send('<h1>Gemini Flash API Server</h1><p>POST /generate untuk teks, POST /generate-vision untuk gambar</p>');
});

// --- Route 2: POST /generate (Text only) ---
app.post('/generate', async (req, res) => {
    try {
        const { prompt } = req.body;

        if (!prompt) {
            return res.status(400).json({ error: "Missing prompt" });
        }

        console.log(`[TEXT] ${prompt}`);
        const response = await ai.models.generateContent({
            model: model,
            contents: [{ role: "user", parts: [{ text: prompt }] }],
        });

        res.json({ generatedText: response.text });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ error: error.message });
    }
});

// --- Route 3: POST /generate-vision (Image + Prompt) ---
app.post('/generate-vision', upload.single('image'), async (req, res) => {
    try {
        const prompt = req.body.prompt || "Describe this image";
        const imageFile = req.file;

        if (!imageFile) {
            return res.status(400).json({ error: "Image file is required" });
        }

        console.log(`[VISION] ${prompt} - File: ${imageFile.originalname}`);

        // Convert image buffer to base64
        const base64Image = bufferToBase64(imageFile.buffer);

        // Call Gemini API dengan image
        const response = await ai.models.generateContent({
            model: model,
            contents: [{
                role: "user",
                parts: [
                    {
                        inlineData: {
                            data: base64Image,
                            mimeType: imageFile.mimetype
                        }
                    },
                    { text: prompt }
                ]
            }],
        });

        res.json({ generatedText: response.text });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ error: error.message });
    }
});

// --- Route 4: POST /generate-from-document (Document + Prompt) ---
app.post('/generate-from-document', upload.single('document'), async (req, res) => {
    try {
        const prompt = req.body.prompt || "Summarize and analyze this document";
        const documentFile = req.file;

        if (!documentFile) {
            return res.status(400).json({ error: "Document file is required" });
        }

        console.log(`[DOCUMENT] ${prompt} - File: ${documentFile.originalname}`);

        // Convert document buffer to base64
        const base64Document = bufferToBase64(documentFile.buffer);

        // Determine MIME type for document
        const mimeTypeMap = {
            'pdf': 'application/pdf',
            'txt': 'text/plain',
            'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'doc': 'application/msword',
            'csv': 'text/csv'
        };

        const fileExtension = documentFile.originalname.split('.').pop().toLowerCase();
        const mimeType = mimeTypeMap[fileExtension] || documentFile.mimetype || 'application/octet-stream';

        console.log(`[DOCUMENT] MIME Type: ${mimeType}`);

        // Call Gemini API dengan document
        const response = await ai.models.generateContent({
            model: model,
            contents: [{
                role: "user",
                parts: [
                    {
                        inlineData: {
                            data: base64Document,
                            mimeType: mimeType
                        }
                    },
                    { text: prompt }
                ]
            }],
        });

        res.json({ generatedText: response.text });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ error: error.message });
    }
});

// --- Route 5: POST /generate-from-audio (Audio + Prompt) ---
app.post('/generate-from-audio', upload.single('audio'), async (req, res) => {
    try {
        const prompt = req.body.prompt || "Transcribe and analyze this audio";
        const audioFile = req.file;

        if (!audioFile) {
            return res.status(400).json({ error: "Audio file is required" });
        }

        console.log(`[AUDIO] ${prompt} - File: ${audioFile.originalname}`);

        // Convert audio buffer to base64
        const base64Audio = bufferToBase64(audioFile.buffer);

        // Determine MIME type for audio
        const mimeTypeMap = {
            'mp3': 'audio/mpeg',
            'wav': 'audio/wav',
            'flac': 'audio/flac',
            'ogg': 'audio/ogg',
            'm4a': 'audio/mp4',
            'webm': 'audio/webm'
        };

        const fileExtension = audioFile.originalname.split('.').pop().toLowerCase();
        const mimeType = mimeTypeMap[fileExtension] || audioFile.mimetype || 'audio/mpeg';

        console.log(`[AUDIO] MIME Type: ${mimeType}`);

        // Call Gemini API dengan audio
        const response = await ai.models.generateContent({
            model: model,
            contents: [{
                role: "user",
                parts: [
                    {
                        inlineData: {
                            data: base64Audio,
                            mimeType: mimeType
                        }
                    },
                    { text: prompt }
                ]
            }],
        });

        res.json({ generatedText: response.text });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ error: error.message });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`\n==============================================`);
    console.log(`  ✅ Server berjalan di http://localhost:${PORT}`);
    console.log(`  Model: ${model}`);
    console.log(`  API Key: ${process.env.GEMINI_API_KEY ? 'Terdeteksi ✓' : 'TIDAK ✗'}`);
    console.log(`==============================================\n`);
});