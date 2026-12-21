const test = require("node:test");
const assert = require("node:assert/strict");
const {findScheduleAddress,scheduleNavigation} = require("../daily-tools");

test("schedule navigation uses a verified saved address and selects the regional map", () => {
  const places = [{name:"海雲臺",address:"부산 해운대구"}];
  const map = scheduleNavigation({title:"海雲臺"},"釜山",places);
  assert.equal(map.provider,"NAVER");
  assert.equal(decodeURIComponent(new URL(map.url).pathname),"/p/search/부산 해운대구");
  const tokyo = scheduleNavigation({title:"雷門",address:"東京都台東区浅草"},"日本東京",[]);
  assert.equal(new URL(tokyo.url).searchParams.get("destination"),"東京都台東区浅草");
  assert.equal(new URL(tokyo.url).searchParams.get("api"),"1");
  assert.equal(findScheduleAddress({title:"海雲臺"},[...places,{name:"海雲臺",address:"不同地址"}]),"");
  assert.equal(new URL(scheduleNavigation({title:"A&B"},"東京").url).searchParams.get("destination"),"A&B 東京");
  assert.equal(scheduleNavigation({},"東京"),null);
});
