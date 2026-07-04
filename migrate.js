/**
 * Migration script: MSSQL (localhost/docboxnew) → PostgreSQL (localhost/docbox)
 * Replaces ALL existing data. Run once: node migrate.js
 */
require('dotenv').config();
const sql = require('mssql');
const { Pool } = require('pg');

const mssqlConfig = {
  server:            'localhost',
  database:          'docbox',
  user:              'sa',
  password:          'Admin@1234',
  connectionTimeout: 60000,
  requestTimeout:    300000,
  options: {
    trustServerCertificate: true,
    encrypt:                false,
  },
};

const pg = new Pool({
  host:     process.env.DB_HOST,
  port:     parseInt(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function migrate() {
  console.log('Connecting to MSSQL...');
  await sql.connect(mssqlConfig);
  console.log('Connected to MSSQL ✓');

  // ── Clear all existing data (order matters: child tables first) ────────────
  console.log('\nClearing existing PostgreSQL data...');
  await pg.query('TRUNCATE TABLE document_details RESTART IDENTITY CASCADE');
  await pg.query('TRUNCATE TABLE customer_datas   RESTART IDENTITY CASCADE');
  await pg.query('TRUNCATE TABLE customers        RESTART IDENTITY CASCADE');
  await pg.query('TRUNCATE TABLE dockets          RESTART IDENTITY CASCADE');
  await pg.query('TRUNCATE TABLE user_lists       RESTART IDENTITY CASCADE');
  await pg.query('TRUNCATE TABLE companies        RESTART IDENTITY CASCADE');
  console.log('All tables cleared ✓');

  // ── Companies ──────────────────────────────────────────────────────────────
  console.log('\nMigrating Companies...');
  const companies = await sql.query('SELECT * FROM docbox.Company');
  for (const row of companies.recordset) {
    await pg.query(
      `INSERT INTO companies ("CompanyId","CompanyName","CompanyLogoPath") VALUES ($1,$2,$3)`,
      [row.CompanyId, row.CompanyName, row.CompanyLogoPath]
    );
  }
  console.log(`  ${companies.recordset.length} companies migrated ✓`);

  // ── UserLists ──────────────────────────────────────────────────────────────
  console.log('Migrating UserLists...');
  const users = await sql.query('SELECT * FROM docbox.UserList');
  for (const row of users.recordset) {
    await pg.query(
      `INSERT INTO user_lists
        ("Id","CompanyId","CompanyName","UserName","UserPone","UserEmail","UserType","UserLogin","UserPassword","UserID")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [row.Id, row.CompanyId, row.CompanyName, row.UserName, row.UserPone,
       row.UserEmail, row.UserType, row.UserLogin, row.UserPassword, row.UserID]
    );
  }
  console.log(`  ${users.recordset.length} users migrated ✓`);

  // ── Customers ──────────────────────────────────────────────────────────────
  console.log('Migrating Customers...');
  const customers = await sql.query('SELECT * FROM docbox.Customer');
  let custCount = 0;
  for (const row of customers.recordset) {
    await pg.query(
      `INSERT INTO customers
        ("Id","CustomerID","CompanyId","UserID","CustomerName","CustomerPone","CustomerRef",
         "cYear","cMonth","CompletedCount","isCompleted","LastUpdate","UpdatedBy")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [row.Id, row.CustomerID, row.CompanyId, row.UserID, row.CustomerName,
       row.CustomerPone, row.CustomerRef, row.cYear, row.cMonth,
       row.CompletedCount || 0, row.isCompleted, row.LastUpdate, row.UpdatedBy]
    );
    custCount++;
    if (custCount % 5000 === 0) console.log(`  ...${custCount} customers done`);
  }
  console.log(`  ${custCount} customers migrated ✓`);

  // ── Dockets ────────────────────────────────────────────────────────────────
  console.log('Migrating Dockets...');
  const dockets = await sql.query('SELECT * FROM docbox.Docket');
  for (const row of dockets.recordset) {
    await pg.query(
      `INSERT INTO dockets ("Id","DocketId","DocumentName","DocumentSeqNo","CompanyId","CompanyName")
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [row.Id, row.DocketId, row.DocumentName, row.DocumentSeqNo, row.CompanyId, row.CompanyName]
    );
  }
  console.log(`  ${dockets.recordset.length} dockets migrated ✓`);

  // ── CustomerDatas ──────────────────────────────────────────────────────────
  console.log('Migrating CustomerDatas...');
  const cdatas = await sql.query('SELECT * FROM docbox.CustomerData');
  let cdCount = 0;
  for (const row of cdatas.recordset) {
    await pg.query(
      `INSERT INTO customer_datas
        ("Id","CustomerID","DocketId","CompanyId","UserID","DocumentName","DocumentSeqNo","ScaneCount","IsCompletd")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [row.Id, row.CustomerID, row.DocketId, row.CompanyId, row.UserID,
       row.DocumentName, row.DocumentSeqNo, row.ScaneCount || 0, row.IsCompletd]
    );
    cdCount++;
    if (cdCount % 50000 === 0) console.log(`  ...${cdCount} customer_datas done`);
  }
  console.log(`  ${cdCount} customer_datas migrated ✓`);

  // ── DocumentDetails ────────────────────────────────────────────────────────
  console.log('Migrating DocumentDetails...');
  const docs = await sql.query('SELECT * FROM docbox.DocumentDetail');
  let docCount = 0;
  for (const row of docs.recordset) {
    await pg.query(
      `INSERT INTO document_details
        ("Id","CustomerID","DocketId","UserID","CompanyId","UploadedBy","DocumentPath","DocumentType","UploadedOn")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [row.Id, row.CustomerID, row.DocketId, row.UserID, row.CompanyId,
       row.UploadedBy, row.DocumentPath, row.DocumentType, row.UploadedOn]
    );
    docCount++;
    if (docCount % 50000 === 0) console.log(`  ...${docCount} document_details done`);
  }
  console.log(`  ${docCount} document_details migrated ✓`);

  // ── Reset sequences ────────────────────────────────────────────────────────
  console.log('\nResetting sequences...');
  await pg.query(`SELECT setval(pg_get_serial_sequence('user_lists','Id'),       COALESCE((SELECT MAX("Id") FROM user_lists),1))`);
  await pg.query(`SELECT setval(pg_get_serial_sequence('customers','Id'),        COALESCE((SELECT MAX("Id") FROM customers),1))`);
  await pg.query(`SELECT setval(pg_get_serial_sequence('dockets','Id'),          COALESCE((SELECT MAX("Id") FROM dockets),1))`);
  await pg.query(`SELECT setval(pg_get_serial_sequence('customer_datas','Id'),   COALESCE((SELECT MAX("Id") FROM customer_datas),1))`);
  await pg.query(`SELECT setval(pg_get_serial_sequence('document_details','Id'), COALESCE((SELECT MAX("Id") FROM document_details),1))`);
  console.log('Sequences reset ✓');

  await sql.close();
  await pg.end();
  console.log('\nMigration complete! All data replaced.');
}

migrate().catch(err => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
