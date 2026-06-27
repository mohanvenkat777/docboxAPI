const express = require('express');
const router = express.Router({ caseSensitive: true });
const db = require('../db');

// GET /api/User/GetUser           -> all users
// GET /api/User/getUser?uId=      -> by numeric Id
// GET /api/User/getUser?cId=      -> by CompanyId (list)
router.get('/GetUser', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM user_lists');
    return res.json({ Status: true, ErrorMessage: '', Response: result.rows });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

router.get('/getUser', async (req, res) => {
  const { uId, cId } = req.query;
  try {
    if (uId) {
      const result = await db.query('SELECT * FROM user_lists WHERE "Id" = $1 LIMIT 1', [parseInt(uId)]);
      return res.json({ Status: true, ErrorMessage: '', Response: result.rows[0] || null });
    }
    if (cId) {
      const result = await db.query('SELECT * FROM user_lists WHERE "CompanyId" = $1', [cId]);
      return res.json({ Status: true, ErrorMessage: '', Response: result.rows });
    }
    return res.json({ Status: false, ErrorMessage: 'Missing uId or cId parameter' });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

// POST /api/User/createUser
router.post('/createUser', async (req, res) => {
  const { Response: user } = req.body;
  try {
    const countResult = await db.query('SELECT COUNT(*) AS cnt FROM user_lists');
    const dId = parseInt(countResult.rows[0].cnt) + 1;

    await db.query(
      `INSERT INTO user_lists
        ("CompanyId","CompanyName","UserName","UserPone","UserEmail","UserType","UserLogin","UserPassword","UserID")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [user.CompanyId, user.CompanyName, user.UserName, user.UserPone, user.UserEmail,
       user.UserType, user.UserLogin, user.UserPassword, 'User' + dId]
    );
    return res.json({ Status: true, ErrorMessage: '' });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

// POST /api/User/updateUser?id=
router.post('/updateUser', async (req, res) => {
  const id = parseInt(req.query.id);
  const { Response: user } = req.body;
  try {
    await db.query(
      `UPDATE user_lists SET
        "CompanyName"=$1,"UserName"=$2,"UserPone"=$3,"UserEmail"=$4,"UserType"=$5,"UserLogin"=$6,"UserPassword"=$7
       WHERE "Id"=$8`,
      [user.CompanyName, user.UserName, user.UserPone, user.UserEmail, user.UserType, user.UserLogin, user.UserPassword, id]
    );
    return res.json({ Status: true, ErrorMessage: '' });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

module.exports = router;
