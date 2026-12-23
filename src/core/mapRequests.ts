import { DEFAULT_SCENARIO, enumerateRequests } from './scenario';
import { SCENES } from './scenes';

// mfa affects none of the requirements, so it is pinned to one value rather than
// doubling the number of columns in the map for nothing. The hours are the two edges
// of the business-hours window and the hour on each side of them, so the grid shows
// the decision actually flipping rather than sampling the middle of the day twice.
export const MAP_HOURS = [8, 9, 17, 18];
export const MAP_REQUESTS = enumerateRequests(DEFAULT_SCENARIO, MAP_HOURS, [true]);
// The request the page opens on: the one the engines split over once every rule is in force.
export const OPENING_REQ = SCENES[0].req;
export const OPENING_INDEX = MAP_REQUESTS.findIndex(
  (r) =>
    r.subject === OPENING_REQ.subject &&
    r.action === OPENING_REQ.action &&
    r.resource === OPENING_REQ.resource &&
    r.context.hour === OPENING_REQ.context.hour,
);
