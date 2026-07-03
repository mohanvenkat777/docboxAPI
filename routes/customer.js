const express = require('express');
const router = express.Router();
const db = require('../db');

function generateRandomId() {
  return Math.floor(Math.random() * 9000000000000000000 + 1000000000000000000).toString();
}

async function getCustomerUniqueID() {
  const result = await db.query('SELECT COUNT(*) AS cnt FROM customers');
  const count = parseInt(result.rows[0].cnt);
  let prefix = 'CUS';
  const digits = count === 0 ? 1 : Math.ceil(Math.log10(count + 1));
  const zeros = Math.max(0, 6 - digits);
  return prefix + '0'.repeat(zeros) + (count + 1);
}

function paginate(req) {
  const page     = Math.max(1, parseInt(req.query.page)     || 1);
  const pageSize = Math.min(500, parseInt(req.query.pageSize) || 50);
  const offset   = (page - 1) * pageSize;
  return { page, pageSize, offset };
}

// GET /api/Customer/GetCustomer              -> all (paginated)
// GET /api/Customer/GetCustomer?cId=         -> by numeric Id (single)
// GET /api/Customer/GetCustomer?customerId=  -> by CustomerID string (single)
// GET /api/Customer/GetCustomer?search=      -> search name/ref/phone (paginated)
router.get('/GetCustomer', async (req, res) => {
  const { cId, customerId, search } = req.query;
  try {
    if (cId) {
      const result = await db.query('SELECT * FROM customers WHERE "Id" = $1 LIMIT 1', [parseInt(cId)]);
      return res.json({ Status: true, ErrorMessage: '', Response: result.rows[0] || null });
    }
    if (customerId) {
      const result = await db.query('SELECT * FROM customers WHERE "CustomerID" = $1 LIMIT 1', [customerId]);
      return res.json({ Status: true, ErrorMessage: '', Response: result.rows[0] || null });
    }
    const { pageSize, offset } = paginate(req);
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      const [data, count] = await Promise.all([
        db.query('SELECT * FROM customers WHERE "CustomerName" ILIKE $1 OR "CustomerRef" ILIKE $1 OR "CustomerPone" ILIKE $1 ORDER BY "Id" DESC LIMIT $2 OFFSET $3', [term, pageSize, offset]),
        db.query('SELECT COUNT(*) AS cnt FROM customers WHERE "CustomerName" ILIKE $1 OR "CustomerRef" ILIKE $1 OR "CustomerPone" ILIKE $1', [term]),
      ]);
      return res.json({ Status: true, ErrorMessage: '', Response: data.rows, Total: parseInt(count.rows[0].cnt) });
    }
    const [data, count] = await Promise.all([
      db.query('SELECT * FROM customers ORDER BY "Id" DESC LIMIT $1 OFFSET $2', [pageSize, offset]),
      db.query('SELECT COUNT(*) AS cnt FROM customers'),
    ]);
    return res.json({ Status: true, ErrorMessage: '', Response: data.rows, Total: parseInt(count.rows[0].cnt) });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

// GET /api/Customer/getUserBasedCustomer?userId=&page=&pageSize=&search=
router.get('/getUserBasedCustomer', async (req, res) => {
  const { userId, search } = req.query;
  const { pageSize, offset } = paginate(req);
  try {
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      const [data, count] = await Promise.all([
        db.query('SELECT * FROM customers WHERE "UserID" = $1 AND ("CustomerName" ILIKE $2 OR "CustomerRef" ILIKE $2 OR "CustomerPone" ILIKE $2) ORDER BY "Id" DESC LIMIT $3 OFFSET $4', [userId, term, pageSize, offset]),
        db.query('SELECT COUNT(*) AS cnt FROM customers WHERE "UserID" = $1 AND ("CustomerName" ILIKE $2 OR "CustomerRef" ILIKE $2 OR "CustomerPone" ILIKE $2)', [userId, term]),
      ]);
      return res.json({ Status: true, ErrorMessage: '', Response: data.rows, Total: parseInt(count.rows[0].cnt) });
    }
    const [data, count] = await Promise.all([
      db.query('SELECT * FROM customers WHERE "UserID" = $1 ORDER BY "Id" DESC LIMIT $2 OFFSET $3', [userId, pageSize, offset]),
      db.query('SELECT COUNT(*) AS cnt FROM customers WHERE "UserID" = $1', [userId]),
    ]);
    return res.json({ Status: true, ErrorMessage: '', Response: data.rows, Total: parseInt(count.rows[0].cnt) });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

// GET /api/Customer/getAdminBasedCustomer?companyId=&page=&pageSize=&search=
router.get('/getAdminBasedCustomer', async (req, res) => {
  const { companyId, search } = req.query;
  const { pageSize, offset } = paginate(req);
  try {
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      const [data, count] = await Promise.all([
        db.query('SELECT * FROM customers WHERE "CompanyId" = $1 AND ("CustomerName" ILIKE $2 OR "CustomerRef" ILIKE $2 OR "CustomerPone" ILIKE $2) ORDER BY "Id" DESC LIMIT $3 OFFSET $4', [companyId, term, pageSize, offset]),
        db.query('SELECT COUNT(*) AS cnt FROM customers WHERE "CompanyId" = $1 AND ("CustomerName" ILIKE $2 OR "CustomerRef" ILIKE $2 OR "CustomerPone" ILIKE $2)', [companyId, term]),
      ]);
      return res.json({ Status: true, ErrorMessage: '', Response: data.rows, Total: parseInt(count.rows[0].cnt) });
    }
    const [data, count] = await Promise.all([
      db.query('SELECT * FROM customers WHERE "CompanyId" = $1 ORDER BY "Id" DESC LIMIT $2 OFFSET $3', [companyId, pageSize, offset]),
      db.query('SELECT COUNT(*) AS cnt FROM customers WHERE "CompanyId" = $1', [companyId]),
    ]);
    return res.json({ Status: true, ErrorMessage: '', Response: data.rows, Total: parseInt(count.rows[0].cnt) });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

// POST /api/Customer/createCustomer
router.post('/createCustomer', async (req, res) => {
  const { Response: cust } = req.body;
  try {
    const existing = await db.query(
      'SELECT * FROM customers WHERE "CustomerRef" = $1 LIMIT 1',
      [cust.CustomerRef]
    );
    if (existing.rows.length > 0) {
      return res.json({ Status: false, ErrorMessage: 'Customer Reference No. Already Exist' });
    }

    const randID = generateRandomId();
    const customerId = await getCustomerUniqueID();
    const customerIdUnique = customerId + '_' + randID;

    await db.query(
      `INSERT INTO customers
        ("CustomerID","CompanyId","UserID","CustomerName","CustomerPone","CustomerRef","cYear","cMonth","CompletedCount","isCompleted")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,0,'No')`,
      [customerIdUnique, cust.CompanyId, cust.UserID, cust.CustomerName, cust.CustomerPone, cust.CustomerRef, cust.cYear, cust.cMonth]
    );

    const dockets = await db.query('SELECT * FROM dockets WHERE "CompanyId" = $1', [cust.CompanyId]);
    for (const docket of dockets.rows) {
      await db.query(
        `INSERT INTO customer_datas ("CustomerID","DocketId","CompanyId","UserID","DocumentName","DocumentSeqNo","ScaneCount","IsCompletd")
         VALUES ($1,$2,$3,$4,$5,$6,0,'No')`,
        [customerIdUnique, docket.DocketId, cust.CompanyId, cust.UserID, docket.DocumentName, docket.DocumentSeqNo]
      );
    }

    return res.json({ Status: true, ErrorMessage: '' });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

// POST /api/Customer/updateCustomer?id=
router.post('/updateCustomer', async (req, res) => {
  const id = parseInt(req.query.id);
  const { Response: cust } = req.body;
  try {
    await db.query(
      `UPDATE customers SET "CompanyId"=$1,"CustomerName"=$2,"CustomerPone"=$3,"CustomerRef"=$4 WHERE "Id"=$5`,
      [cust.CompanyId, cust.CustomerName, cust.CustomerPone, cust.CustomerRef, id]
    );
    return res.json({ Status: true, ErrorMessage: '' });
  } catch (ex) {
    return res.json({ Status: false, ErrorMessage: ex.message });
  }
});

module.exports = router;
