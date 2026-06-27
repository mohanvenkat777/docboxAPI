const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/Login/CheckLogin?user=&pass=
router.get('/CheckLogin', async (req, res) => {
  const { user, pass } = req.query;
  try {
    const userResult = await db.query(
      'SELECT * FROM user_lists WHERE LOWER("UserLogin") = LOWER($1) AND "UserPassword" = $2 LIMIT 1',
      [user, pass]
    );

    if (userResult.rows.length === 0) {
      return res.json({ Status: false, ErrorMessage: 'User Id (or) Password is Incorrect' });
    }

    const userRow = userResult.rows[0];
    const compResult = await db.query(
      'SELECT * FROM companies WHERE "CompanyId" = $1 LIMIT 1',
      [userRow.CompanyId]
    );

    const company = compResult.rows[0] || {};

    return res.json({
      Status: true,
      ErrorMessage: '',
      UserName: userRow.UserName,
      UserID: userRow.UserID,
      UserType: userRow.UserType,
      CompanyName: company.CompanyName || '',
      CompanyLogoPath: company.CompanyLogoPath || '',
      CompanyId: company.CompanyId || '',
    });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

module.exports = router;
