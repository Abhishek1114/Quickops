import { describe, expect, it } from "vitest";
import { SKILLS } from "../lib/types";

function validate(input: any) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  const title=typeof input.title==="string"?input.title.trim():"";
  return title.length>=3 && title.length<=120 &&
    [1,2,3].includes(input.priority) &&
    typeof input.skill==="string" && (SKILLS as readonly string[]).includes(input.skill) &&
    Number.isInteger(input.effortPoints) && input.effortPoints>=1 && input.effortPoints<=5;
}
describe("request validation contract",()=>{
  it("accepts valid request fields",()=>expect(validate({title:"Fix API",priority:1,skill:"api",effortPoints:3})).toBe(true));
  it.each([
    [{title:"No",priority:1,skill:"api",effortPoints:1}],
    [{title:"Valid title",priority:4,skill:"api",effortPoints:1}],
    [{title:"Valid title",priority:1,skill:"unknown",effortPoints:1}],
    [{title:"Valid title",priority:1,skill:"api",effortPoints:6}],
    [null], [[]]
  ])("rejects malformed values", value=>expect(validate(value)).toBe(false));
});