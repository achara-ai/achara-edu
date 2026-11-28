
import assert from "node:assert/strict";
import {normalizeSpeechText} from "../src/lib/normalizeSpeech";

assert.equal(
  normalizeSpeechText("Welcome to ĀCHĀRA."),
  "Welcome to Aacharaa."
);

assert.equal(
  normalizeSpeechText("ĀCHĀRA","kn"),
  "ಆಚಾರಾ"
);

assert.equal(
  normalizeSpeechText("ĀCHĀRA","hi"),
  "आचारा"
);

assert.equal(
  normalizeSpeechText("90°","en"),
  "ninety degrees"
);

assert.equal(
  normalizeSpeechText("90 D E G R E E","kn"),
  "90 ಡಿಗ್ರಿ"
);

assert.equal(
  normalizeSpeechText("37°C","en"),
  "37 degrees Celsius"
);

assert.equal(
  normalizeSpeechText("DNA and ATP"),
  "DNA and ATP"
);

assert.equal(
  normalizeSpeechText("25%"),
  "25 percent"
);

console.log("All pronunciation tests passed.");
