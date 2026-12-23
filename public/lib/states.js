// Each state's own scholarship website. Every address was opened on 22 or 23 December 2026. States not listed here had no working one, so they get the national portal.
const NATIONAL = { name: 'National Scholarship Portal', url: 'https://scholarships.gov.in/', own: false };
const RESERVED = ['SC', 'ST', 'OBC', 'EBC', 'DNT'], BACKWARD = ['OBC', 'EBC', 'DNT'];
// [name, address, which categories it serves]. With no categories it serves everyone.
const SITES = {
  'Andhra Pradesh': [['Jnanabhumi', 'https://jnanabhumi.ap.gov.in/']], 'Arunachal Pradesh': [['Directorate of Higher and Technical Education', 'https://apdhte.nic.in/']], Assam: [['Directorate of Higher Education, Assam', 'https://directorateofhighereducation.assam.gov.in/']],
  // Bihar’s own application site had an out-of-date security certificate, so these are the departments that run it.
  Bihar: [['SC and ST Welfare Department, Bihar', 'https://state.bihar.gov.in/scstwelfare/', ['SC', 'ST']], ['BC and EBC Welfare Department, Bihar', 'https://state.bihar.gov.in/bcebcwelfare/', BACKWARD], ['Medhasoft, Government of Bihar', 'https://medhasoft.bihar.gov.in/']],
  Chandigarh: [['Department of Education, Chandigarh', 'https://chdeducation.gov.in/']], Chhattisgarh: [['Chhattisgarh Post Matric Scholarship', 'https://postmatric-scholarship.cg.nic.in/', RESERVED]],
  Delhi: [['Delhi Welfare of SC/ST/OBC department', 'https://scstwelfare.delhi.gov.in/', RESERVED], ['e-District Delhi', 'https://edistrict.delhigovt.nic.in/']],
  Goa: [['Goa CM Scholarship Portal', 'https://cmscholarship.goa.gov.in/']], Gujarat: [['Digital Gujarat', 'https://www.digitalgujarat.gov.in/']], Haryana: [['Har Chhatravratti', 'https://harchhatravratti.highereduhry.ac.in/']],
  'Himachal Pradesh': [['HP ePASS', 'https://hpepass.cgg.gov.in/']], Jharkhand: [['e-Kalyan', 'https://ekalyan.cgg.gov.in/', RESERVED]], Karnataka: [['Karnataka State Scholarship Portal', 'https://ssp.karnataka.gov.in/']],
  Kerala: [['e-Grantz', 'https://egrantz.kerala.gov.in/', RESERVED], ['Kerala DCE Scholarships', 'https://dcescholarship.kerala.gov.in/']],
  'Madhya Pradesh': [['MPTAAS', 'https://www.tribal.mp.gov.in/MPTAAS', ['SC', 'ST']], ['Madhya Pradesh State Scholarship Portal', 'https://hescholarship.mp.gov.in/']],
  Maharashtra: [['MahaDBT', 'https://mahadbt2.maharashtra.gov.in/']], Meghalaya: [['Department of Education, Meghalaya', 'https://megeducation.gov.in/']], Nagaland: [['Nagaland Common Scholarship Portal', 'https://scholarship.nagaland.gov.in/']],
  Odisha: [['Odisha State Scholarship Portal', 'https://scholarship.odisha.gov.in/']], Rajasthan: [['Rajasthan Scholarship Portal', 'https://sjmsnew.rajasthan.gov.in/scholarship/']], Sikkim: [['Sikkim Scholarship Services', 'https://scholarships.sikkim.gov.in/']],
  'Tamil Nadu': [['Tamil Nadu Backward Classes Welfare', 'https://bcmbcmw.tn.gov.in/', BACKWARD]], Telangana: [['Telangana ePASS', 'https://telanganaepass.cgg.gov.in/']], Tripura: [['Tripura Beneficiary Management System', 'https://bms.tripura.gov.in/']],
  'Uttar Pradesh': [['UP Scholarship', 'https://scholarship.up.gov.in/']], 'West Bengal': [['OASIS', 'https://oasis.wb.gov.in/', ['SC', 'ST', 'OBC']], ['Swami Vivekananda Merit-cum-Means Scholarship', 'https://svmcm.wb.gov.in/']],
};
export function portalFor(state, category) {
  const all = SITES[state] || [], hit = all.find(s => s[2]?.includes(category)) || all.find(s => !s[2]);
  return hit ? { name: hit[0], url: hit[1], own: true } : NATIONAL;
}
const suits = (row, p, keys, maybe) => Object.entries(keys).every(([k, answer]) => !row[k] || row[k].includes(p?.[answer]) || (maybe && (p?.[answer] ?? '') === '')), PAY = { levels: 'level', courses: 'course', genders: 'gender', categories: 'category' };
// Many schemes pay by class or course, so a student sees their own amount. While that is not known, they see the lowest one with a plus sign.
// A scheme that the states run has a date for each state, and sometimes one for each category or class. This gives a student their own.
export function forStudent(s, p) {
  if (s.amounts) { const { amounts, ...rest } = s, own = amounts.find(a => suits(a, p, PAY)), from = !own && amounts.some(a => suits(a, p, PAY, true)); return forStudent({ ...rest, amount: own ? own.amount : s.amount, ...(from && { from }) }, p); }
  if (!s.byState) return s; const { byState, ...rest } = s, e = byState[p?.state]?.find(x => suits(x, p, { for: 'category', levels: 'level' })); if (!e) return rest;
  const { deadline = null, dateNote, opened, fixBy, verifyBy, finalBy, soon, note, checked = s.checked, nsp } = e;
  return { ...rest, deadline, opened, fixBy, verifyBy, finalBy, checked, onPortal: !!nsp, ...(dateNote && { dateNote }), ...(soon && { soon, dateNote: 'Not open yet in your state' }), notes: note ? [note, ...s.notes] : s.notes };
}
// Some states take these forms on the national portal and not on their own.
export const linkFor = (s, p) => !s.stateRun ? { name: s.source, url: s.url, own: false } : forStudent(s, p).onPortal ? NATIONAL : portalFor(p.state, p.category);
