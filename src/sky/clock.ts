import type { Time } from "../world/light.ts";

export const TIMES: Time[] = ["morning", "day", "sunset", "night"];

export type Sky = { phase: Time; sunrise: number; sunset: number; minutes: number };

declare global {
  interface Window {
    gurugramSky: (at?: Date) => Sky;
  }
}

/**
 * Where the sun is over Gurugram (28.46 N, 77.03 E), whatever the visitor's own time zone.
 * It is a string because it has to run in <head>, before the first paint, and the app then uses the same copy.
 */
export const CLOCK = `
window.gurugramSky = function (at) {
  var ist = new Date((at || new Date()).getTime() + 330 * 60000);
  var start = Date.UTC(ist.getUTCFullYear(), 0, 0);
  var day = Math.floor((ist.getTime() - start) / 86400000);
  var rad = Math.PI / 180;
  var lat = 28.46 * rad;
  var tilt = 23.44 * rad * Math.sin((2 * Math.PI * (284 + day)) / 365);
  var b = (2 * Math.PI * (day - 81)) / 364;
  var drift = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  var noon = 720 + 4 * (82.5 - 77.03) - drift;
  var half = (Math.acos((Math.sin(-0.833 * rad) - Math.sin(lat) * Math.sin(tilt)) / (Math.cos(lat) * Math.cos(tilt))) / rad) * 4;
  var minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  var up = noon - half, down = noon + half;
  var phase = minutes < up - 25 || minutes >= down + 25 ? "night" : minutes < up + 150 ? "morning" : minutes < down - 70 ? "day" : "sunset";
  return { phase: phase, sunrise: up, sunset: down, minutes: minutes };
};
(function () {
  var asked = new URLSearchParams(location.search).get("time");
  var known = ["morning", "day", "sunset", "night"].indexOf(asked) >= 0;
  document.documentElement.dataset.time = known ? asked : window.gurugramSky().phase;
})();
`;

/** 1002 minutes as "4:42 pm". */
export const clock = (m: number) => {
  const h = Math.floor(m / 60) % 24;
  return `${h % 12 || 12}:${String(Math.floor(m % 60)).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};
