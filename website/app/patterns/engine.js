/* Lengths in mm. Angles in radians. In the carriage frame, +x is clockwise
   along the rail and -y points radially out. The plate is fixed. */
const TAU = 2*Math.PI;
const R = 100, SHOULDER = 107, LINK = 66, PITCH = 22, SAMPLES = 1200;
const {sin,cos,hypot} = Math;

// Drum angle u advances through one revolution for each winding.
// Phase keeps advancing. Only the radial cam oscillates, so its stroke
// stays bounded. PITCH controls the spacing between adjacent windings.
function cam(index, t) {
  const u = TAU*PITCH*t;
  const stroke = .5 - .5*cos(Math.PI*t);
  let a=.52, b=.395, phi;
  switch(index) {
    case 0: // interlocking wheels
      a=.68; b=.235; phi=-13*u+3.8*t; break;
    case 1: // precessing triangle
      a=.53; b=.38; phi=-3*u+2.15*t+.39*sin(6*u);break;
    case 2: // rounded square
      a=(.68-.185*stroke)/Math.pow(Math.pow(cos(u-Math.PI/4*t),14)+Math.pow(sin(u-Math.PI/4*t),14),1/14); b=.025; phi=-4*u;
      break;
    case 3: // clover
      a=.54+.055*sin(4*u); b=.34-.095*stroke; phi=4*u+1.7*t; break;
    case 4: // five streams
      a=.51+.094*stroke; b=.405-.094*stroke; phi=-5*u+3.24*t;break;
    case 5: // seven folds
      a=.51+.21*stroke; b=.404-.22*stroke; phi=-7*u+1.32*t;break;
    case 6: { // Five drops. Twist the narrow ends inward as the radius falls.
      const v=5*u-2.32*t;
      const r=.525-(.365-.055*stroke)*cos(v);
      const angle=.82-.51*sin(v)+.012*sin(2*v)-1.32*(r-.60)-.53;
      return {turn:u-.82,x:R*r*sin(angle),y:-R*r*cos(angle)};
    }
  }
  const lead=.82;
  return {turn:u-.82, x:R*(a*sin(lead)+b*sin(lead+phi)), y:-R*(a*cos(lead)+b*cos(lead+phi))};
}

// Equal links meet at the intersection of two circles. Stay on one
// assembly branch to eliminate elbow flips. No IK reach clamping.
function solve({turn,x,y}) {
  const dy = y+SHOULDER, d = hypot(x,dy);
  if (d<=0 || d>=LINK*2) throw new RangeError('Unreachable pose');
  const k = Math.sqrt(LINK*LINK-d*d/4)/d;
  return { turn, x,y, ex:x/2-dy*k, ey:-SHOULDER+dy/2+x*k,
    px:x*cos(turn)-y*sin(turn),py:x*sin(turn)+y*cos(turn) };
}

export { TAU, LINK, SHOULDER, PITCH, SAMPLES, cam, solve };
