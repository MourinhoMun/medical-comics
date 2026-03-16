const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');
const open = require('open');

const app = express();
const PORT = 3003;
const OUTPUT_DIR = path.join(__dirname, 'output');

if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR);

app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.static(__dirname));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Save file to output directory
app.post('/api/save-file', (req, res) => {
  try {
    const { filename, content } = req.body;
    if (!content) throw new Error('No content provided');
    const base64Data = content.replace(/^data:image\/\w+;base64,/, '');
    const filePath = path.join(OUTPUT_DIR, filename);
    fs.writeFile(filePath, base64Data, 'base64', (err) => {
      if (err) return res.status(500).json({ success: false, error: err.message });
      res.json({ success: true, path: filePath });
    });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Upload base64 image and return a publicly accessible URL (for Volcengine video API)
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);
app.use('/uploads', express.static(UPLOAD_DIR));

app.post('/api/upload-image', (req, res) => {
  try {
    const { content, ext = 'png' } = req.body;
    if (!content) throw new Error('No content provided');
    const base64Data = content.replace(/^data:image\/\w+;base64,/, '');
    const filename = `img_${Date.now()}_${Math.random().toString(36).slice(2,8)}.${ext}`;
    const filePath = path.join(UPLOAD_DIR, filename);
    fs.writeFile(filePath, base64Data, 'base64', (err) => {
      if (err) return res.status(500).json({ success: false, error: err.message });
      // Return path; client will prepend the configured public server URL
      res.json({ success: true, filename, relativePath: `/uploads/${filename}` });
    });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

app.listen(PORT, async () => {
  console.log('\n==================================================');
  console.log(`🏥 医学科普漫画工作室 running at http://localhost:${PORT}`);
  console.log(`📂 Output directory: ${OUTPUT_DIR}`);
  console.log('==================================================\n');
  await open(`http://localhost:${PORT}`);
});
