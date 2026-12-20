// Proposed English readings by stable RV number. Each row spans 16 IDs.
// Multiple letters are alternative readings, in no order of preference.
const rows = [
  'V P XV C Z Z Z V V MEV Y VE VE V NP P',
  'Z Z Y Y Y Y Y C C X X EV E Q V VE',
  'N N X X X X NZ NC V V V V V V VE VE',
  'V V VE VE V V V VE E E E E Q Q QEX E',
  'Z Z Z Z Z V V M M M M M M C C XC',
  'X X X X X N N DN DN N N T T E E EV',
  'E E E QV VE QV VE E E E E V E EV VE E',
  'E Q VE V QE V V VE VE V VE VE V VE VE E',
  'V V V VE VE V V V VE V VE VE VE VE QV QV',
  'VE VE VE VE V VE V V Q Q Q Q Q Q QT QT',
  'Q Q XQ QD NT TV T XTC XTC T T T N N N N',
  'DN NQD N ND D D EV Q E EV E QE E E EV EV',
  'E E E E E E EV EV EQV E E EV EV E EV EQV',
  'VE EV E E E E E EV E EV E E E EV E E',
  'VE V EQ EV EV EV E EV E EV V E E E EV EV',
  'E E EV E EV EV E EV E E EV EV EV E EV VE',
  'V V VE V VE VE V VE VE VE VE V VE V VE VE',
  'VE VE N VE V VE VE VE VE VE V N N N VE VE',
  'T VE VE V V VE V VE VE Q VE T V VE VE V',
  'VE V V V V V VE V V V VP QV P V V V',
  'V V V VE VE VE VE V QV VE VE M VE ZN V V',
  'VE V VE V VE NV T EV EV V EV EV V VE V VE',
  'E E E E EV EV E E E E EV E E E E EV',
  'EV E E EV E E E E VE EV EV VE EV E E E',
  'E E EV E EV EV E EV E E E EV E EV E E',
  'E E E E E E E E E V EV QV E E EV EV',
  'EV E E E E E E E E E E E E E E E',
  'E EV EQ EV E E E E E E E E EV EV E E',
  'E E E E E E E E EV E E E E E E E',
  'EV E E E E E E E EV E E E E E E E',
  'E EV E EV EV EV E E E E E E EV EV E E',
  'EV E E EV EV EV E E EV E EV E E EV EQ E'
];
const readings = rows.flatMap(row => row.split(' '));
if (rows.length !== 32 || rows.some(row => row.split(' ').length !== 16))
  throw Error('Invalid teaching class table');

export function teachingClasses(id) {
  if (!/^RV-\d{3}$/.test(id)) return [];
  return [...(readings[Number(id.slice(3))-1] ?? '')];
}
