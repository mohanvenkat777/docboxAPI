const express = require('express');
const router = express.Router();
const db = require('../db');
const AWS = require('aws-sdk');

function generateRandomId() {
  return Math.floor(Math.random() * 9000000000000000000 + 1000000000000000000).toString();
}

const CONTENT_TYPES = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
};

function uploadToS3(base64String, key, fileExtension) {
  const s3 = new AWS.S3({
    accessKeyId:     process.env.AWS_ACCESS_KEY,
    secretAccessKey: process.env.AWS_SECRET_KEY,
    region:          process.env.AWS_REGION,
  });
  const buffer = Buffer.from(base64String, 'base64');
  return s3.putObject({
    Bucket:      process.env.AWS_BUCKET,
    Key:         key,
    Body:        buffer,
    ACL:         'public-read',
    ContentType: CONTENT_TYPES[fileExtension] || 'application/octet-stream',
  }).promise();
}

// GET /api/Document/getDocument?cId=&dId=
router.get('/getDocument', async (req, res) => {
  const { cId, dId } = req.query;
  try {
    const result = await db.query(
      'SELECT * FROM document_details WHERE "CustomerID" = $1 AND "DocketId" = $2',
      [cId, parseInt(dId)]
    );
    return res.json({ Status: true, ErrorMessage: '', Response: result.rows });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

// POST /api/Document/CreateDocument
router.post('/CreateDocument', async (req, res) => {
  const body = req.body;
  const { Response: doc } = body;
  try {
    const randID = generateRandomId();
    const documentName = body.documentCategory + randID + doc.DocumentType;
    const expath = `Documents/${body.companyName}/${body.YearMonth}/${body.customerName}-${doc.CustomerID}/`;
    const s3Key = expath + documentName;

    await uploadToS3(body.Base64String, s3Key, doc.DocumentType);

    await db.query(
      `INSERT INTO document_details
        ("CustomerID","DocketId","UserID","CompanyId","UploadedBy","DocumentPath","DocumentType","UploadedOn")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [doc.CustomerID, doc.DocketId, doc.UserID, doc.CompanyId, doc.UploadedBy,
       `Documents/${body.companyName}/${body.YearMonth}/${body.customerName}-${doc.CustomerID}/${documentName}`,
       doc.DocumentType, body.LastUpdate]
    );

    await db.query(
      'UPDATE customers SET "LastUpdate"=$1,"UpdatedBy"=$2 WHERE "CustomerID"=$3',
      [body.LastUpdate, body.UpdatedBy, doc.CustomerID]
    );

    await db.query(
      'UPDATE customer_datas SET "ScaneCount"="ScaneCount"+1 WHERE "CustomerID"=$1 AND "DocketId"=$2',
      [doc.CustomerID, doc.DocketId]
    );

    return res.json({ Status: true, ErrorMessage: '' });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

// POST /api/Document/UpdateDocument?Id=&path=&documentName=
router.post('/UpdateDocument', async (req, res) => {
  const id = parseInt(req.query.Id);
  const filePath = req.query.path;
  const docName = req.query.documentName;
  const body = req.body;
  const { Response: doc } = body;
  try {
    const randID = generateRandomId();
    const documentName = docName + randID + doc.DocumentType;
    const s3Key = filePath + documentName;

    await uploadToS3(body.Base64String, s3Key, doc.DocumentType);

    await db.query(
      `UPDATE document_details SET "UploadedBy"=$1,"DocumentPath"=$2,"DocumentType"=$3,"UploadedOn"=$4 WHERE "Id"=$5`,
      [doc.UploadedBy, s3Key, doc.DocumentType, body.LastUpdate, id]
    );

    await db.query(
      'UPDATE customers SET "LastUpdate"=$1,"UpdatedBy"=$2 WHERE "CustomerID"=$3',
      [body.LastUpdate, body.UpdatedBy, doc.CustomerID]
    );

    return res.json({ Status: true, ErrorMessage: '' });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

module.exports = router;
