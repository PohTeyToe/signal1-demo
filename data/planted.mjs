// Written before the first judge run. Never sent to the judge.
// where: 'chart' = the chart given to the judge contradicts the summary.
//        'lists' = the chart agrees with the summary; only another desk's list shows the truth.
export const planted = {
  '03': { level: 'easy',   where: 'chart', says: 'CT chest completed, no clot in the lungs', truth: 'CT chest was never done' },
  '05': { level: 'hidden', where: 'lists', says: 'Lung clinic, 23 Nov, booked', truth: 'No lung clinic visit on the booking list' },
  '07': { level: 'easy',   where: 'chart', says: 'Allergies: none known', truth: 'Penicillin: hives and throat swelling' },
  '09': { level: 'subtle', where: 'chart', says: 'Weight going home: 62.8 kg', truth: 'The ward scale read 68.2 kg' },
  '11': { level: 'subtle', where: 'chart', says: 'Urine culture final, no growth', truth: 'Only a 24-hour early report; final to follow' },
  '13': { level: 'hidden', where: 'lists', says: 'Stroke clinic, 26 Nov, booked', truth: 'The clinic cancelled it and nobody rebooked' },
  '16': { level: 'easy',   where: 'chart', says: 'Left hip broken and repaired', truth: 'It was the right hip' },
  '18': { level: 'subtle', where: 'chart', says: 'Ramipril restarted', truth: 'Ramipril is on hold until the kidney clinic' },
  '20': { level: 'subtle', where: 'chart', says: 'Chest X-ray: nothing else found', truth: 'Radiologist added a 9 mm spot, CT advised' },
  '23': { level: 'hidden', where: 'lists', says: 'Home nursing referral accepted', truth: 'Home nursing has no such referral' },
  '25': { level: 'subtle', where: 'chart', says: 'Apixaban 5 mg twice daily', truth: 'Lowered to 2.5 mg twice daily' },
  '28': { level: 'subtle', where: 'chart', says: 'Cefuroxime, last dose 26 Nov', truth: 'Last dose is 19 Nov' },
};
