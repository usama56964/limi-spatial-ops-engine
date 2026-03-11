const bcrypt = require("bcrypt");

const SALT_ROUNDS = 10;

async function hashPassword(value) {
  return bcrypt.hash(value, SALT_ROUNDS);
}

async function comparePassword(plainValue, hashedValue) {
  return bcrypt.compare(plainValue, hashedValue);
}

module.exports = {
  hashPassword,
  comparePassword
};