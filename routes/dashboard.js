const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/Dashboard/GetCounts              -> super admin all counts
// GET /api/Dashboard/GetCounts?uId=&cId=   -> user-based counts
router.get('/GetCounts', async (req, res) => {
  const { uId, cId } = req.query;
  try {
    if (uId && cId) {
      const dCountRes = await db.query('SELECT COUNT(*) AS cnt FROM dockets WHERE "CompanyId"=$1', [cId]);
      const dCount = parseInt(dCountRes.rows[0].cnt);

      const completedRes = await db.query(
        'SELECT COUNT(*) AS cnt FROM customer_datas WHERE "UserID"=$1 AND "IsCompletd"=\'Yes\'',
        [uId]
      );
      const dCompleted = parseInt(completedRes.rows[0].cnt);

      const custRes = await db.query('SELECT COUNT(*) AS cnt FROM customers WHERE "UserID"=$1', [uId]);
      const custCount = parseInt(custRes.rows[0].cnt);

      const docRes = await db.query('SELECT COUNT(*) AS cnt FROM document_details WHERE "UserID"=$1', [uId]);
      const docCount = parseInt(docRes.rows[0].cnt);

      return res.json({
        Status: true,
        ErrorMessage: '',
        Customers: custCount,
        Document: docCount,
        PendingDocument: (custCount * dCount) - dCompleted,
      });
    }

    const custRes = await db.query('SELECT COUNT(*) AS cnt FROM customers');
    const userRes = await db.query('SELECT COUNT(*) AS cnt FROM user_lists');
    const docRes  = await db.query('SELECT COUNT(*) AS cnt FROM document_details');
    const pendRes = await db.query('SELECT COUNT(*) AS cnt FROM customer_datas WHERE "IsCompletd"=\'No\'');

    return res.json({
      Status: true,
      ErrorMessage: '',
      Customers:       parseInt(custRes.rows[0].cnt),
      Users:           parseInt(userRes.rows[0].cnt),
      Document:        parseInt(docRes.rows[0].cnt),
      PendingDocument: parseInt(pendRes.rows[0].cnt),
    });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

// GET /api/Dashboard/GetAdminCounts?cId=
router.get('/GetAdminCounts', async (req, res) => {
  const { cId } = req.query;
  try {
    const dCountRes = await db.query('SELECT COUNT(*) AS cnt FROM dockets WHERE "CompanyId"=$1', [cId]);
    const dCount = parseInt(dCountRes.rows[0].cnt);

    const completedRes = await db.query(
      'SELECT COUNT(*) AS cnt FROM customer_datas WHERE "CompanyId"=$1 AND "IsCompletd"=\'Yes\'',
      [cId]
    );
    const dCompleted = parseInt(completedRes.rows[0].cnt);

    const usersRes = await db.query('SELECT COUNT(*) AS cnt FROM user_lists WHERE "CompanyId"=$1', [cId]);
    const custRes  = await db.query('SELECT COUNT(*) AS cnt FROM customers WHERE "CompanyId"=$1', [cId]);
    const docRes   = await db.query('SELECT COUNT(*) AS cnt FROM document_details WHERE "CompanyId"=$1', [cId]);

    const custCount = parseInt(custRes.rows[0].cnt);

    return res.json({
      Status: true,
      ErrorMessage: '',
      Users:           parseInt(usersRes.rows[0].cnt),
      Customers:       custCount,
      Document:        parseInt(docRes.rows[0].cnt),
      PendingDocument: (custCount * dCount) - dCompleted,
    });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

module.exports = router;
