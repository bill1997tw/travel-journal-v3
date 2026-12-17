import {getVercelOidcToken} from "@vercel/oidc";
import gateway from "../gateway.cjs";
const handle=gateway.createGateway({
  origin:"https://voyage-book-muse-gateway.vercel.app",
  upstream:gateway.pinnedQA,
  oidc:getVercelOidcToken
});
export default {fetch:handle};
