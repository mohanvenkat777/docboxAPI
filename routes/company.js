const express = require('express');
const router = express.Router();
const db = require('../db');
const fs = require('fs');
const path = require('path');

function saveImage(base64String, cId, fileType) {
  const uploadDir = path.join(__dirname, '..', 'uploads', 'companylogo');
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
  const buffer = Buffer.from(base64String, 'base64');
  fs.writeFileSync(path.join(uploadDir, cId + fileType), buffer);
}

function generateCompanyId() {
  return Math.floor(Math.random() * 9000000000 + 1000000000).toString();
}

// GET /api/Company/getCommpany
// GET /api/Company/getCommpany?cId=
router.get('/getCommpany', async (req, res) => {
  const { cId } = req.query;
  try {
    if (cId) {
      const result = await db.query('SELECT * FROM companies WHERE "CompanyId" = $1 LIMIT 1', [cId]);
      return res.json({ Status: true, ErrorMessage: '', Response: result.rows[0] || null });
    }
    const result = await db.query('SELECT * FROM companies');
    return res.json({ Status: true, ErrorMessage: '', Response: result.rows });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

// POST /api/Company/createCompany
router.post('/createCompany', async (req, res) => {
  const { Response: comp, fileInput } = req.body;
  try {
    const cId = generateCompanyId();
    saveImage(fileInput.base64String, cId, fileInput.docType);
    await db.query(
      'INSERT INTO companies ("CompanyId","CompanyName","CompanyLogoPath") VALUES ($1,$2,$3)',
      [cId, comp.CompanyName, 'companylogo/' + cId + fileInput.docType]
    );
    return res.json({ Status: true, ErrorMessage: '' });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

// POST /api/Company/updateCompany?cId=
router.post('/updateCompany', async (req, res) => {
  const { cId } = req.query;
  const { Response: comp, fileInput } = req.body;
  try {
    if (fileInput && fileInput.base64String && fileInput.base64String !== '') {
      saveImage(fileInput.base64String, cId, fileInput.docType);
    }
    await db.query('UPDATE companies SET "CompanyName" = $1 WHERE "CompanyId" = $2', [comp.CompanyName, cId]);
    return res.json({ Status: true, ErrorMessage: '' });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

module.exports = router;
