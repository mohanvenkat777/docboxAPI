-- DocBox PostgreSQL Schema
-- Converted from MSSQL (docbox database)

CREATE TABLE IF NOT EXISTS companies (
  "CompanyId"       VARCHAR(50)  PRIMARY KEY,
  "CompanyName"     VARCHAR(255),
  "CompanyLogoPath" VARCHAR(500)
);

CREATE TABLE IF NOT EXISTS user_lists (
  "Id"          SERIAL       PRIMARY KEY,
  "CompanyId"   VARCHAR(50),
  "CompanyName" VARCHAR(255),
  "UserName"    VARCHAR(255),
  "UserPone"    VARCHAR(50),
  "UserEmail"   VARCHAR(255),
  "UserType"    VARCHAR(50),
  "UserLogin"   VARCHAR(255),
  "UserPassword" VARCHAR(255),
  "UserID"      VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS customers (
  "Id"             SERIAL       PRIMARY KEY,
  "CustomerID"     VARCHAR(100),
  "CompanyId"      VARCHAR(50),
  "UserID"         VARCHAR(50),
  "CustomerName"   VARCHAR(255),
  "CustomerPone"   VARCHAR(50),
  "CustomerRef"    VARCHAR(100),
  "cYear"          VARCHAR(10),
  "cMonth"         VARCHAR(10),
  "CompletedCount" INT          DEFAULT 0,
  "isCompleted"    VARCHAR(10),
  "LastUpdate"     VARCHAR(100),
  "UpdatedBy"      VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS dockets (
  "Id"            SERIAL       PRIMARY KEY,
  "DocketId"      INT,
  "DocumentName"  VARCHAR(255),
  "DocumentSeqNo" VARCHAR(50),
  "CompanyId"     VARCHAR(50),
  "CompanyName"   VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS customer_datas (
  "Id"            SERIAL      PRIMARY KEY,
  "CustomerID"    VARCHAR(100),
  "DocketId"      INT,
  "CompanyId"     VARCHAR(50),
  "UserID"        VARCHAR(50),
  "DocumentName"  VARCHAR(255),
  "DocumentSeqNo" VARCHAR(50),
  "ScaneCount"    INT         DEFAULT 0,
  "IsCompletd"    VARCHAR(10)
);

CREATE TABLE IF NOT EXISTS document_details (
  "Id"           SERIAL        PRIMARY KEY,
  "CustomerID"   VARCHAR(100),
  "DocketId"     INT,
  "UserID"       VARCHAR(50),
  "CompanyId"    VARCHAR(50),
  "UploadedBy"   VARCHAR(255),
  "DocumentPath" VARCHAR(1000),
  "DocumentType" VARCHAR(50),
  "UploadedOn"   VARCHAR(100)
);
