const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/CustomerData/getCustomerDocument?cId=
router.get('/getCustomerDocument', async (req, res) => {
  const { cId } = req.query;
  try {
    const result = await db.query('SELECT * FROM customer_datas WHERE "CustomerID" = $1', [cId]);
    return res.json({ Status: true, ErrorMessage: '', Response: result.rows });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

// POST /api/CustomerData/UpdateCompleted
router.post('/UpdateCompleted', async (req, res) => {
  const { Response: cd } = req.body;
  try {
    await db.query(
      'UPDATE customer_datas SET "IsCompletd"=$1,"CompanyId"=$2,"UserID"=$3 WHERE "CustomerID"=$4 AND "DocketId"=$5',
      [cd.IsCompletd, cd.CompanyId, cd.UserID, cd.CustomerID, cd.DocketId]
    );

    if (cd.IsCompletd === 'Yes') {
      await db.query(
        'UPDATE customers SET "CompletedCount"="CompletedCount"+1 WHERE "CustomerID"=$1',
        [cd.CustomerID]
      );
    } else {
      await db.query(
        'UPDATE customers SET "CompletedCount"="CompletedCount"-1 WHERE "CustomerID"=$1',
        [cd.CustomerID]
      );
    }

    return res.json({ Status: true, ErrorMessage: '' });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

module.exports = router;
