'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { app } = require('electron');

const BASKET_FILE_NAME = 'basket.json';
const SCHEMA_VERSION = 1;
const MAX_UNITS_PER_ITEM = 5;
const MAX_ITEM_ID = 1_000_000;
const MAX_DISTINCT_ITEMS = 500;
const ID_PATTERN = /^[1-9]\d{0,6}$/;

const getBasketFilePath = () => path.join(app.getPath('userData'), BASKET_FILE_NAME);

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype;

const isValidId = (key) => ID_PATTERN.test(key) && Number(key) <= MAX_ITEM_ID;

const isValidQuantity = (value) =>
  Number.isInteger(value) && value >= 1 && value <= MAX_UNITS_PER_ITEM;

const validateBasketStrict = (value) => {
  if (!isPlainObject(value)) {
    return null;
  }
  const entries = Object.entries(value);
  if (entries.length > MAX_DISTINCT_ITEMS) {
    return null;
  }
  const clean = {};
  for (const [key, quantity] of entries) {
    if (!isValidId(key) || !isValidQuantity(quantity)) {
      return null;
    }
    clean[key] = quantity;
  }
  return clean;
};

const sanitizeBasketFromDisk = (value) => {
  if (!isPlainObject(value)) {
    return {};
  }
  const clean = {};
  for (const [key, quantity] of Object.entries(value).slice(0, MAX_DISTINCT_ITEMS)) {
    if (isValidId(key) && isValidQuantity(quantity)) {
      clean[key] = quantity;
    }
  }
  return clean;
};

const readBasket = () => {
  const filePath = getBasketFilePath();
  let raw;
  try {
    raw = fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    if (error && error.code !== 'ENOENT') {
      console.warn(`[store] Could not read ${filePath}: ${error.message}`);
    }
    return {};
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    console.warn(`[store] ${filePath} contains invalid JSON; starting with an empty basket.`);
    return {};
  }

  if (!isPlainObject(parsed) || parsed.version !== SCHEMA_VERSION) {
    console.warn(`[store] ${filePath} has an unexpected schema; starting with an empty basket.`);
    return {};
  }

  return sanitizeBasketFromDisk(parsed.basket);
};

const writeBasket = (basket) => {
  const filePath = getBasketFilePath();
  const tempPath = `${filePath}.tmp`;
  const document = {
    version: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    basket,
  };
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(tempPath, JSON.stringify(document, null, 2), 'utf8');
    fs.renameSync(tempPath, filePath);
    return true;
  } catch (error) {
    console.warn(`[store] Could not write ${filePath}: ${error.message}`);
    return false;
  }
};

module.exports = {
  MAX_UNITS_PER_ITEM,
  readBasket,
  writeBasket,
  validateBasketStrict,
};
