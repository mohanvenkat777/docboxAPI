const express = require('express');
const router = express.Router({ caseSensitive: true });
const db = require('../db');

// GET /api/Docket/GetDocket
router.get('/GetDocket', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM dockets');
    return res.json({ Status: true, ErrorMessage: '', Response: result.rows });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

// GET /api/Docket/GetDocketCount
router.get('/GetDocketCount', async (req, res) => {
  try {
    const result = await db.query('SELECT COUNT(*) AS cnt FROM dockets');
    return res.json(parseInt(result.rows[0].cnt));
  } catch (ex) {
    return res.json(0);
  }
});

// GET /api/Docket/GetDocketCompanyCount?cId=
router.get('/GetDocketCompanyCount', async (req, res) => {
  const { cId } = req.query;
  try {
    const result = await db.query('SELECT COUNT(*) AS cnt FROM dockets WHERE "CompanyId" = $1', [cId]);
    return res.json(parseInt(result.rows[0].cnt));
  } catch (ex) {
    return res.json(0);
  }
});

// GET /api/Docket/getDocket?Id=    -> by numeric Id
// GET /api/Docket/getDocket?cId=   -> by CompanyId string
router.get('/getDocket', async (req, res) => {
  const { Id, cId } = req.query;
  try {
    if (Id) {
      const result = await db.query('SELECT * FROM dockets WHERE "Id" = $1 LIMIT 1', [parseInt(Id)]);
      return res.json({ Status: true, ErrorMessage: '', Response: result.rows[0] || null });
    }
    if (cId) {
      const result = await db.query('SELECT * FROM dockets WHERE "CompanyId" = $1', [cId]);
      return res.json({ Status: true, ErrorMessage: '', Response: result.rows });
    }
    return res.json({ Status: false, ErrorMessage: 'Missing Id or cId parameter' });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

// POST /api/Docket/CreateDocket
router.post('/CreateDocket', async (req, res) => {
  const { Response: docket } = req.body;
  try {
    const countResult = await db.query('SELECT COUNT(*) AS cnt FROM dockets');
    const dId = parseInt(countResult.rows[0].cnt) + 1;

    await db.query(
      `INSERT INTO dockets ("DocketId","DocumentName","DocumentSeqNo","CompanyId","CompanyName")
       VALUES ($1,$2,$3,$4,$5)`,
      [dId, docket.DocumentName, docket.DocumentSeqNo, docket.CompanyId, docket.CompanyName]
    );

    const customers = await db.query('SELECT * FROM customers WHERE "CompanyId" = $1', [docket.CompanyId]);
    for (const cust of customers.rows) {
      await db.query(
        `INSERT INTO customer_datas ("DocketId","CompanyId","DocumentSeqNo","DocumentName","CustomerID","ScaneCount","IsCompletd")
         VALUES ($1,$2,$3,$4,$5,0,'No')`,
        [dId, docket.CompanyId, docket.DocumentSeqNo, docket.DocumentName, cust.CustomerID]
      );
    }

    return res.json({ Status: true, ErrorMessage: '' });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

// POST /api/Docket/updateDocket?id=
router.post('/updateDocket', async (req, res) => {
  const id = parseInt(req.query.id);
  const { Response: docket } = req.body;
  try {
    await db.query(
      'UPDATE dockets SET "DocumentName"=$1,"DocumentSeqNo"=$2 WHERE "Id"=$3',
      [docket.DocumentName, docket.DocumentSeqNo, id]
    );
    await db.query(
      'UPDATE customer_datas SET "DocumentSeqNo"=$1,"DocumentName"=$2 WHERE "CompanyId"=$3 AND "DocketId"=$4',
      [docket.DocumentSeqNo, docket.DocumentName, docket.CompanyId, docket.DocketId]
    );
    return res.json({ Status: true, ErrorMessage: '' });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

module.exports = router;
