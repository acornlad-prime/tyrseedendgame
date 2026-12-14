import {isDeepStrictEqual} from 'node:util';
/** Exact mode preserves distinctions such as automatic versus required defense. */
export function publicCommandPayloadMatches(candidate,requested,{exact=false}={}){
 return exact?isDeepStrictEqual(candidate,requested):Object.entries(requested).every(([key,value])=>isDeepStrictEqual(candidate[key],value));
}
