const {test} = require("node:test");
const assert = require("node:assert/strict");
const {fixture,a,b,extra} = require("../scripts/isolated-fixture.cjs");

test("link invitations require a website account, preserve existing roles and can only be used once", async t => {
  const {db} = await fixture();
  t.after(() => db.close());
  const as = (actor, sql, parameters = [], authRole = "authenticated") => db.transaction(async tx => {
    await tx.exec("set local role " + authRole);
    await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[actor]);
    return (await tx.query(sql,parameters)).rows[0]?.value;
  });
  const create = "select public.create_trip_link_invite($1,$2) value";
  const preview = "select public.preview_trip_link_invite($1) value";
  const accept = "select public.accept_trip_link_invite($1) value";
  await assert.rejects(as(b,create,[extra,"editor"]), /invite_forbidden/);
  await assert.rejects(as(a,create,[extra,"owner"]), /invite_forbidden/);
  const previous = await as(a,create,[extra,"editor"]);
  const token = await as(a,create,[extra,"viewer"]);
  assert.match(token,/^[0-9a-f]{64}$/);
  await assert.rejects(as(b,preview,[previous]), /invite_unavailable/);
  await assert.rejects(as("",preview,[token],"anon"), /permission denied/);
  assert.equal((await as(b,preview,[token])).role,"viewer");
  assert.equal((await as(a,accept,[token])).role,"owner");
  assert.deepEqual(await as(b,accept,[token]),{trip_id:extra,role:"viewer"});
  await assert.rejects(as(b,accept,[token]), /invite_unavailable/);
  await assert.rejects(as(b,"select * from voyage_private.trip_link_invites"), /permission denied/);
  const next = await as(a,create,[extra,"editor"]);
  assert.equal((await as(b,accept,[next])).role,"viewer");
  await db.query("update public.trips set archived_at=now() where id=$1",[extra]);
  await assert.rejects(as(b,accept,[next]), /invite_unavailable/);
});
