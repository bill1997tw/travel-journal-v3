const {test}=require("node:test");
const assert=require("node:assert/strict");
const {production,preview}=require("../connector/environment");
const {configuration}=require("../api/connector");
const {v2Spec}=require("../connector/v2-contract");
const canonical="travel-journal-v3.vercel.app";
const live="fpwxlljsgltzfoutxtyx";
const prod={VERCEL_ENV:"production",VERCEL_PROJECT_ID:"prj_fixture",VERCEL_PROJECT_PRODUCTION_URL:canonical,
  CONNECTOR_V2_PRODUCTION:"enabled",CONNECTOR_PROD_PROJECT_ID:"prj_fixture",
  CONNECTOR_PROD_ORIGIN:"https://"+canonical,CONNECTOR_PROD_PROJECT_REF:live,
  CONNECTOR_PROD_DB_URL:"postgresql://voyage_runtime."+live+":synthetic@aws-0-fixture.pooler.supabase.com:6543/postgres",
  CONNECTOR_PROD_PEPPER:"synthetic-private-server-value-".repeat(2),
  CONNECTOR_PROD_PUBLISHABLE_KEY:"sb_publishable_"+"z".repeat(28)};
const qa="agbetfwlvfqrkdkkvyoz";
const qaPreview={VERCEL_ENV:"preview",VERCEL_URL:"voyage-book-muse-fixture.vercel.app",
  VERCEL_PROJECT_ID:"prj_KuemqHfJVNmRCEhw55xQITxRMBeP",CONNECTOR_VERCEL_PROJECT_ID:"prj_KuemqHfJVNmRCEhw55xQITxRMBeP",
  CONNECTOR_PROJECT_REF:qa,CONNECTOR_PUBLISHABLE_KEY:"sb_publishable_"+"q".repeat(28),
  CONNECTOR_PEPPER:"synthetic-preview-server-value-".repeat(2),
  CONNECTOR_DB_URL:"postgresql://voyage_runtime."+qa+":synthetic@aws-0-fixture.pooler.supabase.com:6543/postgres",
  CONNECTOR_V2_QA:"enabled",CONNECTOR_V2_TRIPS_QA:"enabled"};
const count=spec=>({paths:Object.keys(spec.paths).length,
  operations:Object.values(spec.paths).reduce((n,p)=>n+Object.keys(p).length,0)});

test("production trip routes stay off unless CONNECTOR_PROD_TRIPS is exactly enabled",()=>{
  assert.equal(production(prod).tripsEnabled,false);
  for(const value of ["true","1","Enabled","enabled ",""])
    assert.equal(production({...prod,CONNECTOR_PROD_TRIPS:value}).tripsEnabled,false,JSON.stringify(value));
  assert.equal(production({...prod,CONNECTOR_PROD_TRIPS:"enabled"}).tripsEnabled,true);
});

test("the production trip switch cannot turn on v2 by itself or leak into QA",()=>{
  const {CONNECTOR_V2_PRODUCTION,...off}=prod;
  assert.equal(production({...off,CONNECTOR_PROD_TRIPS:"enabled"}),null);
  assert.equal(production({...prod,CONNECTOR_PROD_TRIPS:"enabled",VERCEL_PROJECT_PRODUCTION_URL:"other.vercel.app"}),null);
  // The QA switch is still rejected in production and the production switch is rejected in QA.
  assert.equal(production({...prod,CONNECTOR_V2_TRIPS_QA:"enabled"}),null);
  assert.equal(preview(qaPreview).tripsEnabled,true);
  assert.equal(preview({...qaPreview,CONNECTOR_PROD_TRIPS:"enabled"}),null);
});

test("an enabled production deployment hands tripsEnabled to the handler and still guards writes",async()=>{
  const config=await configuration({...prod,CONNECTOR_PROD_TRIPS:"enabled"});
  assert.equal(config.tripsEnabled,true);
  assert.equal(config.productionMode,true);
  assert.equal(config.retentionGuard,true);
  assert.equal((await configuration(prod)).tripsEnabled,false);
});

test("production OpenAPI has 6 paths/7 operations without trips and 10 paths/11 operations with trips",()=>{
  const origin="https://"+canonical;
  assert.deepEqual(count(v2Spec(origin,{productionMode:true,tripsEnabled:false})),{paths:6,operations:7});
  const spec=v2Spec(origin,{productionMode:true,tripsEnabled:true});
  assert.deepEqual(count(spec),{paths:10,operations:11});
  assert.equal(spec.servers[0].url,origin+"/api/v2");
  assert.match(spec.info.description,/scoped (?:collection or trip )?key/);
});
