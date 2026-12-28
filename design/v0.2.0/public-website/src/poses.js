// Poses of LUX as joint angles in radians. The rendered pictures use the same ones (art-source/cast.js).
export const POSES = {
  idle: {head:[0,0,0],shoulderR:[0.08,0,0.3],shoulderL:[0.08,0,-0.3],elbowR:[-0.35,0,-0.12],elbowL:[-0.35,0,0.12]},
  wave: {head:[0.02,0.05,-0.08],shoulderR:[-0.55,0,1.75],shoulderL:[0.08,0,-0.34],elbowR:[-0.35,0,0.95],elbowL:[-0.4,0,0.14],handR:[0,0,0.1]},
  point: {head:[0,0.22,-0.05],shoulderR:[-0.35,0,1.75],shoulderL:[0.15,0,-0.75],elbowR:[-0.1,0,0.15],elbowL:[-0.4,0,1.75]},
  present: {head:[0.02,0,0.06],shoulderR:[-0.35,0,0.95],shoulderL:[-0.35,0,-0.95],elbowR:[-0.9,0,0.5],elbowL:[-0.9,0,-0.5],handR:[-0.5,0,0],handL:[-0.5,0,0]},
  think: {head:[-0.08,0.2,-0.13],shoulderR:[-0.95,0,0.35],shoulderL:[-0.5,0,-0.25],elbowR:[-1.75,0,-0.55],elbowL:[-1.35,0.2,1.2]},
  celebrate: {y:0.2,body:[-0.06,0,0.04],head:[-0.1,0,0.05],shoulderR:[0,0,2.5],shoulderL:[0,0,-2.5],elbowR:[0,0,0.3],elbowL:[0,0,-0.3],hipR:[-0.5,0,0.25],kneeR:[0.7,0,0],hipL:[0.2,0,-0.2],kneeL:[0.5,0,0]},
  walk: {body:[0.05,0,0],head:[-0.03,0,0],shoulderR:[0,0,0.26],shoulderL:[0,0,-0.26],elbowR:[-0.6,0,-0.1],elbowL:[-0.6,0,0.1]},
  run: {y:0.08,body:[0.18,0.1,0],head:[-0.12,0.1,0],shoulderR:[0.95,0,0.3],shoulderL:[-1,0,-0.3],elbowR:[-1.4,0,0],elbowL:[-1.5,0,0],hipR:[-1,0,0],kneeR:[0.7,0,0],hipL:[0.75,0,0],kneeL:[1,0,0]},
};
export const HANDS = { wave: { R: "open", L: "open" }, point: { R: "point" }, present: { R: "open", L: "open" }, think: { R: "point" }, celebrate: { R: "open", L: "open" }, idle: { R: "open", L: "open" }, walk: { R: "open", L: "open" }, run: {} };
export const FACE = { idle: ["open", "smile"], wave: ["open", "smile"], point: ["wink", "smile"], present: ["happy", "grin"], think: ["think", "flat"], celebrate: ["happy", "grin"], walk: ["open", "smile"], run: ["focus", "flat"] };
