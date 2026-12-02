// Reads one mock exam .md file and turns it into questions + answer key.
const fs = require("fs");

// remove the ** bold marks, keep single * (italics) and $math$
function clean(text) {
  return text.replace(/\*\*/g, "").replace(/\\\./g, ".").trim();
}

function parseQuestions(text) {
  // only look at the part before the "Answer Key" heading
  const cut = text.search(/^#+\s*Answer Key/im);
  const body = cut === -1 ? text : text.slice(0, cut);
  const lines = body.split("\n");

  const questions = [];
  let current = null;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    const q = line.match(/^\*\*(\d+)\.(.*)$/);
    const c = line.match(/^\*\s+([A-Fa-f])[.)]\s*(.*)$/);

    if (q) {
      current = { number: Number(q[1]), question: clean(q[2]), choices: [] };
      questions.push(current);
    } else if (c && current) {
      current.choices.push({ letter: c[1].toUpperCase(), text: clean(c[2]) });
    } else if (current && current.choices.length === 0 && !line.startsWith("#")) {
      // the question continues on the next line
      current.question += " " + clean(line);
    }
  }
  return questions;
}

function parseKey(text) {
  const cut = text.search(/^#+\s*Answer Key/im);
  const part = cut === -1 ? text : text.slice(cut);
  const key = {};
  const re = /(\d+)\\?\.\s*\*\*([A-Fa-f])\*\*/g;
  let m;
  while ((m = re.exec(part))) key[m[1]] = m[2].toUpperCase();
  return key;
}

module.exports = { parseQuestions, parseKey };

// For a separate key file that looks like "1. A" on each line
function parseSimpleKey(text) {
  const key = {};
  for (const m of text.matchAll(/(\d+)\.\s*\**([A-Fa-f])\b/g)) key[m[1]] = m[2].toUpperCase();
  return key;
}
module.exports.parseSimpleKey = parseSimpleKey;
