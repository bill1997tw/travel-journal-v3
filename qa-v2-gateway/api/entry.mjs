import {getVercelOidcToken} from "@vercel/oidc";
import gateway from "../gateway.cjs";

export default {fetch:gateway.createGateway({
  origin:gateway.gatewayOrigin,
  upstream:gateway.pinnedQA,
  oidc:getVercelOidcToken
})};
