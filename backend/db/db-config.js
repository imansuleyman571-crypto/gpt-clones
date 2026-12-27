import mysql from "mysql2/promise";
import dotenv from "dotenv";

const result = dotenv.config();

console.log("ENV FILE:", result.error ? "NOT FOUND" : "LOADED");

console.log("DB_HOST:", process.env.DB_HOST);
console.log("DB_USER:", process.env.DB_USER);
console.log("DB_NAME:", process.env.DB_NAME);
console.log("PASSWORD EXISTS:", !!process.env.DB_PASSWORD);

const dbConnection = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

export default dbConnection;
