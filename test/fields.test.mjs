import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../extension/fields.js';
const { classify, isBlocked, pickOption, valueFor } = globalThis.VazifaFields;
const f = (label, extra = {}) => ({ label, name: '', id: '', placeholder: '', type: 'text', ...extra });

test('recognises the fields Indian scholarship forms use', () => {
  const cases = { 'Full Name of Applicant *': 'name', "Father's Name": 'fatherName', "Mother's Name": 'motherName', 'Date of Birth (DD/MM/YYYY)': 'dob',
    'Mobile Number': 'phone', 'Email ID': 'email', 'Annual Family Income (Rs.)': 'income', 'Gender': 'gender', 'Category/Caste': 'category', 'State of Domicile': 'state',
    'District': 'district', 'Pin Code': 'pincode', 'Class 10 Percentage': 'marks10', '12th / HSC %': 'marks12', 'Name of Institution': 'institute', 'Course Name': 'courseName', 'Permanent Address': 'address' };
  for (const [label, key] of Object.entries(cases)) assert.equal(classify(f(label)), key, label);
});

test('falls back to the field name or id when there is no label', () => {
  assert.equal(classify(f('', { name: 'father_name' })), 'fatherName');
  assert.equal(classify(f('', { id: 'txtMobileNo' })), 'phone');
});

test('never touches passwords, OTPs, captchas, Aadhaar, bank, declarations or files', () => {
  for (const d of [f('Password', { type: 'password' }), f('Enter OTP'), f('Captcha code'), f('Aadhaar Number'), f('Bank Account Number'), f('IFSC Code'), f('PAN Card No'),
    f('I hereby declare that the information is true', { type: 'checkbox' }), f('Upload marksheet', { type: 'file' }), f('Name as per Aadhaar', { type: 'password' }), f('x', { type: 'hidden' })])
    assert.ok(isBlocked(d) && classify(d) === null, d.label);
});

test('does not mix up look-alike fields', () => {
  assert.equal(classify(f('Name of Bank')), null);
  assert.equal(classify(f("Father's Mobile Number")), null);
  assert.equal(classify(f("Father's Occupation")), null);
  assert.equal(classify(f('Name of Scholarship')), null);
  assert.equal(classify(f('Bank State')), null);
});

test('picks the right dropdown option and leaves it alone when nothing fits', () => {
  assert.equal(pickOption(['--Select--', 'Male', 'Female', 'Transgender'], 'female'), 2);
  assert.equal(pickOption(['Select', 'Scheduled Caste (SC)', 'Scheduled Tribe (ST)', 'OBC', 'General'], 'ST'), 2);
  assert.equal(pickOption(['Select', 'MAHARASHTRA', 'GOA'], 'Maharashtra'), 1);
  assert.equal(pickOption(['Select', 'Yes', 'No'], 'Maharashtra'), -1);
});

test('formats values the way the field asks', () => {
  const p = { dob: '2008-01-02', income: 350000, name: 'Asha' };
  assert.equal(valueFor('dob', p, f('DOB', { type: 'date' })), '2008-01-02');
  assert.equal(valueFor('dob', p, f('DOB (DD/MM/YYYY)')), '02/01/2008');
  assert.equal(valueFor('dob', p, f('DOB', { placeholder: 'dd-mm-yyyy' })), '02-01-2008');
  assert.equal(valueFor('income', p, f('Income')), '350000');
  assert.equal(valueFor('email', p, f('Email')), null);
});

test('reads a label without the dropdown options nested inside it', () => {
  const t = s => ({ nodeType: 3, textContent: s }), el = (tagName, ...childNodes) => ({ nodeType: 1, tagName, childNodes });
  const label = el('LABEL', t('State of '), el('B', t('Domicile')), t(' '), el('SELECT', el('OPTION', t('Select')), el('OPTION', t('Bank of Goa'))));
  assert.equal(globalThis.VazifaFields.labelText(label), 'State of Domicile');
  assert.equal(classify(f(globalThis.VazifaFields.labelText(label))), 'state');
});

test('knows the common misspellings of Aadhaar', () => {
  for (const l of ['Aadhar No', 'Adhar Number', 'Adhaar Card']) assert.ok(isBlocked(f(l)), l);
});
